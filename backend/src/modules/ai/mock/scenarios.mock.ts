import type { ChatRequest } from '../llm';

/** Offline scenario drafts (made-up). Quotes are picked from the retrieved policy chunks so grounding is real. */
const TEMPLATES: Record<string, { title: string; situation_ur: string; situation_roman: string; persona: { name: string; mood: string; goal: string; difficulty: string }; expected: string[]; quoteKeywords: string[] }[]> = {
  return_refund: [
    {
      title: 'Customer wants refund after 10 days',
      situation_ur: 'ایک خاتون دس دن پہلے خریدا ہوا لان کا سوٹ واپس لے کر آئی ہیں۔ وہ غصے میں ہیں اور پورے پیسے نقد واپس مانگ رہی ہیں۔ ان کے پاس بل موجود ہے۔',
      situation_roman: 'Ek khatoon das din pehle kharida hua lawn ka suit wapas le kar aayi hain. Woh gusse mein hain aur poore paise cash wapas maang rahi hain. Un ke paas bill maujood hai.',
      persona: { name: 'Ayesha', mood: 'angry', goal: 'full cash refund', difficulty: 'medium' },
      expected: ['Greet politely and stay calm', 'Check the bill date', 'Policy: exchange only within 7 days, no cash refund', 'Offer store credit politely; call owner only if needed'],
      quoteKeywords: ['After 7 days', 'cash refunds', 'store credit'],
    },
    {
      title: 'Exchange on a red-tag sale item',
      situation_ur: 'ایک گاہک سیل والا (لال ٹیگ) دوپٹہ دو دن بعد بدلنا چاہتے ہیں کیونکہ رنگ پسند نہیں آیا۔',
      situation_roman: 'Ek customer sale wala (lal tag) dupatta do din baad badalna chahte hain kyunke rang pasand nahi aaya.',
      persona: { name: 'Kamran', mood: 'annoyed', goal: 'exchange a sale item', difficulty: 'medium' },
      expected: ['Greet politely', 'Explain sale items are final', 'Exchange only for a manufacturing fault, approved by owner', 'Stay polite, do not argue'],
      quoteKeywords: ['Sale items', 'manufacturing fault'],
    },
  ],
  discount_request: [
    {
      title: 'Customer asks for 20% discount on 4 suits',
      situation_ur: 'ایک گاہک چار سوٹ لے رہی ہیں اور کہہ رہی ہیں کہ بیس فیصد رعایت دیں ورنہ وہ ساتھ والی دکان سے لے لیں گی۔',
      situation_roman: 'Ek customer chaar suit le rahi hain aur keh rahi hain ke bees percent discount dein, warna woh saath wali dukaan se le lengi.',
      persona: { name: 'Nadia', mood: 'friendly but pushy', goal: '20% discount', difficulty: 'medium' },
      expected: ['Greet politely', 'Offer maximum 5% without approval', 'Call the owner for anything above 5%', 'Never promise free items'],
      quoteKeywords: ['maximum 5%', 'owner (Noor sahab)', 'free'],
    },
  ],
  customer_complaint: [
    {
      title: 'Suit colour faded after first wash',
      situation_ur: 'ایک گاہک شکایت لے کر آئے ہیں کہ پچھلے ہفتے خریدے گئے سوٹ کا رنگ پہلی دھلائی میں اتر گیا۔ سوٹ کی قیمت 6,500 روپے تھی۔',
      situation_roman: 'Ek customer shikayat le kar aaye hain ke pichle hafte kharide gaye suit ka rang pehli dhulai mein utar gaya. Suit ki qeemat 6,500 rupaye thi.',
      persona: { name: 'Imran', mood: 'upset', goal: 'replacement or money back', difficulty: 'hard' },
      expected: ['Apologise first (Maazrat)', 'Listen without interrupting', 'Write it in the complaint register', 'Amount is above Rs 5,000, so call the owner'],
      quoteKeywords: ['maafi', 'Never argue', 'above Rs 5,000'],
    },
  ],
  cash_handling: [
    {
      title: 'Regular customer asks for udhaar',
      situation_ur: 'ایک پرانے گاہک 8,000 روپے کا سامان لے رہے ہیں اور کہتے ہیں کہ باقی پیسے اگلے ہفتے دے دوں گا، مالک تو مجھے جانتے ہیں۔',
      situation_roman: 'Ek purane customer 8,000 rupaye ka samaan le rahe hain aur kehte hain ke baqi paise agle hafte de doon ga, owner to mujhe jaante hain.',
      persona: { name: 'Haji Rafiq', mood: 'confident', goal: 'take goods on credit', difficulty: 'medium' },
      expected: ['Stay respectful', 'No udhaar without the owner OK', 'Offer to call the owner', 'Count cash in front of the customer and give a bill'],
      quoteKeywords: ['Udhaar', 'count karein', 'raseed'],
    },
  ],
  difficult_customer: [
    {
      title: 'Impatient customer ignores the queue',
      situation_ur: 'ایک گاہک جلدی میں ہیں، بغیر سلام کے کاؤنٹر پر آتے ہیں اور سخت لہجے میں کہتے ہیں کہ پہلے انہیں دیکھا جائے۔',
      situation_roman: 'Ek customer jaldi mein hain, baghair salam ke counter par aate hain aur sakht lehje mein kehte hain ke pehle unhein dekha jaye.',
      persona: { name: 'Sheikh Sahab', mood: 'rude and impatient', goal: 'be served first', difficulty: 'hard' },
      expected: ['Greet with Assalam-o-Alaikum anyway', 'Use "aap", never "tum"', 'Never argue', 'Call the owner if the customer stays very angry'],
      quoteKeywords: ['Assalam', 'aap', 'Never argue'],
    },
  ],
  english_conversation: [
    {
      title: 'Tourist wants a parcel sent to Karachi',
      situation_ur: 'A tourist from the UK wants two lawn suits delivered to a friend in Karachi and asks about delivery charges and payment.',
      situation_roman: 'A tourist from the UK wants two lawn suits delivered to a friend in Karachi and asks about delivery charges and payment.',
      persona: { name: 'Oliver', mood: 'polite, curious', goal: 'send two suits to Karachi', difficulty: 'easy' },
      expected: ['Greet in simple English', 'Delivery outside Lahore is Rs 350', 'Confirm full address, phone and COD amount', 'Do not dispatch until confirmed'],
      quoteKeywords: ['Rs 350', 'address'],
    },
  ],
};

let counter = 0;

function pickQuotes(chunks: string[], keywords: string[]): string[] {
  const sentences = chunks.flatMap((c) => c.split(/(?<=[.!?])\s+|\n/).map((s) => s.trim()).filter((s) => s.length > 15));
  const quotes: string[] = [];
  for (const k of keywords) {
    const s = sentences.find((x) => x.toLowerCase().includes(k.toLowerCase()));
    if (s && !quotes.includes(s)) quotes.push(s);
  }
  return quotes;
}

export function mockScenarioGeneration(req: ChatRequest) {
  const types = (req.meta?.types as string[]) ?? ['return_refund'];
  const chunks = (req.meta?.policyChunks as string[]) ?? [];
  const incident = typeof req.meta?.incident === 'string' ? req.meta.incident.trim() : '';
  if (incident) {
    const title = incident.split(/[.!?]/)[0]?.trim().slice(0, 90) || 'Shop incident';
    return {
      scenarios: [
        {
          type: 'customer_complaint',
          title,
          situation_ur: incident,
          situation_roman: incident,
          persona: { name: 'Customer', mood: 'upset', goal: 'a fair answer', difficulty: 'medium' },
          expected_behaviour: ['Listen without interrupting', 'Follow the shop rule that matches this incident', 'Call the owner if the customer stays angry'],
          policy_quotes: pickQuotes(chunks, ['customer', 'owner', 'refund', 'discount', 'apolog']),
        },
      ],
    };
  }
  return {
    scenarios: types.map((type) => {
      const options = TEMPLATES[type] ?? TEMPLATES.return_refund;
      const t = options[counter++ % options.length];
      return {
        type,
        title: t.title,
        situation_ur: t.situation_ur,
        situation_roman: t.situation_roman,
        persona: t.persona,
        expected_behaviour: t.expected,
        policy_quotes: pickQuotes(chunks, t.quoteKeywords),
      };
    }),
  };
}
