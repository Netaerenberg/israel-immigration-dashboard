// עיצוב מספרים וטקסט בעברית, משותף לכל העמודים ולתיבות המידע של התרשימים.

/** מספר עם מפרידי אלפים: 384644 -> 384,644. */
export const formatNumber = (n: number) => n.toLocaleString("he-IL");

/** שיעור (0-1) כאחוז עם ספרה אחת אחרי הנקודה. */
export const formatPercent = (x: number) => `${(x * 100).toFixed(1)}%`;

/** מספר עם סימן מפורש (+ או −), למשל לשינוי בין תקופות. */
export const formatSigned = (x: number, digits = 1) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(digits)}`;

/** מבודד קטע משמאל לימין (מספר עם סימן) בתוך משפט בעברית, כדי שהסימן יישאר לפני המספר. */
export const isolateLtr = (text: string) => `\u2066${text}\u2069`;

/** מסמן טקסט כקטע מימין לשמאל. נחוץ לתוויות שמתחילות במספר בתוך תרשים, שמצויר משמאל לימין. */
export const embedRtl = (text: string) => `\u202B${text}\u202C`;

/** תוכן של תיבת מידע מימין לשמאל, כדי שמספרים ומילים יופיעו בסדר הנכון. */
export const rtlTooltip = (html: string) => `<div dir="rtl" style="text-align:right">${html}</div>`;
