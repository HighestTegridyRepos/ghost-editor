import type { Canvas as FabricCanvas, FabricObject } from "fabric";

export type Tool = "select" | "text" | "shape" | "draw" | "pan";

export type SidebarPanel =
  | "templates"
  | "text"
  | "images"
  | "shapes"
  | "upload"
  | "brand"
  | "layers";

export type ShapeType =
  | "rectangle"
  | "circle"
  | "triangle"
  | "line"
  | "star";

export type ExportFormat = "png" | "jpg" | "pdf";

export interface CanvasPreset {
  name: string;
  width: number;
  height: number;
  category: string;
}

export interface Template {
  id: string;
  name: string;
  category: string;
  width: number;
  height: number;
  thumbnail: string;
  canvasJSON: object;
  fonts: string[];
}

export interface BrandKit {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl?: string;
  headingFont: string;
  bodyFont: string;
}

export interface EditorState {
  canvas: FabricCanvas | null;
  setCanvas: (canvas: FabricCanvas) => void;
  selectedObjects: FabricObject[];
  setSelectedObjects: (objects: FabricObject[]) => void;
  activeTool: Tool;
  setActiveTool: (tool: Tool) => void;
  activePanel: SidebarPanel;
  setActivePanel: (panel: SidebarPanel) => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  canvasSize: { width: number; height: number };
  setCanvasSize: (size: { width: number; height: number }) => void;
  isDirty: boolean;
  setIsDirty: (dirty: boolean) => void;
}

export interface HistoryState {
  past: string[];
  future: string[];
  saveState: (canvas: FabricCanvas) => void;
  undo: (canvas: FabricCanvas) => void;
  redo: (canvas: FabricCanvas) => void;
  canUndo: boolean;
  canRedo: boolean;
}
