"use client";

import { useEffect, useState, useCallback } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { googleFonts } from "@/data/fonts";
import { loadFont } from "@/lib/canvas/fonts";
import { debouncedSave } from "@/lib/canvas/history";
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  FlipHorizontal2,
  FlipVertical2,
  Trash2,
  Copy,
  Lock,
  Unlock,
  Eraser,
  Loader2,
  Link,
  Unlink,
  Pipette,
} from "lucide-react";
import type { Textbox, FabricObject } from "fabric";

interface ObjectProps {
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  // text props
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontStyle?: string;
  underline?: boolean;
  textAlign?: string;
  lineHeight?: number;
  charSpacing?: number;
  // rect props
  rx?: number;
  ry?: number;
  // image props
  filters?: unknown[];
  // shadow props
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  // image filter values
  filterBrightness?: number;
  filterContrast?: number;
  filterSaturation?: number;
  filterBlur?: number;
  // lock
  lockMovementX?: boolean;
}

function getObjectProps(obj: FabricObject): ObjectProps {
  const scaled = obj.getScaledWidth
    ? { w: obj.getScaledWidth(), h: obj.getScaledHeight() }
    : { w: (obj.width || 0) * (obj.scaleX || 1), h: (obj.height || 0) * (obj.scaleY || 1) };
  return {
    left: Math.round(obj.left || 0),
    top: Math.round(obj.top || 0),
    width: Math.round(scaled.w),
    height: Math.round(scaled.h),
    angle: Math.round(obj.angle || 0),
    opacity: (obj.opacity ?? 1) * 100,
    fill: typeof obj.fill === "string" ? obj.fill : "#000000",
    stroke: typeof obj.stroke === "string" ? obj.stroke : "",
    strokeWidth: obj.strokeWidth || 0,
    fontFamily: (obj as unknown as Textbox).fontFamily,
    fontSize: (obj as unknown as Textbox).fontSize,
    fontWeight: (obj as unknown as Textbox).fontWeight as string,
    fontStyle: (obj as unknown as Textbox).fontStyle,
    underline: (obj as unknown as Textbox).underline,
    textAlign: (obj as unknown as Textbox).textAlign,
    lineHeight: (obj as unknown as Textbox).lineHeight,
    charSpacing: (obj as unknown as Textbox).charSpacing,
    rx: (obj as unknown as { rx?: number }).rx,
    ry: (obj as unknown as { ry?: number }).ry,
    shadowColor: (obj.shadow as { color?: string } | null)?.color ?? "",
    shadowBlur: (obj.shadow as { blur?: number } | null)?.blur ?? 0,
    shadowOffsetX: (obj.shadow as { offsetX?: number } | null)?.offsetX ?? 0,
    shadowOffsetY: (obj.shadow as { offsetY?: number } | null)?.offsetY ?? 0,
    filterBrightness: getFilterValue(obj, "Brightness"),
    filterContrast: getFilterValue(obj, "Contrast"),
    filterSaturation: getFilterValue(obj, "Saturation"),
    filterBlur: getFilterValue(obj, "Blur"),
    lockMovementX: obj.lockMovementX,
  };
}

function getFilterValue(obj: FabricObject, filterType: string): number {
  const img = obj as unknown as { filters?: { type?: string; brightness?: number; contrast?: number; saturation?: number; blur?: number }[] };
  if (!img.filters) return 0;
  const f = img.filters.find((f) => f?.type === filterType);
  if (!f) return 0;
  const key = filterType.toLowerCase() as keyof typeof f;
  return (f[key] as number) ?? 0;
}

export function PropertiesPanel() {
  const { canvas, selectedObjects } = useEditorStore();
  const { clear: clearHistory, saveState: saveHistoryState } = useHistoryStore();
  const [props, setProps] = useState<ObjectProps | null>(null);
  const [removingBg, setRemovingBg] = useState(false);
  const [bgError, setBgError] = useState<string | null>(null);
  const [lockAspect, setLockAspect] = useState(true);

  const obj = selectedObjects.length === 1 ? selectedObjects[0] : null;
  const isText = obj?.type === "Textbox" || obj?.type === "IText";
  const isImage = obj?.type === "Image";

  const refresh = useCallback(() => {
    if (obj) {
      setProps(getObjectProps(obj));
    } else {
      setProps(null);
    }
  }, [obj]);

  useEffect(() => {
    refresh();
    if (canvas) {
      canvas.on("object:modified", refresh);
      canvas.on("object:scaling", refresh);
      canvas.on("object:moving", refresh);
      canvas.on("object:rotating", refresh);
      return () => {
        canvas.off("object:modified", refresh);
        canvas.off("object:scaling", refresh);
        canvas.off("object:moving", refresh);
        canvas.off("object:rotating", refresh);
      };
    }
  }, [canvas, obj, refresh]);

  const update = (key: string, value: unknown) => {
    if (!obj || !canvas) return;

    if (key === "width") {
      const currentWidth = obj.width || 1;
      obj.set("scaleX", (value as number) / currentWidth);
    } else if (key === "height") {
      const currentHeight = obj.height || 1;
      obj.set("scaleY", (value as number) / currentHeight);
    } else if (key === "opacity") {
      obj.set("opacity", (value as number) / 100);
    } else {
      obj.set(key as keyof FabricObject, value as never);
    }

    obj.setCoords();
    canvas.renderAll();
    refresh();
    // obj.set() doesn't fire object:modified, so save history explicitly
    debouncedSave(canvas, saveHistoryState);
  };

  const handleFontChange = async (fontName: string) => {
    await loadFont(fontName);
    update("fontFamily", fontName);
    canvas?.renderAll();
  };

  const handleDelete = () => {
    if (!canvas) return;
    const active = canvas.getActiveObjects();
    active.forEach((o) => canvas.remove(o));
    canvas.discardActiveObject();
    canvas.renderAll();
  };

  const handleDuplicate = async () => {
    if (!obj || !canvas) return;
    const cloned = await obj.clone();
    cloned.set({ left: (cloned.left || 0) + 20, top: (cloned.top || 0) + 20 });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.renderAll();
  };

  const handleFlip = (axis: "x" | "y") => {
    if (!obj || !canvas) return;
    if (axis === "x") obj.set("flipX", !obj.flipX);
    else obj.set("flipY", !obj.flipY);
    canvas.renderAll();
  };

  const handleLockToggle = () => {
    if (!obj || !canvas) return;
    const locked = !obj.lockMovementX;
    obj.set({
      lockMovementX: locked,
      lockMovementY: locked,
      lockRotation: locked,
      lockScalingX: locked,
      lockScalingY: locked,
      hasControls: !locked,
    });
    canvas.renderAll();
    refresh();
  };

  if (!props || !obj) {
    // Show canvas background controls + new design when nothing is selected
    return (
      <div className="w-[260px] bg-neutral-900 border-l border-neutral-800 p-4 shrink-0">
        <h4 className="text-[11px] font-medium text-neutral-400 mb-3 uppercase tracking-wider">
          Canvas Background
        </h4>
        {canvas && (
          <div className="space-y-3">
            {/* Solid color */}
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={
                  typeof canvas.backgroundColor === "string"
                    ? canvas.backgroundColor
                    : "#ffffff"
                }
                onChange={(e) => {
                  canvas.set("backgroundColor", e.target.value);
                  canvas.renderAll();
                }}
                className="w-8 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
              />
              <Input
                value={
                  typeof canvas.backgroundColor === "string"
                    ? canvas.backgroundColor
                    : "#ffffff"
                }
                onChange={(e) => {
                  canvas.set("backgroundColor", e.target.value);
                  canvas.renderAll();
                }}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200 flex-1"
              />
            </div>

            {/* Preset background colors */}
            <div>
              <label className="text-[10px] text-neutral-500 mb-1.5 block">Presets</label>
              <div className="flex flex-wrap gap-1.5">
                {["#ffffff", "#f8fafc", "#0f172a", "#1e293b", "#000000", "#dc2626", "#16a34a", "#2563eb", "#7c3aed", "#f59e0b", "#f0fdf4", "#fef3c7"].map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      canvas.set("backgroundColor", color);
                      canvas.renderAll();
                    }}
                    className="w-6 h-6 rounded border border-neutral-600 hover:scale-110 transition-transform"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>

            <Separator className="bg-neutral-700" />

            {/* New Design */}
            <div>
              <h4 className="text-[11px] font-medium text-neutral-400 mb-2 uppercase tracking-wider">
                Canvas
              </h4>
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700"
                onClick={() => {
                  if (!confirm("Clear canvas and start a new design?")) return;
                  canvas.clear();
                  canvas.set("backgroundColor", "#ffffff");
                  canvas.renderAll();
                  clearHistory();
                  saveHistoryState(canvas);
                  useEditorStore.getState().setIsDirty(false);
                  localStorage.removeItem("ghost-editor-autosave");
                  localStorage.removeItem("ghost-editor-autosave-size");
                }}
              >
                New Design
              </Button>
            </div>
          </div>
        )}
        <p className="text-neutral-500 text-[10px] mt-4 text-center">
          Select an object to edit its properties
        </p>
      </div>
    );
  }

  return (
    <div className="w-[260px] bg-neutral-900 border-l border-neutral-800 overflow-y-auto shrink-0">
      <div className="p-3 space-y-3">
        {/* Actions */}
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDuplicate}
            className="text-neutral-400 hover:text-white h-7 w-7 p-0"
            title="Duplicate"
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="text-neutral-400 hover:text-red-400 h-7 w-7 p-0"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleFlip("x")}
            className="text-neutral-400 hover:text-white h-7 w-7 p-0"
            title="Flip Horizontal"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleFlip("y")}
            className="text-neutral-400 hover:text-white h-7 w-7 p-0"
            title="Flip Vertical"
          >
            <FlipVertical2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLockToggle}
            className="text-neutral-400 hover:text-white h-7 w-7 p-0"
            title={props.lockMovementX ? "Unlock" : "Lock"}
          >
            {props.lockMovementX ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <Unlock className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>

        <Separator className="bg-neutral-700" />

        {/* Position & Size */}
        <div>
          <h4 className="text-[11px] font-medium text-neutral-400 mb-2 uppercase tracking-wider">
            Position & Size
          </h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-neutral-500">X</label>
              <Input
                type="number"
                value={props.left}
                onChange={(e) => update("left", Number(e.target.value))}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
              />
            </div>
            <div>
              <label className="text-[10px] text-neutral-500">Y</label>
              <Input
                type="number"
                value={props.top}
                onChange={(e) => update("top", Number(e.target.value))}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
              />
            </div>
          </div>
          <div className="flex items-end gap-1">
            <div className="flex-1">
              <label className="text-[10px] text-neutral-500">W</label>
              <Input
                type="number"
                value={props.width}
                onChange={(e) => {
                  const newW = Number(e.target.value);
                  if (lockAspect && props.width > 0) {
                    const ratio = props.height / props.width;
                    const newH = Math.round(newW * ratio);
                    update("width", newW);
                    update("height", newH);
                  } else {
                    update("width", newW);
                  }
                }}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
              />
            </div>
            <button
              onClick={() => setLockAspect(!lockAspect)}
              className={`mb-1.5 p-0.5 rounded ${lockAspect ? "text-indigo-400" : "text-neutral-600"} hover:text-indigo-300`}
              title={lockAspect ? "Unlock aspect ratio" : "Lock aspect ratio"}
            >
              {lockAspect ? <Link className="h-3 w-3" /> : <Unlink className="h-3 w-3" />}
            </button>
            <div className="flex-1">
              <label className="text-[10px] text-neutral-500">H</label>
              <Input
                type="number"
                value={props.height}
                onChange={(e) => {
                  const newH = Number(e.target.value);
                  if (lockAspect && props.height > 0) {
                    const ratio = props.width / props.height;
                    const newW = Math.round(newH * ratio);
                    update("height", newH);
                    update("width", newW);
                  } else {
                    update("height", newH);
                  }
                }}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-neutral-500">Rotation</label>
              <Input
                type="number"
                value={props.angle}
                onChange={(e) => update("angle", Number(e.target.value))}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
              />
            </div>
            <div>
              <label className="text-[10px] text-neutral-500">
                Opacity: {Math.round(props.opacity)}%
              </label>
              <Slider
                value={[props.opacity]}
                onValueChange={(v) => { const val = Array.isArray(v) ? v[0] : v; update("opacity", val); }}
                min={0}
                max={100}
                step={1}
                className="mt-2"
              />
            </div>
          </div>
        </div>

        <Separator className="bg-neutral-700" />

        {/* Fill & Stroke */}
        <div>
          <h4 className="text-[11px] font-medium text-neutral-400 mb-2 uppercase tracking-wider">
            Fill & Stroke
          </h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-[10px] text-neutral-500 w-10">Fill</label>
              <input
                type="color"
                value={props.fill || "#000000"}
                onChange={(e) => update("fill", e.target.value)}
                className="w-8 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
              />
              <Input
                value={props.fill || ""}
                onChange={(e) => update("fill", e.target.value)}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200 flex-1"
              />
              {/* Eyedropper */}
              {"EyeDropper" in window && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 text-neutral-400 hover:text-white"
                  title="Pick color from canvas"
                  onClick={async () => {
                    try {
                      const eyeDropper = new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper();
                      const result = await eyeDropper.open();
                      update("fill", result.sRGBHex);
                    } catch { /* user cancelled */ }
                  }}
                >
                  <Pipette className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
            {/* Document colors */}
            {canvas && (() => {
              const docColors = new Set<string>();
              canvas.getObjects().forEach((o) => {
                if (typeof o.fill === "string" && o.fill !== "transparent" && o.fill !== "") docColors.add(o.fill);
                if (typeof o.stroke === "string" && o.stroke !== "") docColors.add(o.stroke);
              });
              const colors = Array.from(docColors).slice(0, 12);
              if (colors.length === 0) return null;
              return (
                <div>
                  <label className="text-[10px] text-neutral-600 mb-1 block">Design colors</label>
                  <div className="flex flex-wrap gap-1">
                    {colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => update("fill", color)}
                        className="w-5 h-5 rounded border border-neutral-600 hover:scale-125 transition-transform"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              );
            })()}
            {/* Gradient fill (for shapes) */}
            {!isText && !isImage && (
              <div>
                <label className="text-[10px] text-neutral-600 mb-1 block">Gradient fill</label>
                <div className="flex gap-1">
                  {[
                    { label: "Solid", gradient: false },
                    { label: "Linear", gradient: "linear" },
                    { label: "Radial", gradient: "radial" },
                  ].map(({ label, gradient }) => (
                    <button
                      key={label}
                      onClick={() => {
                        if (!obj || !canvas) return;
                        if (!gradient) {
                          obj.set("fill", props.fill || "#4f46e5");
                          canvas.renderAll();
                          return;
                        }
                        import("fabric").then(({ Gradient }) => {
                          const baseColor = typeof obj.fill === "string" ? obj.fill : "#4f46e5";
                          const w = obj.width || 100;
                          const h = obj.height || 100;
                          obj.set("fill", new Gradient({
                            type: gradient as "linear" | "radial",
                            coords: gradient === "linear"
                              ? { x1: 0, y1: 0, x2: w, y2: h }
                              : { x1: w / 2, y1: h / 2, r1: 0, x2: w / 2, y2: h / 2, r2: Math.max(w, h) / 2 },
                            colorStops: [
                              { offset: 0, color: baseColor },
                              { offset: 1, color: "#000000" },
                            ],
                          }));
                          canvas.renderAll();
                        });
                      }}
                      className="flex-1 px-2 py-1 text-[10px] bg-neutral-800 text-neutral-400 rounded hover:bg-neutral-700 border border-neutral-700"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="text-[10px] text-neutral-500 w-10">
                Stroke
              </label>
              <input
                type="color"
                value={props.stroke || "#000000"}
                onChange={(e) => update("stroke", e.target.value)}
                className="w-8 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
              />
              <Input
                type="number"
                value={props.strokeWidth}
                onChange={(e) => update("strokeWidth", Number(e.target.value))}
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200 w-16"
                min={0}
                placeholder="Width"
              />
            </div>
            {props.rx !== undefined && (
              <div className="flex items-center gap-2">
                <label className="text-[10px] text-neutral-500 w-10">
                  Radius
                </label>
                <Slider
                  value={[props.rx || 0]}
                  onValueChange={(v) => {
                    const val = Array.isArray(v) ? v[0] : v;
                    update("rx", val);
                    update("ry", val);
                  }}
                  min={0}
                  max={100}
                  step={1}
                  className="flex-1"
                />
                <span className="text-[10px] text-neutral-500 w-6">
                  {props.rx || 0}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Text Properties */}
        {isText && (
          <>
            <Separator className="bg-neutral-700" />
            <div>
              <h4 className="text-[11px] font-medium text-neutral-400 mb-2 uppercase tracking-wider">
                Typography
              </h4>
              <div className="space-y-2">
                <Select
                  value={props.fontFamily || "Inter"}
                  onValueChange={(v: string | null) => v && handleFontChange(v)}
                >
                  <SelectTrigger className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {googleFonts.map((font) => (
                      <SelectItem key={font} value={font}>
                        <span style={{ fontFamily: `"${font}", sans-serif` }}>{font}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={props.fontSize || 32}
                    onChange={(e) =>
                      update("fontSize", Number(e.target.value))
                    }
                    className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200 w-16"
                    min={1}
                  />
                  <div className="flex gap-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        update(
                          "fontWeight",
                          props.fontWeight === "bold" ? "normal" : "bold"
                        )
                      }
                      className={`h-7 w-7 p-0 ${
                        props.fontWeight === "bold"
                          ? "bg-neutral-700 text-white"
                          : "text-neutral-400"
                      }`}
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        update(
                          "fontStyle",
                          props.fontStyle === "italic" ? "normal" : "italic"
                        )
                      }
                      className={`h-7 w-7 p-0 ${
                        props.fontStyle === "italic"
                          ? "bg-neutral-700 text-white"
                          : "text-neutral-400"
                      }`}
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => update("underline", !props.underline)}
                      className={`h-7 w-7 p-0 ${
                        props.underline
                          ? "bg-neutral-700 text-white"
                          : "text-neutral-400"
                      }`}
                    >
                      <Underline className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="flex gap-0.5">
                  {(
                    [
                      ["left", AlignLeft],
                      ["center", AlignCenter],
                      ["right", AlignRight],
                      ["justify", AlignJustify],
                    ] as const
                  ).map(([align, Icon]) => (
                    <Button
                      key={align}
                      variant="ghost"
                      size="sm"
                      onClick={() => update("textAlign", align)}
                      className={`h-7 w-7 p-0 ${
                        props.textAlign === align
                          ? "bg-neutral-700 text-white"
                          : "text-neutral-400"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </Button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-neutral-500">
                      Line Height
                    </label>
                    <Input
                      type="number"
                      value={props.lineHeight || 1.16}
                      onChange={(e) =>
                        update("lineHeight", Number(e.target.value))
                      }
                      step={0.1}
                      min={0.5}
                      max={3}
                      className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-500">
                      Spacing
                    </label>
                    <Input
                      type="number"
                      value={props.charSpacing || 0}
                      onChange={(e) =>
                        update("charSpacing", Number(e.target.value))
                      }
                      step={10}
                      className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Text Effects */}
        {isText && (
          <>
            <Separator className="bg-neutral-700" />
            <div>
              <h4 className="text-[11px] font-medium text-neutral-400 mb-2 uppercase tracking-wider">
                Text Effects
              </h4>
              <div className="space-y-3">
                {/* Effect presets as buttons */}
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { label: "None", action: () => {
                      if (!obj || !canvas) return;
                      obj.set({ shadow: null, stroke: "", strokeWidth: 0 });
                      if (typeof props.fill === "string" && props.fill === "transparent") update("fill", "#000000");
                      canvas.renderAll();
                      refresh();
                    }},
                    { label: "Shadow", action: () => {
                      if (!obj || !canvas) return;
                      import("fabric").then(({ Shadow }) => {
                        obj.set("shadow", new Shadow({ color: "rgba(0,0,0,0.5)", blur: 10, offsetX: 3, offsetY: 3 }));
                        canvas.renderAll();
                        refresh();
                      });
                    }},
                    { label: "Outline", action: () => {
                      if (!obj || !canvas) return;
                      obj.set({ stroke: "#000000", strokeWidth: 2 });
                      canvas.renderAll();
                      refresh();
                    }},
                    { label: "Hollow", action: () => {
                      if (!obj || !canvas) return;
                      const currentFill = typeof obj.fill === "string" ? obj.fill : "#000000";
                      obj.set({ stroke: currentFill, strokeWidth: 2, fill: "transparent" });
                      canvas.renderAll();
                      refresh();
                    }},
                    { label: "Neon", action: () => {
                      if (!obj || !canvas) return;
                      const fillColor = typeof obj.fill === "string" && obj.fill !== "transparent" ? obj.fill : "#4f46e5";
                      import("fabric").then(({ Shadow }) => {
                        obj.set("shadow", new Shadow({ color: fillColor, blur: 20, offsetX: 0, offsetY: 0 }));
                        canvas.renderAll();
                        refresh();
                      });
                    }},
                    { label: "Lift", action: () => {
                      if (!obj || !canvas) return;
                      import("fabric").then(({ Shadow }) => {
                        obj.set("shadow", new Shadow({ color: "rgba(0,0,0,0.25)", blur: 15, offsetX: 0, offsetY: 4 }));
                        canvas.renderAll();
                        refresh();
                      });
                    }},
                  ].map(({ label, action }) => (
                    <button
                      key={label}
                      onClick={action}
                      className="px-2 py-1.5 text-[10px] bg-neutral-800 text-neutral-300 rounded hover:bg-neutral-700 border border-neutral-700 transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Shadow controls */}
                <div>
                  <label className="text-[10px] text-neutral-500 mb-1 block">Shadow</label>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={props.shadowColor || "#000000"}
                        onChange={(e) => {
                          if (!obj || !canvas) return;
                          import("fabric").then(({ Shadow }) => {
                            obj.set("shadow", new Shadow({
                              color: e.target.value,
                              blur: props.shadowBlur || 10,
                              offsetX: props.shadowOffsetX ?? 3,
                              offsetY: props.shadowOffsetY ?? 3,
                            }));
                            canvas.renderAll();
                            refresh();
                          });
                        }}
                        className="w-6 h-6 rounded border border-neutral-700 bg-transparent cursor-pointer"
                      />
                      <span className="text-[10px] text-neutral-500 w-8">Blur</span>
                      <Slider
                        value={[props.shadowBlur || 0]}
                        min={0} max={40} step={1}
                        onValueChange={(v) => {
                          if (!obj || !canvas) return;
                          const val = Array.isArray(v) ? v[0] : v;
                          import("fabric").then(({ Shadow }) => {
                            obj.set("shadow", new Shadow({
                              color: props.shadowColor || "rgba(0,0,0,0.5)",
                              blur: val as number,
                              offsetX: props.shadowOffsetX ?? 3,
                              offsetY: props.shadowOffsetY ?? 3,
                            }));
                            canvas.renderAll();
                            refresh();
                          });
                        }}
                        className="flex-1"
                      />
                      <Button variant="ghost" size="sm" className="h-6 text-[9px] text-neutral-500 px-1.5"
                        onClick={() => { if (obj && canvas) { obj.set("shadow", null); canvas.renderAll(); refresh(); } }}>
                        X
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-neutral-500 w-14">Offset X</span>
                      <Slider
                        value={[props.shadowOffsetX ?? 0]}
                        min={-20} max={20} step={1}
                        onValueChange={(v) => {
                          if (!obj || !canvas) return;
                          const val = Array.isArray(v) ? v[0] : v;
                          import("fabric").then(({ Shadow }) => {
                            obj.set("shadow", new Shadow({
                              color: props.shadowColor || "rgba(0,0,0,0.5)",
                              blur: props.shadowBlur || 10,
                              offsetX: val as number,
                              offsetY: props.shadowOffsetY ?? 3,
                            }));
                            canvas.renderAll();
                            refresh();
                          });
                        }}
                        className="flex-1"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-neutral-500 w-14">Offset Y</span>
                      <Slider
                        value={[props.shadowOffsetY ?? 0]}
                        min={-20} max={20} step={1}
                        onValueChange={(v) => {
                          if (!obj || !canvas) return;
                          const val = Array.isArray(v) ? v[0] : v;
                          import("fabric").then(({ Shadow }) => {
                            obj.set("shadow", new Shadow({
                              color: props.shadowColor || "rgba(0,0,0,0.5)",
                              blur: props.shadowBlur || 10,
                              offsetX: props.shadowOffsetX ?? 3,
                              offsetY: val as number,
                            }));
                            canvas.renderAll();
                            refresh();
                          });
                        }}
                        className="flex-1"
                      />
                    </div>
                  </div>
                </div>

                {/* Outline controls */}
                <div>
                  <label className="text-[10px] text-neutral-500 mb-1 block">Outline / Stroke</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={props.stroke || "#000000"}
                      onChange={(e) => {
                        update("stroke", e.target.value);
                        if (!props.strokeWidth) update("strokeWidth", 1);
                      }}
                      className="w-6 h-6 rounded border border-neutral-700 bg-transparent cursor-pointer"
                    />
                    <span className="text-[10px] text-neutral-500 w-10">Width</span>
                    <Slider
                      value={[props.strokeWidth || 0]}
                      min={0} max={20} step={0.5}
                      onValueChange={(v) => {
                        const val = Array.isArray(v) ? v[0] : v;
                        update("strokeWidth", val);
                      }}
                      className="flex-1"
                    />
                    <span className="text-[10px] text-neutral-500 w-4">{props.strokeWidth || 0}</span>
                  </div>
                </div>

                {/* Uppercase toggle */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (!obj || !canvas) return;
                      const textObj = obj as unknown as { text: string; set: (key: string, val: unknown) => void };
                      const isUpper = textObj.text === textObj.text.toUpperCase();
                      textObj.set("text", isUpper ? textObj.text.toLowerCase() : textObj.text.toUpperCase());
                      canvas.renderAll();
                    }}
                    className="h-7 px-2 text-[10px] text-neutral-400 hover:text-white border border-neutral-700"
                  >
                    AA
                  </Button>
                  <span className="text-[10px] text-neutral-500">Toggle uppercase</span>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Background Removal (for image objects) */}
        {isImage && (
          <>
            <Separator className="bg-neutral-700" />
            <div>
              <h4 className="text-[11px] font-medium text-neutral-400 mb-2 uppercase tracking-wider">
                AI Tools
              </h4>
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700 disabled:opacity-50"
                disabled={removingBg}
                onClick={async () => {
                  if (!obj || !canvas) return;
                  setRemovingBg(true);
                  setBgError(null);
                  try {
                    const { removeBackground } = await import("@imgly/background-removal");
                    const img = obj as unknown as {
                      _element: HTMLImageElement | HTMLCanvasElement;
                      _originalElement: HTMLImageElement;
                      setSrc: (src: string, callback?: () => void) => Promise<void>;
                      width: number;
                      height: number;
                    };
                    // Get the image source
                    const el = img._originalElement || img._element;
                    // Create a canvas to extract image data
                    const tempCanvas = document.createElement("canvas");
                    tempCanvas.width = el.naturalWidth || el.width;
                    tempCanvas.height = el.naturalHeight || el.height;
                    const ctx = tempCanvas.getContext("2d")!;
                    ctx.drawImage(el, 0, 0);
                    const blob = await new Promise<Blob>((resolve) =>
                      tempCanvas.toBlob((b) => resolve(b!), "image/png")
                    );
                    // Run background removal
                    const result = await removeBackground(blob);
                    const resultUrl = URL.createObjectURL(result);
                    // Replace image source
                    await img.setSrc(resultUrl);
                    canvas.renderAll();
                  } catch (err) {
                    console.error("Background removal failed:", err);
                    setBgError(err instanceof Error ? err.message : "Background removal failed. Try a smaller image.");
                  } finally {
                    setRemovingBg(false);
                  }
                }}
              >
                {removingBg ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Removing Background...
                  </>
                ) : (
                  <>
                    <Eraser className="h-3.5 w-3.5 mr-1.5" />
                    Remove Background
                  </>
                )}
              </Button>
              <p className="text-[9px] text-neutral-600 mt-1">
                Runs locally in your browser — no upload needed
              </p>
              {bgError && (
                <p className="text-[10px] text-red-400 mt-1.5 bg-red-950/30 border border-red-900/50 rounded px-2 py-1">
                  {bgError}
                </p>
              )}
            </div>
          </>
        )}

        {/* Image Filters (for image objects) */}
        {isImage && (
          <>
            <Separator className="bg-neutral-700" />
            <div>
              <h4 className="text-[11px] font-medium text-neutral-400 mb-2 uppercase tracking-wider">
                Image Filters
              </h4>
              <div className="space-y-2">
                {[
                  { label: "Brightness", key: "brightness", min: -1, max: 1, propKey: "filterBrightness" as const },
                  { label: "Contrast", key: "contrast", min: -1, max: 1, propKey: "filterContrast" as const },
                  { label: "Saturation", key: "saturation", min: -1, max: 1, propKey: "filterSaturation" as const },
                  { label: "Blur", key: "blur", min: 0, max: 1, propKey: "filterBlur" as const },
                ].map(({ label, key, min, max, propKey }) => (
                  <div key={key} className="flex items-center gap-2">
                    <label className="text-[10px] text-neutral-500 w-16 shrink-0">
                      {label}
                    </label>
                    <Slider
                      value={[props[propKey] || 0]}
                      min={min}
                      max={max}
                      step={0.05}
                      onValueChange={(v) => {
                        if (!obj || !canvas) return;
                        const val = Array.isArray(v) ? v[0] : v;
                        import("fabric").then(({ filters }) => {
                          const img = obj as unknown as {
                            filters: unknown[];
                            applyFilters: () => void;
                          };
                          // Remove existing filter of this type and add new
                          const FilterClass =
                            key === "brightness"
                              ? filters.Brightness
                              : key === "contrast"
                                ? filters.Contrast
                                : key === "saturation"
                                  ? filters.Saturation
                                  : filters.Blur;
                          const propName =
                            key === "brightness"
                              ? "brightness"
                              : key === "contrast"
                                ? "contrast"
                                : key === "saturation"
                                  ? "saturation"
                                  : "blur";
                          img.filters = (img.filters || []).filter(
                            (f: unknown) =>
                              !(f instanceof FilterClass)
                          );
                          if (val !== 0) {
                            img.filters.push(
                              new FilterClass({
                                [propName]: val as number,
                              })
                            );
                          }
                          img.applyFilters();
                          canvas.renderAll();
                          refresh();
                        });
                      }}
                      className="flex-1"
                    />
                  </div>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full h-7 text-[10px] text-neutral-400 hover:text-white"
                  onClick={() => {
                    if (!obj || !canvas) return;
                    const img = obj as unknown as {
                      filters: unknown[];
                      applyFilters: () => void;
                    };
                    img.filters = [];
                    img.applyFilters();
                    canvas.renderAll();
                    refresh();
                  }}
                >
                  Reset Filters
                </Button>
                <div className="grid grid-cols-3 gap-1 mt-2">
                  {["Grayscale", "Sepia", "Invert"].map((filterName) => (
                    <button
                      key={filterName}
                      onClick={() => {
                        if (!obj || !canvas) return;
                        import("fabric").then(({ filters }) => {
                          const img = obj as unknown as {
                            filters: unknown[];
                            applyFilters: () => void;
                          };
                          const FilterClass =
                            filterName === "Grayscale"
                              ? filters.Grayscale
                              : filterName === "Sepia"
                                ? filters.Sepia
                                : filters.Invert;
                          const already = img.filters.some(
                            (f: unknown) => f instanceof FilterClass
                          );
                          if (already) {
                            img.filters = img.filters.filter(
                              (f: unknown) =>
                                !(f instanceof FilterClass)
                            );
                          } else {
                            img.filters.push(new FilterClass());
                          }
                          img.applyFilters();
                          canvas.renderAll();
                          refresh();
                        });
                      }}
                      className="px-2 py-1.5 text-[10px] bg-neutral-800 text-neutral-400 rounded hover:bg-neutral-700 border border-neutral-700"
                    >
                      {filterName}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
