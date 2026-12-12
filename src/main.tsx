import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { MuiProvider } from "./lib/mui";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MuiProvider>
      <App />
    </MuiProvider>
  </StrictMode>,
);
