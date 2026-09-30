import { z } from 'zod';

/**
 * Zod schema for TrustQuestparticipantquests validation
 */
export const TrustQuestparticipantquestsSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
  participant: z.object({ id: z.string().uuid(), name1: z.string() }).optional(),
  seedInput: z.string().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
  statusKey: z.enum(['Active', 'Completed', 'Withdrawn']).optional(),
});

/**
 * Schema for creating a new TrustQuestparticipantquests (omits system-generated ID)
 */
export const CreateTrustQuestparticipantquestsSchema = TrustQuestparticipantquestsSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestparticipantquests
 */
export const UpdateTrustQuestparticipantquestsSchema = TrustQuestparticipantquestsSchema;

export type TrustQuestparticipantquestsInput = z.infer<typeof TrustQuestparticipantquestsSchema>;
export type CreateTrustQuestparticipantquestsInput = z.infer<typeof CreateTrustQuestparticipantquestsSchema>;
export type UpdateTrustQuestparticipantquestsInput = z.infer<typeof UpdateTrustQuestparticipantquestsSchema>;