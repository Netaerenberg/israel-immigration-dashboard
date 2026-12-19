// רשימת העמודים. ממנה נבנים הניווט, הנתיבים והכרטיסים בעמוד הפתיחה.
// כל עמוד נטען רק כשנכנסים אליו (lazy), כדי שעמוד הפתיחה ייפתח מהר.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SvgIconComponent } from "@mui/icons-material";
import HomeRounded from "@mui/icons-material/HomeRounded";
import BarChartRounded from "@mui/icons-material/BarChartRounded";
import ExploreRounded from "@mui/icons-material/ExploreRounded";
import TimelineRounded from "@mui/icons-material/TimelineRounded";
import AutoGraphRounded from "@mui/icons-material/AutoGraphRounded";

export interface Page {
  path: string;
  label: string;
  Icon: SvgIconComponent;
  Component: LazyExoticComponent<ComponentType>;
  /** מספר שאלת המשנה וניסוחה, לכרטיס בעמוד הפתיחה. */
  question?: { num: number; text: string };
}

export const PAGES: Page[] = [
  { path: "/", label: "עמוד פתיחה", Icon: HomeRounded, Component: lazy(() => import("../pages/Home")) },
  {
    path: "/q1", label: "רמה חברתית-כלכלית", Icon: BarChartRounded, Component: lazy(() => import("../pages/Q1Socio")),
    question: { num: 1, text: "לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?" },
  },
  {
    path: "/q2", label: "מרכז ופריפריה גאוגרפית", Icon: ExploreRounded, Component: lazy(() => import("../pages/Q2Periphery")),
    question: { num: 2, text: "לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?" },
  },
  {
    path: "/q3", label: "שינויים לאורך זמן", Icon: TimelineRounded, Component: lazy(() => import("../pages/Q3Trends")),
    question: { num: 3, text: "כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?" },
  },
  {
    path: "/q4", label: "חיזוי", Icon: AutoGraphRounded, Component: lazy(() => import("../pages/Q4Prediction")),
    question: { num: 4, text: "חיזוי (ניסוח השאלה יושלם)." },
  },
];
