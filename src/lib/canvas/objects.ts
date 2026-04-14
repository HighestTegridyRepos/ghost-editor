import {
  Canvas as FabricCanvas,
  Textbox,
  Rect,
  Circle,
  Triangle,
  Line,
  Polygon,
  FabricImage,
  type FabricObject,
} from "fabric";
import type { ShapeType } from "@/types/editor";

let layerCounter = 0;

function getNextLayerName(type: string): string {
  layerCounter++;
  return `${type} ${layerCounter}`;
}

export function resetLayerCounter() {
  layerCounter = 0;
}

function applyLayerName(obj: FabricObject, name: string) {
  (obj as FabricObject & { layerName: string }).layerName = name;
}

export function addTextbox(canvas: FabricCanvas, options?: Partial<{ text: string; left: number; top: number; fontSize: number; fontFamily: string; fill: string }>) {
  const textbox = new Textbox(options?.text || "Add your text", {
    left: options?.left ?? canvas.width! / 2 - 150,
    top: options?.top ?? canvas.height! / 2 - 30,
    width: 300,
    fontSize: options?.fontSize ?? 32,
    fontFamily: options?.fontFamily ?? "Inter",
    fill: options?.fill ?? "#000000",
    editable: true,
  });
  const name = getNextLayerName("Text");
  applyLayerName(textbox, name);
  canvas.add(textbox);
  canvas.setActiveObject(textbox);
  canvas.renderAll();
  return textbox;
}

export function addShape(canvas: FabricCanvas, type: ShapeType, options?: { fill?: string; stroke?: string; strokeWidth?: number }) {
  const cx = canvas.width! / 2;
  const cy = canvas.height! / 2;
  const fill = options?.fill ?? "#4f46e5";
  const stroke = options?.stroke ?? "";
  const strokeWidth = options?.strokeWidth ?? 0;

  let obj: FabricObject;

  switch (type) {
    case "rectangle":
      obj = new Rect({
        left: cx - 75,
        top: cy - 50,
        width: 150,
        height: 100,
        fill,
        stroke,
        strokeWidth,
        rx: 0,
        ry: 0,
      });
      applyLayerName(obj, getNextLayerName("Rectangle"));
      break;
    case "circle":
      obj = new Circle({
        left: cx - 50,
        top: cy - 50,
        radius: 50,
        fill,
        stroke,
        strokeWidth,
      });
      applyLayerName(obj, getNextLayerName("Circle"));
      break;
    case "triangle":
      obj = new Triangle({
        left: cx - 50,
        top: cy - 50,
        width: 100,
        height: 100,
        fill,
        stroke,
        strokeWidth,
      });
      applyLayerName(obj, getNextLayerName("Triangle"));
      break;
    case "line":
      obj = new Line([cx - 75, cy, cx + 75, cy], {
        stroke: fill,
        strokeWidth: strokeWidth || 3,
      });
      applyLayerName(obj, getNextLayerName("Line"));
      break;
    case "star": {
      const points = createStarPoints(5, 50, 25);
      obj = new Polygon(points, {
        left: cx - 50,
        top: cy - 50,
        fill,
        stroke,
        strokeWidth,
      });
      applyLayerName(obj, getNextLayerName("Star"));
      break;
    }
  }

  canvas.add(obj);
  canvas.setActiveObject(obj);
  canvas.renderAll();
  return obj;
}

function createStarPoints(
  numPoints: number,
  outerRadius: number,
  innerRadius: number
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const step = Math.PI / numPoints;
  for (let i = 0; i < 2 * numPoints; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = i * step - Math.PI / 2;
    points.push({
      x: outerRadius + radius * Math.cos(angle),
      y: outerRadius + radius * Math.sin(angle),
    });
  }
  return points;
}

export async function addImageFromUrl(canvas: FabricCanvas, url: string) {
  const img = await FabricImage.fromURL(url, { crossOrigin: "anonymous" });
  const maxWidth = canvas.width! * 0.6;
  const maxHeight = canvas.height! * 0.6;
  const scale = Math.min(
    maxWidth / (img.width || 1),
    maxHeight / (img.height || 1),
    1
  );
  img.set({
    left: canvas.width! / 2 - ((img.width || 0) * scale) / 2,
    top: canvas.height! / 2 - ((img.height || 0) * scale) / 2,
    scaleX: scale,
    scaleY: scale,
  });
  applyLayerName(img, getNextLayerName("Image"));
  canvas.add(img);
  canvas.setActiveObject(img);
  canvas.renderAll();
  return img;
}

export async function addImageFromFile(canvas: FabricCanvas, file: File) {
  return new Promise<FabricObject>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const url = e.target?.result as string;
        const img = await addImageFromUrl(canvas, url);
        resolve(img);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
