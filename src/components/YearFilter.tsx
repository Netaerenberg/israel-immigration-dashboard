// מסנן שנות העלייה, זהה בכל העמודים: "הכול", או שנה אחת או יותר (גם לא רצופות).
import { ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { YEARS } from "../lib/constants";
import { FilterSection } from "./Filters";

const ALL_YEARS = "all";

interface YearFilterProps {
  /** השנים שנבחרו, בסדר עולה. רשימה ריקה = כל השנים. */
  value: number[];
  onChange: (years: number[]) => void;
}

export default function YearFilter({ value, onChange }: YearFilterProps) {
  const isAll = value.length === 0;
  const choose = (next: (number | typeof ALL_YEARS)[]) => {
    const years = YEARS.filter((y) => next.includes(y));
    // לחיצה על "הכול", ביטול השנה האחרונה וסימון כל השנים: כולם מחזירים ל"הכול"
    const toAll = (!isAll && next.includes(ALL_YEARS)) || years.length === YEARS.length;
    onChange(toAll ? [] : years);
  };
  return (
    <FilterSection title="שנת עלייה">
      <ToggleButtonGroup
        size="small" color="primary" aria-label="שנת עלייה"
        value={isAll ? [ALL_YEARS] : value} onChange={(_, next) => choose(next)}
        sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}
      >
        <ToggleButton value={ALL_YEARS} sx={{ px: 0 }}>הכול</ToggleButton>
        {YEARS.map((y) => <ToggleButton key={y} value={y} sx={{ px: 0 }}>{y}</ToggleButton>)}
      </ToggleButtonGroup>
      <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.75 }}>אפשר לסמן כמה שנים יחד.</Typography>
    </FilterSection>
  );
}
