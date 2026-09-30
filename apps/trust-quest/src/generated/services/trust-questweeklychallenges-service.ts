import { getClient } from '../../../app-gen-sdk/data';
import type { TrustQuestweeklychallenges } from '../models/trust-questweeklychallenges-model';
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const DATA_SOURCE_NAME = 'TrustQuestweeklychallenges';

export class TrustQuestweeklychallengesService {
  static async create(record: Omit<TrustQuestweeklychallenges, 'id'>): Promise<TrustQuestweeklychallenges> {
    const result = await getClient().createRecordAsync(DATA_SOURCE_NAME, record);
    if (!result.success) throw result.error;
    return result.data as TrustQuestweeklychallenges;
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<TrustQuestweeklychallenges, 'id'>>
  ): Promise<TrustQuestweeklychallenges> {
    const result = await getClient().updateRecordAsync(DATA_SOURCE_NAME, id, changedFields);
    if (!result.success) throw result.error;
    return result.data as TrustQuestweeklychallenges;
  }

  static async delete(id: string): Promise<void> {
    const result = await getClient().deleteRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
  }

  static async get(id: string): Promise<TrustQuestweeklychallenges> {
    const result = await getClient().retrieveRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
    return result.data as TrustQuestweeklychallenges;
  }

  static async getAll(options?: IOperationOptions): Promise<TrustQuestweeklychallenges[]> {
    const result = await getClient().retrieveMultipleRecordsAsync(DATA_SOURCE_NAME, options);
    if (!result.success) throw result.error;
    return result.data as TrustQuestweeklychallenges[];
  }
}