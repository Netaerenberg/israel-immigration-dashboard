# כללי עבודה משותפת

המטרה: שכל אחת תעבוד במקביל בלי לדרוס את העבודה של האחרות.

1. **כל אחת עורכת רק את קובץ השאלה שלה** (`src/pages/QN*.tsx`). פונקציות עזר שלך כותבים באותו קובץ, מתחת לרכיב.
2. **לא עובדים ישירות על `main`.** כל דחיפה ל-`main` מפרסמת את האתר. כל אחת פותחת ענף משלה:
   ```bash
   git checkout -b q1-socioeconomic     # q2-periphery / q3-trends / q4-prediction
   ```
3. **קבצים משותפים** (`src/App.tsx`, `src/components/`, `src/lib/`, `src/styles.css`, `package.json`, `data/`, `public/data/`) משנים רק אחרי שמודיעים בקבוצה, ובמיזוג נפרד וקטן.
4. **ספרייה חדשה** (`npm install ...`): מודיעים בקבוצה, ודוחפים גם את `package.json` וגם את `package-lock.json`. בלי ה-lock הפריסה נכשלת.
5. **לא מוסיפים לגיט קבצי נתונים גדולים.** הקובץ הלא-דחוס (70MB) חסום ב-`.gitignore`. גם `node_modules/` ו-`dist/` חסומים.
6. **נתונים חדשים לעמוד:** מוסיפים אותם ב-`scripts/build_json.py`. ערך שזהה לכל העולים באותו יישוב או באותה ארץ נכנס לטבלת הממד (`towns.json`, `countries.json`), ולא לכל עולה.
7. **כל שימוש בכלי בינה מלאכותית** נרשם ב-`docs/AI_USAGE.md` (דרישה של הנחיות הפרויקט).

## תהליך עבודה יומיומי

```bash
git pull origin main                  # לפני שמתחילים
git checkout q1-socioeconomic
git merge main                        # מביאים את מה שהאחרות מיזגו
npm install                           # אם package.json השתנה
npm run dev                           # עובדים ובודקים בדפדפן
npm run build                         # לפני דחיפה: בודק שאין שגיאות טיפוסים
git add src/pages/Q1Socio.tsx
git commit -m "q1: תרשים התפלגות אשכולות לפי ארץ מוצא"
git push origin q1-socioeconomic
```

כשהעמוד מוכן, פותחים Pull Request ל-`main`. גיטהאב בודק אוטומטית שהאתר נבנה (`Build check`), וחברה אחת מסתכלת לפני המיזוג. אחרי המיזוג האתר מתעדכן לבד תוך כמה דקות.

## מה זמין לכולן

| קובץ | מה יש בו |
| --- | --- |
| `src/components/QuestionPage.tsx` | מסגרת לעמוד: כותרת, שאלה, מסננים, טעינה, ומחזירה לעמוד את השורות המסוננות |
| `src/components/Filters.tsx` | פאנל הסינון (MUI). עמוד מוסיף מסננים משלו דרך `extraFilters` של `QuestionPage`, עטופים ב-`FilterSection`, ויכול להסתיר את מסנן השנים (`hideYears`) |
| `src/components/Chart.tsx` | מציג תרשים ECharts בעיצוב המשותף. מקבל `option` ו-`caption` (חובה) |
| `src/lib/data.ts` | `useOlim()` (מערך של כל העולים), `useTowns()`, `useCountries()`, `useMeta()`, `applyFilters`, `countBy`, `total` |
| `src/lib/theme.ts` | פלטות (`CATEGORICAL`, `SEQUENTIAL`, `DIVERGING`), `baseOption`, `xAxisBase`, `yAxisBase`, `colorMapFor`, `topNWithOther`, `eventMarkLine` |
| `src/lib/constants.ts` | `EVENTS` (אירועים עולמיים), `LABELS` (שמות בעברית), `CLUSTERS` |
| `src/lib/types.ts` | `Oleh`: עולה אחד (יישוב, מחוז, ארץ, אזור, שנה, חודש, מין, גיל, ולכל מדד: אשכול וערך רציף). `Town`, `Country`: טבלאות הממד |

## רכיבי ממשק

פקדים (כפתורים, בוררים, מחוונים) לוקחים מ-MUI (`@mui/material`), שכבר מוגדר לכיוון ימין-לשמאל ולצבעי הפרויקט ב-`src/lib/mui.tsx`. כך כל העמודים נראים אחידים.

## להוסיף עמוד חדש

מוסיפים את הקובץ ב-`src/pages/` ושורה ברשימה `PAGES` ב-`src/App.tsx`.
