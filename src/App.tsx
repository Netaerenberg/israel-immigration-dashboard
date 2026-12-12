// מחבר בין העמודים. כל אחת עובדת בקובץ העמוד שלה ב-src/pages/ ולא צריכה לגעת כאן.
// הניווט מבוסס סולמית (#/q2), כי בדפי גיטהאב אין שרת שיחזיר את העמוד ברענון של כתובת פנימית.
import { HashRouter, NavLink, Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Q1Socio from "./pages/Q1Socio";
import Q2Periphery from "./pages/Q2Periphery";
import Q3Trends from "./pages/Q3Trends";
import Q4Prediction from "./pages/Q4Prediction";

const PAGES = [
  { path: "/", label: "עמוד פתיחה", element: <Home /> },
  { path: "/q1", label: "1. רמה חברתית-כלכלית", element: <Q1Socio /> },
  { path: "/q2", label: "2. מרכז ופריפריה", element: <Q2Periphery /> },
  { path: "/q3", label: "3. שינויים לאורך זמן", element: <Q3Trends /> },
  { path: "/q4", label: "4. חיזוי", element: <Q4Prediction /> },
];

export default function App() {
  return (
    <HashRouter>
      <div className="layout">
        <nav className="sidebar" aria-label="ניווט">
          <div className="brand">מאין ולאן</div>
          {PAGES.map((p) => (
            <NavLink key={p.path} to={p.path} end className={({ isActive }) => (isActive ? "active" : "")}>
              {p.label}
            </NavLink>
          ))}
        </nav>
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
