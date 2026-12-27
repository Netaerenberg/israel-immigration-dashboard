// עמוד הפתיחה: על מה האתר (העלייה לישראל 2015-2025), הנתונים במספרים, ארצות המוצא הגדולות,
// השאלה המרכזית לצד העולים לפי שנה, שאלות המשנה ותהליך העבודה.
import { useMemo, type ReactNode } from "react";
import type { EChartsOption } from "echarts";
import { Avatar, Box, Button, ButtonBase, Skeleton, Stack, Typography } from "@mui/material";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import { Link } from "react-router-dom";
import Chart from "../components/Chart";
import Section from "../components/Section";
import StatusMessage from "../components/StatusMessage";
import { LABELS, SITE } from "../lib/constants";
import { countBy, useMeta, useOlim } from "../lib/data";
import { formatNumber } from "../lib/format";
import { PAGES, type Page } from "../lib/pages";
import { CATEGORICAL, SEQUENTIAL, baseOption, xAxisBase, yAxisBase } from "../lib/theme";
import type { Meta, Oleh } from "../lib/types";
import ProcessTimeline from "./home/ProcessTimeline";

const YEAR_CHART_HEIGHT = 280;

export default function Home() {
  const meta = useMeta();
  const olim = useOlim();
  const option = useMemo(() => (olim.data ? byYearOption(olim.data) : null), [olim.data]);
  const error = meta.error ?? olim.error;

  return (
    // רווחים קטנים יותר בין החלקים (הערת המרצה: יותר מדי שטח לבן)
    <Stack spacing={{ xs: 4, md: 5 }}>
      <Hero meta={meta.data} olim={olim.data} />
      {error && <StatusMessage severity="error">{error}</StatusMessage>}
      <AboutAliyah />

      {/* השאלה המרכזית וגרף העולים לפי שנה זה לצד זה, כדי לנצל את רוחב המסך */}
      <Box sx={{ display: "grid", gridTemplateColumns: { lg: "5fr 7fr" }, gap: { xs: 4, md: 3 }, alignItems: "stretch" }}>
        <MainQuestion />
        <Section title="כמה עולים הגיעו בכל שנה">
          {option ? (
            <Chart
              option={option} height={YEAR_CHART_HEIGHT}
              caption="השיא ב-2022 משקף את גל העלייה מרוסיה ומאוקראינה אחרי פרוץ המלחמה ביניהן."
            />
          ) : (
            <Skeleton variant="rounded" height={YEAR_CHART_HEIGHT} />
          )}
        </Section>
      </Box>

      <Section title="ארבע שאלות המשנה" sub="כל שאלה בעמוד משלה. לחיצה על שאלה פותחת אותה.">
        {/* השוליים השליליים מיישרים את התוכן עם הכותרת, והריפוד משאיר מקום לרקע בזמן מעבר עכבר */}
        <Box sx={{ display: "grid", gridTemplateColumns: { md: "1fr 1fr" }, columnGap: 4, rowGap: 1, mx: { xs: -1, md: -2 } }}>
          {PAGES.filter((p) => p.question).map((p) => <QuestionLink key={p.path} page={p} />)}
        </Box>
      </Section>

      <Section title="תהליך המחקר והפיתוח" sub="כך הגענו מהשאלה הראשונה ועד לאתר הזה, בשישה צעדים.">
        <ProcessTimeline />
      </Section>

      <Typography variant="body2" color="textSecondary">
        מקורות: מאגר "עולים חדשים לפי שנים" של משרד העלייה והקליטה, המדד החברתי-כלכלי ומדד
        הפריפריאליות של הלשכה המרכזית לסטטיסטיקה.
      </Typography>
    </Stack>
  );
}

const TOP_ORIGINS = 6;

/** פתיח: על מה האתר (העלייה לישראל), הנתונים במספרים, ומאיפה הגיעו העולים. */
function Hero({ meta, olim }: { meta: Meta | null; olim: Oleh[] | null }) {
  const facts = [
    { label: "עולים חדשים", value: meta && formatNumber(meta.totalOlim) },
    { label: "ארצות מוצא", value: meta && formatNumber(meta.nCountries) },
    { label: "יישובי קליטה בישראל", value: meta && formatNumber(meta.nTowns) },
    { label: "שנות עלייה", value: meta && `${meta.years[0]}-${meta.years[1]}` },
  ];
  return (
    <Box component="header" sx={{ pt: { xs: 1, md: 2 }, display: "grid", gridTemplateColumns: { lg: "7fr 5fr" }, gap: { xs: 3, lg: 5 }, alignItems: "center" }}>
      <Box>
        <Typography color="primary" sx={{ fontWeight: 700, fontSize: "1.1rem" }}>{SITE.name}</Typography>
        {/* הכותרת הראשית אומרת במפורש על מה האתר: העלייה לישראל */}
        <Typography variant="h1" sx={{ fontSize: { xs: "2.4rem", md: "3.4rem" }, lineHeight: 1.1, color: SEQUENTIAL[9], mt: 0.5 }}>
          העלייה לישראל, {meta ? `${meta.years[0]}-${meta.years[1]}` : "2015-2025"}
        </Typography>
        <Typography sx={{ mt: 1.5, fontSize: { xs: "1.2rem", md: "1.4rem" }, fontWeight: 500, lineHeight: 1.45, maxWidth: "48ch" }}>
          מאילו ארצות הגיעו העולים החדשים, ובאילו יישובים בארץ הם נקלטו: במרכז או בפריפריה, ביישובים חזקים או חלשים.
        </Typography>
        <Box
          component="dl" aria-label="הנתונים"
          sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, m: 0, mt: 3 }}
        >
          {facts.map(({ label, value }) => (
            <Box key={label} sx={{ display: "flex", flexDirection: "column-reverse", border: 1, borderColor: "divider", borderRadius: 2, px: 2, py: 1 }}>
              <Typography component="dt" variant="body2" color="textSecondary">{label}</Typography>
              <Typography component="dd" color="primary" sx={{ m: 0, fontSize: { xs: "1.5rem", md: "2rem" }, fontWeight: 800, lineHeight: 1.25 }}>
                {value ? <bdi>{value}</bdi> : <Skeleton width="4ch" />}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      <TopOrigins olim={olim} />
    </Box>
  );
}

/** ארצות המוצא הגדולות, באחוזים מכלל העולים: מחליף איור קישוטי במידע (הערת המרצה). */
function TopOrigins({ olim }: { olim: Oleh[] | null }) {
  const top = useMemo(() => {
    if (!olim) return null;
    const by = [...countBy(olim, (r) => r.country).entries()].sort((a, b) => b[1] - a[1]);
    return { rows: by.slice(0, TOP_ORIGINS), total: olim.length };
  }, [olim]);
  return (
    <Box component="section" aria-label="ארצות המוצא הגדולות" sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: { xs: 2, md: 2.5 } }}>
      <Typography variant="h3" sx={{ fontWeight: 700 }}>מאין הגיעו העולים</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>{TOP_ORIGINS} ארצות המוצא הגדולות, באחוזים מכלל העולים</Typography>
      {top ? (
        <Stack spacing={1}>
          {top.rows.map(([country, n]) => {
            const share = n / top.total;
            return (
              <Box key={country} sx={{ display: "grid", gridTemplateColumns: "6.5rem 1fr 3.5rem", alignItems: "center", gap: 1 }}>
                <Typography sx={{ fontWeight: 600 }}>{country}</Typography>
                <Box sx={{ height: 18, bgcolor: "grey.100", borderRadius: 0.5, overflow: "hidden" }}>
                  <Box sx={{ height: "100%", width: `${(share / (top.rows[0][1] / top.total)) * 100}%`, bgcolor: CATEGORICAL[0] }} />
                </Box>
                <Typography sx={{ fontWeight: 700, textAlign: "end" }}><bdi>{Math.round(share * 100)}%</bdi></Typography>
              </Box>
            );
          })}
        </Stack>
      ) : (
        <Skeleton variant="rounded" height={170} />
      )}
    </Box>
  );
}

/**
 * רקע על העלייה, בכרטיסים קצרים (הערת המרצה: יותר מלל על העלייה, אבל בלי שורות ארוכות).
 * המספרים בכרטיס "גלי העלייה בתקופה" מחושבים מהנתונים של האתר (olim_final).
 */
function AboutAliyah() {
  const cards: [string, ReactNode][] = [
    ["מהי עלייה", <>הגירה של יהודים ובני משפחותיהם לישראל. <strong>חוק השבות</strong> (1950) נותן לכל יהודי, לילדיו, לנכדיו ולבני הזוג שלהם זכות לעלות ולקבל אזרחות.</>],
    ["מי בנתונים", <>כל מי שעלה בשנים 2015-2025 ונרשם במשרד העלייה והקליטה. לכל עולה: ארץ מוצא, גיל, מין ו<strong>יישוב הקליטה</strong> שאליו הגיע. הגיל החציוני 32, וקרוב לרבע מהעולים ילדים.</>],
    ["גלי העלייה בתקופה", <><strong>2015:</strong> שיא העלייה מצרפת. <strong>2020:</strong> ירידה בזמן מגפת הקורונה. <strong>2022:</strong> שיא התקופה, כ-77 אלף עולים, כ-80% מהם מרוסיה ומאוקראינה אחרי פרוץ המלחמה ביניהן.</>],
    ["למה יישוב הקליטה חשוב", <>היישוב הראשון קובע לאיזו עבודה, לאילו בתי ספר ולאילו שירותים העולים יגיעו. לכן בודקים אם עולים מארצות שונות מגיעים למרכז או לפריפריה, וליישובים חזקים או חלשים.</>],
  ];
  return (
    <Box component="section" aria-label="על העלייה לישראל">
      <Typography variant="h2" color="primary" sx={{ mb: 1.5 }}>על העלייה לישראל</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr", lg: "repeat(4, 1fr)" }, gap: 2 }}>
        {cards.map(([title, text]) => (
          <Box key={title} sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: 2 }}>
            <Typography variant="h3" sx={{ fontWeight: 700, mb: 0.75 }}>{title}</Typography>
            <Typography variant="body2" sx={{ lineHeight: 1.65 }}>{text}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** השאלה המרכזית של הפרויקט, עם מעבר לשאלה הראשונה. */
function MainQuestion() {
  return (
    <Box component="section" sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: { xs: 2, md: 3 }, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <Typography variant="h2" color="primary">השאלה המרכזית</Typography>
      <Typography sx={{ mt: 1, fontSize: { xs: "1.1rem", md: "1.3rem" }, fontWeight: 500, lineHeight: 1.6 }}>
        האם עולים מארצות מוצא שונות נקלטים ביישובים ברמות חברתיות-כלכליות שונות ובמיקומים שונים על
        פני הציר שבין המרכז לפריפריה, וכיצד השתנו דפוסים אלה לאורך התקופה?
      </Typography>
      <Button component={Link} to="/q1" variant="contained" size="large" endIcon={<ArrowBackRounded />} sx={{ mt: 2.5 }}>
        לשאלה הראשונה
      </Button>
    </Box>
  );
}

/** קישור לעמוד של שאלת משנה: נושא וניסוח השאלה. */
function QuestionLink({ page: { path, label, Icon, question } }: { page: Page }) {
  return (
    <ButtonBase
      component={Link} to={path}
      sx={{
        display: "flex", alignItems: "flex-start", justifyContent: "flex-start", gap: 2, p: { xs: 1, md: 2 }, borderRadius: 2,
        textAlign: "start", transition: "background-color 0.2s", "&:hover": { bgcolor: "grey.50" },
      }}
    >
      <Avatar aria-hidden sx={{ width: 48, height: 48, bgcolor: SEQUENTIAL[0], color: "primary.main" }}><Icon /></Avatar>
      <Box>
        <Typography variant="h3" sx={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 1 }}>
          {question?.num}. {label} <ArrowBackRounded color="primary" sx={{ fontSize: "1.1rem" }} />
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>{question?.text}</Typography>
      </Box>
    </ButtonBase>
  );
}

function byYearOption(rows: Oleh[]): EChartsOption {
  const byYear = [...countBy(rows, (r) => r.year).entries()].sort((a, b) => a[0] - b[0]);
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { trigger: "axis" },
    grid: { left: 70, right: 30, top: 15, bottom: 50, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.year), type: "category", data: byYear.map(([y]) => String(y)) },
    yAxis: { ...yAxisBase(LABELS.n), type: "value" },
    series: [{ type: "bar", data: byYear.map(([, n]) => n), itemStyle: { color: CATEGORICAL[0] } }],
  };
}
