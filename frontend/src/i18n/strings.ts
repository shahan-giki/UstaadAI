import type { Language } from '../api/types';

/** UI strings for the employee side. Owner screens are Roman Urdu + English (owners asked for that mix). */
const strings = {
  greeting: { ur: 'السلام علیکم', roman_ur: 'Assalam-o-Alaikum', en: 'Hello' },
  pickScenario: { ur: 'آج کس صورتحال کی مشق کریں؟', roman_ur: 'Aaj kis situation ki practice karein?', en: 'What do you want to practise today?' },
  englishCardTitle: { ur: 'انگریزی کی مشق', roman_ur: 'English practice', en: 'English practice' },
  englishCardBody: {
    ur: 'غیر ملکی گاہک سے انگریزی میں بات کریں، غلطیاں رومن اردو میں سمجھائی جائیں گی',
    roman_ur: 'Foreign customer se English mein baat karein; ghaltiyan Roman Urdu mein samjhai jayengi',
    en: 'Talk to a foreign customer in English; mistakes are explained in Roman Urdu',
  },
  start: { ur: 'شروع کریں', roman_ur: 'Shuru karein', en: 'Start' },
  typeReply: { ur: 'اپنا جواب لکھیں…', roman_ur: 'Apna jawab likhein…', en: 'Type your reply…' },
  send: { ur: 'بھیجیں', roman_ur: 'Bhejein', en: 'Send' },
  holdToTalk: { ur: 'بولنے کے لیے دبا کر رکھیں', roman_ur: 'Bolne ke liye daba kar rakhein', en: 'Hold to talk' },
  listening: { ur: 'سن رہے ہیں…', roman_ur: 'Sun rahe hain…', en: 'Listening…' },
  endAndFeedback: { ur: 'ختم کریں اور فیڈبیک لیں', roman_ur: 'Khatam karein, feedback lein', en: 'End & get feedback' },
  checking: { ur: 'آپ کے جوابات کو دکان کی پالیسی سے ملا رہے ہیں…', roman_ur: 'Aap ke jawab ko dukaan ki policy se mila rahe hain…', en: 'Checking your replies against the shop policy…' },
  tryAgain: { ur: 'دوبارہ کوشش کریں', roman_ur: 'Dobara koshish karein', en: 'Try again' },
  strengths: { ur: 'اچھی باتیں', roman_ur: 'Achhi baatein', en: 'What went well' },
  improvements: { ur: 'بہتر کیسے کریں', roman_ur: 'Behtar kaise karein', en: 'How to improve' },
  betterReply: { ur: 'بہتر جواب کی مثال', roman_ur: 'Behtar jawab ki misaal', en: 'A better reply' },
  violations: { ur: 'پالیسی کی خلاف ورزی', roman_ur: 'Policy ki khilaf warzi', en: 'Policy mistakes' },
  noScenarios: {
    ur: 'ابھی کوئی منظور شدہ مشق نہیں۔ مالک سے کہیں کہ نئی مشقیں منظور کریں۔',
    roman_ur: 'Abhi koi approved practice nahi. Owner se kahein ke nayi scenarios approve karein.',
    en: 'No approved practice yet. Ask the owner to approve some scenarios.',
  },
  conversationOver: { ur: 'گفتگو ختم ہو گئی۔ اب فیڈبیک لیں۔', roman_ur: 'Baat cheet khatam. Ab feedback lein.', en: 'The conversation is over. Get your feedback.' },
  yourSituation: { ur: 'صورتحال', roman_ur: 'Situation', en: 'Situation' },
  textMode: { ur: 'لکھ کر', roman_ur: 'Likh kar', en: 'Type' },
  voiceMode: { ur: 'بول کر', roman_ur: 'Bol kar', en: 'Speak' },
  home: { ur: 'ہوم', roman_ur: 'Home', en: 'Home' },
  logout: { ur: 'لاگ آؤٹ', roman_ur: 'Logout', en: 'Log out' },
} satisfies Record<string, Record<Language, string>>;

export type StringKey = keyof typeof strings;

export function t(key: StringKey, lang: Language): string {
  return strings[key][lang];
}

/** True if the text is mostly Arabic-script (Urdu), so it should render RTL in Nastaliq. */
export function isUrduScript(text: string): boolean {
  const arabic = (text.match(/[؀-ۿ]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return arabic > latin;
}
