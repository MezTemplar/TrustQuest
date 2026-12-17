import { useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, addWeeks, format, parseISO, subDays } from 'date-fns';
import { getClient } from '@microsoft/power-apps/data';
import { getDataSourcesInfo } from '../../app-gen-sdk/data/common/data-source-info-generator';
import { dataSourcesInfo } from '../../.power/schemas/appschemas/dataSourcesInfo';
import {

  useCreateTrustQuestbadgeawards,
  useCreateTrustQuestbingocompletions,
  useCreateTrustQuestchallengecompletions,
  useCreateTrustQuestparticipantquests,
  useCreateTrustQuestparticipants,
  useDeleteTrustQuestbingocompletions,
  useDeleteTrustQuestchallengecompletions,
  useTrustQuestbadgeawardsList,
  useTrustQuestbingocompletionsList,
  useTrustQuestchallengecompletionsList,
  useTrustQuestparticipantquestsList,
  useTrustQuestparticipantsList,
  useTrustQuestweeklychallengesList,
  useUpdateTrustQuestchallengecompletions,
  UpdateTrustQuestchallengecompletionsSchema,
  UpdateTrustQuestparticipantsSchema,
  UpdateTrustQuestparticipantquestsSchema,
} from '@/generated/hooks';
import { TrustQuestparticipantsService } from '@/generated/services/trust-questparticipants-service';
import { TrustQuestparticipantquestsService } from '@/generated/services/trust-questparticipantquests-service';
import type { TrustQuestbadgeawards } from '@/generated/models/trust-questbadgeawards-model';
import type { TrustQuestbadges } from '@/generated/models/trust-questbadges-model';
import type { TrustQuestbingocompletions } from '@/generated/models/trust-questbingocompletions-model';
import type { Trust_Quest_bingo_squaresRead } from '@/generated/models/Trust_Quest_bingo_squaresModel';
import type { TrustQuestchallengecompletions } from '@/generated/models/trust-questchallengecompletions-model';
import type { TrustQuestparticipantquests } from '@/generated/models/trust-questparticipantquests-model';
import type { TrustQuestparticipants } from '@/generated/models/trust-questparticipants-model';
import type { TrustQuestweeklychallenges } from '@/generated/models/trust-questweeklychallenges-model';



export interface Participant { id: string; participantName: string; email: string; startDate: string; endDate: string; seedInput: string; currentLevelKey: string; roleKey: 'Participant' | 'Facilitator'; statusKey: string }
export interface ParticipantQuest { id: string; questName: string; participant: { id: string; participantName: string }; startDate: string; endDate: string; seedInput: string; statusKey: string }
export type EquationComponent = 'Credibility' | 'Reliability' | 'Intimacy' | 'Low Self-Orientation';
export interface BingoSquare { id: string; title: string; description: string; categoryKey: string; difficultyKey: string; weight: number; equationComponent: EquationComponent }
export interface WeeklyChallenge { id: string; title: string; description: string; weekNumber: number }
export interface TrustBadge { id: string; name1: string; description: string; ruleTypeKey: string; patternKey?: string; threshold?: number }
export interface BingoCompletion { id: string; bingoSquare: { id: string; title: string }; participant: { id: string; participantName: string }; participantQuest: { id: string; questName: string }; completionDate: string }
export interface ChallengeCompletion { id: string; weeklyChallenge: { id: string; title: string }; participant: { id: string; participantName: string }; participantQuest: { id: string; questName: string }; completionDate: string; notes?: string }
export interface BadgeAward { id: string; badge: { id: string; name1: string }; participant: { id: string; participantName: string }; participantQuest: { id: string; questName: string }; awardDate: string }

const sharePointClient = getClient({
  ...getDataSourcesInfo(),
  trust_quest_bingo_squares: dataSourcesInfo['trust-quest-bingo-squares'],
});

const id = (value: number): string => String(value);
const numberId = (value: string): number => Number(value);
const first = <T,>(value: T[] | undefined, fallback: T): T => value?.[0] ?? fallback;
const participant = (item: TrustQuestparticipants): Participant => ({ id: id(item.id), participantName: item.name1, email: item.email ?? '', startDate: item.startDate ?? '', endDate: item.endDate ?? '', seedInput: item.seedInput ?? '', currentLevelKey: first(item.currentLevelKeys, 'Explorer'), roleKey: item.roleKey ?? 'Participant', statusKey: item.statusKey ?? 'NotStarted' });
const quest = (item: TrustQuestparticipantquests): ParticipantQuest => {
  let startDate = item.startDate ?? '';
  let endDate = item.endDate ?? '';
  const seedParts = item.seedInput?.split('|');
  if (seedParts?.length === 3) {
    const [, seedStart, seedEnd] = seedParts;
    const previousDay = (value: string): string => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
      const parsed = new Date(`${value}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return '';
      parsed.setUTCDate(parsed.getUTCDate() - 1);
      return parsed.toISOString().slice(0, 10);
    };
    const previousStart = previousDay(seedStart);
    const previousEnd = previousDay(seedEnd);
    if (previousStart && previousEnd && startDate.slice(0, 10) === previousStart && endDate.slice(0, 10) === previousEnd) {
      startDate = seedStart;
      endDate = seedEnd;
    }
  }
  return { id: id(item.id), questName: item.name1, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, startDate, endDate, seedInput: item.seedInput ?? '', statusKey: item.statusKey ?? 'Active' };
};
const componentFromCategory = (category: string): EquationComponent => {
  if (category === 'Reliability' || category === 'Accountability') return 'Reliability';
  if (category === 'Intimacy' || category === 'Empathy' || category === 'Collaboration') return 'Intimacy';
  if (category === 'SelfOrientation') return 'Low Self-Orientation';
  return 'Credibility';
};
const weightFromDifficulty = (difficulty: string): number => difficulty === 'Easy' ? 3 : difficulty === 'Moderate' ? 2 : 1;
const square = (item: Trust_Quest_bingo_squaresRead): BingoSquare => {
  const categoryKey = item.field_2?.Value ?? 'Credibility';
  const difficultyKey = item.field_3?.Value ?? 'Easy';
  const configuredWeight = Number(item.Weight);
  const configuredComponent = item.EquationComponent?.Value;
  const normalizedComponent = configuredComponent?.replace(/[- ]/g, '').toLowerCase();
  const equationComponent: EquationComponent = normalizedComponent === 'reliability'
    ? 'Reliability'
    : normalizedComponent === 'intimacy'
      ? 'Intimacy'
      : normalizedComponent === 'selforientation' || normalizedComponent === 'lowselforientation'
        ? 'Low Self-Orientation'
        : normalizedComponent === 'credibility'
          ? 'Credibility'
          : componentFromCategory(categoryKey);
  return {
    id: item.ID === undefined ? '' : id(item.ID),
    title: item.Title?.trim() || '',
    description: item.field_1?.trim() || 'Open this activity to mark it complete.',
    categoryKey,
    difficultyKey,
    weight: configuredWeight > 0 ? configuredWeight : weightFromDifficulty(difficultyKey),
    equationComponent,
  };
};
const challenge = (item: TrustQuestweeklychallenges): WeeklyChallenge => ({ id: id(item.id), title: item.name1, description: item.description ?? '', weekNumber: item.weekNumber ?? 0 });
function badgeChoice(value: unknown): string {
  if (Array.isArray(value)) return badgeChoice(value[0]);
  if (value && typeof value === 'object') {
    if ('Value' in value) return badgeChoice(value.Value);
    if ('results' in value) return badgeChoice(value.results);
  }
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.startsWith('[')) {
    try {
      return badgeChoice(JSON.parse(trimmed));
    } catch {
      return '';
    }
  }
  return trimmed.replace(/^;#|;#$/g, '').split(';#')[0].replace(/\s/g, '').toLowerCase();
}

interface SharePointBadge {
  ID?: number;
  Title?: string;
  field_1?: string;
  field_2?: unknown;
  field_3?: unknown;
  field_4?: number;
}

const badge = (item: Partial<TrustQuestbadges> & SharePointBadge & { ruleTypeKey?: string; patternKey?: string }): TrustBadge => {
  const rule = badgeChoice(item.field_2 ?? item.ruleTypeKey ?? item.ruleTypeKeys);
  const ruleTypeKey = rule === 'challengecount' ? 'ChallengeCount'
    : rule === 'bingocount' || rule === 'mapcount' ? 'BingoCount'
      : rule === 'bingopattern' || rule === 'mappattern' ? 'BingoPattern'
        : rule === 'overallprogress' ? 'OverallProgress' : '';
  const pattern = badgeChoice(item.field_3 ?? item.patternKey ?? item.patternKeys);
  const patternKey = pattern === 'singleline' ? 'SingleLine'
    : pattern === 'fourcorners' ? 'FourCorners'
      : pattern === 'xpattern' ? 'XPattern'
        : pattern === 'fullcard' ? 'FullCard' : undefined;
  return { id: id(item.ID ?? item.id ?? 0), name1: item.Title ?? item.name1 ?? '', description: item.field_1 ?? item.description ?? '', ruleTypeKey, patternKey, threshold: item.field_4 ?? item.threshold };
};
const bingoCompletion = (item: TrustQuestbingocompletions): BingoCompletion => ({ id: id(item.id), bingoSquare: { id: id(item.bingoSquare?.id ?? 0), title: item.bingoSquare?.name1 ?? '' }, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, participantQuest: { id: id(item.participantQuest?.id ?? 0), questName: item.participantQuest?.name1 ?? '' }, completionDate: item.completionDate ?? '' });
const challengeCompletion = (item: TrustQuestchallengecompletions): ChallengeCompletion => ({ id: id(item.id), weeklyChallenge: { id: id(item.weeklyChallenge?.id ?? 0), title: item.weeklyChallenge?.name1 ?? '' }, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, participantQuest: { id: id(item.participantQuest?.id ?? 0), questName: item.participantQuest?.name1 ?? '' }, completionDate: item.completionDate ?? '', notes: item.notes });
const badgeAward = (item: TrustQuestbadgeawards): BadgeAward => ({ id: id(item.id), badge: { id: id(item.badge?.id ?? 0), name1: item.badge?.name1 ?? '' }, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, participantQuest: { id: id(item.participantQuest?.id ?? 0), questName: item.participantQuest?.name1 ?? '' }, awardDate: item.awardDate ?? '' });

function useMappedQuery<TSource, TTarget>(query: import('@tanstack/react-query').UseQueryResult<TSource[]>, map: (item: TSource) => TTarget) {
  const data = useMemo(() => query.data?.map(map), [query.data, map]);
  return {
    ...query,
    data,
    refetch: async (options?: Parameters<typeof query.refetch>[0]) => {
      const result = await query.refetch(options);
      return { ...result, data: result.data?.map(map) };
    },
  };
}
export const useParticipantList = () => useMappedQuery(useTrustQuestparticipantsList(), participant);
export const useParticipantQuestList = () => useMappedQuery(useTrustQuestparticipantquestsList(), quest);
export const useBingoSquareList = () => useMappedQuery(useQuery({
  queryKey: ['trustQuestbingosquares-list', 'single-choice-schema'],
  queryFn: async () => {
    const result = await sharePointClient.retrieveMultipleRecordsAsync<Trust_Quest_bingo_squaresRead>('trust_quest_bingo_squares');
    if (!result.success) throw new Error(result.error?.message || 'Unable to load Bingo Squares from SharePoint');
    return result.data ?? [];
  },
}), square);
export const useWeeklyChallengeList = () => useMappedQuery(useTrustQuestweeklychallengesList(), challenge);
// Read connector fields before the generated SDK discards expanded multi-choice values.
export const useBadgeList = () => useMappedQuery(useQuery({
  queryKey: ['trustQuestbadges-list', 'raw-choice-values'],
  queryFn: async () => {
    const result = await sharePointClient.retrieveMultipleRecordsAsync<SharePointBadge>('trustquestbadges');
    if (!result.success) throw new Error(result.error?.message || 'Unable to load badges from SharePoint');
    return result.data ?? [];
  },
}), badge);
export const useBingoCompletionList = () => useMappedQuery(useTrustQuestbingocompletionsList(), bingoCompletion);
export const useChallengeCompletionList = () => useMappedQuery(useTrustQuestchallengecompletionsList(), challengeCompletion);
export const useBadgeAwardList = () => useMappedQuery(useTrustQuestbadgeawardsList(), badgeAward);

export const useCreateParticipant = () => {
  const mutation = useCreateTrustQuestparticipants();
  return {
    ...mutation,
    mutateAsync: async (data: Omit<Participant, 'id' | 'currentLevelKey' | 'roleKey' | 'statusKey'> & Partial<Pick<Participant, 'currentLevelKey' | 'roleKey' | 'statusKey'>>) => participant(await mutation.mutateAsync({
      name1: data.participantName,
      email: data.email,
      startDate: data.startDate,
      endDate: data.endDate,
      seedInput: data.seedInput,
      ...(data.currentLevelKey ? { currentLevelKeys: [data.currentLevelKey as 'Explorer'] } : {}),
      ...(data.roleKey ? { roleKey: data.roleKey } : {}),
      ...(data.statusKey ? { statusKey: data.statusKey as 'Active' | 'NotStarted' } : {}),
    })),
  };
};
export const useCreateParticipantQuest = () => { const mutation = useCreateTrustQuestparticipantquests(); return { ...mutation, mutateAsync: async (data: Omit<ParticipantQuest, 'id'>) => quest(await mutation.mutateAsync({ name1: data.questName, participant: { id: numberId(data.participant.id), name1: data.participant.participantName }, startDate: data.startDate, endDate: data.endDate, seedInput: data.seedInput, statusKey: data.statusKey as 'Active' })) }; };
export const useCreateBingoCompletion = () => { const mutation = useCreateTrustQuestbingocompletions(); return { ...mutation, mutateAsync: async (data: Omit<BingoCompletion, 'id'> & { bingoCompletionName: string }) => bingoCompletion(await mutation.mutateAsync({ name1: data.bingoCompletionName, bingoSquare: { id: numberId(data.bingoSquare.id), name1: data.bingoSquare.title }, participant: { id: numberId(data.participant.id), name1: data.participant.participantName }, participantQuest: { id: numberId(data.participantQuest.id), name1: data.participantQuest.questName }, completionDate: data.completionDate })) }; };
export const useCreateChallengeCompletion = () => { const mutation = useCreateTrustQuestchallengecompletions(); return { ...mutation, mutateAsync: async (data: Omit<ChallengeCompletion, 'id'> & { challengeCompletionName: string }) => challengeCompletion(await mutation.mutateAsync({ name1: data.challengeCompletionName, weeklyChallenge: { id: numberId(data.weeklyChallenge.id), name1: data.weeklyChallenge.title }, participant: { id: numberId(data.participant.id), name1: data.participant.participantName }, participantQuest: { id: numberId(data.participantQuest.id), name1: data.participantQuest.questName }, completionDate: data.completionDate, notes: data.notes })) }; };
export const useCreateBadgeAward = () => { const mutation = useCreateTrustQuestbadgeawards(); return { ...mutation, mutateAsync: async (data: Omit<BadgeAward, 'id'> & { badgeAwardName: string }) => badgeAward(await mutation.mutateAsync({ name1: data.badgeAwardName, badge: { id: numberId(data.badge.id), name1: data.badge.name1 }, participant: { id: numberId(data.participant.id), name1: data.participant.participantName }, participantQuest: { id: numberId(data.participantQuest.id), name1: data.participantQuest.questName }, awardDate: data.awardDate })) }; };
export const useDeleteBingoCompletion = useDeleteTrustQuestbingocompletions;
export const useDeleteChallengeCompletion = useDeleteTrustQuestchallengecompletions;
export const useUpdateChallengeNotes = () => {
  const mutation = useUpdateTrustQuestchallengecompletions();
  return {
    ...mutation,
    mutateAsync: async (data: { id: string; notes: string }) => mutation.mutateAsync({
      id: data.id,
      changedFields: UpdateTrustQuestchallengecompletionsSchema.pick({ notes: true }).parse({ notes: data.notes }),
    }),
  };
};

export const useChangeCohortEndDate = () => {
  const client = useQueryClient();
  const pendingCohort = useRef<{ key: string; quests: ParticipantQuest[]; legacyQuestIds: Set<string> } | undefined>(undefined);
  return useMutation({
    mutationFn: async (data: { startDate: string; endDate: string; newEndDate: string }) => {
      const changedFields = UpdateTrustQuestparticipantquestsSchema.pick({ endDate: true }).parse({ endDate: data.newEndDate });
      const start = parseISO(data.startDate);
      const end = parseISO(data.newEndDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || format(end, 'yyyy-MM-dd') !== data.newEndDate
        || end < addWeeks(start, 12)) throw new Error('Choose an end date at least 12 weeks after the start.');
      const key = `${data.startDate}|${data.endDate}`;
      if (pendingCohort.current?.key !== key) {
        const ids = new Set<number>();
        let skipToken: string | undefined;
        const seenTokens = new Set<string>();
        do {
          // Include legacy date-only values saved one day early; the mapped quest normalizes them.
          const result = await sharePointClient.retrieveMultipleRecordsAsync<{ ID: number }>('trustquestparticipantquests', {
            filter: `field_2 ge '${format(subDays(start, 1), 'yyyy-MM-dd')}T00:00:00Z' and field_2 lt '${format(addDays(start, 1), 'yyyy-MM-dd')}T00:00:00Z'`,
            select: ['ID'], top: 500, skipToken,
          });
          if (!result.success || !result.data) throw new Error(result.error?.message || 'Unable to load all cohort enrollments.');
          for (const item of result.data) ids.add(item.ID);
          skipToken = result.skipToken;
          if (skipToken && seenTokens.has(skipToken)) throw new Error('SharePoint returned a repeated page token. No dates were changed.');
          if (skipToken) seenTokens.add(skipToken);
        } while (skipToken);
        const quests: ParticipantQuest[] = [];
        const legacyQuestIds = new Set<string>();
        for (const recordId of ids) {
          const record = await TrustQuestparticipantquestsService.get(id(recordId));
          const mapped = quest(record);
          if (mapped.startDate !== record.startDate) legacyQuestIds.add(mapped.id);
          quests.push(mapped);
        }
        if (data.newEndDate !== data.endDate && quests.some((item) => item.startDate.slice(0, 10) === data.startDate && item.endDate.slice(0, 10) === data.newEndDate)) {
          throw new Error('Another cohort already uses these dates. Choose a different end date.');
        }
        const targets = quests.filter((item) => item.startDate.slice(0, 10) === data.startDate && item.endDate.slice(0, 10) === data.endDate);
        if (!targets.length) throw new Error('No enrollments remain in this cohort. Refresh reporting and try again.');
        pendingCohort.current = { key, quests: targets, legacyQuestIds };
      }
      const targets = pendingCohort.current.quests;
      const failures: string[] = [];
      for (const participantId of new Set(targets.map((item) => item.participant.id))) {
        try {
          await TrustQuestparticipantsService.update(participantId, UpdateTrustQuestparticipantsSchema.pick({ endDate: true }).parse(changedFields));
        } catch (error: unknown) {
          failures.push(`Participant ${participantId}: ${error instanceof Error ? error.message : 'SharePoint rejected the update'}`);
        }
      }
      for (const item of targets) {
        try {
          // Persist the already-normalized legacy start so changing the end cannot undo its date correction.
          const fields = pendingCohort.current.legacyQuestIds.has(item.id)
            ? UpdateTrustQuestparticipantquestsSchema.pick({ startDate: true, endDate: true }).parse({ ...changedFields, startDate: item.startDate.slice(0, 10) })
            : changedFields;
          await TrustQuestparticipantquestsService.update(item.id, fields);
        } catch (error: unknown) {
          failures.push(`Enrollment ${item.id}: ${error instanceof Error ? error.message : 'SharePoint rejected the update'}`);
        }
      }
      if (failures.length) throw new Error(`${failures.length} record update(s) failed. Some dates may have changed. Keep this calendar open and retry to finish the same cohort. ${failures[0]}`);
      pendingCohort.current = undefined;
      return targets.length;
    },
    onSettled: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['trustQuestparticipants-list'] }),
        client.invalidateQueries({ queryKey: ['trustQuestparticipantquests-list'] }),
      ]);
    },
  });
};
