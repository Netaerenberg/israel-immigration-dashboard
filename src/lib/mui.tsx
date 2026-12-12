// ערכת הנושא של MUI לכל האתר: כיוון ימין-לשמאל, גופן Arial ואותם צבעים כמו בתרשימים.
// כיוון ימין-לשמאל ב-MUI דורש שני דברים יחד: direction: "rtl" בערכת הנושא, ותוסף
// (stylis-plugin-rtl) שהופך את ה-CSS (margin-left ל-margin-right וכו').
import type { ReactNode } from "react";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { FONT, TEXT } from "./theme";

const rtlCache = createCache({ key: "muirtl", stylisPlugins: [prefixer, rtlPlugin] });

export const muiTheme = createTheme({
  direction: "rtl",
  typography: { fontFamily: FONT },
  palette: {
    primary: { main: "#0072B2" },
    text: { primary: TEXT, secondary: "#52606D" },
    background: { default: "#FFFFFF" },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiToggleButton: { styleOverrides: { root: { textTransform: "none", paddingBlock: 4, fontSize: "0.9rem" } } },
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
