// תופס שגיאות ציור בעמוד, כדי שתקלה בעמוד אחד לא תשאיר מסך ריק ותחסום את הניווט.
import { Component, type ReactNode } from "react";
import { Button } from "@mui/material";
import StatusMessage from "./StatusMessage";

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <StatusMessage
        severity="error"
        action={<Button color="inherit" size="small" onClick={() => window.location.reload()}>טעינה מחדש</Button>}
      >
        משהו השתבש בהצגת העמוד.
      </StatusMessage>
    );
  }
}
