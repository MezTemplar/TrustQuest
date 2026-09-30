import { getClient } from '../../../app-gen-sdk/data';
import type { TrustQuestbadgeawards } from '../models/trust-questbadgeawards-model';
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const DATA_SOURCE_NAME = 'TrustQuestbadgeawards';

export class TrustQuestbadgeawardsService {
  static async create(record: Omit<TrustQuestbadgeawards, 'id'>): Promise<TrustQuestbadgeawards> {
    const result = await getClient().createRecordAsync(DATA_SOURCE_NAME, record);
    if (!result.success) throw result.error;
    return result.data as TrustQuestbadgeawards;
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<TrustQuestbadgeawards, 'id'>>
  ): Promise<TrustQuestbadgeawards> {
    const result = await getClient().updateRecordAsync(DATA_SOURCE_NAME, id, changedFields);
    if (!result.success) throw result.error;
    return result.data as TrustQuestbadgeawards;
  }

  static async delete(id: string): Promise<void> {
    const result = await getClient().deleteRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
  }

  static async get(id: string): Promise<TrustQuestbadgeawards> {
    const result = await getClient().retrieveRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
    return result.data as TrustQuestbadgeawards;
  }

  static async getAll(options?: IOperationOptions): Promise<TrustQuestbadgeawards[]> {
    const result = await getClient().retrieveMultipleRecordsAsync(DATA_SOURCE_NAME, options);
    if (!result.success) throw result.error;
    return result.data as TrustQuestbadgeawards[];
  }
}