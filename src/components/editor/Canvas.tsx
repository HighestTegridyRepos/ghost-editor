"use client";

import { useEffect, useRef, useCallback } from "react";
import { Canvas as FabricCanvas } from "fabric";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import { debouncedSave } from "@/lib/canvas/history";
import { setupSnapGuides } from "@/lib/canvas/snap-guides";

const AUTOSAVE_KEY = "ghost-editor-autosave";
const AUTOSAVE_SIZE_KEY = "ghost-editor-autosave-size";

export function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<FabricCanvas | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { setCanvas, setSelectedObjects, canvasSize, zoom, setZoom } =
    useEditorStore();
  const { saveState } = useHistoryStore();

  const handleZoom = useCallback(
    (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const canvas = fabricRef.current;
      if (!canvas) return;

      const delta = -e.deltaY / 500;
      const currentZoom = useEditorStore.getState().zoom;
      let newZoom = currentZoom + delta;
      newZoom = Math.min(Math.max(0.1, newZoom), 4);
      setZoom(newZoom);

      const point = canvas.getViewportPoint(e);
      canvas.zoomToPoint(point, newZoom);
      canvas.renderAll();
    },
    [setZoom]
  );

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: canvasSize.width,
      height: canvasSize.height,
      backgroundColor: "#ffffff",
      preserveObjectStacking: true,
      controlsAboveOverlay: true,
      selection: true,
    });

    // Selection sync
    canvas.on("selection:created", (e) => {
      setSelectedObjects(e.selected || []);
    });
    canvas.on("selection:updated", (e) => {
      setSelectedObjects(e.selected || []);
    });
    canvas.on("selection:cleared", () => {
      setSelectedObjects([]);
    });

    // History (debounced) + isDirty tracking + autosave
    const { setIsDirty } = useEditorStore.getState();
    let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
    const markDirtyAndSave = () => {
      debouncedSave(canvas, saveState);
      setIsDirty(true);
      // Autosave to localStorage (debounced)
      if (autoSaveTimer) clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => {
        try {
          const json = JSON.stringify(
            (canvas as unknown as { toJSON(props?: string[]): object }).toJSON(["layerName", "selectable", "evented", "visible", "lockMovementX", "lockMovementY"])
          );
          localStorage.setItem(AUTOSAVE_KEY, json);
          localStorage.setItem(AUTOSAVE_SIZE_KEY, JSON.stringify({ width: canvas.width, height: canvas.height }));
        } catch { /* localStorage full — ignore */ }
      }, 1000);
    };
    canvas.on("object:modified", markDirtyAndSave);
    canvas.on("object:added", () => {
      saveState(canvas);
      setIsDirty(true);
    });
    canvas.on("object:removed", () => {
      saveState(canvas);
      setIsDirty(true);
    });

    // Style newly added objects with Canva-like selection colors
    canvas.on("object:added", (e) => {
      const o = e.target;
      if (!o) return;
      o.set({
        borderColor: "#6366f1",          // indigo selection border
        cornerColor: "#ffffff",           // white corner handles
        cornerStrokeColor: "#6366f1",     // indigo corner border
        cornerSize: 8,
        cornerStyle: "circle",
        transparentCorners: false,
        borderScaleFactor: 1.5,
        padding: 4,
        hoverCursor: "move",
      });
    });

    // Alt+drag to duplicate
    canvas.on("object:moving", (e) => {
      if (!e.e) return;
      const evt = e.e as MouseEvent;
      const obj = e.target;
      if (evt.altKey && obj && !(obj as unknown as { _altDuped?: boolean })._altDuped) {
        (obj as unknown as { _altDuped: boolean })._altDuped = true;
        obj.clone().then((cloned: typeof obj) => {
          // Place clone at original position
          canvas.add(cloned);
          canvas.renderAll();
        });
      }
    });
    canvas.on("mouse:up", () => {
      // Reset alt-dupe flag
      canvas.getObjects().forEach((o) => {
        (o as unknown as { _altDuped?: boolean })._altDuped = false;
      });
    });

    // Rotation snap (15deg increments with Shift) + angle tooltip
    const rotateTooltip = document.createElement("div");
    rotateTooltip.className = "fixed z-50 bg-neutral-900 text-white text-xs px-2 py-1 rounded pointer-events-none hidden border border-neutral-600";
    document.body.appendChild(rotateTooltip);
    canvas.on("object:rotating", (e) => {
      if (!e.e || !e.target) return;
      const evt = e.e as MouseEvent;
      if (evt.shiftKey) {
        const angle = e.target.angle || 0;
        e.target.set("angle", Math.round(angle / 15) * 15);
      }
      // Show angle tooltip near cursor
      rotateTooltip.textContent = `${Math.round(e.target.angle || 0)}°`;
      rotateTooltip.style.left = `${evt.clientX + 16}px`;
      rotateTooltip.style.top = `${evt.clientY - 8}px`;
      rotateTooltip.classList.remove("hidden");
    });
    canvas.on("object:modified", () => rotateTooltip.classList.add("hidden"));
    canvas.on("mouse:up", () => rotateTooltip.classList.add("hidden"));

    // Space+drag to pan
    let isPanning = false;
    let lastPanX = 0;
    let lastPanY = 0;
    const handleSpaceDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isPanning) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        // Check if editing text in Fabric
        const activeObj = canvas.getActiveObject();
        if (activeObj && "isEditing" in activeObj && (activeObj as { isEditing?: boolean }).isEditing) return;
        e.preventDefault();
        isPanning = true;
        // Disable Fabric selection/interaction during pan
        canvas.selection = false;
        canvas.skipTargetFind = true;
        canvas.discardActiveObject();
        canvas.renderAll();
        if (containerRef.current) containerRef.current.style.cursor = "grab";
      }
    };
    const handleSpaceUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        isPanning = false;
        // Re-enable Fabric selection/interaction
        canvas.selection = true;
        canvas.skipTargetFind = false;
        if (containerRef.current) containerRef.current.style.cursor = "";
      }
    };
    const handlePanMouseDown = (e: MouseEvent) => {
      if (isPanning) {
        lastPanX = e.clientX;
        lastPanY = e.clientY;
        if (containerRef.current) containerRef.current.style.cursor = "grabbing";
      }
    };
    const handlePanMouseMove = (e: MouseEvent) => {
      if (isPanning && e.buttons === 1) {
        const vpt = canvas.viewportTransform;
        if (!vpt) return;
        vpt[4] += e.clientX - lastPanX;
        vpt[5] += e.clientY - lastPanY;
        lastPanX = e.clientX;
        lastPanY = e.clientY;
        canvas.requestRenderAll();
      }
    };
    const handlePanMouseUp = () => {
      if (isPanning && containerRef.current) containerRef.current.style.cursor = "grab";
    };
    window.addEventListener("keydown", handleSpaceDown);
    window.addEventListener("keyup", handleSpaceUp);
    const canvasEl = canvas.getSelectionElement();
    canvasEl.addEventListener("mousedown", handlePanMouseDown);
    canvasEl.addEventListener("mousemove", handlePanMouseMove);
    canvasEl.addEventListener("mouseup", handlePanMouseUp);

    // Snap-to-center guidelines
    setupSnapGuides(canvas);

    fabricRef.current = canvas;
    setCanvas(canvas);

    // Restore autosaved design if available
    const saved = localStorage.getItem(AUTOSAVE_KEY);
    if (saved) {
      try {
        const sizeStr = localStorage.getItem(AUTOSAVE_SIZE_KEY);
        if (sizeStr) {
          const size = JSON.parse(sizeStr);
          canvas.setDimensions({ width: size.width, height: size.height });
          useEditorStore.getState().setCanvasSize({ width: size.width, height: size.height });
        }
        // Suppress history saves during loadFromJSON restore
        useHistoryStore.setState({ _skipSave: true });
        canvas.loadFromJSON(JSON.parse(saved)).then(() => {
          useHistoryStore.setState({ _skipSave: false });
          canvas.renderAll();
          saveState(canvas);
        }).catch(() => {
          useHistoryStore.setState({ _skipSave: false });
          saveState(canvas);
        });
      } catch {
        saveState(canvas); // fallback to blank
      }
    } else {
      saveState(canvas); // initial state
    }

    // Zoom handler
    const el = containerRef.current;
    if (el) {
      el.addEventListener("wheel", handleZoom, { passive: false });
    }

    return () => {
      if (el) {
        el.removeEventListener("wheel", handleZoom);
      }
      window.removeEventListener("keydown", handleSpaceDown);
      window.removeEventListener("keyup", handleSpaceUp);
      canvasEl.removeEventListener("mousedown", handlePanMouseDown);
      canvasEl.removeEventListener("mousemove", handlePanMouseMove);
      canvasEl.removeEventListener("mouseup", handlePanMouseUp);
      rotateTooltip.remove();
      if (autoSaveTimer) clearTimeout(autoSaveTimer);
      canvas.dispose();
      setCanvas(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle canvas resize
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.setDimensions({
      width: canvasSize.width,
      height: canvasSize.height,
    });
    canvas.renderAll();
  }, [canvasSize]);

  // Handle drag and drop images
  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const canvas = fabricRef.current;
      if (!canvas) return;

      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (files.length === 0) return;

      const { addImageFromFile } = await import("@/lib/canvas/objects");
      for (const file of files) {
        await addImageFromFile(canvas, file);
      }
    },
    []
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  return (
    <div
      ref={containerRef}
      className="flex-1 flex items-center justify-center bg-neutral-100 dark:bg-neutral-800 overflow-auto p-8 relative"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <div className="shadow-xl rounded-sm">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
