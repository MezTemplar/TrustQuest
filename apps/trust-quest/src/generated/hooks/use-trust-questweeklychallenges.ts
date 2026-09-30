import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestweeklychallengesService } from "../services/trust-questweeklychallenges-service";
import type { TrustQuestweeklychallenges } from "../models/trust-questweeklychallenges-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestweeklychallenges records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, description, weekNumber
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestweeklychallengesList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestweeklychallenges-list", options],
    queryFn: () => TrustQuestweeklychallengesService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestweeklychallenges record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestweeklychallenges(id: string) {
  return useQuery({
    queryKey: ["trustQuestweeklychallenges", id],
    queryFn: () => TrustQuestweeklychallengesService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestweeklychallenges record.
 * @remarks Form validation: use CreateTrustQuestweeklychallengesSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestweeklychallenges() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestweeklychallenges, "id">) => TrustQuestweeklychallengesService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestweeklychallenges-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestweeklychallenges record.
 * @remarks Form validation: use UpdateTrustQuestweeklychallengesSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestweeklychallenges() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestweeklychallenges, "id">>;
    }) => TrustQuestweeklychallengesService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestweeklychallenges-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestweeklychallenges", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestweeklychallenges record by its unique identifier.
 */
export function useDeleteTrustQuestweeklychallenges() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestweeklychallengesService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestweeklychallenges-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestweeklychallenges", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestweeklychallenges_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestweeklychallengesSchema, CreateTrustQuestweeklychallengesSchema, UpdateTrustQuestweeklychallengesSchema } from "../validators/trust-questweeklychallenges-validator";
export type { TrustQuestweeklychallengesInput, CreateTrustQuestweeklychallengesInput, UpdateTrustQuestweeklychallengesInput } from "../validators/trust-questweeklychallenges-validator";