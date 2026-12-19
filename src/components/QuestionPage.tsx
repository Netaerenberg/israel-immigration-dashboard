// מסגרת משותפת לעמודי השאלות: כותרת, ניסוח השאלה, מסננים וטעינה.
// העמוד עצמו מקבל את השורות המסוננות ומחזיר את התרשימים שלו.
import { useMemo, type ReactNode } from "react";
import { Box, Stack } from "@mui/material";
import { useFilters } from "../hooks/useFilters";
import { applyFilters, useMeta, useOlim } from "../lib/data";
import type { Oleh } from "../lib/types";
import Filters, { FilterPanelSkeleton } from "./Filters";
import PageHeader from "./PageHeader";
import { ContentSkeleton } from "./PageSkeleton";
import StatusMessage from "./StatusMessage";

interface QuestionPageProps {
  title: string;
  question: string;
  children: (rows: Oleh[]) => ReactNode;
  /** השנים שנבחרו בפאנל הסינון. רשימה ריקה = כל השנים. המצב אצל העמוד, כדי שיוכל להשתמש בו בכותרות ובהסברים. */
  years: number[];
  onYears: (years: number[]) => void;
  /** תנאי שמחליף את הסינון הרגיל לפי שנים, לעמוד שצריך גם שורות מחוץ להן. חייב להיות קבוע בין ציורים (useCallback). */
  filterRow?: (row: Oleh) => boolean;
  /** הסבר מקופל מתחת לכותרת: <PageGuide />. */
  guide?: ReactNode;
}

export default function QuestionPage({ title, question, children, years, onYears, filterRow, guide }: QuestionPageProps) {
  const olim = useOlim();
  const meta = useMeta();
  const genders = useMemo(() => [...new Set(olim.data?.map((r) => r.gender))].sort(), [olim.data]);
  const { filters, setFilters, reset, isDefault } = useFilters(meta.data, genders);
  const rows = useMemo(() => {
    if (!olim.data || !filters) return [];
    const matching = applyFilters(olim.data, filters);
    if (filterRow) return matching.filter(filterRow);
    return years.length > 0 ? matching.filter((r) => years.includes(r.year)) : matching;
  }, [olim.data, filters, filterRow, years]);

  const error = olim.error ?? meta.error;
  const ready = olim.data && meta.data && filters;

  return (
    // row-reverse: הפאנל ראשון בסדר הקריאה והמקלדת, ומוצג בצד שמאל, ליד התרשימים
    <Box sx={{ display: "flex", flexDirection: "row-reverse", alignItems: "flex-start", gap: { md: 3, lg: 5 } }}>
      {ready && (
        <Filters
          meta={meta.data!} genders={genders} value={filters} onChange={setFilters}
          years={years} onYears={onYears} isDefault={isDefault && years.length === 0} count={rows.length}
          onReset={() => {
            reset();
            onYears([]);
          }}
        />
      )}
      {!ready && !error && <FilterPanelSkeleton />}

      <Stack spacing={{ xs: 5, md: 7 }} sx={{ flex: 1, minWidth: 0 }}>
        <Stack spacing={1.5}>
          <PageHeader title={title} question={question} />
          {guide}
        </Stack>
        {error && <StatusMessage severity="error">{error}</StatusMessage>}
        {!error && !ready && <ContentSkeleton />}
        {ready && (rows.length > 0 ? children(rows) : <StatusMessage>אין עולים שעונים על הסינון. נסו להרחיב אותו.</StatusMessage>)}
      </Stack>
    </Box>
  );
}
