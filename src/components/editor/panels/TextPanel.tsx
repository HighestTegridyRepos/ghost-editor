"use client";

import { useEditorStore } from "@/stores/editor-store";
import { addTextbox } from "@/lib/canvas/objects";
import { Button } from "@/components/ui/button";
import { Type, Heading1, Heading2 } from "lucide-react";

const textPresets = [
  {
    label: "Heading",
    icon: Heading1,
    text: "Add a heading",
    fontSize: 56,
    fontWeight: "bold",
  },
  {
    label: "Subheading",
    icon: Heading2,
    text: "Add a subheading",
    fontSize: 36,
    fontWeight: "normal",
  },
  {
    label: "Body Text",
    icon: Type,
    text: "Add body text",
    fontSize: 20,
    fontWeight: "normal",
  },
];

export function TextPanel() {
  const { canvas } = useEditorStore();

  const handleAddText = (preset: (typeof textPresets)[0]) => {
    if (!canvas) return;
    const textbox = addTextbox(canvas, {
      text: preset.text,
      fontSize: preset.fontSize,
    });
    if (preset.fontWeight === "bold") {
      textbox.set("fontWeight", "bold");
      canvas.renderAll();
    }
  };

  return (
    <div className="p-3">
      <h3 className="text-sm font-medium text-neutral-200 mb-3">Text</h3>
      <div className="space-y-2">
        {textPresets.map((preset) => (
          <Button
            key={preset.label}
            variant="ghost"
            className="w-full justify-start h-auto py-3 px-3 text-left hover:bg-neutral-800 border border-neutral-700 rounded-lg group"
            onClick={() => handleAddText(preset)}
          >
            <preset.icon className="h-5 w-5 mr-3 text-neutral-400 group-hover:text-indigo-400" />
            <div>
              <p className="text-sm text-neutral-200">{preset.label}</p>
              <p className="text-[10px] text-neutral-500">
                {preset.fontSize}px
              </p>
            </div>
          </Button>
        ))}
      </div>

      <div className="mt-4">
        <h4 className="text-xs text-neutral-400 mb-2">Quick Add</h4>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            "SALE",
            "NEW",
            "LIMITED OFFER",
            "SHOP NOW",
            "BUY ONE GET ONE",
            "FREE SHIPPING",
          ].map((text) => (
            <button
              key={text}
              onClick={() =>
                canvas &&
                addTextbox(canvas, { text, fontSize: 28 })
              }
              className="px-2 py-2 text-[10px] font-medium bg-neutral-800 text-neutral-300 rounded hover:bg-neutral-700 border border-neutral-700 transition-colors"
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
