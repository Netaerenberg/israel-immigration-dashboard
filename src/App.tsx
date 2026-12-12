// מחבר בין העמודים. כל אחת עובדת בקובץ העמוד שלה ב-src/pages/ ולא צריכה לגעת כאן.
// הניווט מבוסס סולמית (#/q2), כי בדפי גיטהאב אין שרת שיחזיר את העמוד ברענון של כתובת פנימית.
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Box, List, ListItemButton, ListItemText, Typography } from "@mui/material";
import Home from "./pages/Home";
import Q1Socio from "./pages/Q1Socio";
import Q2Periphery from "./pages/Q2Periphery";
import Q3Trends from "./pages/Q3Trends";
import Q4Prediction from "./pages/Q4Prediction";

const PAGES = [
  { path: "/", num: "", label: "עמוד פתיחה", element: <Home /> },
  { path: "/q1", num: "1", label: "רמה חברתית-כלכלית", element: <Q1Socio /> },
  { path: "/q2", num: "2", label: "מרכז ופריפריה", element: <Q2Periphery /> },
  { path: "/q3", num: "3", label: "שינויים לאורך זמן", element: <Q3Trends /> },
  { path: "/q4", num: "4", label: "חיזוי", element: <Q4Prediction /> },
];

function Sidebar() {
  const { pathname } = useLocation();
  return (
    <Box
      component="nav"
      aria-label="ניווט"
      sx={{
        width: 240, flexShrink: 0, bgcolor: "#F3F5F7", borderInlineEnd: "1px solid #E4E7EB",
        position: "sticky", top: 0, height: "100vh", px: 1.5, py: 2.5,
        "@media (max-width: 800px)": { width: "100%", height: "auto", position: "static" },
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 700, px: 1, lineHeight: 1.2 }}>מאין ולאן</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ px: 1, mb: 2 }}>העלייה לישראל 2015-2025</Typography>
      <List disablePadding>
        {PAGES.map((p) => {
          const active = pathname === p.path;
          return (
            <ListItemButton
              key={p.path}
              component={NavLink}
              to={p.path}
              selected={active}
              sx={{
                borderRadius: 2, mb: 0.5, gap: 1.25,
                "&.Mui-selected": { bgcolor: "#FFFFFF", boxShadow: "0 1px 3px rgba(31,41,51,0.12)" },
                "&.Mui-selected:hover": { bgcolor: "#FFFFFF" },
              }}
            >
              <Box
                sx={{
                  width: 24, height: 24, borderRadius: "50%", flexShrink: 0, fontSize: 13, fontWeight: 700,
                  display: "grid", placeItems: "center",
                  bgcolor: active ? "primary.main" : "#E4E7EB", color: active ? "#FFFFFF" : "text.secondary",
                }}
              >
                {p.num || "⌂"}
              </Box>
              <ListItemText
                primary={p.label}
                slotProps={{ primary: { sx: { fontWeight: active ? 700 : 400, fontSize: "0.95rem" } } }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}

export default function App() {
  return (
    <HashRouter>
      <div className="layout">
        <Sidebar />
        <main className="content">
          <Routes>
            {PAGES.map((p) => <Route key={p.path} path={p.path} element={p.element} />)}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}
