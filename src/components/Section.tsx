// סעיף בעמוד: השאלה שהתרשים עונה עליה, משפט הסבר, והתרשים עצמו.
// כל סעיף בתוך מסגרת, כדי שיהיה ברור מה שייך לאיזה תרשים.
import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";

interface SectionProps {
  title: string;
  sub?: string;
  /** פעולה או תגית ליד הכותרת, למשל ביטול בחירה. */
  action?: ReactNode;
  children: ReactNode;
}

export default function Section({ title, sub, action, children }: SectionProps) {
  return (
    <Box component="section" sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: { xs: 2, md: 3 } }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, minHeight: 32 }}>
        <Typography variant="h2">{title}</Typography>
        {action}
      </Box>
      {sub && <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, maxWidth: "80ch" }}>{sub}</Typography>}
      <Box sx={{ mt: 2 }}>{children}</Box>
    </Box>
  );
}
