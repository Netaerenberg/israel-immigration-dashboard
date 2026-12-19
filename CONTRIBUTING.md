# כללי עבודה משותפת

המטרה: שכל אחת תעבוד במקביל בלי לדרוס את העבודה של האחרות.

1. **כל אחת עורכת רק את השאלה שלה:** הממשק ב-`src/pages/QN*.tsx`, והתיקייה `src/pages/qN/` עם `data.ts` (חישובים) ו-`options.ts` (תרשימי ECharts).
2. **לא עובדים ישירות על `main`.** כל דחיפה ל-`main` מפרסמת את האתר. כל אחת פותחת ענף משלה:
   ```bash
   git checkout -b q1-socioeconomic     # q2-periphery / q3-trends / q4-prediction
   ```
3. **קבצים משותפים** (`src/App.tsx`, `src/components/`, `src/hooks/`, `src/lib/`, `package.json`, `data/`, `public/data/`) משנים רק אחרי שמודיעים בקבוצה, ובמיזוג נפרד וקטן.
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
git add src/pages/Q1Socio.tsx src/pages/q1
git commit -m "q1: תרשים התפלגות אשכולות לפי ארץ מוצא"
git push origin q1-socioeconomic
```

כשהעמוד מוכן, פותחים Pull Request ל-`main`. גיטהאב בודק אוטומטית שהאתר נבנה (`Build check`), וחברה אחת מסתכלת לפני המיזוג. אחרי המיזוג האתר מתעדכן לבד תוך כמה דקות.

## מה זמין לכולן

| קובץ | מה יש בו |
| --- | --- |
| `src/components/QuestionPage.tsx` | מסגרת לעמוד: כותרת, שאלה, מסננים, טעינה, ומחזירה לעמוד את השורות המסוננות. `filterRow`: תנאי נוסף של העמוד (למשל תקופה) |
| `src/components/Filters.tsx` | פאנל הסינון (MUI), קבוע בצד העמוד. עמוד מוסיף מסננים משלו דרך `extraFilters` של `QuestionPage`, עטופים ב-`FilterSection`, ויכול להסתיר את מסנן השנים (`hideYears`) |
| `src/components/Chart.tsx` | מציג תרשים ECharts בעיצוב המשותף. מקבל `option` ו-`caption` (חובה), `title`, `onEvents`, `brushX` (בחירה בגרירה) ו-`minWidth` (גלילה לצדדים בטלפון) |
| `src/components/Section.tsx` | סעיף בעמוד: כותרת, משפט הסבר ותרשים |
| `src/components/StatCard.tsx`, `CardGrid.tsx` | מספר מרכזי, ורשת שמסדרת כמה מספרים לפי רוחב המסך |
| `src/components/PageGuide.tsx`, `LegendSwatch.tsx`, `PeriodFilters.tsx` | הסבר מקופל "איך קוראים את העמוד", פריט מקרא, ומסנני תקופה ושנה לפי מדד הלמ"ס (המצב ב-`src/hooks/usePeriodFilter.ts`) |
| `src/components/StatusMessage.tsx`, `PageSkeleton.tsx` | הודעות (שגיאה, אין נתונים) ושלד בזמן טעינה |
| `src/lib/data.ts` | `useOlim()` (מערך של כל העולים), `useTowns()`, `useCountries()`, `useMeta()`, `usePopulationShares(file)`, `applyFilters`, `countBy`, `total` |
| `src/lib/theme.ts` | פלטות (`CATEGORICAL`, `SEQUENTIAL`, `DIVERGING`), `baseOption`, `xAxisBase`, `yAxisBase`, `colorMapFor`, `topNWithOther`, `eventMarkLine` |
| `src/lib/format.ts` | `formatNumber`, `formatPercent`, `formatSigned`, `rtlTooltip` (תיבת מידע מימין לשמאל) |
| `src/lib/constants.ts` | `EVENTS` (אירועים עולמיים), `LABELS` (שמות בעברית), `CLUSTERS` |
| `src/lib/types.ts` | `Oleh`: עולה אחד (יישוב, מחוז, ארץ, אזור, שנה, חודש, מין, גיל, ולכל מדד: אשכול וערך רציף). `Town`, `Country`: טבלאות הממד |

## רכיבי ממשק

פקדים (כפתורים, בוררים, מחוונים) לוקחים מ-MUI (`@mui/material`), שכבר מוגדר לכיוון ימין-לשמאל ולצבעי הפרויקט ב-`src/lib/mui.tsx`. כך כל העמודים נראים אחידים.

- **צבעים ורווחים** לוקחים מערכת הנושא דרך `sx` (`primary.main`, `text.secondary`, `divider`), ולא כותבים קודי צבע או `style={{}}` בעמוד. ב-`Typography` כותבים `color="textSecondary"`.
- **אייקונים** מ-`@mui/icons-material`, בייבוא ישיר: `import HomeRounded from "@mui/icons-material/HomeRounded"`.
- **`option` של תרשים** בונים ב-`useMemo`, כדי שהתרשים לא יצויר מחדש בלי צורך.

## להוסיף עמוד חדש

מוסיפים את הקובץ ב-`src/pages/` ושורה ברשימה `PAGES` ב-`src/lib/pages.tsx`. העמוד יופיע בתפריט, וגם בעמוד הפתיחה אם יש לו `question`.
