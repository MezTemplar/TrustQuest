import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestparticipantsService } from "../services/trust-questparticipants-service";
import type { TrustQuestparticipants } from "../models/trust-questparticipants-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestparticipants records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, currentLevelKeys, email, endDate, roleKey, seedInput, startDate, statusKey
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestparticipantsList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestparticipants-list", options],
    queryFn: () => TrustQuestparticipantsService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestparticipants record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestparticipants(id: string) {
  return useQuery({
    queryKey: ["trustQuestparticipants", id],
    queryFn: () => TrustQuestparticipantsService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestparticipants record.
 * @remarks Form validation: use CreateTrustQuestparticipantsSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestparticipants() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestparticipants, "id">) => TrustQuestparticipantsService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestparticipants-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestparticipants record.
 * @remarks Form validation: use UpdateTrustQuestparticipantsSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestparticipants() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestparticipants, "id">>;
    }) => TrustQuestparticipantsService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestparticipants-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestparticipants", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestparticipants record by its unique identifier.
 */
export function useDeleteTrustQuestparticipants() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestparticipantsService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestparticipants-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestparticipants", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestparticipants_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestparticipantsSchema, CreateTrustQuestparticipantsSchema, UpdateTrustQuestparticipantsSchema } from "../validators/trust-questparticipants-validator";
export type { TrustQuestparticipantsInput, CreateTrustQuestparticipantsInput, UpdateTrustQuestparticipantsInput } from "../validators/trust-questparticipants-validator";