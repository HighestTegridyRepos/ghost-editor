import type { Canvas as FabricCanvas } from "fabric";

export function resizeCanvas(
  canvas: FabricCanvas,
  newWidth: number,
  newHeight: number,
  scaleContent: boolean = true
) {
  const oldWidth = canvas.width!;
  const oldHeight = canvas.height!;

  if (scaleContent && oldWidth > 0 && oldHeight > 0) {
    const scaleX = newWidth / oldWidth;
    const scaleY = newHeight / oldHeight;
    const scale = Math.min(scaleX, scaleY);

    canvas.getObjects().forEach((obj) => {
      obj.set({
        left: (obj.left || 0) * scaleX,
        top: (obj.top || 0) * scaleY,
        scaleX: (obj.scaleX || 1) * scale,
        scaleY: (obj.scaleY || 1) * scale,
      });
      obj.setCoords();
    });
  }

  canvas.setDimensions({ width: newWidth, height: newHeight });
  canvas.renderAll();
}
