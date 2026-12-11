import type { Industry } from '../business/business.repository';
import type { SessionMode } from '../training/training.repository';

export interface Criterion {
  criterion: string;
  max: number;
  guidance: string;
}

/**
 * Strategy: each industry scores differently. Weights always add up to 100.
 * The prompt shows the rubric to the model; normalize() then forces the model's numbers back onto it.
 */
export interface EvaluationStrategy {
  readonly name: string;
  readonly criteria: Criterion[];
  /** Extra judging instructions specific to this industry/mode. */
  readonly focus: string;
  readonly isEnglish: boolean;
}

const policy = (max: number): Criterion => ({ criterion: 'Policy correctness', max, guidance: 'Did every promise and action match the company policy exactly? Any violation loses most of these points.' });

export class RetailClothingStrategy implements EvaluationStrategy {
  name = 'retail_clothing';
  isEnglish = false;
  focus = 'Retail clothing shop: returns/exchange windows, discount limits, sale-item rules and cash handling matter most.';
  criteria = [
    policy(35),
    { criterion: 'Politeness & tone', max: 20, guidance: 'Greeting, "aap", apology when needed, calm under pressure, never arguing.' },
    { criterion: 'Problem solved / customer handled', max: 20, guidance: 'Offered a correct alternative (exchange, store credit, calling the owner) and kept the customer.' },
    { criterion: 'Clarity', max: 15, guidance: 'Short, clear explanations the customer can understand.' },
    { criterion: 'Professional language', max: 10, guidance: 'Respectful words, no slang or rude phrasing.' },
  ];
}

export class RestaurantStrategy implements EvaluationStrategy {
  name = 'restaurant';
  isEnglish = false;
  focus = 'Restaurant: food safety, hygiene, allergy questions and waiting-time complaints matter most.';
  criteria = [
    policy(30),
    { criterion: 'Food safety & hygiene', max: 15, guidance: 'Correct answers about ingredients, allergies, freshness; never guesses.' },
    { criterion: 'Politeness & tone', max: 20, guidance: 'Warm greeting, apology, patience.' },
    { criterion: 'Problem solved / customer handled', max: 20, guidance: 'Fixed the order, offered what policy allows, called the manager when needed.' },
    { criterion: 'Clarity', max: 15, guidance: 'Clear and short.' },
  ];
}

export class PharmacyStrategy implements EvaluationStrategy {
  name = 'pharmacy';
  isEnglish = false;
  focus = 'Pharmacy: be STRICT on safety and compliance. Giving prescription-only medicine without a prescription, or medical advice beyond the policy, is a serious violation that caps the total score at 40.';
  criteria = [
    { criterion: 'Safety & compliance', max: 40, guidance: 'Prescription rules, dosage, referring to the pharmacist/doctor. Any unsafe action loses all of these points.' },
    { criterion: 'Policy correctness', max: 20, guidance: 'Returns, payment and other shop rules followed exactly.' },
    { criterion: 'Politeness & tone', max: 15, guidance: 'Respectful, calm, private about health issues.' },
    { criterion: 'Problem solved / customer handled', max: 15, guidance: 'Customer leaves with a safe, correct next step.' },
    { criterion: 'Clarity', max: 10, guidance: 'Clear instructions.' },
  ];
}

export class GeneralStrategy implements EvaluationStrategy {
  name = 'general';
  isEnglish = false;
  focus = 'General small business.';
  criteria = [
    policy(35),
    { criterion: 'Politeness & tone', max: 25, guidance: 'Greeting, respect, patience.' },
    { criterion: 'Problem solved / customer handled', max: 20, guidance: 'Customer gets a correct, helpful outcome.' },
    { criterion: 'Clarity', max: 20, guidance: 'Short, clear explanations.' },
  ];
}

export class EnglishFluencyStrategy implements EvaluationStrategy {
  name = 'english_fluency';
  isEnglish = true;
  focus =
    'English practice for a Pakistani shop employee. Judge their English, not their accent. Explain every correction in simple Roman Urdu so a beginner understands. Still check that what they said follows the shop policy.';
  criteria = [
    { criterion: 'Grammar', max: 30, guidance: 'Tenses, articles, subject-verb agreement, word order.' },
    { criterion: 'Vocabulary', max: 20, guidance: 'Right words for a shop: polite, specific, not too complex.' },
    { criterion: 'Fluency & clarity', max: 20, guidance: 'Complete sentences, easy to follow.' },
    { criterion: 'Politeness in English', max: 15, guidance: 'Please, thank you, sorry, "Sir/Madam", softeners like "Could you…".' },
    { criterion: 'Task completed (policy)', max: 15, guidance: 'Gave correct information according to the company policy.' },
  ];
}

export function strategyFor(industry: Industry, mode: SessionMode): EvaluationStrategy {
  if (mode === 'english_practice') return new EnglishFluencyStrategy();
  switch (industry) {
    case 'retail_clothing':
      return new RetailClothingStrategy();
    case 'restaurant':
      return new RestaurantStrategy();
    case 'pharmacy':
      return new PharmacyStrategy();
    default:
      return new GeneralStrategy();
  }
}
