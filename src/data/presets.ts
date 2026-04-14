import type { CanvasPreset } from "@/types/editor";

export const canvasPresets: CanvasPreset[] = [
  { name: "Instagram Post", width: 1080, height: 1080, category: "instagram" },
  { name: "Instagram Story", width: 1080, height: 1920, category: "instagram" },
  { name: "Instagram Reel Cover", width: 1080, height: 1920, category: "instagram" },
  { name: "Facebook Feed Ad", width: 1200, height: 628, category: "facebook" },
  { name: "Facebook Post", width: 940, height: 788, category: "facebook" },
  { name: "Facebook Story", width: 1080, height: 1920, category: "facebook" },
  { name: "Facebook Cover", width: 820, height: 312, category: "facebook" },
  { name: "Twitter/X Post", width: 1200, height: 675, category: "twitter" },
  { name: "LinkedIn Post", width: 1200, height: 627, category: "linkedin" },
  { name: "LinkedIn Banner", width: 1584, height: 396, category: "linkedin" },
  { name: "YouTube Thumbnail", width: 1280, height: 720, category: "youtube" },
  { name: "Pinterest Pin", width: 1000, height: 1500, category: "pinterest" },
];
