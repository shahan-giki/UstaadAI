import type { UiLang } from '../prefs';

/** How a scenario is shown. English screens use the English title. Urdu screens use Urdu script. */

const TYPE_EN: Record<string, string> = {
  customer_complaint: 'Customer complaint',
  'Customer complaint': 'Customer complaint',
  return_refund: 'Return or refund',
  'Return / refund': 'Return or refund',
  discount_request: 'Discount request',
  'Discount request': 'Discount request',
  cash_handling: 'Cash handling',
  'Cash handling': 'Cash handling',
  difficult_customer: 'Difficult customer',
  'Difficult customer': 'Difficult customer',
  english_conversation: 'English conversation',
  'English conversation': 'English conversation',
};

const TYPE_UR: Record<string, string> = {
  customer_complaint: 'گاہک کی شکایت',
  'Customer complaint': 'گاہک کی شکایت',
  return_refund: 'واپسی',
  'Return / refund': 'واپسی',
  discount_request: 'رعایت',
  'Discount request': 'رعایت',
  cash_handling: 'نقد',
  'Cash handling': 'نقد',
  difficult_customer: 'مشکل گاہک',
  'Difficult customer': 'مشکل گاہک',
  english_conversation: 'انگریزی گفتگو',
  'English conversation': 'انگریزی گفتگو',
};

const JOB_UR: Record<string, string> = {
  'new salesman': 'نیا ملازم',
  cashier: 'خزانچی',
  owner: 'مالک',
};

export function shortLabel(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

export function jobLabel(job: string | null | undefined, fallback: string, lang: UiLang = 'en'): string {
  if (!job?.trim()) return fallback;
  if (lang === 'ur') return JOB_UR[job.trim().toLowerCase()] ?? job;
  return job;
}

export function typeLabel(typeOrLabel: string, lang: UiLang = 'en'): string {
  const table = lang === 'ur' ? TYPE_UR : TYPE_EN;
  return table[typeOrLabel] ?? table[typeOrLabel.replace(/_/g, ' ')] ?? typeOrLabel.replace(/_/g, ' ');
}

/** English title on an English screen. The Urdu-script situation when the screen is Urdu. */
export function scenarioHeading(s: { title: string; situation_ur?: string; type?: string }, lang: UiLang): string {
  if (lang === 'ur' && s.type !== 'english_conversation' && s.situation_ur?.trim()) return s.situation_ur.trim();
  return s.title;
}

/** Extra line under the heading. Urdu mode already shows the situation as the heading. */
export function scenarioDetail(s: { title: string; situation_ur: string; type?: string }, lang: UiLang): string {
  if (lang === 'ur' || s.type === 'english_conversation') return lang === 'ur' ? '' : s.situation_ur;
  return '';
}

export function personaLine(persona: { name: string; mood: string; difficulty: string }, lang: UiLang): string {
  if (lang === 'ur') return persona.name;
  return [persona.name, persona.mood, persona.difficulty].filter(Boolean).join(' · ');
}

export function behaviourLine(line: string): string {
  return line;
}
