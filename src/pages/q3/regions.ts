// אזורי מוצא לבחירה מעל המפה. מבוססים על אזור המוצא בנתונים (subcont), עם שני שינויים כדי שיהיו ברורים:
// "מזרח אירופה" מפוצל לברית המועצות לשעבר ולשאר מזרח אירופה, והארצות שבקבוצה "אחרות" שויכו לאזור הגאוגרפי שלהן.
// כל ארץ בנתונים שייכת לאזור אחד בדיוק.

export interface Region { id: string; name: string }

export const REGIONS: Region[] = [
  { id: "ussr", name: "ברית המועצות לשעבר" },
  { id: "east_europe", name: "שאר מזרח אירופה" },
  { id: "west_europe", name: "מערב אירופה" },
  { id: "north_america", name: "צפון אמריקה" },
  { id: "latin_america", name: "מרכז ודרום אמריקה" },
  { id: "north_africa", name: "צפון אפריקה" },
  { id: "subsaharan", name: "אפריקה שמדרום לסהרה" },
  { id: "asia", name: "אסיה והמזרח התיכון" },
  { id: "oceania", name: "אוסטרליה וניו זילנד" },
];

/** 15 הרפובליקות של ברית המועצות לשעבר, והרשומה "בריה"מ" עצמה. */
const USSR = new Set([
  "רוסיה", "אוקראינה", "בלארוס", "גאורגיה", "אוזבקיסטאן", "קזחסטאן", "אזרביג'אן", "מולדביה", "לטביה", "ליטא", "אסטוניה",
  "ארמניה", "קירגיזסטאן", "תורכמניסטאן", "טג'יקיסטאן", 'בריה"מ',
]);

const BY_SUBCONT: Record<string, string> = {
  "מזרח אירופה": "east_europe", "מערב אירופה": "west_europe", "צפון אמריקה": "north_america", "דרום אמריקה": "latin_america",
  "ארצות ערב אפריקה": "north_africa", "שאר אפריקה": "subsaharan", "שאר אסיה": "asia", "ארצות ערב אסיה": "asia", "אוקיאניה": "oceania",
};

/** הארצות שבקבוצה "אחרות" בנתונים. */
const OTHERS: Record<string, string> = {
  "תורכיה": "asia", "איחוד האמירויות הער": "asia", "קטר": "asia", "איי סיישל": "subsaharan", "ראוניון": "subsaharan",
  "קלדוניה החדשה": "oceania", "סט וינסנט": "latin_america",
};

export function regionOf(country: string, subcont: string): string | null {
  if (USSR.has(country)) return "ussr";
  return OTHERS[country] ?? BY_SUBCONT[subcont] ?? null;
}
