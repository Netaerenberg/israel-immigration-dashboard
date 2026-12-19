// מחבר בין העמודים. רשימת העמודים עצמה נמצאת ב-src/lib/pages.tsx.
// הניווט מבוסס סולמית (#/q2), כי בדפי גיטהאב אין שרת שיחזיר את העמוד ברענון של כתובת פנימית.
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import { PAGES } from "./lib/pages";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          {PAGES.map(({ path, Component }) => <Route key={path} path={path} element={<Component />} />)}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
