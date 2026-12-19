// מספר מרכזי אחד: מה נמדד, הערך, והקשר קצר.
import { Box, Typography } from "@mui/material";

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  /** צבע הנקודה ליד התווית, כשיש לו משמעות (למשל אזור מוצא). */
  accent?: string;
}

export default function StatCard({ label, value, sub, accent }: StatCardProps) {
  return (
    <Box>
      <Typography variant="body2" color="textSecondary" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        {accent && <Box component="span" aria-hidden sx={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, bgcolor: accent }} />}
        {label}
      </Typography>
      {/* bdi: מספר עם סימן (+181%) נשאר בסדר הנכון גם בתוך עמוד מימין לשמאל */}
      <Typography sx={{ fontSize: { xs: "1.6rem", sm: "2rem" }, fontWeight: 800, lineHeight: 1.3 }}><bdi>{value}</bdi></Typography>
      {sub && <Typography variant="body2" color="textSecondary">{sub}</Typography>}
    </Box>
  );
}
