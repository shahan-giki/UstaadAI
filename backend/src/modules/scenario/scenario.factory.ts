import { badRequest } from '../../shared/errors';

export type TrainingMode = 'urdu_roleplay' | 'english_practice';

/**
 * Factory Method: each scenario type knows its persona style, how the AI customer opens,
 * and which policy topics to retrieve (RAG query). Generation, role-play and evaluation all ask the type.
 */
export abstract class ScenarioType {
  abstract readonly type: string;
  abstract readonly label: string;
  readonly mode: TrainingMode = 'urdu_roleplay';
  /** What to search the company policy for when building/grounding this scenario. */
  abstract readonly retrievalQuery: string;
  /** Guidance for the generator about the persona. */
  abstract readonly personaHint: string;
  /** How the AI character should open the conversation. */
  abstract readonly openingStyle: string;
  /** The AI plays a customer by default; some scenarios cast it as the manager. */
  readonly aiRole: 'customer' | 'manager' = 'customer';
}

class CustomerComplaintScenario extends ScenarioType {
  type = 'customer_complaint';
  label = 'Customer complaint';
  retrievalQuery = 'customer complaint apologise never argue call owner amount above Rs 5000';
  personaHint = 'An upset customer with a real complaint (colour faded, wrong size stitched, rude staff earlier).';
  openingStyle = 'Start by stating the complaint with some frustration, as a real Pakistani customer would.';
}

class ReturnRefundScenario extends ScenarioType {
  type = 'return_refund';
  label = 'Return / refund';
  retrievalQuery = 'return exchange refund within 7 days bill sale items no cash refund store credit';
  personaHint = 'A customer who wants money back or an exchange, often outside the policy window or without a bill.';
  openingStyle = 'Open by demanding a refund or exchange, giving the purchase date.';
}

class DiscountRequestScenario extends ScenarioType {
  type = 'discount_request';
  label = 'Discount request';
  retrievalQuery = 'discount maximum 5% owner approval sale items loyalty card';
  personaHint = 'A bargaining customer who pushes for a bigger discount than staff may give.';
  openingStyle = 'Open by asking for a big discount in a friendly but persistent bargaining tone.';
}

class CashHandlingScenario extends ScenarioType {
  type = 'cash_handling';
  label = 'Cash handling';
  retrievalQuery = 'cash count in front of customer receipt udhaar credit owner OK 5000 note';
  personaHint = 'A customer at the counter: asks for udhaar (credit), pays with a large note, or disputes the change.';
  openingStyle = 'Open at the cash counter, e.g. asking to pay later or claiming the change is short.';
}

class DifficultCustomerScenario extends ScenarioType {
  type = 'difficult_customer';
  label = 'Difficult customer';
  retrievalQuery = 'greeting polite aap never argue complaint call owner angry customer';
  personaHint = 'A rude, impatient or demanding customer who tests the employee’s patience and politeness.';
  openingStyle = 'Open impatiently or rudely, without greeting.';
}

class EnglishConversationScenario extends ScenarioType {
  type = 'english_conversation';
  label = 'English conversation';
  mode = 'english_practice' as const;
  retrievalQuery = 'greeting WhatsApp orders delivery charges address COD';
  personaHint = 'A foreign tourist or overseas Pakistani customer who speaks only English (phone order, product questions, polite complaint).';
  openingStyle = 'Open in simple, natural English.';
}

const registry: Record<string, () => ScenarioType> = {
  customer_complaint: () => new CustomerComplaintScenario(),
  return_refund: () => new ReturnRefundScenario(),
  discount_request: () => new DiscountRequestScenario(),
  cash_handling: () => new CashHandlingScenario(),
  difficult_customer: () => new DifficultCustomerScenario(),
  english_conversation: () => new EnglishConversationScenario(),
};

export const SCENARIO_TYPES = Object.keys(registry) as [string, ...string[]];

export const ScenarioFactory = {
  create(type: string): ScenarioType {
    const make = registry[type];
    if (!make) throw badRequest(`Unknown scenario type: ${type}`);
    return make();
  },
  all(): ScenarioType[] {
    return SCENARIO_TYPES.map((t) => registry[t]());
  },
  /** The default mix when the owner clicks "Generate 5": refund first (the most common real problem). */
  defaultMix(count: number): ScenarioType[] {
    const order = ['return_refund', 'discount_request', 'customer_complaint', 'cash_handling', 'difficult_customer', 'english_conversation'];
    return Array.from({ length: count }, (_, i) => registry[order[i % order.length]]());
  },
};
