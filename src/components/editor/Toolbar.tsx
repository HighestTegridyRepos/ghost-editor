"use client";

import { useState } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import { exportCanvas } from "@/lib/canvas/export";
import { resizeCanvas } from "@/lib/canvas/resize";
import { canvasToTemplate, saveTemplate } from "@/lib/canvas/templates";
import { canvasPresets } from "@/data/presets";
import type { ExportFormat } from "@/types/editor";
import { AlignmentTools } from "./AlignmentTools";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize,
  Download,
  Monitor,
  Save,
} from "lucide-react";

export function Toolbar() {
  const { canvas, zoom, setZoom, canvasSize, setCanvasSize, showExportDialog, setShowExportDialog } =
    useEditorStore();
  const { undo, redo, canUndo, canRedo } = useHistoryStore();

  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportQuality, setExportQuality] = useState(92);
  const [exportMultiplier, setExportMultiplier] = useState(1);
  const [exportTransparent, setExportTransparent] = useState(false);
  const [customWidth, setCustomWidth] = useState(canvasSize.width);
  const [customHeight, setCustomHeight] = useState(canvasSize.height);
  const [showResize, setShowResize] = useState(false);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateCategory, setTemplateCategory] = useState("instagram");

  const handleUndo = () => {
    if (canvas && canUndo) undo(canvas);
  };
  const handleRedo = () => {
    if (canvas && canRedo) redo(canvas);
  };

  const handleZoomIn = () => {
    if (!canvas) return;
    const newZoom = Math.min(zoom + 0.1, 4);
    setZoom(newZoom);
    canvas.setZoom(newZoom);
    canvas.renderAll();
  };

  const handleZoomOut = () => {
    if (!canvas) return;
    const newZoom = Math.max(zoom - 0.1, 0.1);
    setZoom(newZoom);
    canvas.setZoom(newZoom);
    canvas.renderAll();
  };

  const handleFitToScreen = () => {
    if (!canvas) return;
    // Calculate zoom to fit canvas within the viewport with padding
    const container = canvas.getSelectionElement()?.parentElement?.parentElement;
    const viewW = container?.clientWidth ?? window.innerWidth - 400;
    const viewH = container?.clientHeight ?? window.innerHeight - 60;
    const padding = 80;
    const fitZoom = Math.min(
      (viewW - padding) / canvasSize.width,
      (viewH - padding) / canvasSize.height,
      4 // max zoom
    );
    const z = Math.max(0.1, Math.min(fitZoom, 4));
    setZoom(z);
    canvas.setZoom(z);
    // Center the canvas in the viewport
    const vpW = canvasSize.width * z;
    const vpH = canvasSize.height * z;
    const offsetX = (viewW - vpW) / 2;
    const offsetY = (viewH - vpH) / 2;
    canvas.setViewportTransform([z, 0, 0, z, offsetX, offsetY]);
    canvas.renderAll();
  };

  const handleExport = () => {
    if (!canvas) return;
    exportCanvas(canvas, exportFormat, exportQuality / 100, exportMultiplier, exportTransparent);
    setShowExportDialog(false);
  };

  const handlePresetSelect = (value: string) => {
    if (value === "custom") {
      setShowResize(true);
      return;
    }
    const preset = canvasPresets.find((p) => p.name === value);
    if (preset && canvas) {
      resizeCanvas(canvas, preset.width, preset.height, true);
      setCanvasSize({ width: preset.width, height: preset.height });
      setCustomWidth(preset.width);
      setCustomHeight(preset.height);
    }
  };

  const handleCustomResize = () => {
    if (canvas) {
      resizeCanvas(canvas, customWidth, customHeight, true);
    }
    setCanvasSize({ width: customWidth, height: customHeight });
    setShowResize(false);
  };

  return (
    <div className="h-12 bg-neutral-900 border-b border-neutral-700 flex items-center px-3 gap-1 shrink-0">
      {/* Undo/Redo */}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleUndo}
        disabled={!canUndo}
        className="text-neutral-300 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleRedo}
        disabled={!canRedo}
        className="text-neutral-300 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
        title="Redo (Ctrl+Shift+Z)"
      >
        <Redo2 className="h-4 w-4" />
      </Button>

      <div className="w-px h-6 bg-neutral-700 mx-1" />

      {/* Canvas Size Preset */}
      <div className="flex items-center gap-1">
        <Monitor className="h-3.5 w-3.5 text-neutral-400" />
        <Select onValueChange={(v: string | null) => v && handlePresetSelect(v)}>
          <SelectTrigger className="h-8 w-[180px] bg-neutral-800 border-neutral-600 text-neutral-300 text-xs">
            <SelectValue
              placeholder={`${canvasSize.width} × ${canvasSize.height}`}
            />
          </SelectTrigger>
          <SelectContent>
            {canvasPresets.map((preset) => (
              <SelectItem key={preset.name} value={preset.name}>
                {preset.name} ({preset.width}×{preset.height})
              </SelectItem>
            ))}
            <SelectItem value="custom">Custom Size...</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Custom Size Dialog */}
      <Dialog open={showResize} onOpenChange={setShowResize}>
        <DialogContent className="sm:max-w-[300px]">
          <DialogHeader>
            <DialogTitle>Custom Canvas Size</DialogTitle>
          </DialogHeader>
          <div className="flex gap-2 items-center">
            <div>
              <label className="text-xs text-muted-foreground">Width</label>
              <Input
                type="number"
                value={customWidth}
                onChange={(e) => setCustomWidth(Number(e.target.value))}
                min={100}
                max={4096}
              />
            </div>
            <span className="mt-5">×</span>
            <div>
              <label className="text-xs text-muted-foreground">Height</label>
              <Input
                type="number"
                value={customHeight}
                onChange={(e) => setCustomHeight(Number(e.target.value))}
                min={100}
                max={4096}
              />
            </div>
          </div>
          <Button onClick={handleCustomResize} className="w-full">
            Apply
          </Button>
        </DialogContent>
      </Dialog>

      <div className="w-px h-6 bg-neutral-700 mx-1" />

      {/* Alignment Tools */}
      <AlignmentTools />

      <div className="flex-1" />

      {/* Zoom Controls */}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleZoomOut}
        className="text-neutral-300 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
      >
        <ZoomOut className="h-4 w-4" />
      </Button>
      <Select key={`zoom-${Math.round(zoom * 100)}`} onValueChange={(v: string | null) => {
        if (!v || !canvas) return;
        const z = Number(v) / 100;
        setZoom(z);
        canvas.setZoom(z);
        if (z === 1) canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
        canvas.renderAll();
      }}>
        <SelectTrigger className="h-8 w-16 bg-transparent border-none text-neutral-400 text-xs tabular-nums p-0 justify-center">
          <SelectValue placeholder={`${Math.round(zoom * 100)}%`} />
        </SelectTrigger>
        <SelectContent>
          {[25, 50, 75, 100, 125, 150, 200, 300, 400].map((pct) => (
            <SelectItem key={pct} value={String(pct)}>{pct}%</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleZoomIn}
        className="text-neutral-300 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
      >
        <ZoomIn className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleFitToScreen}
        className="text-neutral-300 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
        title="Fit to screen"
      >
        <Maximize className="h-4 w-4" />
      </Button>

      <div className="w-px h-6 bg-neutral-700 mx-1" />

      {/* Export */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="text-neutral-300 hover:text-white hover:bg-neutral-700 h-8 gap-1.5 px-2 text-xs"
            />
          }
        >
          <Download className="h-4 w-4" />
          Export
        </DialogTrigger>
        <DialogContent className="sm:max-w-[300px]">
          <DialogHeader>
            <DialogTitle>Export Design</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground">Format</label>
              <Select
                value={exportFormat}
                onValueChange={(v: string | null) => v && setExportFormat(v as ExportFormat)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="png">PNG</SelectItem>
                  <SelectItem value="jpg">JPG</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {exportFormat === "png" && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exportTransparent}
                  onChange={(e) => setExportTransparent(e.target.checked)}
                  className="rounded border-neutral-600"
                />
                <span className="text-xs text-muted-foreground">Transparent background</span>
              </label>
            )}
            {exportFormat === "jpg" && (
              <div>
                <label className="text-xs text-muted-foreground">
                  Quality: {exportQuality}%
                </label>
                <Slider
                  value={[exportQuality]}
                  onValueChange={(v) => {
                    const val = Array.isArray(v) ? v[0] : v;
                    setExportQuality(val as number);
                  }}
                  min={10}
                  max={100}
                  step={1}
                />
              </div>
            )}
            <div>
              <label className="text-xs text-muted-foreground">
                Resolution
              </label>
              <Select
                value={String(exportMultiplier)}
                onValueChange={(v: string | null) => v && setExportMultiplier(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1x</SelectItem>
                  <SelectItem value="2">2x</SelectItem>
                  <SelectItem value="3">3x</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleExport} className="w-full">
              Download
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Save as Template */}
      <Dialog open={showSaveTemplate} onOpenChange={setShowSaveTemplate}>
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="text-neutral-300 hover:text-white hover:bg-neutral-700 h-8 gap-1.5 px-2 text-xs"
            />
          }
        >
          <Save className="h-4 w-4" />
          Save
        </DialogTrigger>
        <DialogContent className="sm:max-w-[300px]">
          <DialogHeader>
            <DialogTitle>Save as Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground">Name</label>
              <Input
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="My Template"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Category</label>
              <Select
                value={templateCategory}
                onValueChange={(v: string | null) =>
                  v && setTemplateCategory(v)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="twitter">Twitter/X</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="youtube">YouTube</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => {
                if (!canvas || !templateName.trim()) return;
                const template = canvasToTemplate(
                  canvas,
                  templateName.trim(),
                  templateCategory
                );
                saveTemplate(template);
                setShowSaveTemplate(false);
                setTemplateName("");
              }}
              className="w-full"
              disabled={!templateName.trim()}
            >
              Save Template
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
