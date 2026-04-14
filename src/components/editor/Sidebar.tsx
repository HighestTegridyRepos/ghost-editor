"use client";

import { useEditorStore } from "@/stores/editor-store";
import type { SidebarPanel } from "@/types/editor";
import { TemplatesPanel } from "./panels/TemplatesPanel";
import { TextPanel } from "./panels/TextPanel";
import { ImagesPanel } from "./panels/ImagesPanel";
import { ShapesPanel } from "./panels/ShapesPanel";
import { UploadPanel } from "./panels/UploadPanel";
import { BrandKitPanel } from "./panels/BrandKitPanel";
import { LayersPanel } from "./panels/LayersPanel";
import {
  LayoutTemplate,
  Type,
  Image,
  Shapes,
  Upload,
  Palette,
  Layers,
} from "lucide-react";

const panels: {
  id: SidebarPanel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "text", label: "Text", icon: Type },
  { id: "images", label: "Images", icon: Image },
  { id: "shapes", label: "Shapes", icon: Shapes },
  { id: "upload", label: "Upload", icon: Upload },
  { id: "brand", label: "Brand", icon: Palette },
  { id: "layers", label: "Layers", icon: Layers },
];

const panelComponents: Record<SidebarPanel, React.ComponentType> = {
  templates: TemplatesPanel,
  text: TextPanel,
  images: ImagesPanel,
  shapes: ShapesPanel,
  upload: UploadPanel,
  brand: BrandKitPanel,
  layers: LayersPanel,
};

export function Sidebar() {
  const { activePanel, setActivePanel } = useEditorStore();

  const ActivePanelComponent = panelComponents[activePanel];

  return (
    <div className="flex h-full shrink-0">
      {/* Icon strip */}
      <div className="w-16 bg-neutral-900 flex flex-col items-center py-2 gap-1 border-r border-neutral-800">
        {panels.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActivePanel(id)}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-lg text-[10px] gap-0.5 transition-colors ${
              activePanel === id
                ? "bg-neutral-700 text-white"
                : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800"
            }`}
            title={label}
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Panel content */}
      <div className="w-[264px] bg-neutral-900 border-r border-neutral-800 overflow-y-auto">
        <ActivePanelComponent />
      </div>
    </div>
  );
}
