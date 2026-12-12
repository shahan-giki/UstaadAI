import type { ChatRequest } from '../llm';

type Pair = { roman: string; ur: string };

const HOW_TO: Record<string, Pair> = {
  roman: {
    roman: 'Roman Urdu ke liye Home par "Roman Urdu" dabayein. Chat ke upar bhi "Roman" ka button hai. Phir situation aur customer ki baat English letters mein dikhegi.',
    ur: 'رومن اردو کے لیے ہوم پر Roman Urdu دبائیں۔ چیٹ کے اوپر بھی Roman کا بٹن ہے۔ پھر صورتحال اور گاہک کی بات انگریزی حروف میں دکھے گی۔',
  },
  video: {
    roman: 'Video practice: Home par Video chunein, phir scenario kholein. Camera khulega aur customer ki baat screen par chalegi. Record dabayein, apna jawab bolein, phir rok dein. Aap ki awaz likh kar policy se score hogi. Recording sirf aap ke phone par rehti hai.',
    ur: 'ویڈیو مشق: ہوم پر Video چنیں، پھر صورتحال کھولیں۔ کیمرہ کھلے گا اور گاہک کی بات اسکرین پر چلے گی۔ Record دبائیں، جواب بولیں، پھر روک دیں۔',
  },
  ownerOnly: {
    roman: 'Main kisi ko ready nahi kar sakta aur koi scenario approve nahi kar sakta. Sirf owner scenario approve karta hai, aur sirf owner Confirm Ready dabata hai.',
    ur: 'میں کسی کو تیار نہیں کر سکتا اور کوئی مشق منظور نہیں کر سکتا۔ صرف مالک مشق منظور کرتا ہے، اور صرف مالک Confirm Ready دباتا ہے۔',
  },
  practice: {
    roman: 'Practice ke liye Home par scenario chunein. Likh kar, Bol kar, ya Video se jawab dein. Jab baat khatam ho to "Khatam karein, feedback lein" dabayein.',
    ur: 'مشق کے لیے ہوم پر صورتحال چنیں۔ لکھ کر، بول کر، یا ویڈیو سے جواب دیں۔ بات ختم ہو تو فیڈبیک لے لیں۔',
  },
  unknown: {
    roman: 'Is sawal ka jawab dukaan ki policy mein nahi mila. Owner se pooch lein. Main koi naya rule nahi bana sakta.',
    ur: 'اس سوال کا جواب دکان کی پالیسی میں نہیں ملا۔ مالک سے پوچھ لیں۔ میں کوئی نیا قاعدہ نہیں بنا سکتا۔',
  },
};

const STOP = new Set(['kya', 'kia', 'hum', 'ham', 'mein', 'main', 'hai', 'hain', 'ke', 'ki', 'ka', 'ko', 'se', 'aur', 'ya', 'the', 'a', 'to', 'for', 'of', 'is', 'are', 'can', 'we', 'do', 'kar', 'karein', 'sakte', 'sakte']);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 3 && !STOP.has(w));
}

function bestQuote(question: string, chunks: string[]): string | null {
  const keys = words(question);
  if (!keys.length || !chunks.length) return null;
  let best = '';
  let bestScore = 0;
  for (const chunk of chunks) {
    const sentences = chunk.split(/(?<=[.!?])\s+|\n/).map((s) => s.trim()).filter((s) => s.length > 20);
    for (const sentence of sentences.length ? sentences : [chunk]) {
      const score = keys.filter((w) => sentence.toLowerCase().includes(w)).length;
      if (score > bestScore) {
        bestScore = score;
        best = sentence;
      }
    }
  }
  return bestScore > 0 ? best : null;
}

function pack(lang: 'ur' | 'roman_ur', pair: Pair) {
  const display_text = lang === 'ur' ? pair.ur : pair.roman;
  return { display_text, speak_text: display_text };
}

/** Offline helper. Quotes a real policy sentence when one matches; otherwise explains the app. Never changes records. */
export function mockHelp(req: ChatRequest) {
  const lang = req.meta?.language === 'ur' ? 'ur' : 'roman_ur';
  const question = String(req.meta?.question ?? '');
  if (/ready|approve|approval|manzoor|tayyar|منظور|تیار/i.test(question)) return pack(lang, HOW_TO.ownerOnly);
  if (/roman/i.test(question)) return pack(lang, HOW_TO.roman);
  if (/video|camera|recording/i.test(question)) return pack(lang, HOW_TO.video);

  const quote = bestQuote(question, (req.meta?.policyChunks as string[]) ?? []);
  if (quote) {
    return pack(lang, {
      roman: `Dukaan ki policy ye kehti hai: "${quote}"`,
      ur: `دکان کی پالیسی یہ کہتی ہے: "${quote}"`,
    });
  }
  if (/practice|mashq|kaise|madad|help|shuru/i.test(question)) return pack(lang, HOW_TO.practice);
  return pack(lang, HOW_TO.unknown);
}

/** Floor lookup: quote a real rule, or say the rules do not cover it. */
export function mockLookup(req: ChatRequest) {
  const question = String(req.meta?.question ?? '');
  const quote = bestQuote(question, (req.meta?.policyChunks as string[]) ?? []);
  if (!quote) return { found: false, display_text: 'The shop rules do not cover that.', speak_text: 'The shop rules do not cover that.', citations: [] };
  return { found: true, display_text: quote, speak_text: quote, citations: [quote] };
}
