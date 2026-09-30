import { z } from 'zod';

/**
 * Zod schema for TrustQuestbingocompletions validation
 */
export const TrustQuestbingocompletionsSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  bingoSquare: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
  completionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
  participant: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
  participantQuest: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
});

/**
 * Schema for creating a new TrustQuestbingocompletions (omits system-generated ID)
 */
export const CreateTrustQuestbingocompletionsSchema = TrustQuestbingocompletionsSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestbingocompletions
 */
export const UpdateTrustQuestbingocompletionsSchema = TrustQuestbingocompletionsSchema;

export type TrustQuestbingocompletionsInput = z.infer<typeof TrustQuestbingocompletionsSchema>;
export type CreateTrustQuestbingocompletionsInput = z.infer<typeof CreateTrustQuestbingocompletionsSchema>;
export type UpdateTrustQuestbingocompletionsInput = z.infer<typeof UpdateTrustQuestbingocompletionsSchema>;