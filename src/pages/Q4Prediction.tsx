// שאלת משנה 4: חיזוי. המודל רץ מראש בפייתון (scripts/), והתחזיות נטענות כקובץ JSON.
// אחראית: תהל ולינוי. הממשק בקובץ הזה. נתונים ותרשימים כתבי ב-src/pages/q4/ (כמו בשאר השאלות).
import { useState } from "react";
import { Box, Typography } from "@mui/material";
import AutoGraphRounded from "@mui/icons-material/AutoGraphRounded";
import QuestionPage from "../components/QuestionPage";
import { total } from "../lib/data";
import { formatNumber } from "../lib/format";

const QUESTION =
  "חיזוי (ניסוח השאלה יושלם).";

export default function Q4Prediction() {
  const [years, setYears] = useState<number[]>([]); // ריק = כל השנים
  return (
    <QuestionPage title="חיזוי" question={QUESTION} years={years} onYears={setYears}>
      {(rows) => (
        // TODO (תהל ולינוי): להחליף בוויזואליזציה של שאלה 4. rows = העולים אחרי הסינון.
        <Box sx={{ px: 3, py: 10, textAlign: "center" }}>
          <AutoGraphRounded color="primary" sx={{ fontSize: 48 }} />
          <Typography variant="h2" sx={{ mt: 1 }}>העמוד בבנייה</Typography>
          <Typography color="textSecondary">
            כאן יהיה תרשים מספר 4 ({formatNumber(total(rows))} עולים בסינון הנוכחי)
          </Typography>
        </Box>
      )}
    </QuestionPage>
  );
}
