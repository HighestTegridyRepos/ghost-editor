import { Canvas as FabricCanvas, Line as FabricLine, type FabricObject } from "fabric";

const SNAP_THRESHOLD = 5; // pixels
const GUIDE_COLOR = "#4f46e5";
const GUIDE_STROKE_WIDTH = 1;

let guideLines: FabricLine[] = [];

function clearGuides(canvas: FabricCanvas) {
  guideLines.forEach((line) => canvas.remove(line));
  guideLines = [];
}

function addGuideLine(canvas: FabricCanvas, coords: [number, number, number, number]) {
  const line = new FabricLine(coords, {
    stroke: GUIDE_COLOR,
    strokeWidth: GUIDE_STROKE_WIDTH,
    strokeDashArray: [4, 4],
    selectable: false,
    evented: false,
    excludeFromExport: true,
  });
  // Mark as guide so we can identify it
  (line as unknown as { _isGuide: boolean })._isGuide = true;
  canvas.add(line);
  guideLines.push(line);
}

export function setupSnapGuides(canvas: FabricCanvas) {
  canvas.on("object:moving", (e) => {
    const obj = e.target;
    if (!obj) return;

    clearGuides(canvas);

    const canvasW = canvas.width!;
    const canvasH = canvas.height!;

    const objLeft = obj.left || 0;
    const objTop = obj.top || 0;
    const objW = obj.getScaledWidth();
    const objH = obj.getScaledHeight();

    const objCenterX = objLeft + objW / 2;
    const objCenterY = objTop + objH / 2;
    const objRight = objLeft + objW;
    const objBottom = objTop + objH;

    const canvasCenterX = canvasW / 2;
    const canvasCenterY = canvasH / 2;

    let snappedX = false;
    let snappedY = false;

    // Snap to canvas center X (object center)
    if (Math.abs(objCenterX - canvasCenterX) < SNAP_THRESHOLD) {
      obj.set("left", canvasCenterX - objW / 2);
      addGuideLine(canvas, [canvasCenterX, 0, canvasCenterX, canvasH]);
      snappedX = true;
    }

    // Snap to canvas center Y (object center)
    if (Math.abs(objCenterY - canvasCenterY) < SNAP_THRESHOLD) {
      obj.set("top", canvasCenterY - objH / 2);
      addGuideLine(canvas, [0, canvasCenterY, canvasW, canvasCenterY]);
      snappedY = true;
    }

    // Snap to canvas left edge
    if (!snappedX && Math.abs(objLeft) < SNAP_THRESHOLD) {
      obj.set("left", 0);
      addGuideLine(canvas, [0, 0, 0, canvasH]);
      snappedX = true;
    }

    // Snap to canvas right edge
    if (!snappedX && Math.abs(objRight - canvasW) < SNAP_THRESHOLD) {
      obj.set("left", canvasW - objW);
      addGuideLine(canvas, [canvasW, 0, canvasW, canvasH]);
      snappedX = true;
    }

    // Snap to canvas top edge
    if (!snappedY && Math.abs(objTop) < SNAP_THRESHOLD) {
      obj.set("top", 0);
      addGuideLine(canvas, [0, 0, canvasW, 0]);
      snappedY = true;
    }

    // Snap to canvas bottom edge
    if (!snappedY && Math.abs(objBottom - canvasH) < SNAP_THRESHOLD) {
      obj.set("top", canvasH - objH);
      addGuideLine(canvas, [0, canvasH, canvasW, canvasH]);
      snappedY = true;
    }

    // Snap to other objects
    if (!snappedX || !snappedY) {
      const objects = canvas.getObjects().filter(
        (o) => o !== obj && !(o as FabricObject & { _isGuide?: boolean })._isGuide
      );

      for (const other of objects) {
        const otherLeft = other.left || 0;
        const otherTop = other.top || 0;
        const otherW = other.getScaledWidth();
        const otherH = other.getScaledHeight();
        const otherCenterX = otherLeft + otherW / 2;
        const otherCenterY = otherTop + otherH / 2;
        const otherRight = otherLeft + otherW;
        const otherBottom = otherTop + otherH;

        if (!snappedX) {
          // Object center to other center X
          if (Math.abs(objCenterX - otherCenterX) < SNAP_THRESHOLD) {
            obj.set("left", otherCenterX - objW / 2);
            addGuideLine(canvas, [otherCenterX, 0, otherCenterX, canvasH]);
            snappedX = true;
          }
          // Object left to other left
          else if (Math.abs(objLeft - otherLeft) < SNAP_THRESHOLD) {
            obj.set("left", otherLeft);
            addGuideLine(canvas, [otherLeft, 0, otherLeft, canvasH]);
            snappedX = true;
          }
          // Object right to other right
          else if (Math.abs(objRight - otherRight) < SNAP_THRESHOLD) {
            obj.set("left", otherRight - objW);
            addGuideLine(canvas, [otherRight, 0, otherRight, canvasH]);
            snappedX = true;
          }
          // Object right to other left (edge-to-edge)
          else if (Math.abs(objRight - otherLeft) < SNAP_THRESHOLD) {
            obj.set("left", otherLeft - objW);
            addGuideLine(canvas, [otherLeft, 0, otherLeft, canvasH]);
            snappedX = true;
          }
          // Object left to other right (edge-to-edge)
          else if (Math.abs(objLeft - otherRight) < SNAP_THRESHOLD) {
            obj.set("left", otherRight);
            addGuideLine(canvas, [otherRight, 0, otherRight, canvasH]);
            snappedX = true;
          }
        }

        if (!snappedY) {
          // Object center to other center Y
          if (Math.abs(objCenterY - otherCenterY) < SNAP_THRESHOLD) {
            obj.set("top", otherCenterY - objH / 2);
            addGuideLine(canvas, [0, otherCenterY, canvasW, otherCenterY]);
            snappedY = true;
          }
          // Object top to other top
          else if (Math.abs(objTop - otherTop) < SNAP_THRESHOLD) {
            obj.set("top", otherTop);
            addGuideLine(canvas, [0, otherTop, canvasW, otherTop]);
            snappedY = true;
          }
          // Object bottom to other bottom
          else if (Math.abs(objBottom - otherBottom) < SNAP_THRESHOLD) {
            obj.set("top", otherBottom - objH);
            addGuideLine(canvas, [0, otherBottom, canvasW, otherBottom]);
            snappedY = true;
          }
          // Object bottom to other top (edge-to-edge)
          else if (Math.abs(objBottom - otherTop) < SNAP_THRESHOLD) {
            obj.set("top", otherTop - objH);
            addGuideLine(canvas, [0, otherTop, canvasW, otherTop]);
            snappedY = true;
          }
          // Object top to other bottom (edge-to-edge)
          else if (Math.abs(objTop - otherBottom) < SNAP_THRESHOLD) {
            obj.set("top", otherBottom);
            addGuideLine(canvas, [0, otherBottom, canvasW, otherBottom]);
            snappedY = true;
          }
        }

        if (snappedX && snappedY) break;
      }
    }
  });

  // Clear guides when done moving
  canvas.on("object:modified", () => clearGuides(canvas));
  canvas.on("selection:cleared", () => clearGuides(canvas));
  canvas.on("mouse:up", () => clearGuides(canvas));
}
