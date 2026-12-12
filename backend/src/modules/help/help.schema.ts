import { z } from 'zod';

export const HelpReplySchema = z.object({
  display_text: z.string().min(1).max(2000),
  speak_text: z.string().min(1).max(2000),
});

export type HelpReply = z.infer<typeof HelpReplySchema>;

/** An answer that quotes the shop's own rules, or a clear miss. */
export const LookupSchema = z.discriminatedUnion('found', [
  z.object({
    found: z.literal(true),
    display_text: z.string().min(1).max(800),
    speak_text: z.string().min(1).max(800),
    citations: z.array(z.string().min(3).max(600)).min(1).max(3),
  }),
  z.object({
    found: z.literal(false),
    display_text: z.string().min(1).max(400),
    speak_text: z.string().min(1).max(400),
    citations: z.array(z.string()).max(0),
  }),
]);

export type PolicyLookup = z.infer<typeof LookupSchema>;
