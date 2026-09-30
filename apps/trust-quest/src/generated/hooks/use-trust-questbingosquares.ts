import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TrustQuestbingosquaresService } from "../services/trust-questbingosquares-service";
import type { TrustQuestbingosquares } from "../models/trust-questbingosquares-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all TrustQuestbingosquares records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, name1, categoryKeys, description, difficultyKeys
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useTrustQuestbingosquaresList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["trustQuestbingosquares-list", options],
    queryFn: () => TrustQuestbingosquaresService.getAll(options),
  });
}

/**
 * Retrieve a single TrustQuestbingosquares record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useTrustQuestbingosquares(id: string) {
  return useQuery({
    queryKey: ["trustQuestbingosquares", id],
    queryFn: () => TrustQuestbingosquaresService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new TrustQuestbingosquares record.
 * @remarks Form validation: use CreateTrustQuestbingosquaresSchema with zodResolver for type-safe create forms
 */
export function useCreateTrustQuestbingosquares() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TrustQuestbingosquares, "id">) => TrustQuestbingosquaresService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["trustQuestbingosquares-list"] });
    },
  });
}

/**
 * Update an existing TrustQuestbingosquares record.
 * @remarks Form validation: use UpdateTrustQuestbingosquaresSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateTrustQuestbingosquares() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<TrustQuestbingosquares, "id">>;
    }) => TrustQuestbingosquaresService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["trustQuestbingosquares-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbingosquares", variables.id] });
    },
  });
}

/**
 * Delete a TrustQuestbingosquares record by its unique identifier.
 */
export function useDeleteTrustQuestbingosquares() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => TrustQuestbingosquaresService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["trustQuestbingosquares-list"] });
      client.invalidateQueries({ queryKey: ["trustQuestbingosquares", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const TrustQuestbingosquares_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { TrustQuestbingosquaresSchema, CreateTrustQuestbingosquaresSchema, UpdateTrustQuestbingosquaresSchema } from "../validators/trust-questbingosquares-validator";
export type { TrustQuestbingosquaresInput, CreateTrustQuestbingosquaresInput, UpdateTrustQuestbingosquaresInput } from "../validators/trust-questbingosquares-validator";