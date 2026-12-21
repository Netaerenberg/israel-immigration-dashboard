// מצב פאנל הסינון (שנים, מין וגיל), משותף לכל עמודי השאלות.
// המצב נשמר ברכיב המסגרת (AppLayout), ולכן מעבר בין עמודים לא מאפס את הבחירה.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { FilterState, Meta } from "../lib/types";

interface Shared {
  years: number[];
  setYears: (years: number[]) => void;
  changed: FilterState | null; // null = ברירת המחדל
  setChanged: (f: FilterState | null) => void;
}

const FilterContext = createContext<Shared | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [years, setYears] = useState<number[]>([]); // ריק = כל השנים
  const [changed, setChanged] = useState<FilterState | null>(null);
  const value = useMemo(() => ({ years, setYears, changed, setChanged }), [years, changed]);
  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

function useShared() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error("FilterProvider חסר");
  return ctx;
}

/** השנים שנבחרו בפאנל הסינון. רשימה ריקה = כל השנים. */
export function useYears(): [number[], (years: number[]) => void] {
  const { years, setYears } = useShared();
  return [years, setYears];
}

/** מסנני המין והגיל. */
export function useFilters(meta: Meta | null, genders: string[]) {
  const { changed, setChanged } = useShared();
  const defaults = useMemo<FilterState | null>(
    () => meta && { genders, ages: [meta.ageBands[0], meta.ageBands[meta.ageBands.length - 1]] },
    [meta, genders],
  );
  const reset = useCallback(() => setChanged(null), [setChanged]);
  return { filters: changed ?? defaults, setFilters: setChanged, reset, isDefault: changed === null };
}
