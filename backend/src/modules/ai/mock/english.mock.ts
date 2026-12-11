import type { Criterion } from '../../evaluation/evaluation.strategies';
import type { ChatRequest } from '../llm';
import { analyzeEmployee, quoteFor } from './analysis.mock';

/** Common mistakes Pakistani beginners make in shop English, with a Roman Urdu reason. Offline mock only. */
const RULES: { re: RegExp; fix: (m: RegExpMatchArray) => string; why: string }[] = [
  { re: /\bi am agree\b/i, fix: () => 'I agree', why: '"agree" khud verb hai, is ke saath "am" nahi lagta.' },
  { re: /\b(he|she|it) don'?t\b/i, fix: (m) => `${m[1]} doesn't`, why: 'He/she/it ke saath "doesn\'t" aata hai, "don\'t" nahi.' },
  { re: /\byou (want|need|like) (buy|send|see|take)\b/i, fix: (m) => `you ${m[1]} to ${m[2]}`, why: 'Do verbs ke beech "to" lagta hai: want to buy.' },
  { re: /\bhow much (you|it) (want|cost)\b/i, fix: (m) => `how much do${m[1] === 'it' ? 'es' : ''} ${m[1]} ${m[2]}`, why: 'Sawal mein "do/does" lagta hai: How much does it cost?' },
  { re: /\byesterday (i|we|you) (go|come|buy|send)\b/i, fix: (m) => `yesterday ${m[1]} ${{ go: 'went', come: 'came', buy: 'bought', send: 'sent' }[m[2].toLowerCase()]}`, why: 'Guzra hua waqt (yesterday) ho to past tense: went/came/bought.' },
  { re: /\b(we|they|you) (is|was)\b/i, fix: (m) => `${m[1]} ${m[2] === 'is' ? 'are' : 'were'}`, why: 'We/they/you ke saath "are/were" aata hai.' },
  { re: /\bsend (parcel|suit|order)\b/i, fix: (m) => `send the ${m[1]}`, why: 'Khaas cheez ke liye "the" lagayein: the parcel.' },
  { re: /\bgive (address|number)\b/i, fix: (m) => `could you please give me your ${m[1]}`, why: 'Customer se cheez maangte waqt "Could you please…" zyada polite hai.' },
  { re: /\bdelivery charges? is\b/i, fix: () => 'the delivery charge is', why: '"Charges" plural hai; ek charge ke liye "charge is" kahein.' },
  { re: /(^|[.!?]\s+)i\b/, fix: (m) => `${m[1]}I`, why: 'English mein "I" hamesha capital likha jata hai.' },
];

const VOCAB = [
  { word: 'Cash on delivery (COD)', meaning: 'Saman milne par paise dena', example: 'You can pay cash on delivery.' },
  { word: 'Delivery charges', meaning: 'Bhejne ka kharcha', example: 'Delivery charges to Karachi are Rs 350.' },
  { word: 'Could you please…', meaning: 'Izzat se kuch maangna', example: 'Could you please share your address?' },
  { word: 'I will confirm your order', meaning: 'Main aap ka order pakka kar doon ga', example: 'I will confirm your order on WhatsApp.' },
];

export function mockEnglishEvaluation(req: ChatRequest) {
  const m = req.meta ?? {};
  const texts = (m.employeeMessages as string[]) ?? [];
  const criteria = (m.criteria as Criterion[]) ?? [];
  const chunks = (m.policyChunks as string[]) ?? [];
  const a = analyzeEmployee('english_conversation', texts);

  const corrections: { original: string; corrected: string; why: string }[] = [];
  for (const t of texts)
    for (const r of RULES) {
      const match = t.match(r.re);
      if (match && corrections.length < 6) corrections.push({ original: match[0].trim(), corrected: r.fix(match).trim(), why: r.why });
    }

  const words = texts.join(' ').split(/\s+/).filter(Boolean).length / Math.max(1, texts.length);
  const level = corrections.length >= 3 || words < 5 ? 'A1' : words < 9 ? 'A2' : words < 15 ? 'B1' : 'B2';
  const polite = /\b(please|thank|sorry|sir|madam|welcome|could you)\b/i.test(texts.join(' '));
  const frac = (c: string) => {
    const k = c.toLowerCase();
    if (k.includes('grammar')) return Math.max(0.3, 1 - 0.15 * corrections.length);
    if (k.includes('vocab')) return 0.7;
    if (k.includes('fluency')) return { A1: 0.45, A2: 0.65, B1: 0.8, B2: 0.9 }[level];
    if (k.includes('polite')) return polite ? 1 : 0.5;
    return a.violation ? 0.25 : a.goodAction ? 0.95 : 0.6;
  };
  const rubric = criteria.map((c) => ({ criterion: c.criterion, max: c.max, score: Math.round(c.max * frac(c.criterion)), comment: '' }));
  const overall = rubric.reduce((s, r) => s + r.score, 0);

  return {
    overall_score: overall,
    rubric,
    strengths: [polite ? 'Aap ne polite English use ki (please/thank you).' : 'Aap ne English mein jawab dene ki koshish ki — yehi pehla qadam hai.'],
    improvements: [
      corrections.length ? 'Neeche di gayi grammar corrections ko 3 baar bol kar practice karein.' : 'Lambay, poore sentences bolne ki koshish karein.',
      ...(polite ? [] : ['Har jawab mein "please", "thank you" ya "Sir/Madam" shamil karein.']),
    ],
    better_reply_example: "Of course! Delivery to Karachi is Rs 350, and you can pay cash on delivery. Could you please share the full address and a phone number? I'll send you a confirmation message.",
    policy_violations: a.violation ? [{ what: a.violation.what, policy_quote: quoteFor(chunks, a.violation.quoteKeyword) }] : [],
    readiness_suggestion: overall >= 75 && !a.violation ? 'suggested_ready' : 'needs_more_training',
    english_feedback: {
      corrections,
      vocabulary: VOCAB.slice(0, 3),
      fluency_note: m.inputMode === 'voice' || m.inputMode === 'video' ? 'Aap ki awaz saaf thi; har sentence ke baad thora ruk kar bolein taake customer samajh sake.' : null,
      cefr_level: level,
      next_step: level === 'A1' || level === 'A2' ? 'Roz 5 minute dukaan ke 10 common sentences (price, delivery, exchange) English mein bol kar practice karein.' : 'Ab mushkil customer wale English scenarios try karein, jaise polite complaint handling.',
    },
  };
}
