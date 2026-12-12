// מבנה קובצי ה-JSON ש-scripts/build_json.py מייצר. אם משנים את הסקריפט, משנים גם כאן.

/** public/data/olim_cube.json: הסיכום בפורמט עמודות (כל מערך באותו אורך). */
export interface CubeFile {
  dims: {
    country: string[]; // שמות ארצות המוצא, מהשכיחה לנדירה
    subcont: string[]; // אזור המוצא של כל ארץ, באותו סדר
    gender: string[];
  };
  columns: {
    country: number[]; // אינדקס במערך dims.country
    year: number[];
    month: number[];
    gender: number[]; // אינדקס במערך dims.gender
    ageBand: number[]; // תחילת קבוצת הגיל: 0, 5, ..., 80 (80 = 80 ומעלה)
    peri: number[]; // אשכול פריפריאליות 1-10, 0 = חסר
    socio: number[]; // אשכול חברתי-כלכלי 1-10, 0 = חסר
    n: number[]; // מספר העולים בשילוב הזה
  };
}

/** שורה אחת בסיכום, אחרי פענוח. */
export interface OlimRow {
  country: string;
  subcont: string;
  year: number;
  month: number;
  gender: string;
  ageBand: number;
  peri: number | null; // null = יישוב שלא הותאם למדד הלמ"ס
  socio: number | null;
  n: number;
}

/** public/data/meta.json */
export interface Meta {
  totalOlim: number;
  years: [number, number];
  ageBands: number[];
  nCountries: number;
  nTowns: number;
  missingPeri: number;
  missingSocio: number;
}

/** הערכים של המסננים המשותפים. */
export interface FilterState {
  years: [number, number];
  genders: string[];
  ages: [number, number]; // תחילת קבוצת הגיל הראשונה והאחרונה
}
