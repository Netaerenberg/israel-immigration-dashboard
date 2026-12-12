// שאלת משנה 4: חיזוי. המודל רץ מראש בפייתון (scripts/), והתחזיות נטענות כקובץ JSON.
// אחראית: תהל ולינוי. העבודה בקובץ הזה בלבד. פונקציות עזר שלך כתבי כאן, מתחת לרכיב.
import QuestionPage from "../components/QuestionPage";
import { total } from "../lib/data";

const QUESTION =
  "חיזוי (ניסוח השאלה יושלם).";

export default function Q4Prediction() {
  return (
    <QuestionPage title="חיזוי" question={QUESTION}>
      {(rows) => (
        // TODO (תהל ולינוי): להחליף בוויזואליזציה של שאלה 4. rows = שורות הסיכום אחרי הסינון.
        <div className="placeholder">כאן יהיה תרשים מספר 4 ({total(rows).toLocaleString("he-IL")} עולים בסינון הנוכחי)</div>
      )}
    </QuestionPage>
  );
}
