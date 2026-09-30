import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestparticipantquestsService } from "../services/trust-questparticipantquests-service";
import type { TrustQuestparticipantquests } from "../models/trust-questparticipantquests-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestparticipantquests records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, endDate, seedInput, startDate, statusKey
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestparticipantquestsList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestparticipantquests-list", options],
    queryFn: () => TrustQuestparticipantquestsService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestparticipantquests record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestparticipantquests(id: string) {
  return useQuery({
    queryKey: ["trustQuestparticipantquests", id],
    queryFn: () => TrustQuestparticipantquestsService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestparticipantquests record.
 * @remarks Form validation: use CreateTrustQuestparticipantquestsSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestparticipantquests() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestparticipantquests, "id">) => TrustQuestparticipantquestsService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestparticipantquests-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestparticipantquests record.
 * @remarks Form validation: use UpdateTrustQuestparticipantquestsSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestparticipantquests() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestparticipantquests, "id">>;
    }) => TrustQuestparticipantquestsService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestparticipantquests-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestparticipantquests", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestparticipantquests record by its unique identifier.
 */
export function useDeleteTrustQuestparticipantquests() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestparticipantquestsService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestparticipantquests-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestparticipantquests", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestparticipantquests_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestparticipantquestsSchema, CreateTrustQuestparticipantquestsSchema, UpdateTrustQuestparticipantquestsSchema } from "../validators/trust-questparticipantquests-validator";
export type { TrustQuestparticipantquestsInput, CreateTrustQuestparticipantquestsInput, UpdateTrustQuestparticipantquestsInput } from "../validators/trust-questparticipantquests-validator";