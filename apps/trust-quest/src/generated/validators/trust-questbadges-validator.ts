import { z } from 'zod';

/**
 * Zod schema for TrustQuestbadges validation
 */
export const TrustQuestbadgesSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  description: z.string().optional(),
  patternKeys: z.array(z.enum(['SingleLine', 'FourCorners', 'XPattern', 'FullCard'])).optional(),
  ruleTypeKeys: z.array(z.enum(['BingoCount', 'ChallengeCount', 'BingoPattern', 'OverallProgress'])).optional(),
  threshold: z.number().int().optional(),
});

/**
 * Schema for creating a new TrustQuestbadges (omits system-generated ID)
 */
export const CreateTrustQuestbadgesSchema = TrustQuestbadgesSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestbadges
 */
export const UpdateTrustQuestbadgesSchema = TrustQuestbadgesSchema;

export type TrustQuestbadgesInput = z.infer<typeof TrustQuestbadgesSchema>;
export type CreateTrustQuestbadgesInput = z.infer<typeof CreateTrustQuestbadgesSchema>;
export type UpdateTrustQuestbadgesInput = z.infer<typeof UpdateTrustQuestbadgesSchema>;