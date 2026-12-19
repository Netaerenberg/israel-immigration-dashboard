// נתונים של שאלה 3: שיעור כל ארץ (או אזור) בשתי התקופות.
import { OTHER_LABEL } from "../../lib/theme";
import type { Oleh } from "../../lib/types";

export const TOP = 10; // מספר הארצות (או האזורים) בתרשים המשקולות
export const ALL = "כלל העולים";

export interface Bell {
  name: string;
  now: number; // שיעור בתקופה שנבחרה
  prev: number; // שיעור בתקופה שלפני
  nNow: number;
  nPrev: number;
}

export function buildDumbbell(now: Oleh[], prev: Oleh[], key: (r: Oleh) => string): Bell[] {
  const count = (rs: Oleh[]) => {
    const m = new Map<string, number>();
    for (const r of rs) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
    return m;
  };
  const a = count(now);
  const b = count(prev);
  const totA = now.length || 1;
  const totB = prev.length || 1;
  const names = [...new Set([...a.keys(), ...b.keys()])];
  const both = (k: string) => (a.get(k) ?? 0) / totA + (b.get(k) ?? 0) / totB;
  const top = names.sort((x, y) => both(y) - both(x)).slice(0, TOP);
  const bells = top.map((name) => ({
    name, nNow: a.get(name) ?? 0, nPrev: b.get(name) ?? 0,
    now: (a.get(name) ?? 0) / totA, prev: (b.get(name) ?? 0) / totB,
  }));
  if (names.length > TOP) {
    const nNow = now.length - bells.reduce((s, x) => s + x.nNow, 0);
    const nPrev = prev.length - bells.reduce((s, x) => s + x.nPrev, 0);
    bells.push({ name: OTHER_LABEL, nNow, nPrev, now: nNow / totA, prev: nPrev / totB });
  }
  return bells;
}
