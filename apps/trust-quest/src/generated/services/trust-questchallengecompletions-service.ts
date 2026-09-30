import { getClient } from '../../../app-gen-sdk/data';
import type { TrustQuestchallengecompletions } from '../models/trust-questchallengecompletions-model';
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const DATA_SOURCE_NAME = 'TrustQuestchallengecompletions';

export class TrustQuestchallengecompletionsService {
  static async create(record: Omit<TrustQuestchallengecompletions, 'id'>): Promise<TrustQuestchallengecompletions> {
    const result = await getClient().createRecordAsync(DATA_SOURCE_NAME, record);
    if (!result.success) throw result.error;
    return result.data as TrustQuestchallengecompletions;
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<TrustQuestchallengecompletions, 'id'>>
  ): Promise<TrustQuestchallengecompletions> {
    const result = await getClient().updateRecordAsync(DATA_SOURCE_NAME, id, changedFields);
    if (!result.success) throw result.error;
    return result.data as TrustQuestchallengecompletions;
  }

  static async delete(id: string): Promise<void> {
    const result = await getClient().deleteRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
  }

  static async get(id: string): Promise<TrustQuestchallengecompletions> {
    const result = await getClient().retrieveRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
    return result.data as TrustQuestchallengecompletions;
  }

  static async getAll(options?: IOperationOptions): Promise<TrustQuestchallengecompletions[]> {
    const result = await getClient().retrieveMultipleRecordsAsync(DATA_SOURCE_NAME, options);
    if (!result.success) throw result.error;
    return result.data as TrustQuestchallengecompletions[];
  }
}