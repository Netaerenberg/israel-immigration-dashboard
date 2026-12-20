// תהליך המחקר והפיתוח בעמוד הפתיחה: שני שלבים (מחקר, פיתוח), ובכל אחד שלושה צעדים על קו רציף.
import type { SvgIconComponent } from "@mui/icons-material";
import { Avatar, Box, Typography } from "@mui/material";
import CodeRounded from "@mui/icons-material/CodeRounded";
import DrawRounded from "@mui/icons-material/DrawRounded";
import FactCheckRounded from "@mui/icons-material/FactCheckRounded";
import HubRounded from "@mui/icons-material/HubRounded";
import PsychologyAltRounded from "@mui/icons-material/PsychologyAltRounded";
import StorageRounded from "@mui/icons-material/StorageRounded";
import { SEQUENTIAL } from "../../lib/theme";

interface Step {
  title: string;
  text: string;
  /** מה יצא מהצעד. */
  result: string;
  Icon: SvgIconComponent;
}

const PHASES: { title: string; sub: string; steps: Step[] }[] = [
  {
    title: "מחקר", sub: "מהשאלה לנתונים",
    steps: [
      {
        title: "הגדרת השאלה", Icon: PsychologyAltRounded,
        text: "התחלנו מהקשר בין ארץ המוצא ליישוב הקליטה, ופירקנו אותו לשאלות על הרמה החברתית-כלכלית, על המיקום בין המרכז לפריפריה, על השינוי לאורך זמן ועל חיזוי.",
        result: "שאלה מרכזית וארבע שאלות משנה",
      },
      {
        title: "איסוף הנתונים", Icon: StorageRounded,
        text: "אספנו את קובצי העולים השנתיים של משרד העלייה והקליטה, ואת המדד החברתי-כלכלי, מדד הפריפריאליות ונתוני האוכלוסייה של הלמ״ס. לשאלת הזמן הוספנו טבלת אירועים בארץ ובעולם, עם מקור לכל אירוע.",
        result: "נתוני עלייה, מדדי יישובים ואירועים לשנים 2015-2025",
      },
      {
        title: "ניקוי וחיבור", Icon: HubRounded,
        text: "איחדנו את הקבצים, התאמנו בין הכתיבים השונים של שמות היישובים, וחיברנו לכל עולה את מדדי היישוב לפי שנת העלייה. את התפלגות כלל האוכלוסייה בין האשכולות חישבנו כבסיס להשוואה.",
        result: "טבלה אחת שבה כל שורה היא עולה",
      },
    ],
  },
  {
    title: "פיתוח", sub: "מהנתונים לאתר",
    steps: [
      {
        title: "עיצוב התרשימים", Icon: DrawRounded,
        text: "השווינו בין חלופות לפי עקרונות הקורס, ובחרנו תרשים שמתאים לכל שאלה. מדריך עיצוב משותף קובע את הצבעים, הצירים והמקרא בכל העמודים.",
        result: "סקיצות, חלופות ומדריך עיצוב",
      },
      {
        title: "בניית האתר", Icon: CodeRounded,
        text: "הכנו את הנתונים בפייתון, ובנינו את האתר בריאקט ובטייפסקריפט עם תרשימי ECharts. הסינון והחישובים רצים בדפדפן, ולחיצה על תרשים פותחת פירוט בתרשים המקושר אליו.",
        result: "אתר אינטראקטיבי שלא דורש התקנה",
      },
      {
        title: "בדיקה ושיפור", Icon: FactCheckRounded,
        text: "חישבנו מחדש מספרים מתוך נתוני המקור, ובדקנו את המסננים ואת הלחיצות בדפדפן. לפי מה שמצאנו תיקנו תוויות וצבעים, קיצרנו הסברים ואיחדנו את פאנל הסינון בין העמודים.",
        result: "מספרים שנבדקו וממשק אחיד",
      },
    ],
  },
];

const NODE = 48; // קוטר העיגול של כל צעד, והרוחב של עמודת הקו

export default function ProcessTimeline() {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { md: "1fr 1fr" }, columnGap: 8, rowGap: 4 }}>
      {PHASES.map(({ title, sub, steps }, phase) => (
        <div key={title}>
          <Typography variant="h3" color="primary" sx={{ fontSize: "1.15rem", fontWeight: 800 }}>
            {title}
            <Typography component="span" variant="body2" color="textSecondary" sx={{ marginInlineStart: 1 }}>{sub}</Typography>
          </Typography>
          <Box component="ol" role="list" start={phase * 3 + 1} sx={{ listStyle: "none", m: 0, mt: 2, p: 0 }}>
            {steps.map((step, i) => (
              <StepItem key={step.title} step={step} num={phase * 3 + i + 1} last={i === steps.length - 1} />
            ))}
          </Box>
        </div>
      ))}
    </Box>
  );
}

function StepItem({ step: { title, text, result, Icon }, num, last }: { step: Step; num: number; last: boolean }) {
  return (
    <Box component="li" sx={{ display: "flex", gap: 2 }}>
      <Box aria-hidden sx={{ display: "flex", flexDirection: "column", alignItems: "center", width: NODE, flexShrink: 0 }}>
        <Avatar sx={{ width: NODE, height: NODE, bgcolor: SEQUENTIAL[0], color: "primary.main" }}><Icon /></Avatar>
        {!last && <Box sx={{ flexGrow: 1, width: 2, my: 0.75, borderRadius: 1, bgcolor: SEQUENTIAL[1] }} />}
      </Box>
      <Box sx={{ pt: 1.25, pb: last ? 0 : 3.5 }}>
        <Typography variant="h3" component="h4" sx={{ fontWeight: 700 }}>{num}. {title}</Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, maxWidth: "60ch" }}>{text}</Typography>
        <Typography variant="body2" sx={{ mt: 0.75, fontWeight: 600 }}>
          <Box component="span" sx={{ color: "primary.main" }}>התוצר:</Box> {result}
        </Typography>
      </Box>
    </Box>
  );
}
