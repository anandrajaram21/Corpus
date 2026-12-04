export const siteConfig = {
  name: "Corpus",
  tagline: "Private portfolio and goal tracking for Indian investors.",
  description:
    "Track mutual funds and stocks, XIRR, SIPs and goal progress in one private workspace. Live NAVs from MFAPI and Yahoo Finance.",
} as const;

/** localStorage key for the light/dark preference. */
export const THEME_STORAGE_KEY = "corpus-theme";
/** Key used before the rename; still read so existing preferences survive. */
export const LEGACY_THEME_STORAGE_KEY = "finmaxxing-theme";
