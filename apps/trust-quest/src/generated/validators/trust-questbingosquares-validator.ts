import { z } from 'zod';

/**
 * Zod schema for TrustQuestbingosquares validation
 */
export const TrustQuestbingosquaresSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  categoryKeys: z.array(z.enum(['Credibility', 'Reliability', 'Candor', 'SelfOrientation', 'Empathy', 'Accountability', 'Collaboration', 'Intimacy'])).optional(),
  description: z.string().optional(),
  difficultyKeys: z.array(z.enum(['Easy', 'Moderate', 'Stretch'])).optional(),
});

/**
 * Schema for creating a new TrustQuestbingosquares (omits system-generated ID)
 */
export const CreateTrustQuestbingosquaresSchema = TrustQuestbingosquaresSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestbingosquares
 */
export const UpdateTrustQuestbingosquaresSchema = TrustQuestbingosquaresSchema;

export type TrustQuestbingosquaresInput = z.infer<typeof TrustQuestbingosquaresSchema>;
export type CreateTrustQuestbingosquaresInput = z.infer<typeof CreateTrustQuestbingosquaresSchema>;
export type UpdateTrustQuestbingosquaresInput = z.infer<typeof UpdateTrustQuestbingosquaresSchema>;