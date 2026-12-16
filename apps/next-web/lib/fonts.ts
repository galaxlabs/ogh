// Core fonts are loaded at runtime via Google Fonts stylesheet with local system
// fallbacks in app/globals.css so production builds work offline without fetching
// fonts.googleapis.com at compile time.
export const GOOGLE_CORE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&family=Ubuntu:wght@400;700&display=swap";

export const FONT_VARIABLES = "";

export type FontCategory = "naskh" | "nastaliq" | "kufi" | "ruqaa";

export interface FontChoice {
  label: string;
  variable: string;
  family: string;
  // When set, the picker loads this Google Fonts stylesheet on demand.
  googleCss?: string;
}

const gf = (family: string, weights: string) =>
  `https://fonts.googleapis.com/css2?family=${family}:wght@${weights}&display=swap`;

// Font options per language. `variable` names map to CSS vars defined in
// globals.css (e.g. --font-amiri) that set the font-family for the chosen style.
export const LANGUAGE_FONTS: Record<string, { default: FontChoice; options: FontChoice[] }> = {
  en: {
    default: { label: "Ubuntu", variable: "--font-ubuntu", family: "Ubuntu, system-ui, sans-serif" },
    options: [
      { label: "Ubuntu", variable: "--font-ubuntu", family: "Ubuntu, system-ui, sans-serif" },
    ],
  },
  ur: {
    default: { label: "Noto Naskh Urdu (Web Naskh)", variable: "--font-noto-naskh", family: "var(--font-noto-naskh)" },
    options: [
      { label: "Noto Naskh Urdu (Web Naskh)", variable: "--font-noto-naskh", family: "var(--font-noto-naskh)" },
      // A local font: used when the reader has it installed (most Urdu readers do); otherwise Naskh.
      { label: "Jameel Noori Nastaleeq (if installed)", variable: "--font-jameel", family: "var(--font-urdu-reading)" },
      { label: "Noto Nastaliq Urdu (Nastaliq)", variable: "--font-noto-nastaliq", family: '"Noto Nastaliq Urdu", var(--font-noto-naskh)', googleCss: gf("Noto+Nastaliq+Urdu", "400;700") },
      { label: "Gulzar (Nastaliq Display)", variable: "--font-gulzar", family: '"Gulzar", var(--font-noto-naskh)', googleCss: gf("Gulzar", "400") },
      { label: "Lateef (Naskh Long-form)", variable: "--font-lateef", family: '"Lateef", var(--font-noto-naskh)', googleCss: gf("Lateef", "400;700") },
    ],
  },
  ar: {
    default: { label: "Noto Naskh Arabic", variable: "--font-noto-naskh", family: "var(--font-noto-naskh)" },
    options: [
      { label: "Noto Naskh Arabic (Modern)", variable: "--font-noto-naskh", family: "var(--font-noto-naskh)" },
      { label: "Amiri (Traditional Naskh)", variable: "--font-amiri", family: '"Amiri", var(--font-noto-naskh)', googleCss: gf("Amiri", "400;700") },
      { label: "Scheherazade New (Classical)", variable: "--font-scheherazade", family: '"Scheherazade New", var(--font-noto-naskh)', googleCss: gf("Scheherazade+New", "400;700") },
      { label: "Lateef (Long-form Naskh)", variable: "--font-lateef", family: '"Lateef", var(--font-noto-naskh)', googleCss: gf("Lateef", "400;700") },
      { label: "Reem Kufi (Kufi)", variable: "--font-reem-kufi", family: '"Reem Kufi", var(--font-noto-naskh)', googleCss: gf("Reem+Kufi", "400;700") },
      { label: "Aref Ruqaa (Ruqaa)", variable: "--font-aref-ruqaa", family: '"Aref Ruqaa", var(--font-noto-naskh)', googleCss: gf("Aref+Ruqaa", "400;700") },
    ],
  },
};
