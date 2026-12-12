// שאלת משנה 3: שינויים בהיקף העלייה ובדפוסי הקליטה לאורך זמן.
// אחראית: נטע. העבודה בקובץ הזה בלבד. פונקציות עזר שלך כתבי כאן, מתחת לרכיב.
import QuestionPage from "../components/QuestionPage";
import { total } from "../lib/data";

const QUESTION =
  "כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?";

export default function Q3Trends() {
  return (
    <QuestionPage title="שינויים לאורך זמן" question={QUESTION}>
      {(rows) => (
        // TODO (נטע): להחליף בוויזואליזציה של שאלה 3. rows = שורות הסיכום אחרי הסינון.
        <div className="placeholder">כאן יהיה תרשים מספר 3 ({total(rows).toLocaleString("he-IL")} עולים בסינון הנוכחי)</div>
      )}
    </QuestionPage>
  );
}
