// מסנני התקופה של שאלות 1 ו-2: תקופה לפי מדד הלמ"ס, ושנת עלייה בתוך התקופה.
// רכיב אחד לשני העמודים, כדי שפאנל הסינון ייראה ויתנהג אותו דבר. המצב עצמו ב-usePeriodFilter.
import { Box, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { FilterSection } from "./Filters";

export interface Period {
  index: number; // שנת המדד
  years: readonly [number, number];
  label: string; // לכותרות ולהסברים: "2015-2019 (מדד 2015)"
}

interface PeriodFiltersProps {
  periods: Period[];
  period: Period;
  onPeriod: (period: Period) => void;
  /** null = כל שנות התקופה. */
  year: number | null;
  onYear: (year: number | null) => void;
}

const yearsOf = ({ years: [first, last] }: Period) => Array.from({ length: last - first + 1 }, (_, i) => first + i);

export default function PeriodFilters({ periods, period, onPeriod, year, onYear }: PeriodFiltersProps) {
  const years = yearsOf(period);
  return (
    <>
      <FilterSection title="תקופה (לפי מדד הלמ״ס)">
        <ToggleButtonGroup
          exclusive size="small" color="primary" aria-label="תקופה"
          value={period.index}
          onChange={(_, index: number | null) => {
            const next = periods.find((p) => p.index === index);
            if (next) onPeriod(next); // לחיצה על התקופה הנוכחית לא מבטלת אותה
          }}
          sx={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}
        >
          {periods.map((p) => (
            <ToggleButton key={p.index} value={p.index} aria-label={p.label} sx={{ flexDirection: "column" }}>
              <span>{p.years[0]}-{p.years[1]}</span>
              <Box component="span" sx={{ fontSize: "0.72rem", fontWeight: 400, color: "text.secondary", whiteSpace: "nowrap" }}>מדד {p.index}</Box>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </FilterSection>
      <FilterSection title="שנת עלייה">
        <ToggleButtonGroup
          exclusive size="small" color="primary" aria-label="שנת עלייה"
          value={year ?? "all"}
          onChange={(_, v: number | "all" | null) => v !== null && onYear(v === "all" ? null : v)}
          sx={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(years.length + 1, 4)}, 1fr)` }}
        >
          <ToggleButton value="all" sx={{ px: 0 }}>הכול</ToggleButton>
          {years.map((y) => <ToggleButton key={y} value={y} sx={{ px: 0 }}>{y}</ToggleButton>)}
        </ToggleButtonGroup>
      </FilterSection>
    </>
  );
}
