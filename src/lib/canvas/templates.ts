import type { Canvas as FabricCanvas } from "fabric";
import type { Template } from "@/types/editor";

const STORAGE_KEY = "ghost-editor-templates";
const THUMB_CACHE_KEY = "ghost-editor-thumbcache";

// Cache of auto-generated thumbnails keyed by template id
let thumbCache: Record<string, string> = {};
let thumbCacheLoaded = false;

function loadThumbCache() {
  if (thumbCacheLoaded) return;
  thumbCacheLoaded = true;
  if (typeof window === "undefined") return;
  try {
    const stored = localStorage.getItem(THUMB_CACHE_KEY);
    if (stored) thumbCache = JSON.parse(stored);
  } catch { /* ignore */ }
}

export function getBuiltinTemplates(): Template[] {
  loadThumbCache();
  // Inject cached thumbnails into templates that lack them
  return builtinTemplates.map((t) => ({
    ...t,
    thumbnail: t.thumbnail || thumbCache[t.id] || "",
  }));
}

/**
 * Generate thumbnails for all built-in templates that don't have one cached.
 * Runs once on app load using an off-screen Fabric canvas.
 */
export async function generateTemplateThumbnails(): Promise<void> {
  if (typeof window === "undefined") return;
  loadThumbCache();

  const { Canvas: FabCanvas } = await import("fabric");
  const missing = builtinTemplates.filter((t) => !t.thumbnail && !thumbCache[t.id]);
  if (missing.length === 0) return;

  // Create off-screen canvas
  const el = document.createElement("canvas");
  el.style.display = "none";
  document.body.appendChild(el);

  for (const template of missing) {
    try {
      const offscreen = new FabCanvas(el, {
        width: template.width,
        height: template.height,
      });
      await offscreen.loadFromJSON(template.canvasJSON);
      offscreen.renderAll();
      // Generate small thumbnail (max 200px wide)
      const scale = 200 / template.width;
      thumbCache[template.id] = offscreen.toDataURL({
        format: "png",
        multiplier: scale,
      });
      offscreen.dispose();
    } catch {
      // Skip failed templates
    }
  }

  document.body.removeChild(el);

  // Persist to localStorage
  try {
    localStorage.setItem(THUMB_CACHE_KEY, JSON.stringify(thumbCache));
  } catch { /* localStorage full — ignore */ }
}

export function getSavedTemplates(): Template[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveTemplate(template: Template) {
  const templates = getSavedTemplates();
  templates.push(template);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function deleteTemplate(id: string) {
  const templates = getSavedTemplates().filter((t) => t.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export async function loadTemplate(canvas: FabricCanvas, template: Template) {
  await canvas.loadFromJSON(template.canvasJSON);
  canvas.setDimensions({ width: template.width, height: template.height });
  canvas.renderAll();
}

export function canvasToTemplate(
  canvas: FabricCanvas,
  name: string,
  category: string
): Template {
  return {
    id: `user-${Date.now()}`,
    name,
    category,
    width: canvas.width!,
    height: canvas.height!,
    thumbnail: canvas.toDataURL({ format: "png", multiplier: 0.2 }),
    canvasJSON: (canvas as unknown as { toJSON(props?: string[]): object }).toJSON([
      "layerName",
      "selectable",
      "evented",
      "visible",
    ]),
    fonts: extractFonts(canvas),
  };
}

function extractFonts(canvas: FabricCanvas): string[] {
  const fonts = new Set<string>();
  canvas.getObjects().forEach((obj) => {
    if ("fontFamily" in obj && typeof obj.fontFamily === "string") {
      fonts.add(obj.fontFamily);
    }
  });
  return Array.from(fonts);
}

// Built-in templates with Fabric.js JSON
const builtinTemplates: Template[] = [
  {
    id: "builtin-product-showcase",
    name: "Product Showcase",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Inter", "Poppins"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 1080,
          height: 1080,
          fill: "#f8fafc",
          selectable: false,
          evented: false,
        },
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 1080,
          height: 200,
          fill: "#1e293b",
          layerName: "Header BG",
        },
        {
          type: "Textbox",
          left: 80,
          top: 60,
          width: 920,
          text: "YOUR PRODUCT NAME",
          fontSize: 56,
          fontFamily: "Inter",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          layerName: "Headline",
        },
        {
          type: "Textbox",
          left: 80,
          top: 140,
          width: 920,
          text: "The perfect solution for your needs",
          fontSize: 24,
          fontFamily: "Poppins",
          fill: "#94a3b8",
          textAlign: "center",
          layerName: "Subheadline",
        },
        {
          type: "Rect",
          left: 290,
          top: 280,
          width: 500,
          height: 500,
          fill: "#e2e8f0",
          rx: 20,
          ry: 20,
          layerName: "Product Placeholder",
        },
        {
          type: "Textbox",
          left: 290,
          top: 480,
          width: 500,
          text: "Your Product\nImage Here",
          fontSize: 36,
          fontFamily: "Inter",
          fill: "#94a3b8",
          textAlign: "center",
          layerName: "Placeholder Text",
        },
        {
          type: "Rect",
          left: 340,
          top: 850,
          width: 400,
          height: 70,
          fill: "#4f46e5",
          rx: 35,
          ry: 35,
          layerName: "CTA Button",
        },
        {
          type: "Textbox",
          left: 340,
          top: 862,
          width: 400,
          text: "SHOP NOW",
          fontSize: 28,
          fontFamily: "Inter",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          layerName: "CTA Text",
        },
      ],
      background: "#f8fafc",
    },
  },
  {
    id: "builtin-sale-discount",
    name: "Sale / Discount",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Bebas Neue", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 1080,
          height: 1080,
          fill: "#dc2626",
          selectable: false,
          evented: false,
        },
        {
          type: "Textbox",
          left: 80,
          top: 100,
          width: 920,
          text: "MEGA\nSALE",
          fontSize: 180,
          fontFamily: "Bebas Neue",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          lineHeight: 0.9,
          layerName: "Sale Title",
        },
        {
          type: "Textbox",
          left: 240,
          top: 500,
          width: 600,
          text: "50% OFF",
          fontSize: 120,
          fontFamily: "Bebas Neue",
          fill: "#fef08a",
          textAlign: "center",
          layerName: "Discount",
        },
        {
          type: "Textbox",
          left: 240,
          top: 680,
          width: 600,
          text: "On selected items. Limited time only.",
          fontSize: 28,
          fontFamily: "Inter",
          fill: "#fecaca",
          textAlign: "center",
          layerName: "Details",
        },
        {
          type: "Rect",
          left: 340,
          top: 800,
          width: 400,
          height: 70,
          fill: "#ffffff",
          rx: 35,
          ry: 35,
          layerName: "CTA Button",
        },
        {
          type: "Textbox",
          left: 340,
          top: 812,
          width: 400,
          text: "SHOP NOW",
          fontSize: 28,
          fontFamily: "Inter",
          fontWeight: "bold",
          fill: "#dc2626",
          textAlign: "center",
          layerName: "CTA Text",
        },
      ],
      background: "#dc2626",
    },
  },
  {
    id: "builtin-testimonial",
    name: "Testimonial Ad",
    category: "facebook",
    width: 1200,
    height: 628,
    thumbnail: "",
    fonts: ["Playfair Display", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 600,
          height: 628,
          fill: "#1e293b",
          layerName: "Left Panel",
        },
        {
          type: "Rect",
          left: 600,
          top: 0,
          width: 600,
          height: 628,
          fill: "#f1f5f9",
          layerName: "Right Panel",
        },
        {
          type: "Textbox",
          left: 50,
          top: 80,
          width: 500,
          text: '"This product changed my life. I cannot recommend it enough."',
          fontSize: 32,
          fontFamily: "Playfair Display",
          fontStyle: "italic",
          fill: "#ffffff",
          layerName: "Quote",
        },
        {
          type: "Circle",
          left: 50,
          top: 400,
          radius: 35,
          fill: "#4f46e5",
          layerName: "Avatar",
        },
        {
          type: "Textbox",
          left: 130,
          top: 405,
          width: 400,
          text: "Jane Doe, CEO",
          fontSize: 20,
          fontFamily: "Inter",
          fill: "#94a3b8",
          layerName: "Name",
        },
        {
          type: "Textbox",
          left: 130,
          top: 435,
          width: 400,
          text: "Company Inc.",
          fontSize: 16,
          fontFamily: "Inter",
          fill: "#64748b",
          layerName: "Company",
        },
        {
          type: "Rect",
          left: 750,
          top: 164,
          width: 300,
          height: 300,
          fill: "#e2e8f0",
          rx: 12,
          ry: 12,
          layerName: "Product Placeholder",
        },
        {
          type: "Textbox",
          left: 750,
          top: 290,
          width: 300,
          text: "Product Image",
          fontSize: 20,
          fontFamily: "Inter",
          fill: "#94a3b8",
          textAlign: "center",
          layerName: "Placeholder Text",
        },
      ],
      background: "#1e293b",
    },
  },
  {
    id: "builtin-story-promo",
    name: "Story Promo",
    category: "instagram",
    width: 1080,
    height: 1920,
    thumbnail: "",
    fonts: ["Montserrat", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 1080,
          height: 1920,
          fill: "#0f172a",
          selectable: false,
          evented: false,
        },
        {
          type: "Textbox",
          left: 80,
          top: 200,
          width: 920,
          text: "NEW ARRIVAL",
          fontSize: 24,
          fontFamily: "Inter",
          fill: "#4f46e5",
          textAlign: "center",
          charSpacing: 400,
          layerName: "Label",
        },
        {
          type: "Textbox",
          left: 80,
          top: 280,
          width: 920,
          text: "Discover Our\nLatest Collection",
          fontSize: 64,
          fontFamily: "Montserrat",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          lineHeight: 1.1,
          layerName: "Title",
        },
        {
          type: "Rect",
          left: 140,
          top: 550,
          width: 800,
          height: 800,
          fill: "#1e293b",
          rx: 24,
          ry: 24,
          layerName: "Product Area",
        },
        {
          type: "Textbox",
          left: 140,
          top: 900,
          width: 800,
          text: "Your Product Here",
          fontSize: 32,
          fontFamily: "Inter",
          fill: "#475569",
          textAlign: "center",
          layerName: "Placeholder",
        },
        {
          type: "Textbox",
          left: 80,
          top: 1450,
          width: 920,
          text: "$99.00",
          fontSize: 72,
          fontFamily: "Montserrat",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          layerName: "Price",
        },
        {
          type: "Rect",
          left: 290,
          top: 1580,
          width: 500,
          height: 80,
          fill: "#4f46e5",
          rx: 40,
          ry: 40,
          layerName: "CTA Button",
        },
        {
          type: "Textbox",
          left: 290,
          top: 1595,
          width: 500,
          text: "SWIPE UP TO SHOP",
          fontSize: 24,
          fontFamily: "Inter",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          layerName: "CTA Text",
        },
      ],
      background: "#0f172a",
    },
  },
  {
    id: "builtin-multi-product",
    name: "Multi-Product Grid",
    category: "facebook",
    width: 1200,
    height: 628,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 1200,
          height: 628,
          fill: "#ffffff",
          selectable: false,
          evented: false,
        },
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 1200,
          height: 100,
          fill: "#1e293b",
          layerName: "Header",
        },
        {
          type: "Textbox",
          left: 40,
          top: 25,
          width: 1120,
          text: "Best Sellers — Up to 40% Off",
          fontSize: 40,
          fontFamily: "Inter",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          layerName: "Title",
        },
        {
          type: "Rect",
          left: 40,
          top: 130,
          width: 260,
          height: 260,
          fill: "#f1f5f9",
          rx: 12,
          ry: 12,
          layerName: "Product 1",
        },
        {
          type: "Rect",
          left: 330,
          top: 130,
          width: 260,
          height: 260,
          fill: "#f1f5f9",
          rx: 12,
          ry: 12,
          layerName: "Product 2",
        },
        {
          type: "Rect",
          left: 620,
          top: 130,
          width: 260,
          height: 260,
          fill: "#f1f5f9",
          rx: 12,
          ry: 12,
          layerName: "Product 3",
        },
        {
          type: "Rect",
          left: 910,
          top: 130,
          width: 260,
          height: 260,
          fill: "#f1f5f9",
          rx: 12,
          ry: 12,
          layerName: "Product 4",
        },
        {
          type: "Textbox",
          left: 40,
          top: 420,
          width: 260,
          text: "Product Name\n$29.99",
          fontSize: 18,
          fontFamily: "Inter",
          fill: "#1e293b",
          textAlign: "center",
          layerName: "Price 1",
        },
        {
          type: "Textbox",
          left: 330,
          top: 420,
          width: 260,
          text: "Product Name\n$39.99",
          fontSize: 18,
          fontFamily: "Inter",
          fill: "#1e293b",
          textAlign: "center",
          layerName: "Price 2",
        },
        {
          type: "Textbox",
          left: 620,
          top: 420,
          width: 260,
          text: "Product Name\n$49.99",
          fontSize: 18,
          fontFamily: "Inter",
          fill: "#1e293b",
          textAlign: "center",
          layerName: "Price 3",
        },
        {
          type: "Textbox",
          left: 910,
          top: 420,
          width: 260,
          text: "Product Name\n$59.99",
          fontSize: 18,
          fontFamily: "Inter",
          fill: "#1e293b",
          textAlign: "center",
          layerName: "Price 4",
        },
        {
          type: "Rect",
          left: 400,
          top: 530,
          width: 400,
          height: 60,
          fill: "#4f46e5",
          rx: 30,
          ry: 30,
          layerName: "CTA Button",
        },
        {
          type: "Textbox",
          left: 400,
          top: 542,
          width: 400,
          text: "VIEW ALL PRODUCTS",
          fontSize: 22,
          fontFamily: "Inter",
          fontWeight: "bold",
          fill: "#ffffff",
          textAlign: "center",
          layerName: "CTA Text",
        },
      ],
      background: "#ffffff",
    },
  },
  {
    id: "builtin-minimalist",
    name: "Minimalist Product",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Space Grotesk"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        {
          type: "Rect",
          left: 0,
          top: 0,
          width: 1080,
          height: 1080,
          fill: "#fafaf9",
          selectable: false,
          evented: false,
        },
        {
          type: "Circle",
          left: 240,
          top: 190,
          radius: 300,
          fill: "#e7e5e4",
          layerName: "Circle BG",
        },
        {
          type: "Textbox",
          left: 240,
          top: 440,
          width: 600,
          text: "Product\nImage",
          fontSize: 40,
          fontFamily: "Space Grotesk",
          fill: "#a8a29e",
          textAlign: "center",
          layerName: "Placeholder",
        },
        {
          type: "Textbox",
          left: 80,
          top: 810,
          width: 920,
          text: "Product Name Here",
          fontSize: 48,
          fontFamily: "Space Grotesk",
          fontWeight: "bold",
          fill: "#1c1917",
          textAlign: "center",
          layerName: "Product Name",
        },
        {
          type: "Textbox",
          left: 80,
          top: 880,
          width: 920,
          text: "Simple. Elegant. Yours.",
          fontSize: 24,
          fontFamily: "Space Grotesk",
          fill: "#78716c",
          textAlign: "center",
          layerName: "Tagline",
        },
        {
          type: "Textbox",
          left: 80,
          top: 950,
          width: 920,
          text: "$79.00",
          fontSize: 40,
          fontFamily: "Space Grotesk",
          fontWeight: "bold",
          fill: "#1c1917",
          textAlign: "center",
          layerName: "Price",
        },
      ],
      background: "#fafaf9",
    },
  },
  // ── BEFORE / AFTER ──────────────────────────────────────
  {
    id: "builtin-before-after",
    name: "Before & After",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#ffffff", selectable: false, evented: false },
        { type: "Rect", left: 0, top: 0, width: 530, height: 1080, fill: "#f1f5f9", layerName: "Left Panel" },
        { type: "Rect", left: 550, top: 0, width: 530, height: 1080, fill: "#0f172a", layerName: "Right Panel" },
        { type: "Textbox", left: 40, top: 40, width: 460, text: "BEFORE", fontSize: 48, fontFamily: "Inter", fontWeight: "bold", fill: "#64748b", textAlign: "center", charSpacing: 200, layerName: "Before Label" },
        { type: "Textbox", left: 580, top: 40, width: 460, text: "AFTER", fontSize: 48, fontFamily: "Inter", fontWeight: "bold", fill: "#4f46e5", textAlign: "center", charSpacing: 200, layerName: "After Label" },
        { type: "Rect", left: 65, top: 140, width: 400, height: 400, fill: "#e2e8f0", rx: 12, ry: 12, layerName: "Before Image" },
        { type: "Rect", left: 615, top: 140, width: 400, height: 400, fill: "#1e293b", rx: 12, ry: 12, layerName: "After Image" },
        { type: "Textbox", left: 65, top: 560, width: 400, text: "The old way.\nSlow. Messy. Frustrating.", fontSize: 24, fontFamily: "Inter", fill: "#475569", textAlign: "center", layerName: "Before Copy" },
        { type: "Textbox", left: 615, top: 560, width: 400, text: "The new way.\nFast. Clean. Effortless.", fontSize: 24, fontFamily: "Inter", fill: "#e2e8f0", textAlign: "center", layerName: "After Copy" },
        { type: "Rect", left: 615, top: 750, width: 400, height: 60, fill: "#4f46e5", rx: 30, ry: 30, layerName: "CTA Button" },
        { type: "Textbox", left: 615, top: 762, width: 400, text: "TRY IT FREE", fontSize: 22, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Rect", left: 0, top: 900, width: 1080, height: 180, fill: "#0f172a", layerName: "Footer" },
        { type: "Textbox", left: 80, top: 940, width: 920, text: "Your Brand Name", fontSize: 36, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Brand" },
        { type: "Textbox", left: 80, top: 995, width: 920, text: "www.yourbrand.com", fontSize: 20, fontFamily: "Inter", fill: "#64748b", textAlign: "center", layerName: "URL" },
      ],
      background: "#ffffff",
    },
  },
  // ── FEATURE CALLOUT ─────────────────────────────────────
  {
    id: "builtin-feature-callout",
    name: "Feature Callout",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Poppins", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#0f172a", selectable: false, evented: false },
        { type: "Circle", left: 690, top: -200, radius: 500, fill: "#1e293b", layerName: "Decorative Circle" },
        { type: "Textbox", left: 80, top: 80, width: 500, text: "3 Reasons\nYou'll Love It", fontSize: 64, fontFamily: "Poppins", fontWeight: "bold", fill: "#ffffff", lineHeight: 1.1, layerName: "Headline" },
        { type: "Circle", left: 80, top: 340, radius: 28, fill: "#4f46e5", layerName: "Bullet 1 Circle" },
        { type: "Textbox", left: 78, top: 336, width: 60, text: "1", fontSize: 28, fontFamily: "Poppins", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Bullet 1 Num" },
        { type: "Textbox", left: 150, top: 330, width: 500, text: "Lightning fast results", fontSize: 28, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", layerName: "Feature 1 Title" },
        { type: "Textbox", left: 150, top: 370, width: 500, text: "See the difference in just 7 days", fontSize: 18, fontFamily: "Inter", fill: "#94a3b8", layerName: "Feature 1 Desc" },
        { type: "Circle", left: 80, top: 460, radius: 28, fill: "#4f46e5", layerName: "Bullet 2 Circle" },
        { type: "Textbox", left: 78, top: 456, width: 60, text: "2", fontSize: 28, fontFamily: "Poppins", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Bullet 2 Num" },
        { type: "Textbox", left: 150, top: 450, width: 500, text: "All-natural ingredients", fontSize: 28, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", layerName: "Feature 2 Title" },
        { type: "Textbox", left: 150, top: 490, width: 500, text: "No harsh chemicals, ever", fontSize: 18, fontFamily: "Inter", fill: "#94a3b8", layerName: "Feature 2 Desc" },
        { type: "Circle", left: 80, top: 580, radius: 28, fill: "#4f46e5", layerName: "Bullet 3 Circle" },
        { type: "Textbox", left: 78, top: 576, width: 60, text: "3", fontSize: 28, fontFamily: "Poppins", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Bullet 3 Num" },
        { type: "Textbox", left: 150, top: 570, width: 500, text: "Money-back guarantee", fontSize: 28, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", layerName: "Feature 3 Title" },
        { type: "Textbox", left: 150, top: 610, width: 500, text: "Try risk-free for 30 days", fontSize: 18, fontFamily: "Inter", fill: "#94a3b8", layerName: "Feature 3 Desc" },
        { type: "Rect", left: 640, top: 280, width: 380, height: 380, fill: "#1e293b", rx: 20, ry: 20, layerName: "Product Image Area" },
        { type: "Textbox", left: 640, top: 440, width: 380, text: "Product\nImage", fontSize: 28, fontFamily: "Inter", fill: "#475569", textAlign: "center", layerName: "Product Placeholder" },
        { type: "Rect", left: 80, top: 780, width: 920, height: 70, fill: "#4f46e5", rx: 35, ry: 35, layerName: "CTA Button" },
        { type: "Textbox", left: 80, top: 792, width: 920, text: "SHOP NOW — FREE SHIPPING", fontSize: 26, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 80, top: 920, width: 920, text: "★★★★★  4.9/5 from 2,400+ reviews", fontSize: 20, fontFamily: "Inter", fill: "#64748b", textAlign: "center", layerName: "Social Proof" },
      ],
      background: "#0f172a",
    },
  },
  // ── LIMITED TIME / URGENCY ──────────────────────────────
  {
    id: "builtin-limited-time",
    name: "Limited Time Offer",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Bebas Neue", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#000000", selectable: false, evented: false },
        { type: "Rect", left: 0, top: 0, width: 1080, height: 80, fill: "#dc2626", layerName: "Urgency Banner" },
        { type: "Textbox", left: 0, top: 18, width: 1080, text: "⏰  ENDS TONIGHT  ⏰", fontSize: 32, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Banner Text" },
        { type: "Textbox", left: 80, top: 160, width: 920, text: "FLASH\nSALE", fontSize: 200, fontFamily: "Bebas Neue", fill: "#ffffff", textAlign: "center", lineHeight: 0.85, layerName: "Flash Sale" },
        { type: "Rect", left: 290, top: 560, width: 500, height: 120, fill: "#fbbf24", rx: 12, ry: 12, layerName: "Discount Badge" },
        { type: "Textbox", left: 290, top: 565, width: 500, text: "UP TO", fontSize: 24, fontFamily: "Inter", fill: "#000000", textAlign: "center", layerName: "Up To" },
        { type: "Textbox", left: 290, top: 590, width: 500, text: "70% OFF", fontSize: 64, fontFamily: "Bebas Neue", fill: "#000000", textAlign: "center", layerName: "Discount Amount" },
        { type: "Textbox", left: 80, top: 740, width: 920, text: "Use code: FLASH70", fontSize: 28, fontFamily: "Inter", fill: "#fbbf24", textAlign: "center", charSpacing: 200, layerName: "Code" },
        { type: "Rect", left: 290, top: 840, width: 500, height: 70, fill: "#ffffff", rx: 35, ry: 35, layerName: "CTA Button" },
        { type: "Textbox", left: 290, top: 852, width: 500, text: "SHOP THE SALE", fontSize: 26, fontFamily: "Inter", fontWeight: "bold", fill: "#000000", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 80, top: 960, width: 920, text: "www.yourbrand.com", fontSize: 18, fontFamily: "Inter", fill: "#525252", textAlign: "center", layerName: "URL" },
      ],
      background: "#000000",
    },
  },
  // ── CLEAN HERO (LINKEDIN) ──────────────────────────────
  {
    id: "builtin-linkedin-hero",
    name: "LinkedIn Hero",
    category: "linkedin",
    width: 1200,
    height: 627,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1200, height: 627, fill: "#ffffff", selectable: false, evented: false },
        { type: "Rect", left: 0, top: 0, width: 600, height: 627, fill: "#f8fafc", layerName: "Left Panel" },
        { type: "Textbox", left: 60, top: 80, width: 480, text: "Transform Your\nBusiness With\nAI Solutions", fontSize: 48, fontFamily: "Inter", fontWeight: "bold", fill: "#0f172a", lineHeight: 1.15, layerName: "Headline" },
        { type: "Textbox", left: 60, top: 320, width: 480, text: "We help companies automate workflows and reduce costs by 40% using cutting-edge AI technology.", fontSize: 18, fontFamily: "Inter", fill: "#475569", lineHeight: 1.5, layerName: "Body" },
        { type: "Rect", left: 60, top: 440, width: 220, height: 50, fill: "#2563eb", rx: 8, ry: 8, layerName: "CTA Button" },
        { type: "Textbox", left: 60, top: 450, width: 220, text: "Learn More →", fontSize: 18, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 60, top: 540, width: 480, text: "Trusted by 500+ companies worldwide", fontSize: 14, fontFamily: "Inter", fill: "#94a3b8", layerName: "Trust Line" },
        { type: "Rect", left: 620, top: 40, width: 540, height: 547, fill: "#e2e8f0", rx: 16, ry: 16, layerName: "Image Placeholder" },
        { type: "Textbox", left: 620, top: 290, width: 540, text: "Hero Image", fontSize: 28, fontFamily: "Inter", fill: "#94a3b8", textAlign: "center", layerName: "Placeholder Text" },
      ],
      background: "#ffffff",
    },
  },
  // ── YOUTUBE THUMBNAIL ───────────────────────────────────
  {
    id: "builtin-youtube-thumb",
    name: "YouTube Thumbnail",
    category: "youtube",
    width: 1280,
    height: 720,
    thumbnail: "",
    fonts: ["Bebas Neue", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1280, height: 720, fill: "#0f172a", selectable: false, evented: false },
        { type: "Rect", left: 0, top: 0, width: 640, height: 720, fill: "#1e293b", layerName: "Left Panel" },
        { type: "Rect", left: 660, top: 60, width: 560, height: 600, fill: "#0f172a", rx: 16, ry: 16, layerName: "Person/Image Area" },
        { type: "Textbox", left: 660, top: 320, width: 560, text: "Face / Image\nHere", fontSize: 32, fontFamily: "Inter", fill: "#475569", textAlign: "center", layerName: "Image Placeholder" },
        { type: "Textbox", left: 40, top: 80, width: 580, text: "THIS CHANGES\nEVERYTHING", fontSize: 96, fontFamily: "Bebas Neue", fill: "#ffffff", lineHeight: 0.95, layerName: "Title" },
        { type: "Rect", left: 40, top: 400, width: 300, height: 60, fill: "#dc2626", rx: 8, ry: 8, layerName: "Badge" },
        { type: "Textbox", left: 40, top: 410, width: 300, text: "MUST WATCH", fontSize: 32, fontFamily: "Bebas Neue", fill: "#ffffff", textAlign: "center", layerName: "Badge Text" },
        { type: "Textbox", left: 40, top: 520, width: 580, text: "The secret nobody talks about", fontSize: 28, fontFamily: "Inter", fill: "#94a3b8", layerName: "Subtitle" },
      ],
      background: "#0f172a",
    },
  },
  // ── TWITTER/X POST ──────────────────────────────────────
  {
    id: "builtin-twitter-announcement",
    name: "X/Twitter Announcement",
    category: "twitter",
    width: 1200,
    height: 675,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1200, height: 675, fill: "#0f172a", selectable: false, evented: false },
        { type: "Rect", left: 60, top: 60, width: 1080, height: 555, fill: "#1e293b", rx: 24, ry: 24, layerName: "Card" },
        { type: "Textbox", left: 120, top: 100, width: 200, text: "NEW", fontSize: 16, fontFamily: "Inter", fontWeight: "bold", fill: "#4f46e5", charSpacing: 300, layerName: "Label" },
        { type: "Textbox", left: 120, top: 140, width: 960, text: "Announcing Our\nLatest Feature", fontSize: 64, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", lineHeight: 1.1, layerName: "Headline" },
        { type: "Textbox", left: 120, top: 340, width: 960, text: "We've been working on something big. A completely new way to manage your workflow that saves you hours every week.", fontSize: 22, fontFamily: "Inter", fill: "#94a3b8", lineHeight: 1.5, layerName: "Description" },
        { type: "Rect", left: 120, top: 480, width: 200, height: 50, fill: "#4f46e5", rx: 25, ry: 25, layerName: "CTA Button" },
        { type: "Textbox", left: 120, top: 490, width: 200, text: "Try It Now", fontSize: 18, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 350, top: 492, width: 300, text: "yourbrand.com/new", fontSize: 16, fontFamily: "Inter", fill: "#64748b", layerName: "Link" },
      ],
      background: "#0f172a",
    },
  },
  // ── PRODUCT COMPARISON ──────────────────────────────────
  {
    id: "builtin-comparison",
    name: "Product Comparison",
    category: "facebook",
    width: 1200,
    height: 628,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1200, height: 628, fill: "#f8fafc", selectable: false, evented: false },
        { type: "Textbox", left: 40, top: 30, width: 1120, text: "Why choose us?", fontSize: 40, fontFamily: "Inter", fontWeight: "bold", fill: "#0f172a", textAlign: "center", layerName: "Title" },
        // Them column
        { type: "Rect", left: 60, top: 100, width: 520, height: 480, fill: "#fee2e2", rx: 16, ry: 16, layerName: "Them Panel" },
        { type: "Textbox", left: 60, top: 120, width: 520, text: "Them", fontSize: 32, fontFamily: "Inter", fontWeight: "bold", fill: "#991b1b", textAlign: "center", layerName: "Them Title" },
        { type: "Textbox", left: 100, top: 190, width: 440, text: "✗  Slow shipping (7-14 days)\n✗  Synthetic ingredients\n✗  No money-back guarantee\n✗  Hidden subscription fees\n✗  Generic one-size-fits-all", fontSize: 22, fontFamily: "Inter", fill: "#991b1b", lineHeight: 2, layerName: "Them List" },
        // Us column
        { type: "Rect", left: 620, top: 100, width: 520, height: 480, fill: "#dcfce7", rx: 16, ry: 16, layerName: "Us Panel" },
        { type: "Textbox", left: 620, top: 120, width: 520, text: "Us", fontSize: 32, fontFamily: "Inter", fontWeight: "bold", fill: "#166534", textAlign: "center", layerName: "Us Title" },
        { type: "Textbox", left: 660, top: 190, width: 440, text: "✓  Free 2-day shipping\n✓  100% natural formula\n✓  30-day money back\n✓  Cancel anytime\n✓  Personalized for you", fontSize: 22, fontFamily: "Inter", fill: "#166534", lineHeight: 2, layerName: "Us List" },
      ],
      background: "#f8fafc",
    },
  },
  // ── GRADIENT LIFESTYLE ──────────────────────────────────
  {
    id: "builtin-gradient-lifestyle",
    name: "Gradient Lifestyle",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Playfair Display", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#1e1b4b", selectable: false, evented: false },
        { type: "Circle", left: -200, top: -200, radius: 600, fill: "#312e81", opacity: 0.5, selectable: false, evented: false, layerName: "Gradient Orb 1" },
        { type: "Circle", left: 600, top: 500, radius: 500, fill: "#4c1d95", opacity: 0.4, selectable: false, evented: false, layerName: "Gradient Orb 2" },
        { type: "Textbox", left: 80, top: 120, width: 920, text: "Elevate Your\nEveryday", fontSize: 80, fontFamily: "Playfair Display", fontStyle: "italic", fill: "#ffffff", textAlign: "center", lineHeight: 1.1, layerName: "Headline" },
        { type: "Rect", left: 240, top: 380, width: 600, height: 400, fill: "rgba(255,255,255,0.1)", rx: 24, ry: 24, layerName: "Product Frame" },
        { type: "Textbox", left: 240, top: 540, width: 600, text: "Product Image", fontSize: 28, fontFamily: "Inter", fill: "rgba(255,255,255,0.3)", textAlign: "center", layerName: "Placeholder" },
        { type: "Textbox", left: 80, top: 840, width: 920, text: "Premium quality meets modern design", fontSize: 24, fontFamily: "Inter", fill: "#c4b5fd", textAlign: "center", layerName: "Subhead" },
        { type: "Rect", left: 340, top: 920, width: 400, height: 64, fill: "#8b5cf6", rx: 32, ry: 32, layerName: "CTA Button" },
        { type: "Textbox", left: 340, top: 933, width: 400, text: "DISCOVER MORE", fontSize: 22, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
      ],
      background: "#1e1b4b",
    },
  },
  // ── STORY: COUNTDOWN / LAUNCH ───────────────────────────
  {
    id: "builtin-story-countdown",
    name: "Story Countdown",
    category: "instagram",
    width: 1080,
    height: 1920,
    thumbnail: "",
    fonts: ["Bebas Neue", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1920, fill: "#000000", selectable: false, evented: false },
        { type: "Textbox", left: 80, top: 300, width: 920, text: "LAUNCHING IN", fontSize: 28, fontFamily: "Inter", fill: "#a1a1aa", textAlign: "center", charSpacing: 500, layerName: "Pre-Label" },
        { type: "Textbox", left: 80, top: 400, width: 220, text: "03", fontSize: 160, fontFamily: "Bebas Neue", fill: "#ffffff", textAlign: "center", layerName: "Days" },
        { type: "Textbox", left: 310, top: 480, width: 40, text: ":", fontSize: 100, fontFamily: "Bebas Neue", fill: "#4f46e5", textAlign: "center", layerName: "Sep 1" },
        { type: "Textbox", left: 370, top: 400, width: 220, text: "12", fontSize: 160, fontFamily: "Bebas Neue", fill: "#ffffff", textAlign: "center", layerName: "Hours" },
        { type: "Textbox", left: 600, top: 480, width: 40, text: ":", fontSize: 100, fontFamily: "Bebas Neue", fill: "#4f46e5", textAlign: "center", layerName: "Sep 2" },
        { type: "Textbox", left: 660, top: 400, width: 220, text: "45", fontSize: 160, fontFamily: "Bebas Neue", fill: "#ffffff", textAlign: "center", layerName: "Minutes" },
        { type: "Textbox", left: 80, top: 600, width: 220, text: "DAYS", fontSize: 20, fontFamily: "Inter", fill: "#71717a", textAlign: "center", layerName: "Days Label" },
        { type: "Textbox", left: 370, top: 600, width: 220, text: "HOURS", fontSize: 20, fontFamily: "Inter", fill: "#71717a", textAlign: "center", layerName: "Hours Label" },
        { type: "Textbox", left: 660, top: 600, width: 220, text: "MINS", fontSize: 20, fontFamily: "Inter", fill: "#71717a", textAlign: "center", layerName: "Mins Label" },
        { type: "Rect", left: 140, top: 750, width: 800, height: 500, fill: "#18181b", rx: 24, ry: 24, layerName: "Product Area" },
        { type: "Textbox", left: 140, top: 960, width: 800, text: "Your Product Here", fontSize: 28, fontFamily: "Inter", fill: "#3f3f46", textAlign: "center", layerName: "Placeholder" },
        { type: "Textbox", left: 80, top: 1360, width: 920, text: "Something Big\nIs Coming", fontSize: 72, fontFamily: "Bebas Neue", fill: "#ffffff", textAlign: "center", lineHeight: 1, layerName: "Headline" },
        { type: "Rect", left: 240, top: 1560, width: 600, height: 80, fill: "#4f46e5", rx: 40, ry: 40, layerName: "CTA Button" },
        { type: "Textbox", left: 240, top: 1575, width: 600, text: "GET NOTIFIED", fontSize: 28, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 80, top: 1700, width: 920, text: "Tap the link in bio", fontSize: 18, fontFamily: "Inter", fill: "#52525b", textAlign: "center", layerName: "Bio CTA" },
      ],
      background: "#000000",
    },
  },
  // ── ECO / CLEAN PRODUCT ─────────────────────────────────
  {
    id: "builtin-eco-clean",
    name: "Eco Clean Product",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#f0fdf4", selectable: false, evented: false },
        { type: "Circle", left: 340, top: 80, radius: 320, fill: "#dcfce7", layerName: "Circle BG" },
        { type: "Textbox", left: 340, top: 350, width: 640, text: "Product\nImage", fontSize: 32, fontFamily: "Inter", fill: "#86efac", textAlign: "center", layerName: "Placeholder" },
        { type: "Rect", left: 60, top: 60, width: 180, height: 48, fill: "#16a34a", rx: 24, ry: 24, layerName: "Eco Badge" },
        { type: "Textbox", left: 60, top: 68, width: 180, text: "🌿 100% ECO", fontSize: 18, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Badge Text" },
        { type: "Textbox", left: 60, top: 750, width: 960, text: "Clean Your Home,\nNot The Planet", fontSize: 56, fontFamily: "Inter", fontWeight: "bold", fill: "#14532d", textAlign: "left", lineHeight: 1.1, layerName: "Headline" },
        { type: "Textbox", left: 60, top: 905, width: 600, text: "Plant-based • Refillable • Cruelty-free", fontSize: 20, fontFamily: "Inter", fill: "#16a34a", layerName: "Features" },
        { type: "Rect", left: 60, top: 970, width: 250, height: 56, fill: "#16a34a", rx: 28, ry: 28, layerName: "CTA Button" },
        { type: "Textbox", left: 60, top: 982, width: 250, text: "Shop Now", fontSize: 22, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 750, top: 982, width: 270, text: "From £4.99", fontSize: 28, fontFamily: "Inter", fontWeight: "bold", fill: "#14532d", textAlign: "right", layerName: "Price" },
      ],
      background: "#f0fdf4",
    },
  },
  // ── BOLD REVIEW / SOCIAL PROOF ──────────────────────────
  {
    id: "builtin-bold-review",
    name: "Bold Review",
    category: "facebook",
    width: 1200,
    height: 628,
    thumbnail: "",
    fonts: ["Playfair Display", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1200, height: 628, fill: "#fef3c7", selectable: false, evented: false },
        { type: "Textbox", left: 80, top: 60, width: 1040, text: "★★★★★", fontSize: 48, fontFamily: "Inter", fill: "#f59e0b", textAlign: "center", layerName: "Stars" },
        { type: "Textbox", left: 80, top: 140, width: 1040, text: '"Best purchase I\'ve\nmade all year."', fontSize: 52, fontFamily: "Playfair Display", fontStyle: "italic", fill: "#1c1917", textAlign: "center", lineHeight: 1.2, layerName: "Quote" },
        { type: "Textbox", left: 80, top: 350, width: 1040, text: "— Sarah M., Verified Buyer", fontSize: 22, fontFamily: "Inter", fill: "#78716c", textAlign: "center", layerName: "Attribution" },
        { type: "Rect", left: 200, top: 420, width: 800, height: 3, fill: "#d4d4d4", layerName: "Divider" },
        { type: "Textbox", left: 80, top: 450, width: 1040, text: "Join 12,000+ happy customers", fontSize: 24, fontFamily: "Inter", fontWeight: "bold", fill: "#44403c", textAlign: "center", layerName: "Social Proof" },
        { type: "Rect", left: 400, top: 520, width: 400, height: 60, fill: "#1c1917", rx: 30, ry: 30, layerName: "CTA Button" },
        { type: "Textbox", left: 400, top: 533, width: 400, text: "TRY IT YOURSELF", fontSize: 20, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
      ],
      background: "#fef3c7",
    },
  },
  // ── STORY: SWIPE PRODUCT ────────────────────────────────
  {
    id: "builtin-story-swipe",
    name: "Story Swipe Product",
    category: "instagram",
    width: 1080,
    height: 1920,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1920, fill: "#fafaf9", selectable: false, evented: false },
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1200, fill: "#f5f5f4", layerName: "Image Area" },
        { type: "Textbox", left: 0, top: 550, width: 1080, text: "Product Photo", fontSize: 36, fontFamily: "Inter", fill: "#d6d3d1", textAlign: "center", layerName: "Placeholder" },
        { type: "Rect", left: 60, top: 60, width: 200, height: 50, fill: "#dc2626", rx: 25, ry: 25, layerName: "Sale Badge" },
        { type: "Textbox", left: 60, top: 67, width: 200, text: "SALE -30%", fontSize: 20, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Badge Text" },
        { type: "Textbox", left: 60, top: 1260, width: 960, text: "The Product Name", fontSize: 48, fontFamily: "Inter", fontWeight: "bold", fill: "#1c1917", layerName: "Product Name" },
        { type: "Textbox", left: 60, top: 1330, width: 960, text: "Short product description goes here. Highlight the key benefit that makes people want to buy.", fontSize: 20, fontFamily: "Inter", fill: "#78716c", lineHeight: 1.5, layerName: "Description" },
        { type: "Textbox", left: 60, top: 1460, width: 300, text: "$49.99", fontSize: 20, fontFamily: "Inter", fill: "#a8a29e", layerName: "Original Price" },
        { type: "Textbox", left: 60, top: 1500, width: 300, text: "$34.99", fontSize: 48, fontFamily: "Inter", fontWeight: "bold", fill: "#dc2626", layerName: "Sale Price" },
        { type: "Rect", left: 60, top: 1620, width: 960, height: 80, fill: "#1c1917", rx: 40, ry: 40, layerName: "CTA Button" },
        { type: "Textbox", left: 60, top: 1636, width: 960, text: "SHOP NOW", fontSize: 28, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 60, top: 1760, width: 960, text: "Free shipping on orders over $50", fontSize: 16, fontFamily: "Inter", fill: "#a8a29e", textAlign: "center", layerName: "Shipping Note" },
      ],
      background: "#fafaf9",
    },
  },
  // ── FB AD: BENEFIT STACK ────────────────────────────────
  {
    id: "builtin-benefit-stack",
    name: "Benefit Stack",
    category: "facebook",
    width: 1200,
    height: 628,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1200, height: 628, fill: "#0f172a", selectable: false, evented: false },
        { type: "Rect", left: 0, top: 0, width: 480, height: 628, fill: "#1e293b", layerName: "Left Column" },
        { type: "Rect", left: 40, top: 40, width: 400, height: 548, fill: "#0f172a", rx: 16, ry: 16, layerName: "Product Image Area" },
        { type: "Textbox", left: 40, top: 280, width: 400, text: "Product\nImage", fontSize: 28, fontFamily: "Inter", fill: "#334155", textAlign: "center", layerName: "Placeholder" },
        { type: "Textbox", left: 520, top: 40, width: 640, text: "Everything you need.\nNothing you don't.", fontSize: 40, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", lineHeight: 1.2, layerName: "Headline" },
        { type: "Textbox", left: 520, top: 180, width: 640, text: "✓  Clinically proven formula\n✓  Results in 14 days\n✓  100% natural ingredients\n✓  Dermatologist approved\n✓  30-day money back guarantee", fontSize: 22, fontFamily: "Inter", fill: "#94a3b8", lineHeight: 2.2, layerName: "Benefits" },
        { type: "Rect", left: 520, top: 520, width: 280, height: 60, fill: "#4f46e5", rx: 30, ry: 30, layerName: "CTA Button" },
        { type: "Textbox", left: 520, top: 533, width: 280, text: "Get Started", fontSize: 22, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "CTA Text" },
        { type: "Textbox", left: 830, top: 540, width: 330, text: "Starting at $29/mo", fontSize: 18, fontFamily: "Inter", fill: "#64748b", layerName: "Price" },
      ],
      background: "#0f172a",
    },
  },
  // ── INSTAGRAM CAROUSEL COVER ────────────────────────────
  {
    id: "builtin-carousel-cover",
    name: "Carousel Cover",
    category: "instagram",
    width: 1080,
    height: 1080,
    thumbnail: "",
    fonts: ["Poppins", "Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#18181b", selectable: false, evented: false },
        { type: "Rect", left: 60, top: 60, width: 960, height: 960, fill: "#27272a", rx: 32, ry: 32, layerName: "Inner Card" },
        { type: "Textbox", left: 120, top: 160, width: 840, text: "5 Things\nYou're Doing\nWrong", fontSize: 80, fontFamily: "Poppins", fontWeight: "bold", fill: "#ffffff", textAlign: "center", lineHeight: 1.05, layerName: "Headline" },
        { type: "Rect", left: 380, top: 640, width: 320, height: 50, fill: "#4f46e5", rx: 25, ry: 25, layerName: "Topic Badge" },
        { type: "Textbox", left: 380, top: 650, width: 320, text: "SKINCARE", fontSize: 20, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", charSpacing: 300, layerName: "Topic Text" },
        { type: "Textbox", left: 120, top: 760, width: 840, text: "Swipe to learn what dermatologists\nactually recommend →", fontSize: 22, fontFamily: "Inter", fill: "#a1a1aa", textAlign: "center", lineHeight: 1.4, layerName: "Swipe CTA" },
        { type: "Textbox", left: 120, top: 900, width: 840, text: "@yourbrand", fontSize: 20, fontFamily: "Inter", fill: "#52525b", textAlign: "center", layerName: "Handle" },
      ],
      background: "#18181b",
    },
  },
  // ── LINKEDIN EVENT / WEBINAR ────────────────────────────
  {
    id: "builtin-linkedin-event",
    name: "LinkedIn Event",
    category: "linkedin",
    width: 1200,
    height: 627,
    thumbnail: "",
    fonts: ["Inter"],
    canvasJSON: {
      version: "6.0.0",
      objects: [
        { type: "Rect", left: 0, top: 0, width: 1200, height: 627, fill: "#1e293b", selectable: false, evented: false },
        { type: "Rect", left: 0, top: 0, width: 1200, height: 6, fill: "#3b82f6", layerName: "Top Accent" },
        { type: "Textbox", left: 80, top: 40, width: 300, text: "LIVE WEBINAR", fontSize: 16, fontFamily: "Inter", fontWeight: "bold", fill: "#3b82f6", charSpacing: 400, layerName: "Label" },
        { type: "Textbox", left: 80, top: 80, width: 700, text: "The Future of\nAI in Marketing", fontSize: 56, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", lineHeight: 1.15, layerName: "Title" },
        { type: "Textbox", left: 80, top: 280, width: 700, text: "Join industry leaders as we explore how artificial intelligence is transforming digital marketing strategies.", fontSize: 20, fontFamily: "Inter", fill: "#94a3b8", lineHeight: 1.5, layerName: "Description" },
        { type: "Rect", left: 80, top: 400, width: 280, height: 50, fill: "#3b82f6", rx: 8, ry: 8, layerName: "Date Badge" },
        { type: "Textbox", left: 80, top: 410, width: 280, text: "📅  April 25, 2PM ET", fontSize: 18, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Date" },
        { type: "Rect", left: 380, top: 400, width: 200, height: 50, fill: "#1e40af", rx: 8, ry: 8, layerName: "Register Button" },
        { type: "Textbox", left: 380, top: 410, width: 200, text: "Register Free →", fontSize: 16, fontFamily: "Inter", fontWeight: "bold", fill: "#ffffff", textAlign: "center", layerName: "Register Text" },
        // Speaker placeholders
        { type: "Circle", left: 860, top: 80, radius: 60, fill: "#334155", layerName: "Speaker 1 Photo" },
        { type: "Textbox", left: 820, top: 210, width: 200, text: "Speaker Name\nTitle, Company", fontSize: 14, fontFamily: "Inter", fill: "#94a3b8", textAlign: "center", layerName: "Speaker 1 Info" },
        { type: "Circle", left: 1040, top: 80, radius: 60, fill: "#334155", layerName: "Speaker 2 Photo" },
        { type: "Textbox", left: 1000, top: 210, width: 200, text: "Speaker Name\nTitle, Company", fontSize: 14, fontFamily: "Inter", fill: "#94a3b8", textAlign: "center", layerName: "Speaker 2 Info" },
        { type: "Textbox", left: 80, top: 540, width: 1040, text: "yourbrand.com  |  Free • 45 min • Q&A included", fontSize: 14, fontFamily: "Inter", fill: "#475569", layerName: "Footer Info" },
      ],
      background: "#1e293b",
    },
  },
];
