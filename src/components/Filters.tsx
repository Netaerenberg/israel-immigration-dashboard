// פאנל הסינון: שנים, מין וגיל. כל עמוד מחזיק את המצב שלו (useFilters), כך שבחירה בעמוד
// אחד לא משפיעה על עמוד אחר. עמוד יכול להוסיף מסננים משלו בראש הפאנל (extra), ולהסתיר
// את מסנן השנים (hideYears) כשהוא מציג בורר שנים משלו.
import { useState, type ReactNode } from "react";
import { Box, Checkbox, Divider, FormControlLabel, Paper, Slider, Typography } from "@mui/material";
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
  extra?: ReactNode;
}

/** כותרת ותוכן של מסנן אחד בפאנל. עמודים משתמשים בו גם למסננים שלהם. */
export function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ mb: 2.25 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>{title}</Typography>
      {children}
    </Box>
  );
}

const ageLabel = (a: number, last: number) => (a === last ? `${a} ומעלה` : `${a}-${a + 4}`);

export default function Filters({ meta, genders, value, onChange, hideYears = false, extra }: FiltersProps) {
  const lastAge = meta.ageBands[meta.ageBands.length - 1];
  const set = (patch: Partial<FilterState>) => onChange({ ...value, ...patch });

  const toggleGender = (g: string) => {
    const next = value.genders.includes(g) ? value.genders.filter((x) => x !== g) : [...value.genders, g];
    if (next.length) set({ genders: next }); // לא מאפשרים לבטל את כולם
  };

  return (
    <Paper
      component="aside"
      aria-label="סינון"
      variant="outlined"
      sx={{
        width: 260, flexShrink: 0, p: 2, position: "sticky", top: 16, bgcolor: "#F8F9FA",
        "@media (max-width: 800px)": { width: "100%", position: "static" },
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1.05rem", mb: 1.5 }}>סינון</Typography>

      {extra}
      {extra && <Divider sx={{ mb: 2 }} />}

      {!hideYears && (
        <FilterSection title={`שנות עלייה: ${value.years[0]}-${value.years[1]}`}>
          <Box sx={{ px: 1 }}>
            <Slider
              size="small"
              min={meta.years[0]}
              max={meta.years[1]}
              step={1}
              marks={[{ value: meta.years[0], label: String(meta.years[0]) }, { value: meta.years[1], label: String(meta.years[1]) }]}
              value={value.years}
              onChange={(_, v) => set({ years: v as [number, number] })}
              getAriaLabel={() => "שנות עלייה"}
              valueLabelDisplay="auto"
            />
          </Box>
        </FilterSection>
      )}

      <FilterSection title="מין">
        {genders.map((g) => (
          <FormControlLabel
            key={g}
            sx={{ display: "flex", m: 0 }}
            control={<Checkbox size="small" checked={value.genders.includes(g)} onChange={() => toggleGender(g)} />}
            label={g}
          />
        ))}
      </FilterSection>

      <FilterSection
        title={`גיל בעת העלייה: ${value.ages[0]} עד ${value.ages[1] === lastAge ? `${lastAge} ומעלה` : value.ages[1] + 4}`}
      >
        <Box sx={{ px: 1 }}>
          <Slider
            size="small"
            min={meta.ageBands[0]}
            max={lastAge}
            step={meta.ageBands[1] - meta.ageBands[0]}
            marks={[{ value: meta.ageBands[0], label: String(meta.ageBands[0]) }, { value: lastAge, label: `${lastAge} ומעלה` }]}
            value={value.ages}
            onChange={(_, v) => set({ ages: v as [number, number] })}
            getAriaLabel={() => "גיל בעת העלייה"}
            valueLabelDisplay="auto"
            valueLabelFormat={(a) => ageLabel(a, lastAge)}
          />
        </Box>
      </FilterSection>
    </Paper>
  );
}
