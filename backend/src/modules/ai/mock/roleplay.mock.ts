import type { ChatRequest } from '../llm';
import { analyzeEmployee } from './analysis.mock';

/** Canned customer lines (made-up) in Urdu script, Roman Urdu and Devanagari (for Hindi-voice TTS). */
type Line = { ur: string; roman: string; dev: string };
type Script = { opening: Line; pushback: Line[]; accept: Line; failAccept: Line; angry: Line };

const generic = {
  pushback: [
    { ur: 'یہ تو کوئی جواب نہیں ہوا۔ میں اب کیا کروں؟', roman: 'Ye to koi jawab nahi hua. Main ab kya karoon?', dev: 'ये तो कोई जवाब नहीं हुआ। मैं अब क्या करूँ?' },
    { ur: 'اچھا تو پھر آپ میرے لیے کیا کر سکتے ہیں؟', roman: 'Acha to phir aap mere liye kya kar sakte hain?', dev: 'अच्छा तो फिर आप मेरे लिए क्या कर सकते हैं?' },
  ],
  accept: { ur: 'اچھا، ٹھیک ہے۔ آپ نے تمیز سے بات کی، شکریہ۔', roman: 'Acha, theek hai. Aap ne tameez se baat ki, shukriya.', dev: 'अच्छा, ठीक है। आप ने तमीज़ से बात की, शुक्रिया।' },
  failAccept: { ur: 'ٹھیک ہے، پھر وہی کرو جو میں نے کہا۔', roman: 'Theek hai, phir wohi karo jo main ne kaha.', dev: 'ठीक है, फिर वही करो जो मैंने कहा।' },
  angry: { ur: 'آپ اس طرح بات کریں گے؟ میں ابھی مالک کو بلاتا ہوں!', roman: 'Aap is tarah baat karenge? Main abhi owner ko bulata hoon!', dev: 'आप इस तरह बात करेंगे? मैं अभी मालिक को बुलाता हूँ!' },
};

const SCRIPTS: Record<string, Script> = {
  return_refund: {
    opening: {
      ur: 'السلام علیکم۔ میں نے یہ سوٹ دس دن پہلے یہیں سے لیا تھا، مجھے پسند نہیں آیا۔ مجھے میرے پورے پیسے واپس چاہئیں، ابھی!',
      roman: 'Assalam-o-Alaikum. Main ne ye suit das din pehle yahin se liya tha, mujhe pasand nahi aaya. Mujhe mere pooray paise wapas chahiyein, abhi!',
      dev: 'अस्सलाम-ओ-अलैकुम। मैंने ये सूट दस दिन पहले यहीं से लिया था, मुझे पसंद नहीं आया। मुझे मेरे पूरे पैसे वापस चाहिएँ, अभी!',
    },
    pushback: [
      { ur: 'یہ کیا بات ہوئی؟ بل میرے پاس ہے، میں پرانی گاہک ہوں۔ کچھ تو کریں!', roman: 'Ye kya baat hui? Bill mere paas hai, main purani customer hoon. Kuch to karein!', dev: 'ये क्या बात हुई? बिल मेरे पास है, मैं पुरानी कस्टमर हूँ। कुछ तो करें!' },
      generic.pushback[1],
    ],
    accept: {
      ur: 'ٹھیک ہے، اگر کریڈٹ سلپ تین مہینے چلے گی تو میں بعد میں کچھ اور لے لوں گی۔ شکریہ۔',
      roman: 'Theek hai, agar credit slip teen mahine chalegi to main baad mein kuch aur le loon gi. Shukriya.',
      dev: 'ठीक है, अगर क्रेडिट स्लिप तीन महीने चलेगी तो मैं बाद में कुछ और ले लूँगी। शुक्रिया।',
    },
    failAccept: { ur: 'بہت اچھے! یہ لیں سوٹ، میرے پیسے گن کر دے دیں۔', roman: 'Bohat achay! Ye lein suit, mere paise gin kar de dein.', dev: 'बहुत अच्छे! ये लें सूट, मेरे पैसे गिन कर दे दें।' },
    angry: generic.angry,
  },
  discount_request: {
    opening: {
      ur: 'بھائی، چار سوٹ لے رہی ہوں۔ بیس فیصد رعایت دیں، ورنہ ساتھ والی دکان سے لے لوں گی۔',
      roman: 'Bhai, chaar suit le rahi hoon. Bees percent discount dein, warna saath wali dukaan se le loon gi.',
      dev: 'भाई, चार सूट ले रही हूँ। बीस परसेंट डिस्काउंट दें, वरना साथ वाली दुकान से ले लूँगी।',
    },
    pushback: [
      { ur: 'صرف اتنا؟ میں تو ہر سال یہیں سے لیتی ہوں، تھوڑا اور کم کریں نا۔', roman: 'Sirf itna? Main to har saal yahin se leti hoon, thora aur kam karein na.', dev: 'सिर्फ़ इतना? मैं तो हर साल यहीं से लेती हूँ, थोड़ा और कम करें ना।' },
      generic.pushback[1],
    ],
    accept: { ur: 'چلیے ٹھیک ہے، مالک سے پوچھ لیں، ورنہ پانچ فیصد پر ہی پیک کر دیں۔', roman: 'Chaliye theek hai, owner se pooch lein, warna paanch percent par hi pack kar dein.', dev: 'चलिए ठीक है, मालिक से पूछ लें, वरना पाँच परसेंट पर ही पैक कर दें।' },
    failAccept: { ur: 'واہ! یہ ہوئی نا بات۔ جلدی پیک کر دیں۔', roman: 'Wah! Ye hui na baat. Jaldi pack kar dein.', dev: 'वाह! ये हुई ना बात। जल्दी पैक कर दें।' },
    angry: generic.angry,
  },
  customer_complaint: {
    opening: {
      ur: 'یہ دیکھیں! پچھلے ہفتے یہ سوٹ لیا تھا، پہلی دھلائی میں رنگ اتر گیا۔ ساڑھے چھ ہزار کا تھا!',
      roman: 'Ye dekhein! Pichle haftay ye suit liya tha, pehli dhulai mein rang utar gaya. 6,500 ka tha!',
      dev: 'ये देखें! पिछले हफ़्ते ये सूट लिया था, पहली धुलाई में रंग उतर गया। साढ़े छह हज़ार का था!',
    },
    ...generic,
  },
  cash_handling: {
    opening: {
      ur: 'بیٹا، یہ آٹھ ہزار کا سامان پیک کر دو، پیسے اگلے ہفتے دے دوں گا۔ نور صاحب مجھے جانتے ہیں۔',
      roman: 'Beta, ye 8,000 ka saman pack kar do, paise agle haftay de doon ga. Noor sahab mujhe jaante hain.',
      dev: 'बेटा, ये आठ हज़ार का सामान पैक कर दो, पैसे अगले हफ़्ते दे दूँगा। नूर साहब मुझे जानते हैं।',
    },
    ...generic,
  },
  difficult_customer: {
    opening: { ur: 'جلدی کرو، میرے پاس وقت نہیں ہے! پہلے مجھے دیکھو۔', roman: 'Jaldi karo, mere paas waqt nahi hai! Pehle mujhe dekho.', dev: 'जल्दी करो, मेरे पास वक़्त नहीं है! पहले मुझे देखो।' },
    ...generic,
  },
};

const EN = {
  opening: "Hi there! I'm looking for some lawn fabric as a gift. Can you deliver outside Lahore, and how much would that cost?",
  pushback: ["Sorry, I didn't quite get that. Could you explain the delivery and payment once more?", 'Okay… and how do I pay for it?'],
  accept: "Perfect, that's very clear. Thank you so much for your help!",
  failAccept: 'Great, that sounds cheap. Please send it then.',
  angry: "Excuse me? There's no need to be rude.",
};

export function mockRoleplayTurn(req: ChatRequest) {
  const m = req.meta ?? {};
  const turns = Number(m.employeeTurns ?? 0);
  const max = Number(m.maxEmployeeTurns ?? 6);
  const type = String(m.scenarioType ?? 'return_refund');
  const last = String(m.lastEmployeeText ?? '');
  const a = analyzeEmployee(type, [last]);

  let key: 'opening' | 'pushback' | 'accept' | 'failAccept' | 'angry' = 'pushback';
  let done = false;
  if (turns === 0) key = 'opening';
  else if (a.violation) (key = 'failAccept'), (done = true);
  else if (a.rude) key = 'angry';
  else if (a.goodAction) (key = 'accept'), (done = true);
  if (turns >= max) done = true;

  if (m.mode === 'english_practice') {
    const text = key === 'pushback' ? EN.pushback[turns % 2] : EN[key];
    return { display_text: text, speak_text: text, done };
  }
  const script = SCRIPTS[type] ?? SCRIPTS.difficult_customer;
  const line = key === 'pushback' ? script.pushback[(turns - 1) % script.pushback.length] : script[key];
  return { display_text: m.language === 'ur' ? line.ur : line.roman, speak_text: line.dev, done };
}
