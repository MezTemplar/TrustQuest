import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestchallengecompletionsService } from "../services/trust-questchallengecompletions-service";
import type { TrustQuestchallengecompletions } from "../models/trust-questchallengecompletions-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestchallengecompletions records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, completionDate, notes
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestchallengecompletionsList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestchallengecompletions-list", options],
    queryFn: () => TrustQuestchallengecompletionsService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestchallengecompletions record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestchallengecompletions(id: string) {
  return useQuery({
    queryKey: ["trustQuestchallengecompletions", id],
    queryFn: () => TrustQuestchallengecompletionsService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestchallengecompletions record.
 * @remarks Form validation: use CreateTrustQuestchallengecompletionsSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestchallengecompletions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestchallengecompletions, "id">) => TrustQuestchallengecompletionsService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestchallengecompletions-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestchallengecompletions record.
 * @remarks Form validation: use UpdateTrustQuestchallengecompletionsSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestchallengecompletions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestchallengecompletions, "id">>;
    }) => TrustQuestchallengecompletionsService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestchallengecompletions-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestchallengecompletions", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestchallengecompletions record by its unique identifier.
 */
export function useDeleteTrustQuestchallengecompletions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestchallengecompletionsService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestchallengecompletions-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestchallengecompletions", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestchallengecompletions_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestchallengecompletionsSchema, CreateTrustQuestchallengecompletionsSchema, UpdateTrustQuestchallengecompletionsSchema } from "../validators/trust-questchallengecompletions-validator";
export type { TrustQuestchallengecompletionsInput, CreateTrustQuestchallengecompletionsInput, UpdateTrustQuestchallengecompletionsInput } from "../validators/trust-questchallengecompletions-validator";