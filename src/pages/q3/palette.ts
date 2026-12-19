// שפת הצבעים של שאלה 3: גוון = אזור מוצא, בהירות = תקופה. ההסבר המלא בראש Q3Trends.tsx.
import { OTHER_COLOR, OTHER_LABEL } from "../../lib/theme";
import type { Oleh } from "../../lib/types";
import type { Unit } from "./periods";

export const NEUTRAL = "#5B4B9E"; // כלל העולים (בלי ארץ נבחרת): סגול-כחול, צבע שאינו שייך לאף אזור
export const LIGHT = 0.62; // כמה להבהיר את הצבע עבור התקופה שלפני

// ---------- שפת הצבעים ----------

export interface Region { name: string; hue: string; subs: string[] }
export const REGIONS: Region[] = [
  { name: "מזרח אירופה", hue: "#0072B2", subs: ["מזרח אירופה"] },
  { name: "מערב אירופה", hue: "#E69F00", subs: ["מערב אירופה"] },
  { name: "צפון אמריקה", hue: "#009E73", subs: ["צפון אמריקה"] },
  { name: "דרום אמריקה", hue: "#CC79A7", subs: ["דרום אמריקה"] },
  { name: "אפריקה", hue: "#D55E00", subs: ["שאר אפריקה", "ארצות ערב אפריקה"] },
  { name: "אסיה, אוקיאניה ואחרות", hue: "#7B8794", subs: [] }, // כל השאר
];
export const regionOf = (subcont: string) => REGIONS.find((g) => g.subs.includes(subcont)) ?? REGIONS[REGIONS.length - 1];

/** מערבב צבע עם לבן: t=0 הצבע עצמו, t=1 לבן. */
export function tint(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
// גוונים בתוך אזור: הארץ הגדולה בצבע המלא, והבאות בהירות יותר (עד 4 רמות שאפשר להבחין ביניהן)
export const SHADES = [0, 0.28, 0.48, 0.64];

export interface Palette {
  color: (name: string) => string; // גוון הארץ או האזור
  region: (name: string) => Region; // האזור שאליו שייכים
}

/** בונה את מפת הצבעים: לכל אזור גוון, ולארצות שבו גוונים לפי הגודל. */
export function buildPalette(rows: Oleh[], unit: Unit): Palette {
  const count = new Map<string, number>();
  const subOf = new Map<string, string>();
  for (const r of rows) {
    const k = unit === "country" ? r.country : r.subcont;
    count.set(k, (count.get(k) ?? 0) + 1);
    subOf.set(k, r.subcont);
  }
  const region = (k: string) => regionOf(subOf.get(k) ?? "");
  const rank = new Map<Region, number>();
  const colors = new Map<string, string>();
  for (const k of [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)!)) {
    const g = region(k);
    const i = rank.get(g) ?? 0;
    rank.set(g, i + 1);
    colors.set(k, tint(g.hue, SHADES[Math.min(i, SHADES.length - 1)]));
  }
  return {
    color: (k) => (k === OTHER_LABEL ? OTHER_COLOR : colors.get(k) ?? REGIONS[REGIONS.length - 1].hue),
    region,
  };
}
