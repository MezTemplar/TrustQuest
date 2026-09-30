import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestbingocompletionsService } from "../services/trust-questbingocompletions-service";
import type { TrustQuestbingocompletions } from "../models/trust-questbingocompletions-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestbingocompletions records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, completionDate
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestbingocompletionsList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestbingocompletions-list", options],
    queryFn: () => TrustQuestbingocompletionsService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestbingocompletions record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestbingocompletions(id: string) {
  return useQuery({
    queryKey: ["trustQuestbingocompletions", id],
    queryFn: () => TrustQuestbingocompletionsService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestbingocompletions record.
 * @remarks Form validation: use CreateTrustQuestbingocompletionsSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestbingocompletions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestbingocompletions, "id">) => TrustQuestbingocompletionsService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestbingocompletions-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestbingocompletions record.
 * @remarks Form validation: use UpdateTrustQuestbingocompletionsSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestbingocompletions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestbingocompletions, "id">>;
    }) => TrustQuestbingocompletionsService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestbingocompletions-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbingocompletions", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestbingocompletions record by its unique identifier.
 */
export function useDeleteTrustQuestbingocompletions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestbingocompletionsService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestbingocompletions-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbingocompletions", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestbingocompletions_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestbingocompletionsSchema, CreateTrustQuestbingocompletionsSchema, UpdateTrustQuestbingocompletionsSchema } from "../validators/trust-questbingocompletions-validator";
export type { TrustQuestbingocompletionsInput, CreateTrustQuestbingocompletionsInput, UpdateTrustQuestbingocompletionsInput } from "../validators/trust-questbingocompletions-validator";