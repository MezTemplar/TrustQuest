import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestbadgesService } from "../services/trust-questbadges-service";
import type { TrustQuestbadges } from "../models/trust-questbadges-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestbadges records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, description, patternKeys, ruleTypeKeys, threshold
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestbadgesList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestbadges-list", options],
    queryFn: () => TrustQuestbadgesService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestbadges record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestbadges(id: string) {
  return useQuery({
    queryKey: ["trustQuestbadges", id],
    queryFn: () => TrustQuestbadgesService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestbadges record.
 * @remarks Form validation: use CreateTrustQuestbadgesSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestbadges() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestbadges, "id">) => TrustQuestbadgesService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestbadges-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestbadges record.
 * @remarks Form validation: use UpdateTrustQuestbadgesSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestbadges() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestbadges, "id">>;
    }) => TrustQuestbadgesService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestbadges-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbadges", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestbadges record by its unique identifier.
 */
export function useDeleteTrustQuestbadges() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestbadgesService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestbadges-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbadges", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestbadges_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestbadgesSchema, CreateTrustQuestbadgesSchema, UpdateTrustQuestbadgesSchema } from "../validators/trust-questbadges-validator";
export type { TrustQuestbadgesInput, CreateTrustQuestbadgesInput, UpdateTrustQuestbadgesInput } from "../validators/trust-questbadges-validator";