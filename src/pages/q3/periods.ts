// ציר הזמן של שאלה 3: אינדקסי חודשים, תקופות להשוואה ואירועים.
import { YEARS } from "../../lib/constants";

const FIRST_YEAR = YEARS[0];
export const N_MONTHS = YEARS.length * 12; // ינואר 2015 עד דצמבר 2025

/** אינדקס חודש: 0 = ינואר 2015. */
export const monthIndex = (year: number, month: number) => (year - FIRST_YEAR) * 12 + (month - 1);
const MONTHS_HE = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];
export const monthLabel = (i: number) => `${MONTHS_HE[i % 12]} ${FIRST_YEAR + Math.floor(i / 12)}`;
export const axisLabels = Array.from({ length: N_MONTHS }, (_, i) => `${FIRST_YEAR + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`);

export type Range = [number, number]; // אינדקסי חודש, כולל שני הקצוות
export type Unit = "country" | "subcont";

/** התקופה שלפני: אותו אורך, צמודה לתחילת התקופה שנבחרה. */
export function before(r: Range): Range | null {
  const len = r[1] - r[0] + 1;
  return r[0] - len < 0 ? null : [r[0] - len, r[0] - 1];
}

// אירועים משמעותיים לעמוד הזה, מתוך data/events.csv (העמודה id). נבחרו אירועים חד-פעמיים שיכולים להשפיע
// על העלייה (מלחמות, מגפה, מבצעי עלייה), בלי האירועים החוזרים (חגים וחופשות). הרשימה המשותפת EVENTS לא שונתה.
export interface Q3Event { id: string; label: string; short: string; group: string; year: number; month: number }
export const Q3_EVENTS: Q3Event[] = [
  { id: "paris_attacks", label: "פיגועי נובמבר 2015 בפריז", short: "פיגועי פריז", group: "אירועים בעולם", year: 2015, month: 11 },
  { id: "covid_2020", label: "מגפת הקורונה", short: "קורונה", group: "אירועים בעולם", year: 2020, month: 3 },
  { id: "ukraine_invasion", label: "המלחמה בין רוסיה לאוקראינה", short: "רוסיה-אוקראינה", group: "אירועים בעולם", year: 2022, month: 2 },
  { id: "russia_mobilization", label: "גיוס חלקי ברוסיה", short: "גיוס ברוסיה", group: "אירועים בעולם", year: 2022, month: 9 },
  { id: "guardian_of_walls", label: "מבצע שומר החומות", short: "שומר החומות", group: "מלחמות בישראל", year: 2021, month: 5 },
  { id: "swords_of_iron", label: 'מלחמת "חרבות ברזל"', short: "חרבות ברזל", group: "מלחמות בישראל", year: 2023, month: 10 },
  { id: "twelve_day_war", label: "מלחמת 12 הימים עם איראן", short: "12 הימים", group: "מלחמות בישראל", year: 2025, month: 6 },
  { id: "tzur_israel_1", label: "מבצע צור ישראל (עליית יהודי אתיופיה)", short: "צור ישראל", group: "מבצעי עלייה", year: 2020, month: 12 },
];
export const EVENT_GROUPS = ["אירועים בעולם", "מלחמות בישראל", "מבצעי עלייה"];

/**
 * חלון הזמן לפי השנים שנבחרו (רשימה ריקה = כל השנים): מהשנה הראשונה עד האחרונה.
 * הציר וההשוואה לתקופה שלפני צריכים זמן רציף, ולכן החלון כולל גם שנים שלא סומנו באמצע.
 */
export function windowOf(years: number[]): Range {
  if (years.length === 0) return [0, N_MONTHS - 1];
  return [monthIndex(years[0], 1), monthIndex(years[years.length - 1], 12)];
}
/** האם דילגו על שנים באמצע הבחירה (למשל 2016 ו-2022). */
export const hasGap = (years: number[]) => years.length > 0 && years[years.length - 1] - years[0] + 1 > years.length;

const inside = (r: Range, w: Range) => r[0] >= w[0] && r[1] <= w[1];

/** 12 חודשים מחודש האירוע ואילך, עד סוף החלון (או סוף הנתונים). */
export function eventRange(e: { year: number; month: number }, w: Range = [0, N_MONTHS - 1]): Range {
  const s = monthIndex(e.year, e.month);
  return [s, Math.min(s + 11, w[1])];
}

/** האירועים שמתחילים בתוך החלון. */
export const eventsIn = (w: Range) => Q3_EVENTS.filter((e) => {
  const i = monthIndex(e.year, e.month);
  return i >= w[0] && i <= w[1];
});

/** תקופת ברירת מחדל לחלון: אירוע שבתוכו ויש לפניו תקופה להשוואה, ואם אין, 12 החודשים האחרונים של החלון. */
export function defaultRange(w: Range): Range {
  const ok = eventsIn(w).filter((e) => before(eventRange(e, w)) !== null);
  const e = ok.find((x) => x.id === "ukraine_invasion") ?? ok[0];
  return e ? eventRange(e, w) : [Math.max(w[0], w[1] - 11), w[1]];
}

/**
 * התקופה להשוואה אחרי שינוי השנים. אירוע שנבחר נשאר נבחר, ומקבל שוב עד 12 חודשים לפי החלון החדש.
 * תקופה שנבחרה בגרירה נשמרת כל עוד היא בתוך החלון. בכל מקרה אחר: ברירת המחדל של החלון.
 */
export function rangeAfterChange(r: Range, from: Range, to: Range): Range {
  const same = (a: Range) => a[0] === r[0] && a[1] === r[1];
  const event = eventsIn(from).find((e) => same(eventRange(e, from)));
  if (event && eventsIn(to).includes(event)) {
    const next = eventRange(event, to);
    // לא מחליפים תקופה שיש לה השוואה בתקופה ארוכה יותר שאין לפניה מספיק נתונים (פיגועי פריז, נובמבר 2015)
    return before(next) === null && before(r) !== null ? defaultRange(to) : next;
  }
  return inside(r, to) && !same(defaultRange(from)) ? r : defaultRange(to);
}

/** התקופה במילים: "פבר׳ 2022 עד ינו׳ 2023". */
export const rangeLabel = (r: Range) => `${monthLabel(r[0])} עד ${monthLabel(r[1])}`;
