import { z } from 'zod';

export const EnglishFeedbackSchema = z.object({
  corrections: z.array(z.object({ original: z.string(), corrected: z.string(), why: z.string() })).max(10).default([]),
  vocabulary: z.array(z.object({ word: z.string(), meaning: z.string(), example: z.string() })).max(8).default([]),
  fluency_note: z.string().nullable().optional(),
  cefr_level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).catch('A2'),
  next_step: z.string().min(1),
});

/** Contract for AI evaluation (section 8.4). */
export const EvaluationSchema = z.object({
  overall_score: z.number().min(0).max(100),
  rubric: z.array(z.object({ criterion: z.string(), score: z.number().min(0), max: z.number().positive(), comment: z.string() })).min(1).max(8),
  strengths: z.array(z.string()).max(6).default([]),
  improvements: z.array(z.string()).min(1).max(6),
  better_reply_example: z.string().min(1).max(1500),
  policy_violations: z.array(z.object({ what: z.string().min(1), policy_quote: z.string().default('') })).max(6).default([]),
  readiness_suggestion: z.enum(['suggested_ready', 'needs_more_training']),
  english_feedback: EnglishFeedbackSchema.nullable().optional(),
});

export type EvaluationResult = z.infer<typeof EvaluationSchema>;
export type EnglishFeedback = z.infer<typeof EnglishFeedbackSchema>;
