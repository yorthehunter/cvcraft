// Themes and the style system (D-070). A theme is a layout + a token file; a
// variant's `style` adjusts it only through these curated options, so every
// combination stays readable, printable and parseable.

/**
 * Layouts for designed outputs: one column or two (D-072). More would be
 * non-standard for a resume; color, type and spacing vary through `style`.
 * The ATS export always uses the "ats" entry.
 */
export const THEMES = {
  portfolio: { title: "One column", layout: "single", tokens: "tokens.json", description: "Every section in one column, in your order." },
  columns: { title: "Two columns", layout: "columns", tokens: "themes/columns.json", description: "Summary, experience, projects and custom sections in the main column; education, skills, tools, certifications, courses and awards in a side column." },
  ats: { title: "ATS", layout: "ats", tokens: "tokens.json", description: "Fixed layout for applicant tracking systems; ignores theme and style." },
};
export const DESIGNED_THEMES = ["portfolio", "columns"];
export const DEFAULT_THEME = "portfolio";

/**
 * Font pairs. Each is tested to embed in PDFs with true weight names and to
 * extract as whole words (D-045, D-048); only static, correctly named files.
 */
export const FONT_PAIRS = {
  archivo: { title: "Archivo Black + Archivo", display: ["Archivo Black", "Arial Black", "sans-serif"], nameWeight: 400 },
  "archivo-plain": { title: "Archivo", display: ["Archivo", "Helvetica Neue", "Arial", "sans-serif"], nameWeight: 700 },
};

/** Type scale presets: base size for print/sheet and for phones, in px. */
export const SIZES = {
  compact: { title: "Compact", print: 12, flow: 15 }, // 9pt
  regular: { title: "Regular", print: 12.667, flow: 16 }, // 9.5pt
  airy: { title: "Airy", print: 13.333, flow: 17 }, // 10pt
};

/** Spacing presets: multipliers applied to every space token. */
export const DENSITIES = {
  tight: { title: "Tight", factor: 0.8 },
  regular: { title: "Regular", factor: 1 },
  loose: { title: "Loose", factor: 1.2 },
};

/** Accent palette; a custom hex is also allowed if it passes contrast (4.5:1 on white). */
export const PALETTE = {
  raspberry: { title: "Raspberry", hex: "#c4005c" },
  teal: { title: "Teal", hex: "#00756a" },
  indigo: { title: "Indigo", hex: "#3b3fb6" },
  ink: { title: "Ink", hex: "#1d2229" },
};

export const accentHex = (accent) => (accent ? PALETTE[accent]?.hex ?? accent : undefined);
