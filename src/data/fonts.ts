export const googleFonts = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Montserrat",
  "Poppins",
  "Lato",
  "Oswald",
  "Raleway",
  "Playfair Display",
  "Merriweather",
  "Nunito",
  "Source Sans 3",
  "PT Sans",
  "Rubik",
  "Work Sans",
  "Bebas Neue",
  "DM Sans",
  "Archivo Black",
  "Space Grotesk",
  "Outfit",
  "Sora",
  "Barlow",
  "Lexend",
  "Plus Jakarta Sans",
  "Crimson Text",
  "Bitter",
  "Libre Baskerville",
  "Cormorant Garamond",
  "Abril Fatface",
  "Pacifico",
];

export function getFontUrl(fonts: string[]): string {
  const families = fonts
    .map((f) => `family=${f.replace(/ /g, "+")}:wght@400;500;600;700`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

let allFontsLoaded = false;

/**
 * Preload all Google Fonts so the font picker can show previews.
 * Called once on editor mount.
 */
export function preloadAllFonts(): void {
  if (allFontsLoaded || typeof window === "undefined") return;
  allFontsLoaded = true;
  const link = document.createElement("link");
  link.href = getFontUrl(googleFonts);
  link.rel = "stylesheet";
  document.head.appendChild(link);
}
