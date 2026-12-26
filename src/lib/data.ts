// טעינת הנתונים המשותפת לכל העמודים. כל קובץ נטען פעם אחת ונשמר בזיכרון.
// הנתונים ברמת העולה הבודד: כל איבר במערך שמחזיר useOlim() הוא עולה אחד.
import { useCallback, useEffect, useState } from "react";
import type { Country, FilterState, Meta, Oleh, OlimFile, PopulationShares, Town } from "./types";

const url = (file: string) => `${import.meta.env.BASE_URL}data/${file}`;

async function fetchJson<T>(file: string): Promise<T> {
  const res = await fetch(url(file));
  if (!res.ok) throw new Error(`לא הצלחנו לטעון את ${file} (${res.status})`);
  return res.json() as Promise<T>;
}

/** צירוף טבלת העובדות לטבלאות הממד (כמו JOIN). */
function decode(file: OlimFile, towns: Town[], countries: Country[], meta: Meta): Oleh[] {
  const c = file.columns;
  const out: Oleh[] = new Array(c.town.length);
  for (let i = 0; i < out.length; i++) {
    const t = towns[c.town[i]];
    const k = countries[c.country[i]];
    const p = t.peri[c.periYear[i]] ?? null;
    const s = t.socio[c.socioYear[i]] ?? null;
    const age = c.age[i];
    out[i] = {
      town: t.name,
      district: t.district,
      country: k.name,
      subcont: k.subcont,
      year: c.year[i],
      month: c.month[i],
      gender: file.genders[c.gender[i]],
      age,
      ageBand: Math.min(Math.floor(age / meta.ageBand) * meta.ageBand, meta.ageTop),
      peri: p ? p[0] : null,
      periValue: p ? p[1] : null,
      periIndex: c.periYear[i],
      socio: s ? s[0] : null,
      socioValue: s ? s[1] : null,
      lat: t.lat ?? null,
      lon: t.lon ?? null,
      socioIndex: c.socioYear[i],
      job: file.jobs[c.job[i]],
    };
  }
  return out;
}

let metaP: Promise<Meta> | null = null;
let townsP: Promise<Town[]> | null = null;
let countriesP: Promise<Country[]> | null = null;
let olimP: Promise<Oleh[]> | null = null;

const loadMeta = () => (metaP ??= fetchJson<Meta>("meta.json"));
const loadTowns = () => (townsP ??= fetchJson<Town[]>("towns.json"));
const loadCountries = () => (countriesP ??= fetchJson<Country[]>("countries.json"));
const loadOlim = () =>
  (olimP ??= Promise.all([fetchJson<OlimFile>("olim.json"), loadTowns(), loadCountries(), loadMeta()]).then(
    ([f, t, k, m]) => decode(f, t, k, m),
  ));

const sharesP = new Map<string, Promise<PopulationShares>>();
function loadPopulationShares(file: string): Promise<PopulationShares> {
  let p = sharesP.get(file);
  if (!p) sharesP.set(file, (p = fetchJson<PopulationShares>(file)));
  return p;
}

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

/** כל העולים: איבר לכל עולה, כולל היישוב, הארץ ושני המדדים. */
export const useOlim = () => useLoad(loadOlim);
/** טבלת היישובים (902 יישובים ו"לא ידוע"), עם האשכול והערך של כל מדד לפי שנה. */
export const useTowns = () => useLoad(loadTowns);
/** טבלת ארצות המוצא, מהשכיחה לנדירה. */
export const useCountries = () => useLoad(loadCountries);
/** מספרים כלליים (סה"כ עולים, טווח שנים וכו'). */
export const useMeta = () => useLoad(loadMeta);
/** שיעור כלל האוכלוסייה בכל אשכול, לפי שנת מדד. */
export const usePopulationShares = (file: "peri_population.json" | "socio_population.json") =>
  useLoad(useCallback(() => loadPopulationShares(file), [file]));

/** מחזיר רק את העולים שעוברים את המסננים. */
export function applyFilters(rows: Oleh[], f: FilterState): Oleh[] {
  return rows.filter(
    (r) =>
      f.genders.includes(r.gender) &&
      r.ageBand >= f.ages[0] &&
      r.ageBand <= f.ages[1],
  );
}

/** מספר העולים לפי מפתח. למשל: countBy(rows, r => r.year). */
export function countBy<K>(rows: Oleh[], key: (r: Oleh) => K): Map<K, number> {
  const out = new Map<K, number>();
  for (const r of rows) {
    const k = key(r);
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

/**
 * התפלגות האוכלוסייה בין האשכולות, להשוואה לעולים שבשורות.
 * כל עולה משויך למדד של שנת עלייתו. כשהשורות שייכות לכמה מדדים, זה ממוצע של המדדים משוקלל לפי מספר
 * העולים בכל אחד, כלומר ההתפלגות הצפויה אילו העולים היו מתפזרים בכל תקופה כמו האוכלוסייה.
 */
export function populationBaseline(rows: Oleh[], indexOf: (r: Oleh) => number, population: PopulationShares): number[] {
  const out = new Array<number>(10).fill(0);
  for (const [index, n] of countBy(rows, indexOf)) {
    const weight = n / rows.length;
    population[String(index)].forEach((share, k) => { out[k] += share * weight; });
  }
  return out;
}

/** שנות המדד שמיוצגות בשורות, בסדר עולה. */
export const indexYears = (rows: Oleh[], indexOf: (r: Oleh) => number) =>
  [...new Set(rows.map(indexOf))].sort((a, b) => a - b);

/** מספר העולים בשורות. */
export const total = (rows: Oleh[]) => rows.length;
