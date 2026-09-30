import { z } from 'zod';

/**
 * Zod schema for TrustQuestparticipants validation
 */
export const TrustQuestparticipantsSchema = z.object({
  id: z.number().int(),
  name1: z.string(),
  currentLevelKeys: z.array(z.enum(['Explorer', 'Credibility', 'Courage', 'ActiveListener', 'TransparentCommunicator', 'TrustBuilder', 'TrustMultiplier', 'SummitLeader'])).optional(),
  email: z.string().optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
  roleKey: z.enum(['Participant', 'Facilitator']).optional(),
  seedInput: z.string().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
  statusKey: z.enum(['NotStarted', 'Active', 'Completed', 'Withdrawn']).optional(),
});

/**
 * Schema for creating a new TrustQuestparticipants (omits system-generated ID)
 */
export const CreateTrustQuestparticipantsSchema = TrustQuestparticipantsSchema.omit({ id: true });

/**
 * Schema for updating an existing TrustQuestparticipants
 */
export const UpdateTrustQuestparticipantsSchema = TrustQuestparticipantsSchema;

export type TrustQuestparticipantsInput = z.infer<typeof TrustQuestparticipantsSchema>;
export type CreateTrustQuestparticipantsInput = z.infer<typeof CreateTrustQuestparticipantsSchema>;
export type UpdateTrustQuestparticipantsInput = z.infer<typeof UpdateTrustQuestparticipantsSchema>;