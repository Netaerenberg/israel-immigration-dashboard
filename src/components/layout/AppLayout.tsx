// המסגרת של האתר: סרגל ניווט עליון עם כל העמודים, ואזור התוכן.
// במסך צר הסרגל מציג כפתור תפריט שפותח מגירה עם אותה רשימה.
// כאן נשמר גם מצב פאנל הסינון (FilterProvider), כדי שהבחירה תישאר במעבר בין העמודים.
import { Suspense, useEffect, useRef, useState } from "react";
import { AppBar, Box, Button, ButtonBase, Drawer, IconButton, Toolbar, Typography } from "@mui/material";
import MenuRounded from "@mui/icons-material/MenuRounded";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { FilterProvider } from "../../hooks/useFilters";
import { SITE } from "../../lib/constants";
import { PAGES } from "../../lib/pages";
import ErrorBoundary from "../ErrorBoundary";
import PageSkeleton from "../PageSkeleton";
import SideNav from "./SideNav";

const DRAWER_WIDTH = 260;
const CONTENT_MAX_WIDTH = 1400;

/** הניווט במסך רחב: סרגל אחד במסגרת, מחולק לחלקים שווים בקווי הפרדה. העמוד הנוכחי מלא בצבע. */
function TopNav() {
  const { pathname } = useLocation();
  return (
    <Box
      component="nav" aria-label="ניווט"
      sx={{ display: "flex", flex: 1, border: 1, borderColor: "divider", borderRadius: 1, overflow: "hidden" }}
    >
      {PAGES.map(({ path, label, Icon }, i) => {
        const active = pathname === path;
        return (
          <ButtonBase
            key={path} component={NavLink} to={path} end aria-current={active ? "page" : undefined}
            sx={{
              flex: 1, gap: 1, py: 1.25, px: 1.5, fontSize: "1.05rem", fontWeight: active ? 700 : 500,
              borderInlineStart: i === 0 ? 0 : 1, borderColor: "divider",
              color: active ? "primary.contrastText" : "text.primary",
              bgcolor: active ? "primary.main" : "background.paper",
              "&:hover": { bgcolor: active ? "primary.main" : "grey.50" },
            }}
          >
            <Icon fontSize="small" />
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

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
    <FilterProvider>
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

      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Toolbar sx={{ gap: 3, py: { md: 1.25 }, maxWidth: CONTENT_MAX_WIDTH + 80, width: "100%", mx: "auto" }}>
          <IconButton
            edge="start" aria-label="פתיחת התפריט" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}
            sx={{ display: { md: "none" } }}
          >
            <MenuRounded />
          </IconButton>
          <Typography noWrap sx={{ fontWeight: 800, fontSize: "1.3rem", color: "primary.main" }}>{SITE.name}</Typography>
          <Box sx={{ display: { xs: "none", md: "flex" }, flex: 1 }}><TopNav /></Box>
        </Toolbar>
      </AppBar>
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} slotProps={{ paper: { sx: { width: DRAWER_WIDTH } } }}>
        <SideNav onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <Box
        component="main" ref={main} tabIndex={-1}
        sx={{ px: { xs: 2, sm: 3, lg: 5 }, pt: 3, pb: { xs: 12, md: 8 }, outline: "none" }}
      >
        <Box sx={{ maxWidth: CONTENT_MAX_WIDTH, mx: "auto" }}>
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </Box>
      </Box>
    </FilterProvider>
  );
}
