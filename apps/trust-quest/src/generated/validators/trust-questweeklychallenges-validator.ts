import { z } from 'zod';

/**
 * Zod schema for TrustQuestweeklychallenges validation
 */
export const TrustQuestweeklychallengesSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  description: z.string().optional(),
  weekNumber: z.number().int().optional(),
});

/**
 * Schema for creating a new TrustQuestweeklychallenges (omits system-generated ID)
 */
export const CreateTrustQuestweeklychallengesSchema = TrustQuestweeklychallengesSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestweeklychallenges
 */
export const UpdateTrustQuestweeklychallengesSchema = TrustQuestweeklychallengesSchema;

export type TrustQuestweeklychallengesInput = z.infer<typeof TrustQuestweeklychallengesSchema>;
export type CreateTrustQuestweeklychallengesInput = z.infer<typeof CreateTrustQuestweeklychallengesSchema>;
export type UpdateTrustQuestweeklychallengesInput = z.infer<typeof UpdateTrustQuestweeklychallengesSchema>;