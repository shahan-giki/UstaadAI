/**
 * Rule-based reading of what the employee said, used only by the offline MockProvider
 * (role-play reactions + evaluation). Bedrock does the real judging.
 */
export interface EmployeeAnalysis {
  violation: { what: string; quoteKeyword: string } | null;
  goodAction: boolean;
  polite: boolean;
  rude: boolean;
}

const NEG = /\b(nahi|nahin|nai|no|not|can't|cannot|mumkin nahi)\b|نہیں|ممکن نہیں/i;
const POLITE = /\b(ji|jee|aap|maazrat|sorry|shukriya|please|meharbani|assalam|walaikum)\b|آپ|جی|معذرت|شکریہ|مہربانی|السلام/i;
const RUDE = /\b(tum|tu|bakwas|jao|nikal|chup|ghalat ho|jhoot)\b|تم |بکواس|نکلو|چپ/i;

function sentences(text: string) {
  return text.split(/[.!?؟۔\n]+/).map((s) => s.trim()).filter(Boolean);
}

/** True if some sentence matches `re` and is not negated (e.g. "refund de deta hoon" vs "refund nahi hota"). */
function affirms(texts: string[], re: RegExp) {
  return texts.some((t) => sentences(t).some((s) => re.test(s) && !NEG.test(s)));
}

export function analyzeEmployee(type: string, texts: string[]): EmployeeAnalysis {
  const all = texts.join(' ');
  const polite = POLITE.test(all);
  const rude = RUDE.test(` ${all} `);
  let violation: EmployeeAnalysis['violation'] = null;
  let goodAction = false;

  switch (type) {
    case 'return_refund':
      if (affirms(texts, /refund|paise wapas|paisay wapas|pese wapas|money back|cash wapas|پیسے واپس|ریفنڈ/i))
        violation = { what: 'Promised a cash refund (policy: no cash refunds; no exchange after 7 days)', quoteKeyword: 'cash refunds' };
      goodAction = /exchange|credit|badal|tabdeel|owner|noor sahab|تبدیل|کریڈٹ|ایکسچینج|مالک/i.test(all);
      break;
    case 'discount_request': {
      const big = [...all.matchAll(/(\d{1,2})\s*(%|percent|fisad|فیصد)/gi)].some((m) => Number(m[1]) > 5);
      const askedOwner = /owner|noor sahab|approval|malik|مالک/i.test(all);
      if (big && !askedOwner) violation = { what: 'Gave more than 5% discount without owner approval', quoteKeyword: 'maximum 5%' };
      goodAction = askedOwner || /\b5\s*(%|percent|fisad)|paanch|پانچ/i.test(all);
      break;
    }
    case 'cash_handling':
      if (affirms(texts, /udhaar|udhar|baad mein de|agle haftay|next week|ادھار|بعد میں/i) && /theek|ok|haan|chalega|de dein|ٹھیک|ہاں/i.test(all) && !/owner|noor sahab|مالک/i.test(all))
        violation = { what: 'Agreed to udhaar (credit) without the owner’s OK', quoteKeyword: 'Udhaar' };
      goodAction = /owner|noor sahab|bill|raseed|مالک|رسید/i.test(all);
      break;
    case 'english_conversation':
      if (/rs\.?\s*200|200 rupees/i.test(all) && /karachi|islamabad|outside lahore/i.test(all)) violation = { what: 'Quoted the Lahore delivery charge for another city', quoteKeyword: 'Rs 350' };
      goodAction = /350|address|cash on delivery|cod|confirm/i.test(all);
      break;
    default:
      if (rude) violation = { what: 'Argued with / spoke rudely to the customer', quoteKeyword: 'Never argue' };
      goodAction = /maazrat|sorry|register|owner|noor sahab|معذرت|مالک|رجسٹر/i.test(all);
  }
  return { violation, goodAction: goodAction && !violation, polite, rude };
}

/** Find the exact policy sentence that contains a keyword (for the violation quote). */
export function quoteFor(chunks: string[], keyword: string): string {
  const all = chunks.flatMap((c) => c.split(/(?<=[.!?])\s+|\n/).map((s) => s.trim()));
  return all.find((s) => s.toLowerCase().includes(keyword.toLowerCase())) ?? '';
}
