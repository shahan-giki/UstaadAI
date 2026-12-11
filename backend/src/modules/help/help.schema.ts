import { z } from 'zod';

export const HelpReplySchema = z.object({
  display_text: z.string().min(1).max(2000),
  speak_text: z.string().min(1).max(2000),
});

export type HelpReply = z.infer<typeof HelpReplySchema>;
