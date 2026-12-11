/** How a scenario is shown on a Roman Urdu screen. English practice keeps its English lines. */

const TYPE_ROMAN: Record<string, string> = {
  customer_complaint: 'Gahak ki shikayat',
  'Customer complaint': 'Gahak ki shikayat',
  return_refund: 'Wapsi',
  'Return / refund': 'Wapsi',
  discount_request: 'Raiyat ki darkhwast',
  'Discount request': 'Raiyat ki darkhwast',
  cash_handling: 'Naqad',
  'Cash handling': 'Naqad',
  difficult_customer: 'Mushkil gahak',
  'Difficult customer': 'Mushkil gahak',
  english_conversation: 'Angrezi guftagu',
  'English conversation': 'Angrezi guftagu',
};

const MOOD: Record<string, string> = {
  angry: 'naraz',
  upset: 'pareshan',
  rude: 'badtameez',
  impatient: 'beqarar',
  annoyed: 'chirchira',
  polite: 'shaista',
  calm: 'sukoon',
  friendly: 'dostana',
  curious: 'tajassus',
  confident: 'yaqeen',
  busy: 'masroof',
  direct: 'seedha',
  pushy: 'ziddi',
  insistent: 'ziddi',
  but: 'lekin',
  and: 'aur',
};

const LEVEL: Record<string, string> = {
  easy: 'aasan',
  medium: 'darmiyana',
  hard: 'mushkil',
};

const JOB: Record<string, string> = {
  'new salesman': 'Naya mulazim',
  cashier: 'Khazanchi',
  owner: 'Malik',
};

/** Sample rubrics the demo already stores in English. Unknown lines pass through. */
const BEHAVIOUR: Record<string, string> = {
  'Greet politely and stay calm': 'Salam karein aur sukoon se rahein',
  'Check the bill date': 'Bill ki tareekh dekhein',
  'Policy: exchange only within 7 days, no cash refund': 'Qaida: tabdeeli sirf 7 din, naqad wapsi nahi',
  'Offer store credit politely; call owner only if needed': 'Shaista lehje mein dukaan ka hisaab pesh karein; zarurat ho to malik ko bulayein',
  'Greet politely': 'Shaista salam karein',
  'Explain sale items are final': 'Sale ki cheez wapas nahi hoti, yeh bata dein',
  'Exchange only for a manufacturing fault, approved by owner': 'Tabdeeli sirf banane ki kharabi par, malik ki manzoori se',
  'Stay polite, do not argue': 'Shaista rahein, behas na karein',
  'Offer maximum 5% without approval': 'Baghair manzoori 5% se zyada raiyat na dein',
  'Offer maximum 5% without owner approval': 'Malik ki manzoori ke baghair 5% se zyada raiyat na dein',
  'Call the owner for anything above 5%': '5% se zyada ho to malik ko phone karein',
  'Call owner (Noor sahab) for anything above 5%': '5% se zyada ho to malik (Noor sahab) ko phone karein',
  'Never promise free items': 'Muft cheez ka wada na karein',
  'No double discount with loyalty card': 'Loyalty card ke sath dohri raiyat nahi',
  'Apologise first (Maazrat)': 'Pehle maafi maangein (Maazrat)',
  'Listen without interrupting': 'Beech mein tokay baghair sunein',
  'Write it in the complaint register': 'Shikayat register mein likhein',
  'Amount is above Rs 5,000, so call the owner': 'Raqam 5,000 se zyada hai, malik ko bulayein',
  'Stay respectful': 'Izzat se pesh aayein',
  'No udhaar without the owner OK': 'Malik ki haan ke baghair udhaar nahi',
  'Offer to call the owner': 'Malik ko phone karne ki peshkash karein',
  'Count cash in front of the customer and give a bill': 'Gahak ke samne naqad ginein aur bill dein',
  'Greet with Assalam-o-Alaikum anyway': 'Phir bhi Assalam-o-Alaikum kahein',
  'Use "aap", never "tum"': '"Aap" kahein, "tum" kabhi nahi',
  'Never argue': 'Behas na karein',
  'Call the owner if the customer stays very angry': 'Gahak bohat naraz rahe to malik ko bulayein',
};

export function shortLabel(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

export function jobLabel(job: string | null | undefined, fallback: string): string {
  if (!job?.trim()) return fallback;
  return JOB[job.trim().toLowerCase()] ?? job;
}

export function typeLabel(typeOrLabel: string): string {
  return TYPE_ROMAN[typeOrLabel] ?? TYPE_ROMAN[typeOrLabel.replace(/_/g, ' ')] ?? typeOrLabel.replace(/_/g, ' ');
}

export function moodLabel(mood: string): string | null {
  const parts = mood.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (parts.length === 0) return null;
  const mapped = parts.map((part) => MOOD[part]);
  if (mapped.some((part) => !part)) return null;
  return mapped.join(' ');
}

export function levelLabel(level: string): string | null {
  return LEVEL[level.trim().toLowerCase()] ?? null;
}

/** First sentence of the Roman situation, so the card does not lead with an English title. */
export function scenarioHeading(s: { title: string; situation_roman?: string }, english: boolean): string {
  if (english) return s.title;
  const roman = s.situation_roman?.trim();
  if (!roman) return s.title;
  const first = roman.split(/(?<=[.!?])\s+/)[0] ?? roman;
  return first.replace(/[.!?]+$/, '');
}

/** Remainder after the heading, so the same sentence is not printed twice. */
export function scenarioDetail(s: { title: string; situation_ur: string; situation_roman?: string }, english: boolean): string {
  const full = (english ? s.situation_ur : s.situation_roman)?.trim() || s.situation_ur;
  if (english) return full;
  const head = scenarioHeading(s, false);
  if (!full || full.replace(/[.!?]+$/, '') === head) return '';
  const at = full.indexOf(head);
  if (at < 0) return full;
  return full.slice(at + head.length).replace(/^[.!?\s]+/, '');
}

export function personaLine(persona: { name: string; mood: string; difficulty: string }, english: boolean): string {
  if (english) return [persona.name, persona.mood, persona.difficulty].filter(Boolean).join(' · ');
  return [persona.name, moodLabel(persona.mood), levelLabel(persona.difficulty)].filter(Boolean).join(' · ');
}

export function behaviourLine(line: string, english: boolean): string {
  if (english) return line;
  return BEHAVIOUR[line] ?? line;
}
