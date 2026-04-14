import type { Canvas as FabricCanvas, FabricObject } from "fabric";
import { useEditorStore } from "@/stores/editor-store";

// Style clipboard for copy/paste style
let styleClipboard: Record<string, unknown> | null = null;

// Paste offset tracking — increments with each paste to avoid overlapping
let pasteCount = 0;

const STYLE_PROPS = [
  "fill", "stroke", "strokeWidth", "opacity",
  "fontFamily", "fontSize", "fontWeight", "fontStyle",
  "underline", "textAlign", "lineHeight", "charSpacing",
  "shadow",
] as const;

export function copyStyle(canvas: FabricCanvas) {
  const active = canvas.getActiveObject();
  if (!active) return;
  const style: Record<string, unknown> = {};
  for (const prop of STYLE_PROPS) {
    const val = (active as unknown as Record<string, unknown>)[prop];
    if (val !== undefined) style[prop] = val;
  }
  styleClipboard = style;
}

export function pasteStyle(canvas: FabricCanvas) {
  if (!styleClipboard) return;
  const active = canvas.getActiveObject();
  if (!active) return;
  for (const [key, value] of Object.entries(styleClipboard)) {
    // Only paste text-specific props to text objects
    const isTextProp = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "underline", "textAlign", "lineHeight", "charSpacing"].includes(key);
    const isText = active.type === "Textbox" || active.type === "IText";
    if (isTextProp && !isText) continue;
    (active as unknown as Record<string, unknown>)[key] = value;
  }
  active.setCoords();
  canvas.renderAll();
}

export async function copySelectedObjects(canvas: FabricCanvas) {
  const active = canvas.getActiveObject();
  if (!active) return;
  const cloned = await active.clone();
  useEditorStore.getState().setClipboard([cloned]);
  pasteCount = 0; // reset offset on new copy
}

export async function pasteObjects(canvas: FabricCanvas) {
  const clipboard = useEditorStore.getState().clipboard;
  if (!clipboard || clipboard.length === 0) return;

  pasteCount++;
  const offset = pasteCount * 20;

  for (const obj of clipboard) {
    const cloned = await obj.clone();
    cloned.set({
      left: (cloned.left || 0) + offset,
      top: (cloned.top || 0) + offset,
    });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
  }
  canvas.renderAll();
}

export async function duplicateSelectedObjects(canvas: FabricCanvas) {
  const active = canvas.getActiveObject();
  if (!active) return;
  const cloned = await active.clone();
  cloned.set({
    left: (cloned.left || 0) + 20,
    top: (cloned.top || 0) + 20,
  });
  canvas.add(cloned);
  canvas.setActiveObject(cloned);
  canvas.renderAll();
}
