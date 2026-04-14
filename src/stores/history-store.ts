import { create } from "zustand";
import type { Canvas as FabricCanvas } from "fabric";

const MAX_HISTORY = 50;

interface HistoryState {
  past: string[];
  future: string[];
  canUndo: boolean;
  canRedo: boolean;
  _skipSave: boolean;
  saveState: (canvas: FabricCanvas) => void;
  undo: (canvas: FabricCanvas) => void;
  redo: (canvas: FabricCanvas) => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  canUndo: false,
  canRedo: false,
  _skipSave: false,

  saveState: (canvas: FabricCanvas) => {
    if (get()._skipSave) return;
    const json = JSON.stringify(
      (canvas as unknown as { toJSON(props?: string[]): object }).toJSON(["layerName", "selectable", "evented", "visible", "lockMovementX", "lockMovementY"])
    );
    const { past } = get();
    const newPast = [...past, json].slice(-MAX_HISTORY);
    set({
      past: newPast,
      future: [],
      canUndo: newPast.length > 1,
      canRedo: false,
    });
  },

  undo: (canvas: FabricCanvas) => {
    const { past, future } = get();
    if (past.length <= 1) return;
    const current = past[past.length - 1];
    const previous = past[past.length - 2];
    const newPast = past.slice(0, -1);
    const newFuture = [current, ...future];
    set({
      past: newPast,
      future: newFuture,
      canUndo: newPast.length > 1,
      canRedo: true,
      _skipSave: true,
    });
    canvas.loadFromJSON(JSON.parse(previous)).then(() => {
      canvas.renderAll();
      set({ _skipSave: false });
    }).catch(() => {
      set({ _skipSave: false });
    });
  },

  redo: (canvas: FabricCanvas) => {
    const { past, future } = get();
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    const newPast = [...past, next];
    set({
      past: newPast,
      future: newFuture,
      canUndo: true,
      canRedo: newFuture.length > 0,
      _skipSave: true,
    });
    canvas.loadFromJSON(JSON.parse(next)).then(() => {
      canvas.renderAll();
      set({ _skipSave: false });
    }).catch(() => {
      set({ _skipSave: false });
    });
  },

  clear: () =>
    set({ past: [], future: [], canUndo: false, canRedo: false }),
}));
