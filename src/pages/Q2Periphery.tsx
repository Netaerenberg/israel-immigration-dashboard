// שאלת משנה 2: מיקום יישובי הקליטה על הציר שבין המרכז לפריפריה לפי ארץ מוצא.
// אחראית: מאי. העבודה בקובץ הזה בלבד. פונקציות עזר שלך כתבי כאן, מתחת לרכיב.
import QuestionPage from "../components/QuestionPage";
import { total } from "../lib/data";

const QUESTION =
  "לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?";

export default function Q2Periphery() {
  return (
    <QuestionPage title="מרכז ופריפריה: היכן נקלטים העולים" question={QUESTION}>
      {(rows) => (
        // TODO (מאי): להחליף בוויזואליזציה של שאלה 2. rows = שורות הסיכום אחרי הסינון.
        <div className="placeholder">כאן יהיה תרשים מספר 2 ({total(rows).toLocaleString("he-IL")} עולים בסינון הנוכחי)</div>
      )}
    </QuestionPage>
  );
}
