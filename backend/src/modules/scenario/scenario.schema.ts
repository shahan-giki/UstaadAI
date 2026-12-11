import { z } from 'zod';
import { SCENARIO_TYPES } from './scenario.factory';

export const PersonaSchema = z.object({
  name: z.string().min(1).max(60),
  mood: z.string().min(1).max(80),
  goal: z.string().min(1).max(200),
  difficulty: z.enum(['easy', 'medium', 'hard']).catch('medium'),
});

/** Contract for AI scenario generation (section 8.2). */
export const GeneratedScenarioSchema = z.object({
  type: z.enum(SCENARIO_TYPES),
  title: z.string().min(3).max(140),
  situation_ur: z.string().min(10).max(1200),
  /** Same situation in Roman Urdu (English letters). English scenarios repeat the English text. */
  situation_roman: z.string().min(10).max(1200),
  persona: PersonaSchema,
  expected_behaviour: z.array(z.string().min(2).max(300)).min(2).max(8),
  policy_quotes: z.array(z.string().min(3).max(600)).max(6).default([]),
});

export const GenerationResultSchema = z.object({ scenarios: z.array(GeneratedScenarioSchema).min(1).max(10) });

export type GeneratedScenario = z.infer<typeof GeneratedScenarioSchema>;
export type Persona = z.infer<typeof PersonaSchema>;
