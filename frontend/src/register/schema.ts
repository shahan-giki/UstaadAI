import { z } from 'zod';
import type { Industry, Language } from '../api/types';

export const INDUSTRY_OPTIONS: { id: Industry; en: string; ur: string }[] = [
  { id: 'retail_clothing', en: 'Retail & apparel', ur: 'کپڑا اور ریٹیل' },
  { id: 'electronics', en: 'Electronics', ur: 'الیکٹرانکس' },
  { id: 'restaurant', en: 'Restaurant / cafe', ur: 'ریستوراں' },
  { id: 'pharmacy', en: 'Pharmacy / clinic', ur: 'فارمیسی' },
  { id: 'salon', en: 'Salon & wellness', ur: 'سیلون' },
  { id: 'general', en: 'Other', ur: 'دیگر' },
];

export const STARTERS: Record<Industry, { title: string; text: string }> = {
  retail_clothing: {
    title: 'Discount and returns',
    text: 'Discount above 10 percent needs the owner. A regular customer may be offered 5 percent on three or more suits. Returns are accepted within 7 days with the receipt, unworn. Never argue. Listen, apologise, and call the owner if the amount is above Rs 5,000.',
  },
  electronics: {
    title: 'Warranty and repairs',
    text: 'Every device leaves with a written warranty. Do not promise a repair time you cannot keep. If the fault is within 7 days, replace or refund. Above that, send it to the service centre and give the customer the receipt. Call the owner before any discount above 5 percent.',
  },
  restaurant: {
    title: 'Service and complaints',
    text: 'Greet the table within one minute. If a dish is wrong, apologise and replace it. Do not argue about taste. A complaint about hygiene goes to the owner immediately. Complimentary items need the owner’s say. The bill is checked twice before it is handed over.',
  },
  pharmacy: {
    title: 'Medicine counter',
    text: 'Do not sell a prescription medicine without the prescription. Read the name back to the customer. If you are unsure of a dose, do not guess: call the owner or the pharmacist. Expired stock is never sold. Offer the cheaper equivalent only when the customer asks.',
  },
  salon: {
    title: 'Appointments and colour',
    text: 'Confirm the service and the price before you start. A colour correction needs the owner. If the customer is unhappy, stop, listen, and offer to fix it the same day. Do not blame the customer’s hair. Tips are the staff member’s. Discounts above 10 percent need the owner.',
  },
  general: {
    title: 'Shop floor rules',
    text: 'Greet every customer. Listen before you answer. Do not promise a discount, a refund, or a delivery date you cannot keep. Write the complaint down and call the owner when the amount is large or the customer is angry. Never leave a customer waiting alone.',
  },
};

const image = z.custom<File | null>((v) => v === null || v instanceof File).optional();

export const BusinessStep = z.object({
  businessName: z.string().trim().min(2).max(120),
  industry: z.enum(['retail_clothing', 'electronics', 'restaurant', 'pharmacy', 'salon', 'general']),
  city: z.string().trim().min(2).max(80),
  logo: image,
});

export const OwnerStep = z.object({
  ownerName: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(8).max(100),
  phone: z.string().trim().regex(/^[0-9+\-\s]{7,20}$/, 'Enter a phone number'),
  photo: image,
});

export const RulesStep = z
  .object({
    policyTitle: z.string().trim().min(2).max(120),
    policyText: z.string().trim().max(60_000),
    policyFile: z.custom<File | null>((v) => v === null || v instanceof File),
  })
  .refine((v) => v.policyFile instanceof File || v.policyText.trim().length >= 20, { path: ['policyText'], message: 'Type the rules or upload a file' });

export const StaffMember = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(6).max(100),
  jobTitle: z.string().trim().min(2).max(80),
  preferredLanguage: z.enum(['en', 'ur', 'roman_ur']),
});

export type StaffDraft = z.infer<typeof StaffMember> & { photo: File | null };

export const emptyStaff = (): StaffDraft => ({
  name: '',
  email: '',
  password: '',
  jobTitle: 'Salesman',
  preferredLanguage: 'en' as Language,
  photo: null,
});
