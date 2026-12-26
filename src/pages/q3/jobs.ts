// קבוצת המקצוע של כל עולה. הקובץ occupations.json נוצר ב-occupations.py מהעמודה mikzoa, תו אחד לכל עולה,
// באותו סדר כמו public/data/olim.json. כך מחברים את המקצוע לשורות בלי לשנות את הקבצים המשותפים:
// מערך העולים המלא (useOlim) נטען פעם אחת, ולכל אובייקט עולה מוצמד מספר הקבוצה שלו.
import jobsUrl from "./occupations.json?url";
import type { Oleh } from "../../lib/types";

export interface JobsFile { groups: string[]; codes: string }

let jobsP: Promise<JobsFile> | null = null;
export const loadJobs = () => (jobsP ??= fetch(jobsUrl).then((r) => r.json() as Promise<JobsFile>));

/** מפה מעולה (אותו אובייקט שבשורות המסוננות) למספר קבוצת המקצוע. */
export function jobIndex(all: Oleh[], file: JobsFile): WeakMap<Oleh, number> {
  const m = new WeakMap<Oleh, number>();
  const a = "a".charCodeAt(0);
  if (all.length !== file.codes.length) return m; // הקבצים לא תואמים: לא מציגים מקצוע במקום להציג מקצוע שגוי
  all.forEach((r, i) => m.set(r, file.codes.charCodeAt(i) - a));
  return m;
}
