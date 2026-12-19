// המסננים של עמוד שאלה: המסננים של העמוד (extra), ואחריהם שנים, מין וגיל.
// במסך רחב: פאנל בצד שנשאר במקומו בזמן הגלילה. במסך צר: כפתור צף בתחתית המסך שפותח מגירה.
// כך אפשר לשנות מסנן מכל מקום בעמוד ולראות מיד את ההשפעה על התרשים.
import { useId, useState, type ReactNode } from "react";
import {
  Box, Button, Drawer, Fab, IconButton, Skeleton, Slider, Stack, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery,
  type Theme,
} from "@mui/material";
import CloseRounded from "@mui/icons-material/CloseRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import TuneRounded from "@mui/icons-material/TuneRounded";
import { formatNumber } from "../lib/format";
import type { FilterState, Meta } from "../lib/types";

const PANEL_WIDTH = { md: 248, lg: 272 };
const PANEL_TOP = 16; // המרחק מראש החלון, זהה לזה של פס הניווט

/** כותרת ותוכן של מסנן אחד. עמודים משתמשים בו גם למסננים שלהם. */
export function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <Box role="group" aria-labelledby={id}>
      <Typography id={id} variant="subtitle2" color="textSecondary" sx={{ mb: 0.75 }}>{title}</Typography>
      {children}
    </Box>
  );
}

/** שומר את מקום הפאנל בזמן הטעינה, כדי שהתוכן לא יזוז. */
export function FilterPanelSkeleton() {
  return (
    <Skeleton
      variant="rounded" height={420}
      sx={{ display: { xs: "none", md: "block" }, width: PANEL_WIDTH, flexShrink: 0, borderRadius: 2 }}
    />
  );
}

type Span = [number, number];

interface RangeFilterProps {
  name: string;
  min: number;
  max: number;
  step: number;
  value: Span;
  /** הטווח במילים, לכותרת. */
  format: (span: Span) => string;
  formatThumb: (value: number) => string;
  onCommit: (span: Span) => void;
}

/** מחוון טווח. הכותרת מתעדכנת בזמן הגרירה, והתרשימים רק כשעוזבים, כי הציור שלהם כבד. */
function RangeFilter({ name, min, max, step, value, format, formatThumb, onCommit }: RangeFilterProps) {
  const [draft, setDraft] = useState<Span | null>(null);
  const shown = draft ?? value;
  return (
    <FilterSection title={`${name}: ${format(shown)}`}>
      <Box sx={{ px: 1.25 }}>
        <Slider
          size="small" min={min} max={max} step={step} value={shown}
          onChange={(_, v) => setDraft(v as Span)}
          onChangeCommitted={(_, v) => {
            setDraft(null);
            onCommit(v as Span);
          }}
          getAriaLabel={(i) => `${name}, ${i === 0 ? "מ" : "עד"}`}
          getAriaValueText={formatThumb}
          valueLabelDisplay="auto"
          valueLabelFormat={formatThumb}
        />
      </Box>
    </FilterSection>
  );
}

interface FiltersProps {
  meta: Meta;
  genders: string[];
  value: FilterState;
  onChange: (f: FilterState) => void;
  onReset: () => void;
  isDefault: boolean;
  /** מספר העולים שמוצגים אחרי כל המסננים. */
  count: number;
  hideYears?: boolean;
  extra?: ReactNode;
}

export default function Filters({ meta, genders, value, onChange, onReset, isDefault, count, hideYears = false, extra }: FiltersProps) {
  const isWide = useMediaQuery((theme: Theme) => theme.breakpoints.up("md"));
  const [open, setOpen] = useState(false);
  const firstAge = meta.ageBands[0];
  const lastAge = meta.ageBands[meta.ageBands.length - 1];
  const set = (patch: Partial<FilterState>) => onChange({ ...value, ...patch });

  const controls = (
    <Stack spacing={3}>
      {extra}
      {!hideYears && (
        <RangeFilter
          name="שנות עלייה" min={meta.years[0]} max={meta.years[1]} step={1} value={value.years}
          format={([a, b]) => `${a}-${b}`} formatThumb={String} onCommit={(years) => set({ years })}
        />
      )}
      <FilterSection title="מין">
        <ToggleButtonGroup
          fullWidth size="small" color="primary" aria-label="מין" value={value.genders}
          onChange={(_, next: string[]) => next.length > 0 && set({ genders: next })} // לא מאפשרים לבטל את כולם
        >
          {genders.map((g) => <ToggleButton key={g} value={g}>{g}</ToggleButton>)}
        </ToggleButtonGroup>
      </FilterSection>
      <RangeFilter
        name="גיל בעת העלייה" min={firstAge} max={lastAge} step={meta.ageBand} value={value.ages}
        format={([a, b]) => `${a} עד ${b === lastAge ? `${lastAge} ומעלה` : b + meta.ageBand - 1}`}
        formatThumb={(a) => (a === lastAge ? `${a} ומעלה` : `${a}-${a + meta.ageBand - 1}`)}
        onCommit={(ages) => set({ ages })}
      />
      {!isDefault && (
        <Button
          size="small" startIcon={<RestartAltRounded />} onClick={onReset} sx={{ alignSelf: "flex-start" }}
          aria-label={hideYears ? "איפוס מין וגיל" : "איפוס שנים, מין וגיל"}
        >
          איפוס
        </Button>
      )}
    </Stack>
  );

  const heading = (
    <div>
      <Typography sx={{ fontWeight: 700, fontSize: "1.1rem" }}>סינון</Typography>
      <Typography variant="body2" color="textSecondary" aria-live="polite">
        מוצגים <Box component="strong" sx={{ color: "text.primary" }}>{formatNumber(count)}</Box> עולים
      </Typography>
    </div>
  );

  if (isWide) {
    return (
      <Stack
        component="aside" aria-label="סינון" spacing={2.5}
        sx={{
          width: PANEL_WIDTH, flexShrink: 0, p: 2.5, borderRadius: 2, bgcolor: "grey.50",
          position: "sticky", top: PANEL_TOP, maxHeight: `calc(100vh - ${2 * PANEL_TOP}px)`, overflowY: "auto", scrollbarWidth: "thin",
        }}
      >
        {heading}
        {controls}
      </Stack>
    );
  }

  return (
    <aside aria-label="סינון">
      <Fab
        variant="extended" color="primary" onClick={() => setOpen(true)}
        sx={{ position: "fixed", bottom: 20, insetInline: 0, mx: "auto", width: "fit-content", gap: 1 }}
      >
        <TuneRounded />
        סינון · {formatNumber(count)} עולים
      </Fab>
      <Drawer
        anchor="bottom" open={open} onClose={() => setOpen(false)}
        slotProps={{ paper: { "aria-label": "סינון", sx: { borderRadius: "24px 24px 0 0", maxHeight: "85vh" } } }}
      >
        <Stack spacing={2.5} sx={{ p: 2.5 }}>
          <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            {heading}
            <IconButton aria-label="סגירת הסינון" onClick={() => setOpen(false)}><CloseRounded /></IconButton>
          </Box>
          {controls}
        </Stack>
      </Drawer>
    </aside>
  );
}
