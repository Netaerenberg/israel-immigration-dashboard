// מבנה קובצי ה-JSON ש-scripts/build_json.py מייצר. אם משנים את הסקריפט, משנים גם כאן.

/** [אשכול 1-10, ערך רציף של המדד], או null כשהיישוב לא הותאם למדד של הלמ"ס. */
export type IndexEntry = [cluster: number, value: number] | null;

/** public/data/towns.json: טבלת ממד, רשומה לכל יישוב קליטה. */
export interface Town {
  name: string;
  district: string | null;
  peri: Record<string, IndexEntry>; // מפתח: שנת המדד ("2015", "2020")
  socio: Record<string, IndexEntry>; // מפתח: שנת המדד ("2015", "2017", "2019", "2021")
  lat: number | null; // קו רוחב (WGS84); null = יישוב שלא נמצא בקובץ היישובים של הלמ"ס
  lon: number | null; // קו אורך
}

/** public/data/countries.json: טבלת ממד, רשומה לכל ארץ מוצא (מהשכיחה לנדירה). */
export interface Country {
  name: string;
  subcont: string;
}

/** public/data/olim.json: טבלת העובדות בפורמט עמודות. אינדקס i בכל מערך = העולה ה-i. */
export interface OlimFile {
  genders: string[];
  jobs: string[]; // שמות המקצועות (העמודה mikzoa), מהשכיח לנדיר
  columns: {
    town: number[]; // אינדקס ב-towns.json
    country: number[]; // אינדקס ב-countries.json
    year: number[];
    month: number[];
    gender: number[]; // אינדקס במערך genders
    age: number[];
    periYear: number[]; // שנת מדד הפריפריאליות שחוברה לעולה
    socioYear: number[]; // שנת המדד החברתי-כלכלי שחוברה לעולה
    job: number[]; // אינדקס במערך jobs
  };
}

/** עולה אחד, אחרי צירוף טבלאות הממד. */
export interface Oleh {
  town: string;
  district: string | null;
  country: string;
  subcont: string;
  year: number;
  month: number;
  gender: string;
  age: number;
  ageBand: number; // תחילת קבוצת הגיל: 0, 5, ..., 80 (80 = 80 ומעלה)
  peri: number | null; // אשכול פריפריאליות 1-10; null = יישוב שלא הותאם למדד
  periValue: number | null; // הערך הרציף של מדד הפריפריאליות
  periIndex: number; // שנת מדד הפריפריאליות שלפיה נקבע האשכול (לפי שנת העלייה)
  socio: number | null; // אשכול חברתי-כלכלי 1-10
  socioValue: number | null; // הערך הרציף של המדד החברתי-כלכלי
  lat: number | null; // מיקום יישוב הקליטה (למפה של שאלה 2)
  lon: number | null;
  socioIndex: number; // שנת המדד החברתי-כלכלי שלפיה נקבע האשכול
  job: string; // המקצוע בעת העלייה, כמו בקובץ ("לא צויין" כשחסר). משמש את שאלה 3
}

/** public/data/meta.json */
export interface Meta {
  totalOlim: number;
  years: [number, number];
  ageBand: number;
  ageTop: number;
  ageBands: number[];
  nCountries: number;
  nTowns: number;
  missingPeri: number;
  missingSocio: number;
  unknownTown: number;
}

/** public/data/peri_population.json ו-socio_population.json: שנת מדד -> שיעור האוכלוסייה באשכולות 1-10. */
export type PopulationShares = Record<string, number[]>;

/** מין וגיל. השנים נשמרות בעמוד עצמו (ראו QuestionPage). */
export interface FilterState {
  genders: string[];
  ages: [number, number]; // תחילת קבוצת הגיל הראשונה והאחרונה
}
