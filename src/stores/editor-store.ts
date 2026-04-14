import { create } from "zustand";
import type { Canvas as FabricCanvas, FabricObject } from "fabric";
import type { Tool, SidebarPanel } from "@/types/editor";

interface EditorState {
  canvas: FabricCanvas | null;
  setCanvas: (canvas: FabricCanvas | null) => void;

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

  clipboard: FabricObject[] | null;
  setClipboard: (objects: FabricObject[] | null) => void;

  showExportDialog: boolean;
  setShowExportDialog: (show: boolean) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  canvas: null,
  setCanvas: (canvas) => set({ canvas }),

  selectedObjects: [],
  setSelectedObjects: (selectedObjects) => set({ selectedObjects }),

  activeTool: "select",
  setActiveTool: (activeTool) => set({ activeTool }),

  activePanel: "templates",
  setActivePanel: (activePanel) => set({ activePanel }),

  zoom: 1,
  setZoom: (zoom) => set({ zoom }),

  canvasSize: { width: 1080, height: 1080 },
  setCanvasSize: (canvasSize) => set({ canvasSize }),

  isDirty: false,
  setIsDirty: (isDirty) => set({ isDirty }),

  clipboard: null,
  setClipboard: (clipboard) => set({ clipboard }),

  showExportDialog: false,
  setShowExportDialog: (showExportDialog) => set({ showExportDialog }),
}));
