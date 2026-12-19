// המסגרת של האתר: פס ניווט צר בצד במסך רחב, סרגל עליון ומגירה במסך צר, ואזור התוכן.
import { Suspense, useEffect, useRef, useState } from "react";
import { AppBar, Box, Button, Drawer, IconButton, Toolbar, Typography } from "@mui/material";
import MenuRounded from "@mui/icons-material/MenuRounded";
import { Outlet, useLocation } from "react-router-dom";
import { SITE } from "../../lib/constants";
import { PAGES } from "../../lib/pages";
import ErrorBoundary from "../ErrorBoundary";
import PageSkeleton from "../PageSkeleton";
import SideNav from "./SideNav";

const DRAWER_WIDTH = 260;
const RAIL_WIDTH = 100;
const CONTENT_MAX_WIDTH = 1400;

export default function AppLayout() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const page = PAGES.find((p) => p.path === pathname);

  useEffect(() => {
    document.title = page?.question ? `${page.label} | ${SITE.name}` : `${SITE.name}: ${SITE.topic}`;
    window.scrollTo(0, 0);
  }, [page]);

  return (
    <Box sx={{ display: { md: "flex" }, minHeight: "100vh" }}>
      {/* כפתור ולא קישור לעוגן, כי הסולמית בכתובת משמשת לניווט בין העמודים */}
      <Button
        variant="contained"
        onClick={() => main.current?.focus()}
        sx={{
          position: "fixed", top: 8, insetInlineStart: 8, zIndex: "tooltip",
          transform: "translateY(-200%)", "&:focus": { transform: "none" },
        }}
      >
        דילוג לתוכן
      </Button>

      <AppBar
        position="sticky" color="inherit" elevation={0}
        sx={{ display: { md: "none" }, borderBottom: 1, borderColor: "divider" }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <IconButton edge="start" aria-label="פתיחת התפריט" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <MenuRounded />
          </IconButton>
          <Typography noWrap sx={{ fontWeight: 700 }}>{page?.question ? page.label : SITE.name}</Typography>
        </Toolbar>
      </AppBar>
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} slotProps={{ paper: { sx: { width: DRAWER_WIDTH } } }}>
        <SideNav onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <Box
        sx={{
          display: { xs: "none", md: "block" }, width: RAIL_WIDTH, flexShrink: 0, position: "sticky", top: 16,
          alignSelf: "flex-start", maxHeight: "calc(100vh - 32px)", mt: 2, marginInlineStart: 2, overflowY: "auto", scrollbarWidth: "none",
          borderRadius: 2, bgcolor: "grey.50",
        }}
      >
        <SideNav rail />
      </Box>

      <Box
        component="main" ref={main} tabIndex={-1}
        sx={{ flex: 1, minWidth: 0, px: { xs: 2, sm: 3, lg: 5 }, pt: { xs: 3, md: 2 }, pb: { xs: 12, md: 8 }, outline: "none" }}
      >
        <Box sx={{ maxWidth: CONTENT_MAX_WIDTH, mx: "auto" }}>
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </Box>
      </Box>
    </Box>
  );
}
