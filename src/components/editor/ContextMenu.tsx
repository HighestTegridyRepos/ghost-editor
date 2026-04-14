"use client";

import { useEffect, useState, useRef } from "react";
import { useEditorStore } from "@/stores/editor-store";
import {
  copySelectedObjects,
  pasteObjects,
  duplicateSelectedObjects,
  copyStyle,
  pasteStyle,
} from "@/lib/canvas/clipboard";
import {
  Copy,
  ClipboardPaste,
  CopyPlus,
  Trash2,
  ArrowUpToLine,
  ArrowDownToLine,
  ArrowUp,
  ArrowDown,
  Group,
  Ungroup,
  Lock,
} from "lucide-react";
// Group is dynamically imported in the action handler

interface MenuPosition {
  x: number;
  y: number;
}

export function ContextMenu() {
  const { canvas } = useEditorStore();
  const [pos, setPos] = useState<MenuPosition | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!canvas) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      setPos({ x: e.clientX, y: e.clientY });
    };

    const handleClick = () => setPos(null);
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPos(null);
    };

    const el = canvas.getSelectionElement();
    el.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      el.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [canvas]);

  if (!pos || !canvas) return null;

  const active = canvas.getActiveObject();
  const hasSelection = !!active;

  const items = [
    {
      label: "Copy",
      icon: Copy,
      shortcut: "Ctrl+C",
      disabled: !hasSelection,
      action: () => copySelectedObjects(canvas),
    },
    {
      label: "Paste",
      icon: ClipboardPaste,
      shortcut: "Ctrl+V",
      disabled: false,
      action: () => pasteObjects(canvas),
    },
    {
      label: "Duplicate",
      icon: CopyPlus,
      shortcut: "Ctrl+D",
      disabled: !hasSelection,
      action: () => duplicateSelectedObjects(canvas),
    },
    {
      label: "Copy Style",
      icon: Copy,
      shortcut: "Ctrl+Shift+C",
      disabled: !hasSelection,
      action: () => copyStyle(canvas),
    },
    {
      label: "Paste Style",
      icon: ClipboardPaste,
      shortcut: "Ctrl+Shift+V",
      disabled: !hasSelection,
      action: () => pasteStyle(canvas),
    },
    { type: "separator" as const },
    {
      label: "Bring to Front",
      icon: ArrowUpToLine,
      shortcut: "Ctrl+]",
      disabled: !hasSelection,
      action: () => {
        if (active) {
          canvas.bringObjectToFront(active);
          canvas.renderAll();
        }
      },
    },
    {
      label: "Bring Forward",
      icon: ArrowUp,
      shortcut: "]",
      disabled: !hasSelection,
      action: () => {
        if (active) {
          canvas.bringObjectForward(active);
          canvas.renderAll();
        }
      },
    },
    {
      label: "Send Backward",
      icon: ArrowDown,
      shortcut: "[",
      disabled: !hasSelection,
      action: () => {
        if (active) {
          canvas.sendObjectBackwards(active);
          canvas.renderAll();
        }
      },
    },
    {
      label: "Send to Back",
      icon: ArrowDownToLine,
      shortcut: "Ctrl+[",
      disabled: !hasSelection,
      action: () => {
        if (active) {
          canvas.sendObjectToBack(active);
          canvas.renderAll();
        }
      },
    },
    { type: "separator" as const },
    {
      label: "Group",
      icon: Group,
      shortcut: "Ctrl+G",
      disabled: !hasSelection || canvas.getActiveObjects().length < 2,
      action: async () => {
        const objects = canvas.getActiveObjects();
        if (objects.length < 2) return;
        const { Group: FabGroup } = await import("fabric");
        const group = new FabGroup(objects);
        objects.forEach((o) => canvas.remove(o));
        canvas.add(group);
        canvas.setActiveObject(group);
        canvas.renderAll();
      },
    },
    {
      label: "Ungroup",
      icon: Ungroup,
      shortcut: "Ctrl+Shift+G",
      disabled: !hasSelection || active?.type !== "Group",
      action: async () => {
        if (!active || active.type !== "Group") return;
        const { Group: FabGroup } = await import("fabric");
        const group = active as InstanceType<typeof FabGroup>;
        const items = group.getObjects();
        canvas.remove(active);
        items.forEach((item: typeof active) => canvas.add(item));
        canvas.renderAll();
      },
    },
    {
      label: "Lock",
      icon: Lock,
      disabled: !hasSelection,
      action: () => {
        if (active) {
          const locked = !active.lockMovementX;
          active.set({
            lockMovementX: locked,
            lockMovementY: locked,
            lockRotation: locked,
            lockScalingX: locked,
            lockScalingY: locked,
            hasControls: !locked,
          });
          canvas.renderAll();
        }
      },
    },
    ...(active?.type === "Image" ? [{
      label: "Set as Background",
      icon: ArrowDownToLine,
      disabled: false,
      action: () => {
        if (!active) return;
        // Move image to back, resize to fill canvas, lock it
        const cw = canvas.width!;
        const ch = canvas.height!;
        const imgW = active.width || 1;
        const imgH = active.height || 1;
        const scale = Math.max(cw / imgW, ch / imgH);
        active.set({
          left: 0,
          top: 0,
          scaleX: scale,
          scaleY: scale,
          selectable: false,
          evented: false,
          lockMovementX: true,
          lockMovementY: true,
        });
        canvas.sendObjectToBack(active);
        canvas.discardActiveObject();
        canvas.renderAll();
      },
    }] : []),
    { type: "separator" as const },
    {
      label: "Delete",
      icon: Trash2,
      shortcut: "Del",
      disabled: !hasSelection,
      action: () => {
        canvas.getActiveObjects().forEach((o) => canvas.remove(o));
        canvas.discardActiveObject();
        canvas.renderAll();
      },
    },
  ];

  // Clamp menu position to viewport bounds
  const menuWidth = 180;
  const menuHeight = items.length * 30 + 20; // approximate
  const clampedX = Math.min(pos.x, window.innerWidth - menuWidth - 8);
  const clampedY = Math.min(pos.y, window.innerHeight - menuHeight - 8);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-neutral-900 border border-neutral-700 rounded-lg shadow-xl py-1 min-w-[180px]"
      style={{ left: Math.max(0, clampedX), top: Math.max(0, clampedY) }}
    >
      {items.map((item, i) => {
        if ("type" in item && item.type === "separator") {
          return (
            <div key={i} className="h-px bg-neutral-700 my-1" />
          );
        }
        const { label, icon: Icon, shortcut, disabled, action } =
          item as typeof items[0] & { label: string; icon: React.ComponentType<{ className?: string }>; action: () => void };
        return (
          <button
            key={i}
            onClick={() => {
              action();
              setPos(null);
            }}
            disabled={disabled}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-default"
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            <span className="flex-1 text-left">{label}</span>
            {shortcut && (
              <span className="text-neutral-600 text-[10px]">{shortcut}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
