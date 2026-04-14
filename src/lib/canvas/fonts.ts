import { getFontUrl } from "@/data/fonts";

const loadedFonts = new Set<string>();

export async function loadFont(fontName: string): Promise<void> {
  if (loadedFonts.has(fontName)) return;

  const url = getFontUrl([fontName]);
  const link = document.createElement("link");
  link.href = url;
  link.rel = "stylesheet";
  document.head.appendChild(link);

  // Wait for font to actually load
  try {
    await document.fonts.load(`16px "${fontName}"`);
    loadedFonts.add(fontName);
  } catch {
    // Font may still load async, mark as loaded to avoid retries
    loadedFonts.add(fontName);
  }
}

export async function loadFonts(fontNames: string[]): Promise<void> {
  await Promise.all(fontNames.map(loadFont));
}

