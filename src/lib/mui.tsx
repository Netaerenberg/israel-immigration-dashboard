// ערכת הנושא של MUI: המקום היחיד שבו מוגדר המראה של הממשק (צבעים, גופן, פינות, רווחים).
// רכיבים ועמודים משתמשים בשמות מהערכה (primary.main, text.secondary, divider) ולא בקודי צבע.
// כיוון ימין-לשמאל ב-MUI דורש שני דברים יחד: direction: "rtl" בערכת הנושא, ותוסף
// (stylis-plugin-rtl) שהופך את ה-CSS (margin-left ל-margin-right וכו').
import type { ReactNode } from "react";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";
import { CssBaseline, ThemeProvider, alpha, createTheme } from "@mui/material";
import { CATEGORICAL, FONT, GRID, TEXT, TEXT_MUTED } from "./theme";

const rtlCache = createCache({ key: "muirtl", stylisPlugins: [prefixer, rtlPlugin] });

const PRIMARY = CATEGORICAL[0];
const PILL = 999; // קצוות מעוגלים לגמרי

export const muiTheme = createTheme({
  direction: "rtl",
  palette: {
    primary: { main: PRIMARY },
    text: { primary: TEXT, secondary: TEXT_MUTED },
    divider: GRID,
    // העמוד והתרשימים על לבן אחיד, לפי מדריך העיצוב. grey.50: הרקע הרך של הניווט ושל פאנל הסינון
    background: { default: "#FFFFFF", paper: "#FFFFFF" },
    grey: { 50: "#F3F6FA" },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: FONT,
    h1: { fontSize: "clamp(1.6rem, 1.2rem + 1.5vw, 2.15rem)", fontWeight: 800, lineHeight: 1.2, letterSpacing: "-0.01em" },
    h2: { fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.35 },
    h3: { fontSize: "1rem", fontWeight: 600, lineHeight: 1.4 },
    subtitle2: { fontSize: "0.8rem", fontWeight: 600 },
    body1: { lineHeight: 1.65 },
    body2: { fontSize: "0.9rem", lineHeight: 1.6 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important" },
        },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: { "&.Mui-focusVisible": { outline: `3px solid ${alpha(PRIMARY, 0.45)}`, outlineOffset: 2 } },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: PILL } },
    },
    // בורר רך: מסילה אפורה, והבחירה היא כתם לבן מעוגל בלי קווי הפרדה
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: 3,
          gap: 2,
          borderRadius: 18,
          backgroundColor: alpha(theme.palette.text.primary, 0.07),
          "&& .MuiToggleButton-root.MuiToggleButtonGroup-grouped": { margin: 0, border: 0, borderRadius: 15 },
        }),
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: "5px 10px",
          lineHeight: 1.3,
          fontSize: "0.875rem",
          fontWeight: 500,
          color: theme.palette.text.primary,
          "&.Mui-selected, &.Mui-selected:hover": {
            fontWeight: 700,
            backgroundColor: theme.palette.background.paper,
            boxShadow: `0 1px 3px ${alpha(theme.palette.text.primary, 0.18)}`,
          },
        }),
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12, alignItems: "center" } } },
    MuiTooltip: { defaultProps: { arrow: true }, styleOverrides: { tooltip: { fontSize: "0.8rem" } } },
  },
});

export function MuiProvider({ children }: { children: ReactNode }) {
  return (
    <CacheProvider value={rtlCache}>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
