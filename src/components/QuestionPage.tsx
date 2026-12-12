// מסגרת משותפת לעמודי השאלות: כותרת, ניסוח השאלה, מסננים וטעינה.
// העמוד עצמו מקבל את השורות המסוננות ומחזיר את התרשימים שלו.
import type { ReactNode } from "react";
import Filters, { useFilters } from "./Filters";
import { applyFilters, useMeta, useOlim } from "../lib/data";
import type { Oleh } from "../lib/types";

interface QuestionPageProps {
  title: string;
  question: string;
  children: (rows: Oleh[]) => ReactNode;
  /** להסתיר את מסנן השנים, כשהעמוד מציג בורר שנים משלו. */
  hideYears?: boolean;
  /** מסננים של העמוד עצמו, בראש פאנל הסינון (השתמשו ב-FilterSection מ-Filters.tsx). */
  extraFilters?: ReactNode;
}

export default function QuestionPage({ title, question, children, hideYears = false, extraFilters }: QuestionPageProps) {
  const olim = useOlim();
  const meta = useMeta();
  const genders = olim.data ? [...new Set(olim.data.map((r) => r.gender))].sort() : [];
  const [filters, setFilters] = useFilters(meta.data, genders);

  const error = olim.error ?? meta.error;
  const ready = olim.data && meta.data && filters;
  const rows = ready ? applyFilters(olim.data!, filters!) : [];

  return (
    <div className="page-with-filters">
      {ready && <Filters meta={meta.data!} genders={genders} value={filters!} onChange={setFilters} hideYears={hideYears} extra={extraFilters} />}
      <section className="page">
        <h1>{title}</h1>
        <p className="question"><strong>שאלה:</strong> {question}</p>
        {error && <div className="alert error">{error}</div>}
        {!error && !ready && <div className="alert">טוען נתונים...</div>}
        {ready && rows.length === 0 && <div className="alert">אין עולים שעונים על הסינון. נסו להרחיב אותו.</div>}
        {ready && rows.length > 0 && children(rows)}
      </section>
    </div>
  );
}
