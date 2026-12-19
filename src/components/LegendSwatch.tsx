// פריט מקרא מחוץ לתרשים: דוגמת צבע (או כמה גוונים של אותו צבע) ותווית.
import type { ReactNode } from "react";
import { Box } from "@mui/material";

interface LegendSwatchProps {
  colors: string[];
  /** רוחב כל דוגמה בפיקסלים. */
  width?: number;
  children: ReactNode;
}

export default function LegendSwatch({ colors, width = 11, children }: LegendSwatchProps) {
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, fontSize: "0.9rem" }}>
      <Box component="span" aria-hidden sx={{ display: "inline-flex", borderRadius: 0.25, overflow: "hidden", flexShrink: 0 }}>
        {colors.map((c) => <Box component="span" key={c} sx={{ width, height: 14, bgcolor: c }} />)}
      </Box>
      {children}
    </Box>
  );
}
