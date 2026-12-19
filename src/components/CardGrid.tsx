// רשת כרטיסים שווי רוחב: עמודה אחת (או שתיים) במסך צר, והמספר המבוקש במסך רחב.
import type { ReactNode } from "react";
import { Box } from "@mui/material";

interface CardGridProps {
  columns: 2 | 3 | 4;
  /** מספר העמודות בטלפון. */
  mobileColumns?: 1 | 2;
  children: ReactNode;
}

export default function CardGrid({ columns, mobileColumns = 1, children }: CardGridProps) {
  const repeat = (n: number) => `repeat(${n}, minmax(0, 1fr))`;
  return (
    <Box sx={{ display: "grid", gap: { xs: 1.5, sm: 2 }, gridTemplateColumns: {
      xs: repeat(mobileColumns), sm: repeat(columns === 3 ? 3 : 2), lg: repeat(columns),
    } }}>
      {children}
    </Box>
  );
}
