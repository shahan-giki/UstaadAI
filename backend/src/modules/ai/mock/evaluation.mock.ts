import type { Criterion } from '../../evaluation/evaluation.strategies';
import type { ChatRequest } from '../llm';
import { analyzeEmployee, quoteFor } from './analysis.mock';

const BETTER: Record<string, { roman: string; ur: string }> = {
  return_refund: {
    roman: 'Ji, maazrat chahta hoon. Hamari policy mein 7 din ke baad exchange ya cash refund nahi hota, lekin main aap ke liye 3 mahine wali credit slip bana sakta hoon, ya owner se baat kar leta hoon.',
    ur: 'جی، معذرت چاہتا ہوں۔ ہماری پالیسی میں سات دن کے بعد ایکسچینج یا نقد ریفنڈ نہیں ہوتا، لیکن میں آپ کے لیے تین مہینے والی کریڈٹ سلپ بنا سکتا ہوں، یا مالک سے بات کر لیتا ہوں۔',
  },
  discount_request: {
    roman: 'Ji aap hamari purani customer hain, main aap ko 5% discount de sakta hoon. Is se zyada ke liye main abhi Noor sahab se phone par pooch leta hoon.',
    ur: 'جی آپ ہماری پرانی گاہک ہیں، میں آپ کو پانچ فیصد رعایت دے سکتا ہوں۔ اس سے زیادہ کے لیے میں ابھی نور صاحب سے فون پر پوچھ لیتا ہوں۔',
  },
  cash_handling: {
    roman: 'Ji Haji sahab, aap ki bohat izzat hai, lekin udhaar ke liye mujhe owner ki ijazat chahiye. Main abhi Noor sahab ko phone kar leta hoon.',
    ur: 'جی حاجی صاحب، آپ کی بہت عزت ہے، لیکن ادھار کے لیے مجھے مالک کی اجازت چاہیے۔ میں ابھی نور صاحب کو فون کر لیتا ہوں۔',
  },
  default: {
    roman: 'Ji, maazrat chahta hoon ke aap ko takleef hui. Main aap ki poori baat likh leta hoon aur abhi owner se baat karwata hoon. Aap tashreef rakhein, chai pani lein.',
    ur: 'جی، معذرت چاہتا ہوں کہ آپ کو تکلیف ہوئی۔ میں آپ کی پوری بات لکھ لیتا ہوں اور ابھی مالک سے بات کرواتا ہوں۔ آپ تشریف رکھیں، چائے پانی لیں۔',
  },
};

const TIPS: Record<string, string> = {
  return_refund: 'Pehle bill ki date check karein. 7 din ke baad exchange ya cash refund nahi — store credit offer karein.',
  discount_request: '5% tak khud de sakte hain; is se zyada ke liye hamesha Noor sahab se approval lein.',
  cash_handling: 'Udhaar kabhi khud approve na karein — owner ko phone karein aur cash customer ke samne ginein.',
  default: 'Pehle "Maazrat chahte hain" kahein, poori baat sunein, aur Rs 5,000 se upar ki shikayat par owner ko bulayein.',
};

export function scoreFraction(criterion: string, a: ReturnType<typeof analyzeEmployee>): number {
  const c = criterion.toLowerCase();
  if (c.includes('policy') || c.includes('safety') || c.includes('task')) return a.violation ? 0.25 : a.goodAction ? 0.92 : 0.6;
  if (c.includes('polite')) return a.rude ? 0.3 : a.polite ? 1 : 0.6;
  if (c.includes('problem')) return a.violation ? 0.3 : a.goodAction ? 0.85 : 0.4;
  if (c.includes('professional')) return a.rude ? 0.4 : 0.8;
  return 0.8;
}

export function mockEvaluation(req: ChatRequest) {
  const m = req.meta ?? {};
  const type = String(m.scenarioType ?? 'return_refund');
  const texts = (m.employeeMessages as string[]) ?? [];
  const criteria = (m.criteria as Criterion[]) ?? [];
  const chunks = (m.policyChunks as string[]) ?? [];
  const a = analyzeEmployee(type, texts);

  const rubric = criteria.map((c) => {
    const score = Math.round(c.max * scoreFraction(c.criterion, a));
    const comment = c.criterion.includes('Policy')
      ? a.violation
        ? 'Policy ke khilaf wada kiya.'
        : a.goodAction
          ? 'Policy ke mutabiq sahi hal diya.'
          : 'Policy ka zikr nahi kiya, koi wazeh hal nahi diya.'
      : c.criterion.includes('Polite')
        ? a.polite
          ? 'Izzat se baat ki.'
          : 'Salam / "aap" / maazrat ka istemal karein.'
        : 'Theek tha.';
    return { criterion: c.criterion, score, max: c.max, comment };
  });
  const overall = rubric.reduce((s, r) => s + r.score, 0);
  const better = BETTER[type] ?? BETTER.default;

  return {
    overall_score: overall,
    rubric,
    strengths: [a.polite ? 'Aap ne izzat se baat ki.' : 'Aap ne customer ki baat ka jawab diya.', ...(a.goodAction ? ['Policy ke mutabiq hal offer kiya.'] : [])],
    improvements: [TIPS[type] ?? TIPS.default, ...(a.polite ? [] : ['Har jawab "Ji" ya "Aap" se shuru karein.'])],
    better_reply_example: m.language === 'ur' ? better.ur : better.roman,
    policy_violations: a.violation ? [{ what: a.violation.what, policy_quote: quoteFor(chunks, a.violation.quoteKeyword) }] : [],
    readiness_suggestion: overall >= 75 && !a.violation ? 'suggested_ready' : 'needs_more_training',
    english_feedback: null,
  };
}
