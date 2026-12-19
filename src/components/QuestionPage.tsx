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
  /** להסתיר את מסנן השנים, כשהעמוד מציג בורר שנים משלו. */
  hideYears?: boolean;
  /** תנאי נוסף של העמוד (למשל התקופה שנבחרה). חייב להיות קבוע בין ציורים (useCallback). */
  filterRow?: (row: Oleh) => boolean;
  /** הסבר מקופל מתחת לכותרת: <PageGuide />. */
  guide?: ReactNode;
  /** מסננים של העמוד עצמו, בראש פאנל הסינון (השתמשו ב-FilterSection מ-Filters.tsx). */
  extraFilters?: ReactNode;
}

export default function QuestionPage({ title, question, children, hideYears = false, filterRow, guide, extraFilters }: QuestionPageProps) {
  const olim = useOlim();
  const meta = useMeta();
  const genders = useMemo(() => [...new Set(olim.data?.map((r) => r.gender))].sort(), [olim.data]);
  const { filters, setFilters, reset, isDefault } = useFilters(meta.data, genders);
  const rows = useMemo(() => {
    if (!olim.data || !filters) return [];
    const matching = applyFilters(olim.data, filters);
    return filterRow ? matching.filter(filterRow) : matching;
  }, [olim.data, filters, filterRow]);

  const error = olim.error ?? meta.error;
  const ready = olim.data && meta.data && filters;

  return (
    // row-reverse: הפאנל ראשון בסדר הקריאה והמקלדת, ומוצג בצד שמאל, ליד התרשימים
    <Box sx={{ display: "flex", flexDirection: "row-reverse", alignItems: "flex-start", gap: { md: 3, lg: 5 } }}>
      {ready && (
        <Filters
          meta={meta.data!} genders={genders} value={filters} onChange={setFilters} onReset={reset} isDefault={isDefault}
          count={rows.length} hideYears={hideYears} extra={extraFilters}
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
