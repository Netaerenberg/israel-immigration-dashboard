// הודעה לקורא: שגיאה, סינון ריק או מצב שאין בו מה להציג.
import type { ReactNode } from "react";
import { Alert } from "@mui/material";

interface StatusMessageProps {
  severity?: "info" | "error";
  action?: ReactNode;
  children: ReactNode;
}

export default function StatusMessage({ severity = "info", action, children }: StatusMessageProps) {
  return (
    <Alert severity={severity} role={severity === "error" ? "alert" : "status"} action={action}>
      {children}
    </Alert>
  );
}
