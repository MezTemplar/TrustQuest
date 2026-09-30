import { z } from 'zod';

/**
 * Zod schema for TrustQuestchallengecompletions validation
 */
export const TrustQuestchallengecompletionsSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  completionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
  notes: z.string().optional(),
  participant: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
  participantQuest: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
  weeklyChallenge: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
});

/**
 * Schema for creating a new TrustQuestchallengecompletions (omits system-generated ID)
 */
export const CreateTrustQuestchallengecompletionsSchema = TrustQuestchallengecompletionsSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestchallengecompletions
 */
export const UpdateTrustQuestchallengecompletionsSchema = TrustQuestchallengecompletionsSchema;

export type TrustQuestchallengecompletionsInput = z.infer<typeof TrustQuestchallengecompletionsSchema>;
export type CreateTrustQuestchallengecompletionsInput = z.infer<typeof CreateTrustQuestchallengecompletionsSchema>;
export type UpdateTrustQuestchallengecompletionsInput = z.infer<typeof UpdateTrustQuestchallengecompletionsSchema>;