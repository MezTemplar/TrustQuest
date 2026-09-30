import { useMemo } from 'react';
import {

  useCreateTrustQuestbadgeawards,
  useCreateTrustQuestbingocompletions,
  useCreateTrustQuestchallengecompletions,
  useCreateTrustQuestparticipantquests,
  useCreateTrustQuestparticipants,
  useDeleteTrustQuestbingocompletions,
  useDeleteTrustQuestchallengecompletions,
  useTrustQuestbadgeawardsList,
  useTrustQuestbadgesList,
  useTrustQuestbingocompletionsList,
  useTrustQuestbingosquaresList,
  useTrustQuestchallengecompletionsList,
  useTrustQuestparticipantquestsList,
  useTrustQuestparticipantsList,
  useTrustQuestweeklychallengesList,
} from '@/generated/hooks';
import type { TrustQuestbadgeawards } from '@/generated/models/trust-questbadgeawards-model';
import type { TrustQuestbadges } from '@/generated/models/trust-questbadges-model';
import type { TrustQuestbingocompletions } from '@/generated/models/trust-questbingocompletions-model';
import type { TrustQuestbingosquares } from '@/generated/models/trust-questbingosquares-model';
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

const id = (value: number): string => String(value);
const numberId = (value: string): number => Number(value);
const first = <T,>(value: T[] | undefined, fallback: T): T => value?.[0] ?? fallback;
const participant = (item: TrustQuestparticipants): Participant => ({ id: id(item.id), participantName: item.name1, email: item.email ?? '', startDate: item.startDate ?? '', endDate: item.endDate ?? '', seedInput: item.seedInput ?? '', currentLevelKey: first(item.currentLevelKeys, 'Explorer'), roleKey: item.roleKey ?? 'Participant', statusKey: item.statusKey ?? 'NotStarted' });
const quest = (item: TrustQuestparticipantquests): ParticipantQuest => ({ id: id(item.id), questName: item.name1, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, startDate: item.startDate ?? '', endDate: item.endDate ?? '', seedInput: item.seedInput ?? '', statusKey: item.statusKey ?? 'Active' });
const componentFromCategory = (category: string): EquationComponent => {
  if (category === 'Reliability' || category === 'Accountability') return 'Reliability';
  if (category === 'Intimacy' || category === 'Empathy' || category === 'Collaboration') return 'Intimacy';
  if (category === 'SelfOrientation') return 'Low Self-Orientation';
  return 'Credibility';
};
const weightFromDifficulty = (difficulty: string): number => difficulty === 'Easy' ? 3 : difficulty === 'Moderate' ? 2 : 1;
const square = (item: TrustQuestbingosquares): BingoSquare => {
  const extended = item as TrustQuestbingosquares & {
    Title?: string;
    field_1?: string;
    field_2?: string | string[] | { Value?: string; value?: string };
    field_3?: string | string[] | { Value?: string; value?: string };
    weight?: number;
    Weight?: number;
    equationComponent?: string | string[];
    equationComponentKey?: string;
    equationComponentKeys?: string[];
    EquationComponent?: string | string[];
    'Equation Component'?: string | string[];
  };
  const choiceValue = (value: string | string[] | { Value?: string; value?: string } | undefined): string | undefined => {
    if (Array.isArray(value)) return value[0];
    if (typeof value === 'object') return value.Value ?? value.value;
    return value;
  };
  const categoryKey = first(item.categoryKeys, choiceValue(extended.field_2) ?? 'Credibility');
  const difficultyKey = first(item.difficultyKeys, choiceValue(extended.field_3) ?? 'Easy');
  const configuredWeight = Number(extended.weight ?? extended.Weight);
  const rawComponent = extended.equationComponent ?? extended.equationComponentKey ?? extended.equationComponentKeys ?? extended.EquationComponent ?? extended['Equation Component'];
  const configuredComponent = Array.isArray(rawComponent) ? rawComponent[0] : rawComponent;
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
    id: id(item.id),
    title: item.name1?.trim() || extended.Title?.trim() || `Trust activity ${item.id}`,
    description: item.description?.trim() || extended.field_1?.trim() || 'Open this activity to mark it complete.',
    categoryKey,
    difficultyKey,
    weight: configuredWeight > 0 ? configuredWeight : weightFromDifficulty(difficultyKey),
    equationComponent,
  };
};
const challenge = (item: TrustQuestweeklychallenges): WeeklyChallenge => ({ id: id(item.id), title: item.name1, description: item.description ?? '', weekNumber: item.weekNumber ?? 0 });
const badge = (item: TrustQuestbadges): TrustBadge => ({ id: id(item.id), name1: item.name1, description: item.description ?? '', ruleTypeKey: first(item.ruleTypeKeys, 'BingoCount'), patternKey: item.patternKeys?.[0], threshold: item.threshold });
const bingoCompletion = (item: TrustQuestbingocompletions): BingoCompletion => ({ id: id(item.id), bingoSquare: { id: id(item.bingoSquare?.id ?? 0), title: item.bingoSquare?.name1 ?? '' }, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, participantQuest: { id: id(item.participantQuest?.id ?? 0), questName: item.participantQuest?.name1 ?? '' }, completionDate: item.completionDate ?? '' });
const challengeCompletion = (item: TrustQuestchallengecompletions): ChallengeCompletion => ({ id: id(item.id), weeklyChallenge: { id: id(item.weeklyChallenge?.id ?? 0), title: item.weeklyChallenge?.name1 ?? '' }, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, participantQuest: { id: id(item.participantQuest?.id ?? 0), questName: item.participantQuest?.name1 ?? '' }, completionDate: item.completionDate ?? '', notes: item.notes });
const badgeAward = (item: TrustQuestbadgeawards): BadgeAward => ({ id: id(item.id), badge: { id: id(item.badge?.id ?? 0), name1: item.badge?.name1 ?? '' }, participant: { id: id(item.participant?.id ?? 0), participantName: item.participant?.name1 ?? '' }, participantQuest: { id: id(item.participantQuest?.id ?? 0), questName: item.participantQuest?.name1 ?? '' }, awardDate: item.awardDate ?? '' });

function useMappedQuery<TSource, TTarget>(query: { data?: TSource[]; isLoading: boolean }, map: (item: TSource) => TTarget) {
  const data = useMemo(() => query.data?.map(map), [query.data, map]);
  return { ...query, data };
}
export const useParticipantList = () => useMappedQuery(useTrustQuestparticipantsList(), participant);
export const useParticipantQuestList = () => useMappedQuery(useTrustQuestparticipantquestsList(), quest);
export const useBingoSquareList = () => useMappedQuery(useTrustQuestbingosquaresList(), square);
export const useWeeklyChallengeList = () => useMappedQuery(useTrustQuestweeklychallengesList(), challenge);
export const useBadgeList = () => useMappedQuery(useTrustQuestbadgesList(), badge);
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
