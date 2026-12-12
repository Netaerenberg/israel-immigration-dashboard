// טעינת הנתונים המשותפת לכל העמודים. כל קובץ נטען פעם אחת ונשמר בזיכרון.
import { useEffect, useState } from "react";
import type { CubeFile, FilterState, Meta, OlimRow } from "./types";

const url = (file: string) => `${import.meta.env.BASE_URL}data/${file}`;

async function fetchJson<T>(file: string): Promise<T> {
  const res = await fetch(url(file));
  if (!res.ok) throw new Error(`לא הצלחנו לטעון את ${file} (${res.status})`);
  return res.json() as Promise<T>;
}

function decodeCube(cube: CubeFile): OlimRow[] {
  const { dims, columns: c } = cube;
  return c.n.map((n, i) => ({
    country: dims.country[c.country[i]],
    subcont: dims.subcont[c.country[i]],
    year: c.year[i],
    month: c.month[i],
    gender: dims.gender[c.gender[i]],
    ageBand: c.ageBand[i],
    peri: c.peri[i] || null,
    socio: c.socio[i] || null,
    n,
  }));
}

let rowsPromise: Promise<OlimRow[]> | null = null;
let metaPromise: Promise<Meta> | null = null;

const loadRows = () => (rowsPromise ??= fetchJson<CubeFile>("olim_cube.json").then(decodeCube));
const loadMeta = () => (metaPromise ??= fetchJson<Meta>("meta.json"));

type Loadable<T> = { data: T | null; error: string | null };

function useLoad<T>(loader: () => Promise<T>): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ data: null, error: null });
  useEffect(() => {
    let alive = true;
    loader()
      .then((data) => alive && setState({ data, error: null }))
      .catch((e: Error) => alive && setState({ data: null, error: e.message }));
    return () => {
      alive = false;
    };
  }, [loader]);
  return state;
}

/** כל שורות הסיכום. */
export const useOlim = () => useLoad(loadRows);
/** מספרים כלליים (סה"כ עולים, טווח שנים וכו'). */
export const useMeta = () => useLoad(loadMeta);

/** מחזיר רק את השורות שעוברות את המסננים. */
export function applyFilters(rows: OlimRow[], f: FilterState): OlimRow[] {
  return rows.filter(
    (r) =>
      r.year >= f.years[0] &&
      r.year <= f.years[1] &&
      f.genders.includes(r.gender) &&
      r.ageBand >= f.ages[0] &&
      r.ageBand <= f.ages[1],
  );
}

/** סכום העולים לפי מפתח. למשל: sumBy(rows, r => r.year). */
export function sumBy<K>(rows: OlimRow[], key: (r: OlimRow) => K): Map<K, number> {
  const out = new Map<K, number>();
  for (const r of rows) {
    const k = key(r);
    out.set(k, (out.get(k) ?? 0) + r.n);
  }
  return out;
}

/** סך כל העולים בשורות. */
export const total = (rows: OlimRow[]) => rows.reduce((s, r) => s + r.n, 0);
