// שאלת משנה 1: רמה חברתית-כלכלית של יישובי הקליטה לפי ארץ מוצא.
// אחראית: תהל ולינוי. העבודה בקובץ הזה בלבד. פונקציות עזר שלך כתבי כאן, מתחת לרכיב.
import QuestionPage from "../components/QuestionPage";
import { total } from "../lib/data";

const QUESTION =
  "לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה בין האשכולות?";

export default function Q1Socio() {
  return (
    <QuestionPage title="רמה חברתית-כלכלית של יישובי הקליטה" question={QUESTION}>
      {(rows) => (
        // TODO (תהל ולינוי): להחליף בוויזואליזציה של שאלה 1. rows = שורות הסיכום אחרי הסינון.
        <div className="placeholder">כאן יהיה תרשים מספר 1 ({total(rows).toLocaleString("he-IL")} עולים בסינון הנוכחי)</div>
      )}
    </QuestionPage>
  );
}
