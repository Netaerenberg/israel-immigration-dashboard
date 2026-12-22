// ראש עמוד של שאלה: כותרת וניסוח שאלת המחקר.
import { Box, Typography } from "@mui/material";

export default function PageHeader({ title, question }: { title: string; question: string }) {
  return (
    <Box component="header" sx={{ pt: { md: 2 } }}>
      <Typography variant="h1">{title}</Typography>
      <Typography
        color="textSecondary"
        sx={{ mt: 1.5, maxWidth: "85ch", fontSize: "1.1rem", border: 1, borderColor: "divider", borderRadius: 2, px: 2, py: 1.25, width: "fit-content" }}
      >
        <Box component="strong" sx={{ color: "primary.main" }}>שאלה:</Box> {question}
      </Typography>
    </Box>
  );
}
