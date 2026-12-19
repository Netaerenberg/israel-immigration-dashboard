import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/heebo";
import App from "./App";
import { MuiProvider } from "./lib/mui";

const FONT_TIMEOUT_MS = 1500;

/** ECharts מודד את רוחב התוויות בזמן הציור, ולכן ממתינים לגופן. אם הוא מתעכב, ממשיכים בלעדיו. */
const fontReady = Promise.race([
  document.fonts.load('16px "Heebo Variable"', "אבג abc 123").catch(() => undefined),
  new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS)),
]);

void fontReady.then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <MuiProvider>
        <App />
      </MuiProvider>
    </StrictMode>,
  );
});
