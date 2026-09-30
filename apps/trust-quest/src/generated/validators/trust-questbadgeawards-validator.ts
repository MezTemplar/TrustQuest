import { z } from 'zod';

/**
 * Zod schema for TrustQuestbadgeawards validation
 */
export const TrustQuestbadgeawardsSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  awardDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
  badge: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
  participant: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
  participantQuest: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
});

/**
 * Schema for creating a new TrustQuestbadgeawards (omits system-generated ID)
 */
export const CreateTrustQuestbadgeawardsSchema = TrustQuestbadgeawardsSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestbadgeawards
 */
export const UpdateTrustQuestbadgeawardsSchema = TrustQuestbadgeawardsSchema;

export type TrustQuestbadgeawardsInput = z.infer<typeof TrustQuestbadgeawardsSchema>;
export type CreateTrustQuestbadgeawardsInput = z.infer<typeof CreateTrustQuestbadgeawardsSchema>;
export type UpdateTrustQuestbadgeawardsInput = z.infer<typeof UpdateTrustQuestbadgeawardsSchema>;