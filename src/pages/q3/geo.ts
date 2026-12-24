// מפת העולם של שאלה 3: גבולות המדינות וטבלת ההתאמה בין שמות הארצות בנתונים (בעברית) לשמות במפה.
//
// הגבולות: Natural Earth, Admin 0 Countries בקנה מידה 1:50m (נחלת הכלל, naturalearthdata.com).
// הקובץ world.geo.json נוצר מהקובץ המקורי בפישוט קווים (Douglas-Peucker, סף 0.1 מעלה), עיגול לשתי ספרות
// והשארת שם המדינה בלבד, כדי שיהיה קטן. אנטארקטיקה הוסרה.
import worldUrl from "./world.geo.json?url";

export const WORLD_MAP = "q3-world";

/** שם הארץ בנתונים -> שם המדינה בקובץ הגבולות (NAME_EN של Natural Earth). */
export const TO_MAP: Record<string, string> = {
  "רוסיה": "Russia", "אוקראינה": "Ukraine", 'ארה"ב': "United States of America", "צרפת": "France",
  "בלארוס": "Belarus", "אתיופיה": "Ethiopia", "בריטניה": "United Kingdom", "ארגנטינה": "Argentina",
  "ברזיל": "Brazil", "קנדה": "Canada", 'דרא"פ': "South Africa", "גאורגיה": "Georgia", "הודו": "India",
  "אוזבקיסטאן": "Uzbekistan", "גרמניה": "Germany", "קזחסטאן": "Kazakhstan", "אוסטרליה": "Australia",
  "מכסיקו": "Mexico", "אזרביג'אן": "Azerbaijan", "תורכיה": "Turkey", "בלגיה": "Belgium", "מולדביה": "Moldova",
  "איטליה": "Italy", "ספרד": "Spain", "שוויץ": "Switzerland", "ונצואלה": "Venezuela", "קולומביה": "Colombia",
  "לטביה": "Latvia", "צ'ילי": "Chile", "הולנד": "Netherlands", "אורוגואי": "Uruguay", "הונגריה": "Hungary",
  "פרו": "Peru", "מרוקו": "Morocco", "אירן": "Iran", "ארמניה": "Armenia", "קפריסין": "Cyprus",
  "אוסטריה": "Austria", "ליטא": "Lithuania", "פולין": "Poland", "פנמה": "Panama", "שבדיה": "Sweden",
  "צ'כיה": "Czech Republic", "קירגיזסטאן": "Kyrgyzstan", "קובה": "Cuba", "סרביה": "Serbia", "תוניס": "Tunisia",
  "איחוד האמירויות הער": "United Arab Emirates", "רומניה": "Romania", "תורכמניסטאן": "Turkmenistan",
  "קוסטה ריקה": "Costa Rica", "בולגריה": "Bulgaria", "פינלנד": "Finland", "סין": "People's Republic of China",
  "אסטוניה": "Estonia", "תאילנד": "Thailand", "מונטנגרו": "Montenegro", "אקוודור": "Ecuador", "יוון": "Greece",
  "דנמרק": "Denmark", "פורטוגל": "Portugal", "סינגפור": "Singapore", "הונג קונג": "Hong Kong",
  "גווטאמלה": "Guatemala", "פרגוואי": "Paraguay", "ניו-זילנד": "New Zealand", "טג'יקיסטאן": "Tajikistan",
  "אירלנד": "Ireland", "נורבגיה": "Norway", "יפן": "Japan", "הונדורס": "Honduras", "בוליביה": "Bolivia",
  "סלובקיה": "Slovakia", "אל סלואדור": "El Salvador", "תימן": "Yemen", "סלובניה": "Slovenia",
  "פיליפינים": "Philippines", "לוכסמבורג": "Luxembourg", "קרואטיה": "Croatia", "מונקו": "Monaco", "קניה": "Kenya",
  "מלטה": "Malta", "הרפ הדומיניקנית": "Dominican Republic", "פולינזיה הצרפתית": "French Polynesia",
  "אינדונזיה": "Indonesia", "קוריאה הדרומית": "South Korea", "טיוון": "Taiwan", "ניגריה": "Nigeria",
  "גאנה": "Ghana", "ויטנאם": "Vietnam", "זמביה": "Zambia", "אלבניה": "Albania", "עירק": "Iraq", "מצרים": "Egypt",
  "אנדורה": "Andorra", "מאוריציוס": "Mauritius", "נמיביה": "Namibia", "ליכטנשטיין": "Liechtenstein",
  "ברבדוס": "Barbados", "קטר": "Qatar", "מקדוניה": "North Macedonia", "טנזאניה": "Tanzania",
  "אוגנדה": "Uganda", "מונגוליה": "Mongolia", "נפאל": "Nepal", "איי קיימן": "Cayman Islands", "קוסובו": "Kosovo",
  "בוסניה הרצגובינה": "Bosnia and Herzegovina", "זימבבואה (רודזיה)": "Zimbabwe", "זימבבוה": "Zimbabwe",
  "בהמה": "The Bahamas", "סרי לנקה (צילון)": "Sri Lanka", "דומיניקה": "Dominica", "גמייקה": "Jamaica",
  "בנגלדש": "Bangladesh", "אנגולה": "Angola", "פורטו ריקו": "Puerto Rico", "פקיסטן": "Pakistan",
  "איי סיישל": "Seychelles", "מוזמביק": "Mozambique", "קמרון": "Cameroon", "ברמודה": "Bermuda",
  "קלדוניה החדשה": "New Caledonia", "סוריה": "Syria", "קמבודיה": "Cambodia",
  "סט וינסנט": "Saint Vincent and the Grenadines", "חוף השנהב": "Ivory Coast", "מקאו": "Macau",
  "גינאה ביסאו": "Guinea-Bissau", "מדגסקר": "Madagascar", "בוטסוואנה": "Botswana", "רפובליקה ונואטו": "Vanuatu",
  "ניקרגואה": "Nicaragua", "אפגניסטן": "Afghanistan", "האיטי": "Haiti", "איסלנד": "Iceland",
  // "קונגו" בנתונים בלי פירוט: הותאם לרפובליקה הדמוקרטית של קונגו (הגדולה מבין השתיים). הנחה, מצוינת בדו"ח.
  "קונגו": "Democratic Republic of the Congo",
};

/**
 * ארצות שאין להן מקום במפה, וחייבות להופיע ברשימה מתחת למפה במקום להיעלם:
 * ארצות שאינן קיימות היום (ברית המועצות, יוגוסלביה, וייטנאם הצפונית והדרומית, קוריאה לפני החלוקה),
 * קבוצות כלליות ("אחר", "שאר אפריקה"), ושטחים שאין להם גבול נפרד בקובץ (גיברלטר, ובמפה הזו גוואדלופ,
 * מרטיניק וראוניון הם חלק מצרפת). כל ארץ בנתונים שאינה בטבלה למעלה נחשבת כאן.
 */
export const onMap = (country: string) => country in TO_MAP;

const FROM_MAP: Record<string, string> = {};
for (const [he, en] of Object.entries(TO_MAP)) FROM_MAP[en] ??= he; // זימבבואה: השם הראשון
/** שם המדינה במפה -> שם הארץ בנתונים. undefined למדינה שאין ממנה עולים בכלל. */
export const fromMap = (name: string): string | undefined => FROM_MAP[name];

let mapP: Promise<void> | null = null;
/** טוען את הגבולות ורושם אותם ב-ECharts פעם אחת. */
export const loadWorld = () =>
  (mapP ??= Promise.all([fetch(worldUrl).then((r) => r.json()), import("echarts")]).then(
    ([geo, echarts]) => echarts.registerMap(WORLD_MAP, geo),
  ));
