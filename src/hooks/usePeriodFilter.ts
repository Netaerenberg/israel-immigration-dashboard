// מצב מסנן התקופה של עמוד שמשווה למדד של הלמ"ס (שאלות 1 ו-2): תקופה לפי שנת מדד, ובתוכה שנת עלייה.
import { useCallback, useState } from "react";
import type { Period } from "../components/PeriodFilters";
import type { Oleh } from "../lib/types";

export function usePeriodFilter(initial: Period) {
  const [period, setPeriod] = useState(initial);
  const [year, setYear] = useState<number | null>(null); // null = כל שנות התקופה

  const choosePeriod = (p: Period) => {
    setPeriod(p);
    setYear(null); // השנה שנבחרה לא שייכת לתקופה החדשה
  };
  const inPeriod = useCallback(
    (r: Oleh) => (year === null ? r.year >= period.years[0] && r.year <= period.years[1] : r.year === year),
    [period, year],
  );
  const label = year === null ? period.label : `${year} (מדד ${period.index})`;

  return { period, year, choosePeriod, setYear, inPeriod, label };
}
