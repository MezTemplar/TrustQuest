import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestbadgeawardsService } from "../services/trust-questbadgeawards-service";
import type { TrustQuestbadgeawards } from "../models/trust-questbadgeawards-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestbadgeawards records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, awardDate
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestbadgeawardsList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestbadgeawards-list", options],
    queryFn: () => TrustQuestbadgeawardsService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestbadgeawards record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestbadgeawards(id: string) {
  return useQuery({
    queryKey: ["trustQuestbadgeawards", id],
    queryFn: () => TrustQuestbadgeawardsService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestbadgeawards record.
 * @remarks Form validation: use CreateTrustQuestbadgeawardsSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestbadgeawards() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestbadgeawards, "id">) => TrustQuestbadgeawardsService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestbadgeawards-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestbadgeawards record.
 * @remarks Form validation: use UpdateTrustQuestbadgeawardsSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestbadgeawards() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestbadgeawards, "id">>;
    }) => TrustQuestbadgeawardsService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestbadgeawards-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbadgeawards", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestbadgeawards record by its unique identifier.
 */
export function useDeleteTrustQuestbadgeawards() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestbadgeawardsService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestbadgeawards-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbadgeawards", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestbadgeawards_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestbadgeawardsSchema, CreateTrustQuestbadgeawardsSchema, UpdateTrustQuestbadgeawardsSchema } from "../validators/trust-questbadgeawards-validator";
export type { TrustQuestbadgeawardsInput, CreateTrustQuestbadgeawardsInput, UpdateTrustQuestbadgeawardsInput } from "../validators/trust-questbadgeawards-validator";