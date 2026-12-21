// עוטף אחיד ל-ECharts. כל העמודים מציגים תרשימים דרך הרכיב הזה, ולא ישירות.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef } from "react";
import type { EChartsOption, EChartsType } from "echarts";
import type EChartsReact from "echarts-for-react";
import { Box, Skeleton, Typography } from "@mui/material";

// ספריית התרשימים כבדה, ולכן נטענת בנפרד: הטקסט והמסננים מופיעים בלי לחכות לה
const ReactECharts = lazy(() => import("echarts-for-react"));

// SVG ולא קנבס: טקסט בעברית עם סימני פיסוק מוצג נכון רק כך
const RENDER_OPTS = { renderer: "svg" } as const;

// הארגומנט השני הוא מופע התרשים (echarts-for-react מעביר אותו), למשל כדי לקרוא את מצב הזום במפה
type ChartEvents = Record<string, (params: unknown, chart?: EChartsType) => void>;

interface ChartProps {
  option: EChartsOption;
  /** משפט הסבר מתחת לתרשים: מה רואים ועל איזו שאלה זה עונה. חובה לפי מדריך העיצוב. */
  caption: string;
  /** כותרת התרשים. אפשר להשמיט כשהכותרת של Section היא כותרת התרשים. */
  title?: string;
  height?: number;
  /** רוחב מזערי בפיקסלים. במסך צר יותר גוללים את התרשים לצדדים, במקום שהתוויות יעלו זו על זו. */
  minWidth?: number;
  /** אירועים (למשל click) לקישור בין תרשימים. */
  onEvents?: ChartEvents;
  /** מצב בחירת טווח בגרירה על ציר X (צריך גם brush ב-option), פעיל תמיד בלי ללחוץ על כפתור. */
  brushX?: boolean;
}

/**
 * פונקציות קבועות שמפעילות תמיד את הגרסה האחרונה של onEvents. בלי זה echarts-for-react
 * בונה את התרשים מאפס בכל ציור, כי פונקציה חדשה נחשבת אצלו לשינוי באירועים.
 */
function useStableEvents(onEvents?: ChartEvents): ChartEvents {
  const latest = useRef(onEvents);
  useEffect(() => {
    latest.current = onEvents;
  });
  const names = Object.keys(onEvents ?? {}).join();
  return useMemo(
    () => Object.fromEntries(names.split(",").filter(Boolean).map((name) => [name, (p: unknown, chart?: EChartsType) => latest.current?.[name]?.(p, chart)])),
    [names],
  );
}

const enableBrush = (chart?: EChartsType) =>
  chart?.dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "lineX", brushMode: "single" } });

export default function Chart({ option, caption, title, height = 440, minWidth, onEvents, brushX = false }: ChartProps) {
  const ref = useRef<EChartsReact>(null);
  const events = useStableEvents(onEvents);

  // כל ציור מחדש (notMerge) מאפס את מצב הגרירה, ולכן מפעילים אותו שוב: בציור הראשון דרך onChartReady,
  // ובכל שינוי בתרשים דרך ה-effect
  const onReady = useCallback((chart: EChartsType) => {
    if (brushX) enableBrush(chart);
  }, [brushX]);
  useEffect(() => {
    if (brushX) enableBrush(ref.current?.getEchartsInstance());
  }, [brushX, option]);

  return (
    <Box component="figure" sx={{ m: 0 }}>
      {title && <Typography variant="h3" sx={{ mb: 1 }}>{title}</Typography>}
      {/* התרשים עצמו בכיוון שמאל-לימין: בכיוון ימין-לשמאל טקסט ה-SVG מתהפך ונכנס לתוך אזור הנתונים.
          הטקסט העברי בתוך התרשים עדיין מוצג נכון. */}
      <Box dir="ltr" sx={{ overflowX: minWidth ? "auto" : "visible", overflowY: "visible" }}>
        <Box role="img" aria-label={title ?? caption} sx={{ height, minWidth }}>
          <Suspense fallback={<Skeleton variant="rounded" height={height} />}>
            <ReactECharts
              ref={ref}
              option={option}
              notMerge
              opts={RENDER_OPTS}
              style={{ height, width: "100%" }}
              onEvents={events}
              onChartReady={onReady}
            />
          </Suspense>
        </Box>
      </Box>
      <Typography component="figcaption" variant="body2" color="textSecondary" sx={{ mt: 1, maxWidth: "110ch" }}>
        {caption}
      </Typography>
    </Box>
  );
}
