"use client";

import { useEditorStore } from "@/stores/editor-store";
import { addShape } from "@/lib/canvas/objects";
import type { ShapeType } from "@/types/editor";
import {
  Square,
  Circle,
  Triangle,
  Minus,
  Star,
} from "lucide-react";

const shapes: { type: ShapeType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: "rectangle", label: "Rectangle", icon: Square },
  { type: "circle", label: "Circle", icon: Circle },
  { type: "triangle", label: "Triangle", icon: Triangle },
  { type: "line", label: "Line", icon: Minus },
  { type: "star", label: "Star", icon: Star },
];

const colorPresets = [
  "#4f46e5", "#dc2626", "#16a34a", "#ca8a04", "#9333ea",
  "#0891b2", "#db2777", "#ea580c", "#1e293b", "#ffffff",
];

export function ShapesPanel() {
  const { canvas } = useEditorStore();

  return (
    <div className="p-3">
      <h3 className="text-sm font-medium text-neutral-200 mb-3">Shapes</h3>
      <div className="grid grid-cols-3 gap-2">
        {shapes.map(({ type, label, icon: Icon }) => (
          <button
            key={type}
            onClick={() => canvas && addShape(canvas, type)}
            className="flex flex-col items-center gap-1.5 p-3 bg-neutral-800 rounded-lg border border-neutral-700 hover:border-indigo-500 hover:bg-neutral-750 transition-colors"
          >
            <Icon className="h-8 w-8 text-neutral-300" />
            <span className="text-[10px] text-neutral-400">{label}</span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        <h4 className="text-xs text-neutral-400 mb-2">Quick Colors</h4>
        <div className="flex flex-wrap gap-1.5">
          {colorPresets.map((color) => (
            <button
              key={color}
              onClick={() => canvas && addShape(canvas, "rectangle", { fill: color })}
              className="w-7 h-7 rounded border border-neutral-600 hover:scale-110 transition-transform"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
