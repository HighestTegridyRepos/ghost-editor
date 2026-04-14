"use client";

import { useEffect } from "react";
import { Canvas } from "./Canvas";
import { Toolbar } from "./Toolbar";
import { Sidebar } from "./Sidebar";
import { PropertiesPanel } from "./PropertiesPanel";
import { ContextMenu } from "./ContextMenu";
import { AIChatPanel } from "./AIChatPanel";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import {
  copySelectedObjects,
  pasteObjects,
  duplicateSelectedObjects,
  copyStyle,
  pasteStyle,
} from "@/lib/canvas/clipboard";
import { debouncedSave } from "@/lib/canvas/history";
import { generateTemplateThumbnails } from "@/lib/canvas/templates";
import { preloadAllFonts } from "@/data/fonts";

export function Editor() {
  const { canvas, setZoom, zoom } = useEditorStore();
  const { undo, redo, canUndo, canRedo } = useHistoryStore();

  // Generate template thumbnails + preload fonts on first load
  useEffect(() => {
    generateTemplateThumbnails();
    preloadAllFonts();
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      if (!canvas) return;

      // Don't intercept when typing in inputs
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      // Also skip if editing text in Fabric.js
      const active = canvas.getActiveObject();
      if (active && "isEditing" in active && (active as { isEditing?: boolean }).isEditing) {
        return;
      }

      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;

      // Delete / Backspace
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        canvas.getActiveObjects().forEach((o) => canvas.remove(o));
        canvas.discardActiveObject();
        canvas.renderAll();
        return;
      }

      // Ctrl+Z — Undo
      if (ctrl && !shift && e.key === "z") {
        e.preventDefault();
        if (canUndo) undo(canvas);
        return;
      }

      // Ctrl+Shift+Z — Redo
      if (ctrl && shift && e.key === "z") {
        e.preventDefault();
        if (canRedo) redo(canvas);
        return;
      }

      // Ctrl+Shift+C — Copy Style
      if (ctrl && shift && e.key === "c") {
        e.preventDefault();
        copyStyle(canvas);
        return;
      }

      // Ctrl+Shift+V — Paste Style
      if (ctrl && shift && e.key === "v") {
        e.preventDefault();
        pasteStyle(canvas);
        return;
      }

      // Ctrl+C — Copy
      if (ctrl && e.key === "c") {
        e.preventDefault();
        copySelectedObjects(canvas);
        return;
      }

      // Ctrl+V — Paste
      if (ctrl && e.key === "v") {
        e.preventDefault();
        pasteObjects(canvas);
        return;
      }

      // Ctrl+D — Duplicate
      if (ctrl && e.key === "d") {
        e.preventDefault();
        duplicateSelectedObjects(canvas);
        return;
      }

      // Ctrl+A — Select all (excluding guide lines and non-selectable objects)
      if (ctrl && e.key === "a") {
        e.preventDefault();
        canvas.discardActiveObject();
        const { ActiveSelection } = await import("fabric");
        const selectableObjects = canvas.getObjects().filter(
          (o) => o.selectable !== false && o.evented !== false && !(o as unknown as { _isGuide?: boolean })._isGuide
        );
        if (selectableObjects.length > 0) {
          const sel = new ActiveSelection(selectableObjects, { canvas });
          canvas.setActiveObject(sel);
        }
        canvas.renderAll();
        return;
      }

      // Ctrl+G — Group
      if (ctrl && !shift && e.key === "g") {
        e.preventDefault();
        const objects = canvas.getActiveObjects();
        if (objects.length >= 2) {
          const { Group } = await import("fabric");
          const group = new Group(objects);
          objects.forEach((o) => canvas.remove(o));
          canvas.add(group);
          canvas.setActiveObject(group);
          canvas.renderAll();
        }
        return;
      }

      // Ctrl+Shift+G — Ungroup
      if (ctrl && shift && e.key === "g") {
        e.preventDefault();
        const active = canvas.getActiveObject();
        if (active && active.type === "Group") {
          const { Group: FabGroup } = await import("fabric");
          const group = active as InstanceType<typeof FabGroup>;
          const items = group.getObjects();
          canvas.remove(active);
          items.forEach((item: typeof active) => canvas.add(item));
          canvas.renderAll();
        }
        return;
      }

      // [ — Send backward
      if (e.key === "[" && !ctrl) {
        e.preventDefault();
        const a = canvas.getActiveObject();
        if (a) {
          canvas.sendObjectBackwards(a);
          canvas.renderAll();
        }
        return;
      }

      // ] — Bring forward
      if (e.key === "]" && !ctrl) {
        e.preventDefault();
        const a = canvas.getActiveObject();
        if (a) {
          canvas.bringObjectForward(a);
          canvas.renderAll();
        }
        return;
      }

      // Ctrl+[ — Send to back
      if (e.key === "[" && ctrl) {
        e.preventDefault();
        const a = canvas.getActiveObject();
        if (a) {
          canvas.sendObjectToBack(a);
          canvas.renderAll();
        }
        return;
      }

      // Ctrl+] — Bring to front
      if (e.key === "]" && ctrl) {
        e.preventDefault();
        const a = canvas.getActiveObject();
        if (a) {
          canvas.bringObjectToFront(a);
          canvas.renderAll();
        }
        return;
      }

      // + / = — Zoom in
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        const newZoom = Math.min(zoom + 0.1, 4);
        setZoom(newZoom);
        canvas.setZoom(newZoom);
        canvas.renderAll();
        return;
      }

      // - — Zoom out
      if (e.key === "-") {
        e.preventDefault();
        const newZoom = Math.max(zoom - 0.1, 0.1);
        setZoom(newZoom);
        canvas.setZoom(newZoom);
        canvas.renderAll();
        return;
      }

      // Ctrl+0 — Fit to screen
      if (ctrl && e.key === "0") {
        e.preventDefault();
        const { canvasSize } = useEditorStore.getState();
        const container = canvas.getSelectionElement()?.parentElement?.parentElement;
        const viewW = container?.clientWidth ?? window.innerWidth - 400;
        const viewH = container?.clientHeight ?? window.innerHeight - 60;
        const padding = 80;
        const fitZoom = Math.min(
          (viewW - padding) / canvasSize.width,
          (viewH - padding) / canvasSize.height,
          4
        );
        const z = Math.max(0.1, Math.min(fitZoom, 4));
        setZoom(z);
        canvas.setZoom(z);
        const vpW = canvasSize.width * z;
        const vpH = canvasSize.height * z;
        canvas.setViewportTransform([z, 0, 0, z, (viewW - vpW) / 2, (viewH - vpH) / 2]);
        canvas.renderAll();
        return;
      }

      // Ctrl+S — Open export dialog
      if (ctrl && e.key === "s") {
        e.preventDefault();
        useEditorStore.getState().setShowExportDialog(true);
        return;
      }

      // Escape — deselect / exit text editing / step back
      if (e.key === "Escape") {
        e.preventDefault();
        const activeObj = canvas.getActiveObject();
        if (activeObj && "isEditing" in activeObj && (activeObj as unknown as { isEditing?: boolean }).isEditing) {
          // Exit text editing mode
          (activeObj as unknown as { exitEditing: () => void }).exitEditing();
          canvas.renderAll();
        } else if (activeObj) {
          // Deselect
          canvas.discardActiveObject();
          canvas.renderAll();
        }
        return;
      }

      // Enter — enter text edit mode or enter group
      if (e.key === "Enter" && !ctrl && !shift) {
        const activeObj = canvas.getActiveObject();
        if (!activeObj) return;
        if ((activeObj.type === "Textbox" || activeObj.type === "IText") && "enterEditing" in activeObj) {
          e.preventDefault();
          (activeObj as unknown as { enterEditing: () => void }).enterEditing();
          canvas.renderAll();
          return;
        }
        // Don't prevent default if not a text object
        return;
      }

      // Tab — cycle through objects
      if (e.key === "Tab") {
        e.preventDefault();
        const objects = canvas.getObjects().filter(
          (o) => o.selectable !== false && o.evented !== false && !(o as unknown as { _isGuide?: boolean })._isGuide
        );
        if (objects.length === 0) return;
        const activeObj = canvas.getActiveObject();
        const currentIdx = activeObj ? objects.indexOf(activeObj) : -1;
        const nextIdx = shift
          ? (currentIdx <= 0 ? objects.length - 1 : currentIdx - 1)
          : (currentIdx >= objects.length - 1 ? 0 : currentIdx + 1);
        canvas.setActiveObject(objects[nextIdx]);
        canvas.renderAll();
        return;
      }

      // Quick-add shortcuts — only fire when nothing is selected
      if (!active && !ctrl && !shift) {
        // T — Quick add text
        if (e.key === "t") {
          e.preventDefault();
          const { addTextbox } = await import("@/lib/canvas/objects");
          addTextbox(canvas);
          return;
        }

        // R — Quick add rectangle
        if (e.key === "r") {
          e.preventDefault();
          const { addShape } = await import("@/lib/canvas/objects");
          addShape(canvas, "rectangle");
          return;
        }

        // C — Quick add circle
        if (e.key === "c") {
          e.preventDefault();
          const { addShape } = await import("@/lib/canvas/objects");
          addShape(canvas, "circle");
          return;
        }

        // L — Quick add line
        if (e.key === "l") {
          e.preventDefault();
          const { addShape } = await import("@/lib/canvas/objects");
          addShape(canvas, "line");
          return;
        }
      }

      // Arrow keys — Nudge
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        const a = canvas.getActiveObject();
        if (!a) return;
        e.preventDefault();
        const step = shift ? 10 : 1;
        switch (e.key) {
          case "ArrowLeft":
            a.set("left", (a.left || 0) - step);
            break;
          case "ArrowRight":
            a.set("left", (a.left || 0) + step);
            break;
          case "ArrowUp":
            a.set("top", (a.top || 0) - step);
            break;
          case "ArrowDown":
            a.set("top", (a.top || 0) + step);
            break;
        }
        a.setCoords();
        canvas.renderAll();
        debouncedSave(canvas, useHistoryStore.getState().saveState);
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canvas, canUndo, canRedo, undo, redo, zoom, setZoom]);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-neutral-900">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <Canvas />
        <PropertiesPanel />
      </div>
      <ContextMenu />
      <AIChatPanel />
    </div>
  );
}
