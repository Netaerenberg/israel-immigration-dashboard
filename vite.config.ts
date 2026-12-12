import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// האתר מתפרסם בכתובת https://<user>.github.io/israel-immigration-dashboard/
// ולכן כל הקבצים נטענים מתת-התיקייה הזו. אם שם המאגר משתנה, צריך לשנות גם כאן.
export default defineConfig({
  plugins: [react()],
  base: "/israel-immigration-dashboard/",
});
