// עמוד הפתיחה: השאלה המרכזית, שאלות המשנה ותיאור קצר של הנתונים.
import Chart from "../components/Chart";
import { countBy, useMeta, useOlim } from "../lib/data";
import type { EChartsOption } from "echarts";
import { baseOption, xAxisBase, yAxisBase } from "../lib/theme";
import { LABELS } from "../lib/constants";

export default function Home() {
  const meta = useMeta().data;
  const rows = useOlim().data;
  const fmt = (n: number) => n.toLocaleString("he-IL");

  // דוגמה לשימוש ב-Chart ובעיצוב המשותף: מספר העולים בכל שנה
  const byYear = rows ? [...countBy(rows, (r) => r.year).entries()].sort((a, b) => a[0] - b[0]) : [];
  const option: EChartsOption = {
    ...baseOption("עולים לפי שנת עלייה"),
    legend: { show: false },
    tooltip: { trigger: "axis" },
    xAxis: { ...xAxisBase(LABELS.year), type: "category", data: byYear.map(([y]) => String(y)) },
    yAxis: { ...yAxisBase(LABELS.n), type: "value" },
    series: [{ type: "bar", data: byYear.map(([, n]) => n), itemStyle: { color: "#0072B2" } }],
  };

  return (
    <section className="page">
      <h1>מאין ולאן: העלייה לישראל 2015-2025</h1>
      <p>
        ניתוח הקשר בין ארץ המוצא ומאפייני העולים לבין יישוב הקליטה, רמתו החברתית-כלכלית ומיקומו
        הפריפריאלי, וכיצד השתנו דפוסי העלייה והקליטה לאורך התקופה.
      </p>

      <h2>השאלה המרכזית</h2>
      <div className="alert">
        האם עולים מארצות מוצא שונות נקלטים ביישובים ברמות חברתיות-כלכליות שונות ובמיקומים שונים על
        פני הציר שבין המרכז לפריפריה, וכיצד השתנו דפוסים אלה לאורך התקופה?
      </div>

      <h2>שאלות המשנה</h2>
      <ol>
        <li><strong>רמה חברתית-כלכלית:</strong> לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?</li>
        <li><strong>מרכז ופריפריה:</strong> לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?</li>
        <li><strong>שינויים לאורך זמן:</strong> כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?</li>
        <li><strong>חיזוי.</strong></li>
      </ol>

      <h2>הנתונים</h2>
      {meta && (
        <div className="metrics">
          <div><span>{fmt(meta.totalOlim)}</span>עולים</div>
          <div><span>{meta.years[0]}-{meta.years[1]}</span>שנים</div>
          <div><span>{meta.nCountries}</span>ארצות מוצא</div>
          <div><span>{meta.nTowns}</span>יישובי קליטה</div>
        </div>
      )}
      {rows && (
        <Chart option={option} height={360}
          caption="מספר העולים שהגיעו בכל שנה. השיא ב-2022 משקף את גל העלייה מרוסיה ומאוקראינה." />
      )}
      <p className="source">
        מקורות: מאגר "עולים חדשים לפי שנים" של משרד העלייה והקליטה, המדד החברתי-כלכלי ומדד
        הפריפריאליות של הלשכה המרכזית לסטטיסטיקה. לניווט בין השאלות השתמשו בתפריט.
      </p>
    </section>
  );
}
