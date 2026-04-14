"use client";

import { useRef } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { addImageFromFile } from "@/lib/canvas/objects";
import { Button } from "@/components/ui/button";
import { Upload, ImagePlus } from "lucide-react";

export function ImagesPanel() {
  const { canvas } = useEditorStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canvas || !e.target.files) return;
    for (const file of Array.from(e.target.files)) {
      if (file.type.startsWith("image/")) {
        await addImageFromFile(canvas, file);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="p-3">
      <h3 className="text-sm font-medium text-neutral-200 mb-3">Images</h3>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      <Button
        variant="outline"
        className="w-full h-20 border-dashed border-neutral-600 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex flex-col gap-2"
        onClick={() => fileRef.current?.click()}
      >
        <Upload className="h-6 w-6" />
        <span className="text-xs">Upload Image</span>
      </Button>

      <p className="text-[10px] text-neutral-500 mt-2 text-center">
        Or drag and drop images onto the canvas
      </p>

      <div className="mt-6">
        <h4 className="text-xs text-neutral-400 mb-2">Placeholders</h4>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Product", w: 400, h: 400 },
            { label: "Hero", w: 600, h: 300 },
            { label: "Avatar", w: 200, h: 200 },
            { label: "Logo", w: 300, h: 100 },
          ].map(({ label, w, h }) => (
            <button
              key={label}
              onClick={() => {
                if (!canvas) return;
                // Add placeholder rectangle
                import("fabric").then(({ Rect, Textbox }) => {
                  const rect = new Rect({
                    left: canvas.width! / 2 - w / 2,
                    top: canvas.height! / 2 - h / 2,
                    width: w,
                    height: h,
                    fill: "#e2e8f0",
                    rx: 8,
                    ry: 8,
                  });
                  const text = new Textbox(`${label}\n${w}×${h}`, {
                    left: canvas.width! / 2 - w / 2,
                    top: canvas.height! / 2 - 20,
                    width: w,
                    fontSize: 16,
                    fill: "#94a3b8",
                    textAlign: "center",
                    editable: true,
                  });
                  canvas.add(rect, text);
                  canvas.renderAll();
                });
              }}
              className="flex flex-col items-center gap-1 p-3 bg-neutral-800 rounded-lg border border-neutral-700 hover:border-indigo-500 transition-colors"
            >
              <ImagePlus className="h-5 w-5 text-neutral-400" />
              <span className="text-[10px] text-neutral-400">{label}</span>
              <span className="text-[9px] text-neutral-600">
                {w}×{h}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
