// עוטף אחיד ל-ECharts. כל העמודים מציגים תרשימים דרך הרכיב הזה, ולא ישירות.
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import type { CSSProperties } from "react";

interface ChartProps {
  option: EChartsOption;
  /** משפט הסבר מתחת לתרשים: מה רואים ועל איזו שאלה זה עונה. חובה לפי מדריך העיצוב. */
  caption: string;
  height?: number;
  /** אירועים (למשל click) לקישור בין תרשימים. */
  onEvents?: Record<string, (params: unknown) => void>;
  style?: CSSProperties;
}

export default function Chart({ option, caption, height = 440, onEvents, style }: ChartProps) {
  return (
    <figure className="chart">
      <ReactECharts
        option={option}
        notMerge
        // SVG ולא קנבס: טקסט בעברית עם סימני פיסוק מוצג נכון רק כך
        opts={{ renderer: "svg" }}
        style={{ height, width: "100%", ...style }}
        onEvents={onEvents}
      />
      <figcaption className="chart-note">{caption}</figcaption>
    </figure>
  );
}
