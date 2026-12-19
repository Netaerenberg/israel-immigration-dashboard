// "איך קוראים את העמוד": צעדי שימוש והבהרות, מקופלים מאחורי כפתור כדי שהתרשימים יופיעו מיד.
import { useId, useState, type ReactNode } from "react";
import { Avatar, Box, Button, Collapse, Typography } from "@mui/material";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import HelpOutlineRounded from "@mui/icons-material/HelpOutlineRounded";

interface PageGuideProps {
  steps: ReactNode[];
  /** מושגים והערות שכדאי להכיר לפני התרשימים. */
  notes?: { title: string; text: ReactNode }[];
}

const columns = { display: "grid", gap: 3, gridTemplateColumns: { sm: "repeat(3, 1fr)" } };

export default function PageGuide({ steps, notes = [] }: PageGuideProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Box>
      <Button
        startIcon={<HelpOutlineRounded />}
        endIcon={<ExpandMoreRounded sx={{ transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "none" }} />}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        sx={{ marginInlineStart: -1 }}
      >
        איך קוראים את העמוד?
      </Button>
      <Collapse in={open} id={id}>
        <Box sx={{ mt: 1, p: { xs: 2.5, sm: 3 }, borderRadius: 2, bgcolor: "grey.50" }}>
          <Box component="ol" sx={{ ...columns, listStyle: "none", m: 0, p: 0 }}>
            {steps.map((step, i) => (
              <Box component="li" key={i} sx={{ display: "flex", gap: 1.25, alignItems: "flex-start" }}>
                <Avatar aria-hidden sx={{ width: 26, height: 26, fontSize: "0.85rem", fontWeight: 700, bgcolor: "primary.main" }}>{i + 1}</Avatar>
                <Typography variant="body2">{step}</Typography>
              </Box>
            ))}
          </Box>
          {notes.length > 0 && (
            <Box sx={{ ...columns, gridTemplateColumns: { sm: `repeat(${notes.length}, 1fr)` }, mt: 3 }}>
              {notes.map(({ title, text }) => (
                <div key={title}>
                  <Typography variant="body2" color="primary" sx={{ fontWeight: 700 }}>{title}</Typography>
                  <Typography variant="body2">{text}</Typography>
                </div>
              ))}
            </Box>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}
