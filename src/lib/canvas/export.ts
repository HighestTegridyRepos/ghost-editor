import type { Canvas as FabricCanvas } from "fabric";
import { jsPDF } from "jspdf";
import type { ExportFormat } from "@/types/editor";

export function exportCanvas(
  canvas: FabricCanvas,
  format: ExportFormat,
  quality: number = 0.92,
  multiplier: number = 1,
  transparentBg: boolean = false
) {
  // Deselect everything before export
  canvas.discardActiveObject();
  canvas.renderAll();

  // Save and optionally remove background for transparent export
  const originalBg = canvas.backgroundColor;
  if (transparentBg && format === "png") {
    canvas.backgroundColor = undefined as unknown as string;
    canvas.renderAll();
  }

  const fileName = `design-${Date.now()}`;

  switch (format) {
    case "png": {
      const dataUrl = canvas.toDataURL({
        format: "png",
        multiplier,
      });
      const link = document.createElement("a");
      link.download = `${fileName}.png`;
      link.href = dataUrl;
      link.click();
      break;
    }
    case "jpg": {
      const dataUrl = canvas.toDataURL({
        format: "jpeg",
        quality,
        multiplier,
      });
      const link = document.createElement("a");
      link.download = `${fileName}.jpg`;
      link.href = dataUrl;
      link.click();
      break;
    }
    case "pdf": {
      const w = canvas.width! * multiplier;
      const h = canvas.height! * multiplier;
      const orientation = w > h ? "landscape" : "portrait";
      const pdf = new jsPDF({
        orientation,
        unit: "px",
        format: [w, h],
      });
      const dataUrl = canvas.toDataURL({
        format: "png",
        multiplier,
      });
      pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
      pdf.save(`${fileName}.pdf`);
      break;
    }
  }

  // Restore background
  if (transparentBg && format === "png") {
    canvas.backgroundColor = originalBg as string;
    canvas.renderAll();
  }
}
