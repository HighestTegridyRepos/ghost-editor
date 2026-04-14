import type { Canvas as FabricCanvas } from "fabric";

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export function debouncedSave(
  canvas: FabricCanvas,
  saveState: (canvas: FabricCanvas) => void,
  delay: number = 300
) {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    saveState(canvas);
  }, delay);
}
