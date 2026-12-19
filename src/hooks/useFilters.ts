// מצב המסננים המשותפים של עמוד אחד. כל עמוד מחזיק מצב משלו, כך שבחירה בעמוד אחד לא משפיעה על אחר.
import { useCallback, useMemo, useState } from "react";
import type { FilterState, Meta } from "../lib/types";

export function useFilters(meta: Meta | null, genders: string[]) {
  const [changed, setChanged] = useState<FilterState | null>(null); // null = ברירת המחדל
  const defaults = useMemo<FilterState | null>(
    () => meta && { years: meta.years, genders, ages: [meta.ageBands[0], meta.ageBands[meta.ageBands.length - 1]] },
    [meta, genders],
  );
  const reset = useCallback(() => setChanged(null), []);
  return { filters: changed ?? defaults, setFilters: setChanged, reset, isDefault: changed === null };
}
