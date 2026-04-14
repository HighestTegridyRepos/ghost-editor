"use client";

import { useEffect, useState, useCallback } from "react";
import { useEditorStore } from "@/stores/editor-store";
import type { FabricObject } from "fabric";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Lock, Unlock, GripVertical, Trash2 } from "lucide-react";

// Counter for stable layer IDs
let layerIdCounter = 0;
const objIdMap = new WeakMap<FabricObject, number>();
function getStableId(obj: FabricObject): number {
  let id = objIdMap.get(obj);
  if (id === undefined) {
    id = ++layerIdCounter;
    objIdMap.set(obj, id);
  }
  return id;
}

interface LayerItem {
  id: number;
  obj: FabricObject;
  name: string;
  visible: boolean;
  locked: boolean;
  type: string;
}

export function LayersPanel() {
  const { canvas, selectedObjects } = useEditorStore();
  const [layers, setLayers] = useState<LayerItem[]>([]);
  const [editingLayerId, setEditingLayerId] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const refreshLayers = useCallback(() => {
    if (!canvas) return;
    const objects = canvas.getObjects();
    const items: LayerItem[] = objects
      .map((obj) => ({
        id: getStableId(obj),
        obj,
        name:
          (obj as FabricObject & { layerName?: string }).layerName ||
          obj.type ||
          "Object",
        visible: obj.visible !== false,
        locked: !!obj.lockMovementX,
        type: obj.type || "Object",
      }))
      .reverse(); // Top layer first
    setLayers(items);
  }, [canvas]);

  useEffect(() => {
    refreshLayers();
    if (canvas) {
      canvas.on("object:added", refreshLayers);
      canvas.on("object:removed", refreshLayers);
      canvas.on("object:modified", refreshLayers);
      canvas.on("selection:created", refreshLayers);
      canvas.on("selection:cleared", refreshLayers);
      return () => {
        canvas.off("object:added", refreshLayers);
        canvas.off("object:removed", refreshLayers);
        canvas.off("object:modified", refreshLayers);
        canvas.off("selection:created", refreshLayers);
        canvas.off("selection:cleared", refreshLayers);
      };
    }
  }, [canvas, refreshLayers]);

  const isSelected = (obj: FabricObject) => {
    return selectedObjects.includes(obj);
  };

  const handleSelect = (obj: FabricObject) => {
    if (!canvas) return;
    canvas.setActiveObject(obj);
    canvas.renderAll();
  };

  const handleToggleVisibility = (obj: FabricObject) => {
    if (!canvas) return;
    obj.set("visible", !obj.visible);
    canvas.renderAll();
    refreshLayers();
  };

  const handleToggleLock = (obj: FabricObject) => {
    if (!canvas) return;
    const locked = !obj.lockMovementX;
    obj.set({
      lockMovementX: locked,
      lockMovementY: locked,
      lockRotation: locked,
      lockScalingX: locked,
      lockScalingY: locked,
      hasControls: !locked,
      selectable: !locked,
      evented: !locked,
    });
    canvas.renderAll();
    refreshLayers();
  };

  const handleRename = (obj: FabricObject, newName: string) => {
    (obj as FabricObject & { layerName: string }).layerName = newName;
    setEditingLayerId(null);
    refreshLayers();
  };

  const handleDelete = (obj: FabricObject) => {
    if (!canvas) return;
    canvas.remove(obj);
    canvas.renderAll();
  };

  const handleDragStart = (idx: number) => {
    setDragIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
  };

  const handleDrop = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    if (!canvas || dragIdx === null || dragIdx === targetIdx) return;

    const objects = canvas.getObjects();
    const reversedDragIdx = objects.length - 1 - dragIdx;
    const reversedTargetIdx = objects.length - 1 - targetIdx;

    const obj = objects[reversedDragIdx];
    if (!obj) return;

    canvas.remove(obj);
    const allObjs = canvas.getObjects();
    // Insert at new position
    const insertIdx = Math.min(reversedTargetIdx, allObjs.length);
    canvas.insertAt(insertIdx, obj);
    canvas.renderAll();
    refreshLayers();
    setDragIdx(null);
  };

  return (
    <div className="p-3">
      <h3 className="text-sm font-medium text-neutral-200 mb-3">Layers</h3>

      {layers.length === 0 && (
        <p className="text-[10px] text-neutral-500 text-center mt-4">
          No objects on canvas
        </p>
      )}

      <div className="space-y-0.5">
        {layers.map((layer, idx) => (
          <div
            key={layer.id}
            draggable
            onDragStart={() => handleDragStart(idx)}
            onDragOver={(e) => handleDragOver(e, idx)}
            onDrop={(e) => handleDrop(e, idx)}
            onClick={() => handleSelect(layer.obj)}
            className={`flex items-center gap-1 px-1.5 py-1 rounded text-xs cursor-pointer group ${
              isSelected(layer.obj)
                ? "bg-indigo-600/20 border border-indigo-500/30"
                : "hover:bg-neutral-800 border border-transparent"
            }`}
          >
            <GripVertical className="h-3 w-3 text-neutral-600 cursor-grab" />

            <div className="flex-1 min-w-0">
              {editingLayerId === layer.id ? (
                <input
                  autoFocus
                  defaultValue={layer.name}
                  className="w-full bg-neutral-800 text-neutral-200 text-xs px-1 py-0.5 rounded border border-neutral-600 outline-none"
                  onBlur={(e) => handleRename(layer.obj, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleRename(
                        layer.obj,
                        (e.target as HTMLInputElement).value
                      );
                    }
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span
                  className="text-neutral-300 truncate block"
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingLayerId(layer.id);
                  }}
                >
                  {layer.name}
                </span>
              )}
            </div>

            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleVisibility(layer.obj);
                }}
                className="p-0.5 text-neutral-500 hover:text-neutral-200"
                title={layer.visible ? "Hide" : "Show"}
              >
                {layer.visible ? (
                  <Eye className="h-3 w-3" />
                ) : (
                  <EyeOff className="h-3 w-3" />
                )}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleLock(layer.obj);
                }}
                className="p-0.5 text-neutral-500 hover:text-neutral-200"
                title={layer.locked ? "Unlock" : "Lock"}
              >
                {layer.locked ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  <Unlock className="h-3 w-3" />
                )}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(layer.obj);
                }}
                className="p-0.5 text-neutral-500 hover:text-red-400"
                title="Delete"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
