"use client";

import { useEditorStore } from "@/stores/editor-store";
import { Button } from "@/components/ui/button";
import {
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  GripHorizontal,
  GripVertical,
} from "lucide-react";

export function AlignmentTools() {
  const { canvas, selectedObjects } = useEditorStore();

  if (selectedObjects.length === 0 || !canvas) return null;

  const align = (
    position:
      | "left"
      | "centerH"
      | "right"
      | "top"
      | "centerV"
      | "bottom"
  ) => {
    const objects = canvas.getActiveObjects();
    if (objects.length === 0) return;

    if (objects.length === 1) {
      // Align to canvas
      const obj = objects[0];
      const cw = canvas.width!;
      const ch = canvas.height!;
      const ow = obj.getScaledWidth();
      const oh = obj.getScaledHeight();

      switch (position) {
        case "left":
          obj.set("left", 0);
          break;
        case "centerH":
          obj.set("left", cw / 2 - ow / 2);
          break;
        case "right":
          obj.set("left", cw - ow);
          break;
        case "top":
          obj.set("top", 0);
          break;
        case "centerV":
          obj.set("top", ch / 2 - oh / 2);
          break;
        case "bottom":
          obj.set("top", ch - oh);
          break;
      }
      obj.setCoords();
    } else {
      // Align to group bounding box
      const lefts = objects.map((o) => o.left || 0);
      const tops = objects.map((o) => o.top || 0);
      const rights = objects.map((o) => (o.left || 0) + o.getScaledWidth());
      const bottoms = objects.map((o) => (o.top || 0) + o.getScaledHeight());

      const minLeft = Math.min(...lefts);
      const maxRight = Math.max(...rights);
      const minTop = Math.min(...tops);
      const maxBottom = Math.max(...bottoms);

      objects.forEach((obj) => {
        const ow = obj.getScaledWidth();
        const oh = obj.getScaledHeight();

        switch (position) {
          case "left":
            obj.set("left", minLeft);
            break;
          case "centerH":
            obj.set("left", (minLeft + maxRight) / 2 - ow / 2);
            break;
          case "right":
            obj.set("left", maxRight - ow);
            break;
          case "top":
            obj.set("top", minTop);
            break;
          case "centerV":
            obj.set("top", (minTop + maxBottom) / 2 - oh / 2);
            break;
          case "bottom":
            obj.set("top", maxBottom - oh);
            break;
        }
        obj.setCoords();
      });
    }

    canvas.renderAll();
  };

  const distribute = (axis: "horizontal" | "vertical") => {
    const objects = canvas.getActiveObjects();
    if (objects.length < 3) return; // Need 3+ objects to distribute

    if (axis === "horizontal") {
      // Sort by left position
      const sorted = [...objects].sort((a, b) => (a.left || 0) - (b.left || 0));
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalSpan = (last.left || 0) + last.getScaledWidth() - (first.left || 0);
      const totalObjWidth = sorted.reduce((sum, o) => sum + o.getScaledWidth(), 0);
      const gap = (totalSpan - totalObjWidth) / (sorted.length - 1);

      let currentLeft = first.left || 0;
      sorted.forEach((obj) => {
        obj.set("left", currentLeft);
        obj.setCoords();
        currentLeft += obj.getScaledWidth() + gap;
      });
    } else {
      // Sort by top position
      const sorted = [...objects].sort((a, b) => (a.top || 0) - (b.top || 0));
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalSpan = (last.top || 0) + last.getScaledHeight() - (first.top || 0);
      const totalObjHeight = sorted.reduce((sum, o) => sum + o.getScaledHeight(), 0);
      const gap = (totalSpan - totalObjHeight) / (sorted.length - 1);

      let currentTop = first.top || 0;
      sorted.forEach((obj) => {
        obj.set("top", currentTop);
        obj.setCoords();
        currentTop += obj.getScaledHeight() + gap;
      });
    }

    canvas.renderAll();
  };

  const alignTools = [
    { position: "left" as const, icon: AlignStartVertical, label: "Align Left" },
    { position: "centerH" as const, icon: AlignCenterVertical, label: "Center Horizontally" },
    { position: "right" as const, icon: AlignEndVertical, label: "Align Right" },
    { position: "top" as const, icon: AlignStartHorizontal, label: "Align Top" },
    { position: "centerV" as const, icon: AlignCenterHorizontal, label: "Center Vertically" },
    { position: "bottom" as const, icon: AlignEndHorizontal, label: "Align Bottom" },
  ];

  const showDistribute = selectedObjects.length >= 3;

  return (
    <div className="flex gap-0.5 px-2">
      {alignTools.map(({ position, icon: Icon, label }) => (
        <Button
          key={position}
          variant="ghost"
          size="sm"
          onClick={() => align(position)}
          className="text-neutral-400 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
          title={label}
        >
          <Icon className="h-4 w-4" />
        </Button>
      ))}
      {showDistribute && (
        <>
          <div className="w-px h-5 bg-neutral-700 mx-0.5 self-center" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => distribute("horizontal")}
            className="text-neutral-400 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
            title="Distribute Horizontally"
          >
            <GripHorizontal className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => distribute("vertical")}
            className="text-neutral-400 hover:text-white hover:bg-neutral-700 h-8 w-8 p-0"
            title="Distribute Vertically"
          >
            <GripVertical className="h-4 w-4" />
          </Button>
        </>
      )}
    </div>
  );
}
