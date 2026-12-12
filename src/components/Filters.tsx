// מסנני שנה, מין וגיל. כל עמוד מחזיק את המצב שלו (useFilters), כך שבחירה בעמוד
// אחד לא משפיעה על עמוד אחר.
import { useState } from "react";
import type { FilterState, Meta } from "../lib/types";

export function useFilters(meta: Meta | null, genders: string[]) {
  const [state, setState] = useState<FilterState | null>(null);
  const defaults: FilterState | null = meta && {
    years: meta.years,
    genders,
    ages: [meta.ageBands[0], meta.ageBands[meta.ageBands.length - 1]],
  };
  return [state ?? defaults, setState] as const;
}

interface FiltersProps {
  meta: Meta;
  genders: string[];
  value: FilterState;
  onChange: (f: FilterState) => void;
  hideYears?: boolean;
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const ageLabel = (a: number, last: number) => (a === last ? `${a} ומעלה` : `${a}-${a + 4}`);

export default function Filters({ meta, genders, value, onChange, hideYears = false }: FiltersProps) {
  const years = range(meta.years[0], meta.years[1]);
  const lastAge = meta.ageBands[meta.ageBands.length - 1];
  const set = (patch: Partial<FilterState>) => onChange({ ...value, ...patch });

  const toggleGender = (g: string) => {
    const next = value.genders.includes(g) ? value.genders.filter((x) => x !== g) : [...value.genders, g];
    if (next.length) set({ genders: next }); // לא מאפשרים לבטל את כולם
  };

  return (
    <aside className="filters" aria-label="סינון">
      <h3>סינון</h3>

      {!hideYears && <fieldset>
        <legend>שנות עלייה</legend>
        <select value={value.years[0]} onChange={(e) => set({ years: [+e.target.value, Math.max(+e.target.value, value.years[1])] })}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <span> עד </span>
        <select value={value.years[1]} onChange={(e) => set({ years: [Math.min(value.years[0], +e.target.value), +e.target.value] })}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </fieldset>}

      <fieldset>
        <legend>מין</legend>
        {genders.map((g) => (
          <label key={g} className="check">
            <input type="checkbox" checked={value.genders.includes(g)} onChange={() => toggleGender(g)} />
            {g}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>גיל בעת העלייה</legend>
        <select value={value.ages[0]} onChange={(e) => set({ ages: [+e.target.value, Math.max(+e.target.value, value.ages[1])] })}>
          {meta.ageBands.map((a) => <option key={a} value={a}>{ageLabel(a, lastAge)}</option>)}
        </select>
        <span> עד </span>
        <select value={value.ages[1]} onChange={(e) => set({ ages: [Math.min(value.ages[0], +e.target.value), +e.target.value] })}>
          {meta.ageBands.map((a) => <option key={a} value={a}>{ageLabel(a, lastAge)}</option>)}
        </select>
      </fieldset>
    </aside>
  );
}
