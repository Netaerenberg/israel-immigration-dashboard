// תפריט הניווט. במסך רחב: פס אייקונים צר עם שם קצר מתחת לכל אייקון. במסך צר: רשימה בתוך מגירה.
import { Box, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Typography } from "@mui/material";
import { NavLink, useLocation } from "react-router-dom";
import { SITE } from "../../lib/constants";
import { PAGES } from "../../lib/pages";

interface SideNavProps {
  rail?: boolean;
  onNavigate?: () => void;
}

const railItem = { flexDirection: "column", gap: 0.5, px: 0.5, py: 1.25, textAlign: "center" } as const;
const rowItem = { px: 1.5, py: 1 } as const;

export default function SideNav({ rail = false, onNavigate }: SideNavProps) {
  const { pathname } = useLocation();
  return (
    <Box component="nav" aria-label="ניווט" sx={{ px: rail ? 1 : 1.5, py: 2.5 }}>
      <Box sx={{ px: rail ? 0 : 1.5, mb: 2.5, textAlign: rail ? "center" : "start" }}>
        <Typography sx={{ fontWeight: 800, fontSize: rail ? "1.1rem" : "1.35rem", lineHeight: 1.15, color: "primary.main" }}>{SITE.name}</Typography>
        {!rail && <Typography variant="body2" color="textSecondary">{SITE.topic}</Typography>}
      </Box>
      <List disablePadding>
        {PAGES.map(({ path, label, Icon }) => {
          const active = pathname === path;
          return (
            <ListItem key={path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={NavLink} to={path} end selected={active} onClick={onNavigate}
                sx={{
                  ...(rail ? railItem : rowItem), borderRadius: 1.5,
                  "& .MuiListItemIcon-root": { minWidth: rail ? 0 : 34, color: active ? "primary.main" : "text.secondary" },
                  "&.Mui-selected": { color: "primary.main" },
                }}
              >
                <ListItemIcon><Icon fontSize="small" /></ListItemIcon>
                <ListItemText
                  primary={label} sx={{ m: 0 }}
                  slotProps={{ primary: { sx: { fontSize: rail ? "0.76rem" : "0.94rem", lineHeight: 1.3, fontWeight: active ? 700 : 500 } } }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );
}
