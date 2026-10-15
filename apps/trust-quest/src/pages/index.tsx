import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { addWeeks, differenceInCalendarDays, format } from 'date-fns';
import { getContext } from '@microsoft/power-apps/app';
import { Award, CalendarIcon, Check, CircleHelp, Copy, Flag, Mountain, RefreshCw, Route, ShieldCheck, Trophy, UserPlus, X } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';

import trustQuestBackground from '@/assets/TrustQuest-bkgrd-4039-9cc5-8911-734fa15360d0-cee731ee.png';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUser } from '@/hooks/use-user';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLaunchParameters } from '@/hooks/use-launch-parameters';
import { InMemoryDataBanner } from '@/generated/components/in-memory-data-banner';
import { HAS_IN_MEMORY_TABLES } from '@/generated/hooks';
import {

  useBadgeAwardList,
  useBadgeList,
  useBingoCompletionList,
  useBingoSquareList,
  useChallengeCompletionList,
  useCreateBadgeAward,
  useCreateBingoCompletion,
  useCreateChallengeCompletion,
  useCreateParticipant,
  useCreateParticipantQuest,
  useDeleteBingoCompletion,
  useDeleteChallengeCompletion,
  useParticipantList,
  useParticipantQuestList,
  useWeeklyChallengeList,
  useUpdateChallengeNotes,
  type BadgeAward,
  type BingoCompletion,
  type BingoSquare,
  type ChallengeCompletion,
  type Participant,
  type ParticipantQuest,
  type TrustBadge,
  type WeeklyChallenge,
} from '@/lib/sharepoint-adapter';


const levels = ['Trailhead', 'Base Camp', 'Ridge Walker', 'Pathfinder', 'Trail Guide', 'Summit Leader'];




function dateKey(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const isoDate = trimmed.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (isoDate) return isoDate;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? trimmed : format(parsed, 'yyyy-MM-dd');
}

function seedFrom(email: string, startDate: string, endDate: string): number {
  const input = `${email.toLowerCase()}|${startDate}|${endDate}`;
  return input.split('').reduce((acc: number, char: string) => (acc * 31 + char.charCodeAt(0)) % 2147483647, 7);
}



function seededShuffle(items: BingoSquare[], seed: number): BingoSquare[] {
  const sorted = [...items].sort((a: BingoSquare, b: BingoSquare) => a.id.localeCompare(b.id));
  let state = seed >>> 0;
  const random = (): number => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  for (let index = sorted.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
  }
  return sorted;
}

function getLineAchievements(completed: Set<number>): string[] {
  const lines = [[0,1,2,3,4],[5,6,7,8,9],[10,11,12,13,14],[15,16,17,18,19],[20,21,22,23,24],[0,5,10,15,20],[1,6,11,16,21],[2,7,12,17,22],[3,8,13,18,23],[4,9,14,19,24],[0,6,12,18,24],[4,8,12,16,20]];
  const hasLine = lines.some((line: number[]) => line.every((index: number) => completed.has(index)));
  const hasCorners = [0, 4, 20, 24].every((index: number) => completed.has(index));
  const hasX = [0, 4, 6, 8, 12, 16, 18, 20, 24].every((index: number) => completed.has(index));
  const full = Array.from({ length: 25 }).every((_: unknown, index: number) => completed.has(index));
  return [hasLine ? 'Single line' : '', hasCorners ? 'Four corners' : '', hasX ? 'X pattern' : '', full ? 'Full card' : ''].filter((item: string) => item.length > 0);
}

function getCompletedPatterns(completed: Set<number>): Set<string> {
  const lines = [[0,1,2,3,4],[5,6,7,8,9],[10,11,12,13,14],[15,16,17,18,19],[20,21,22,23,24],[0,5,10,15,20],[1,6,11,16,21],[2,7,12,17,22],[3,8,13,18,23],[4,9,14,19,24],[0,6,12,18,24],[4,8,12,16,20]];
  const patterns = new Set<string>();
  if (lines.some((line: number[]) => line.every((index: number) => completed.has(index)))) patterns.add('SingleLine');
  if ([0, 4, 20, 24].every((index: number) => completed.has(index))) patterns.add('FourCorners');
  if ([0, 4, 6, 8, 12, 16, 18, 20, 24].every((index: number) => completed.has(index))) patterns.add('XPattern');
  if (Array.from({ length: 25 }).every((_: unknown, index: number) => completed.has(index))) patterns.add('FullCard');
  return patterns;
}

function getProgramWeek(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const today = new Date();
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  if (today <= start) return 1;
  if (today >= end) return 13;
  const elapsedDays = Math.floor((today.getTime() - start.getTime()) / 86400000);
  return Math.min(13, Math.max(1, Math.floor(elapsedDays / 7) + 1));
}

const chartConfig = {
  completion: { label: 'Completion', color: 'var(--chart-1)' },
  participation: { label: 'Participation', color: 'var(--chart-2)' },
  badges: { label: 'Badges', color: 'var(--chart-3)' },
} satisfies ChartConfig;

export default function HomePage() {
  const { data: dataSquares = [], isPending: squaresPending, isError: squaresError, error: squaresLoadError, isFetching: squaresFetching, refetch: refetchSquares } = useBingoSquareList();
  const { data: currentUser } = useUser();
  const { data: participantQuests = [] } = useParticipantQuestList();
  const [searchParams] = useSearchParams();
  const { data: launchParameters = {}, isLoading: launchParametersLoading, isError: launchParametersError } = useLaunchParameters();
  const emailParam = launchParameters.email || searchParams.get('email')?.trim() || '';
  const startDateParam = launchParameters.startdate || searchParams.get('startDate')?.trim() || '';
  const endDateParam = launchParameters.enddate || searchParams.get('endDate')?.trim() || '';
  const missingParams = [
    !emailParam ? 'email' : '',
    !startDateParam ? 'startDate' : '',
    !endDateParam ? 'endDate' : '',
  ].filter((name: string) => name.length > 0);
  const { data: participants = [], isLoading: participantsLoading } = useParticipantList();
  const { data: challenges = [] } = useWeeklyChallengeList();
  const createBadgeAward = useCreateBadgeAward();
  const awardedBadgeIds = useRef(new Set<string>());
  const { data: completions = [] } = useBingoCompletionList();
  const { data: challengeCompletions = [] } = useChallengeCompletionList();
  const { data: badges = [] } = useBadgeList();
  const { data: badgeAwards = [] } = useBadgeAwardList();
  const createParticipant = useCreateParticipant();
  const createParticipantQuest = useCreateParticipantQuest();
  const createBingoCompletion = useCreateBingoCompletion();
  const deleteBingoCompletion = useDeleteBingoCompletion();
  const createChallengeCompletion = useCreateChallengeCompletion();
  const deleteChallengeCompletion = useDeleteChallengeCompletion();
  const updateChallengeNotes = useUpdateChallengeNotes();
  const noteSavePromises = useRef(new Map<string, Promise<void>>());
  const dirtyNoteWeeks = useRef(new Set<number>());
  const notesQuestId = useRef<string | undefined>(undefined);
  const enrollmentAttemptedFor = useRef('');
  const questCreationPromise = useRef<Promise<ParticipantQuest | undefined> | null>(null);
  const pendingActivityKeys = useRef(new Set<string>());
  const [selectedCohortKey, setSelectedCohortKey] = useState('');
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [inviteeEmails, setInviteeEmails] = useState<string[]>([]);
  const [manualEmail, setManualEmail] = useState('');
  const [questStartDate, setQuestStartDate] = useState<Date>();
  const [questEndDate, setQuestEndDate] = useState<Date>();
  const [invitationLinks, setInvitationLinks] = useState<Array<{ email: string; url: string }>>([]);
  const [isCreatingQuest, setIsCreatingQuest] = useState(false);

  const currentUserParticipant = participants.find((item: Participant) => item.email.toLowerCase() === currentUser?.userPrincipalName?.toLowerCase());
  const isFacilitator = currentUserParticipant?.roleKey === 'Facilitator';
  const participant = participants.find((item: Participant) => item.email.toLowerCase() === emailParam.toLowerCase());
  const email = emailParam;
  const startDate = dateKey(startDateParam);
  const endDate = dateKey(endDateParam);
  const hasRequiredParams = missingParams.length === 0;
  const seedInput = hasRequiredParams ? `${email.toLowerCase()}|${startDate}|${endDate}` : '';
  const seed = hasRequiredParams ? seedFrom(email, startDate, endDate) : 0;
  const participantQuest = participantQuests.find((quest: ParticipantQuest) => quest.participant.id === participant?.id && quest.seedInput.toLowerCase() === seedInput)
    ?? participantQuests.find((quest: ParticipantQuest) => quest.participant.id === participant?.id && dateKey(quest.startDate) === startDate && dateKey(quest.endDate) === endDate);
  const emailDisplayName = email.split('@')[0]?.split(/[._-]/).filter(Boolean).map((part: string) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
  const participantName = participant?.participantName ?? emailDisplayName ?? 'Trust Quest participant';

  useEffect(() => {
    if (!launchParametersLoading && missingParams.length > 0) {
      toast.error(`Required query parameters missing: ${missingParams.join(', ')}`);
    }
  }, [launchParametersLoading, emailParam, startDateParam, endDateParam]);

  useEffect(() => {
    if (launchParametersLoading || participantsLoading || !hasRequiredParams || participant) return;
    const enrollmentKey = email.toLowerCase();
    if (enrollmentAttemptedFor.current === enrollmentKey) return;
    enrollmentAttemptedFor.current = enrollmentKey;
    const enrollParticipant = async () => {
      try {
        await createParticipant.mutateAsync({
          participantName,
          email,
          startDate,
          endDate,
          seedInput,
        });
        toast.success('Your Trust Quest participant record is ready');
      } catch (error: unknown) {
        enrollmentAttemptedFor.current = '';
        toast.error(error instanceof Error ? error.message : 'Unable to create your participant record');
      }
    };
    void enrollParticipant();
  }, [launchParametersLoading, participantsLoading, hasRequiredParams, participant, email, startDate, endDate, seedInput, participantName]);
  const bingoCard = useMemo(() => {
    const uniqueSquares = Array.from(
      new Map(
        dataSquares
          .filter((square: BingoSquare) => Boolean(square.id && square.title.trim()))
          .map((square: BingoSquare) => [square.id, square]),
      ).values(),
    );
    const selected = seededShuffle(uniqueSquares, seed).slice(0, 24);
    return [...selected, ...Array.from<null>({ length: Math.max(0, 24 - selected.length) }).fill(null)];
  }, [dataSquares, seed]);
  const freeSquare: BingoSquare = { id: 'free', title: 'Free', description: 'Your first trust deposit starts here.', categoryKey: 'Credibility', difficultyKey: 'Easy', weight: 0, equationComponent: 'Credibility' };
  const cardCells: Array<BingoSquare | null> = [...bingoCard.slice(0, 12), freeSquare, ...bingoCard.slice(12, 24)];
  const orderedChallenges = useMemo(() => [...challenges].sort((a: WeeklyChallenge, b: WeeklyChallenge) => a.weekNumber - b.weekNumber), [challenges]);
  const participantBingoCompletions = completions.filter((completion: BingoCompletion) => completion.participantQuest.id === participantQuest?.id);
  const participantChallengeCompletions = challengeCompletions.filter((completion: ChallengeCompletion) => completion.participantQuest.id === participantQuest?.id);
  const participantBadgeAwards = badgeAwards.filter((award: BadgeAward) => award.participantQuest.id === participantQuest?.id);
  const launchCohortKey = startDate && endDate ? `${startDate}|${endDate}` : '';
  const cohortOptions = useMemo(() => {
    const unique = new Map<string, { key: string; startDate: string; endDate: string }>();
    participantQuests.forEach((quest: ParticipantQuest) => {
      const questStart = dateKey(quest.startDate);
      const questEnd = dateKey(quest.endDate);
      if (questStart && questEnd) unique.set(`${questStart}|${questEnd}`, { key: `${questStart}|${questEnd}`, startDate: questStart, endDate: questEnd });
    });
    return Array.from(unique.values()).sort((a: { startDate: string }, b: { startDate: string }) => b.startDate.localeCompare(a.startDate));
  }, [participantQuests]);
  const effectiveCohortKey = selectedCohortKey && cohortOptions.some((option: { key: string }) => option.key === selectedCohortKey)
    ? selectedCohortKey
    : cohortOptions.some((option: { key: string }) => option.key === launchCohortKey)
      ? launchCohortKey
      : cohortOptions[0]?.key ?? '';
  const currentCohortQuests = participantQuests.filter((quest: ParticipantQuest) => dateKey(quest.startDate) === startDate && dateKey(quest.endDate) === endDate);
  const reportCohortQuests = participantQuests.filter((quest: ParticipantQuest) => `${dateKey(quest.startDate)}|${dateKey(quest.endDate)}` === effectiveCohortKey);
  const reportQuestIds = new Set(reportCohortQuests.map((quest: ParticipantQuest) => quest.id));
  const reportParticipantIds = new Set(reportCohortQuests.map((quest: ParticipantQuest) => quest.participant.id));
  const cohortChallengeCompletions = challengeCompletions.filter((completion: ChallengeCompletion) => reportQuestIds.has(completion.participantQuest.id));
  const cohortBingoCompletions = completions.filter((completion: BingoCompletion) => reportQuestIds.has(completion.participantQuest.id));
  const cohortBadgeAwards = badgeAwards.filter((award: BadgeAward) => reportQuestIds.has(award.participantQuest.id));
  const marked = new Set<number>([12, ...cardCells.map((square: BingoSquare | null, index: number) => square && participantBingoCompletions.some((completion: BingoCompletion) => completion.bingoSquare.id === square.id) ? index : -1).filter((index: number) => index >= 0)]);
  const completedChallenges = new Set<number>(orderedChallenges.filter((challenge: WeeklyChallenge) => participantChallengeCompletions.some((completion: ChallengeCompletion) => completion.weeklyChallenge.id === challenge.id)).map((challenge: WeeklyChallenge) => challenge.weekNumber));
  useEffect(() => {
    if (notesQuestId.current !== participantQuest?.id) {
      notesQuestId.current = participantQuest?.id;
      dirtyNoteWeeks.current.clear();
      setNotes({});
    }
    if (!participantQuest) return;
    const savedNotes = participantChallengeCompletions.reduce((acc: Record<number, string>, completion: ChallengeCompletion) => {
      const challenge = orderedChallenges.find((item: WeeklyChallenge) => item.id === completion.weeklyChallenge.id);
      if (challenge && completion.notes) acc[challenge.weekNumber] = completion.notes;
      return acc;
    }, {});
    setNotes((previous: Record<number, string>) => ({
      ...savedNotes,
      ...Object.fromEntries(Array.from(dirtyNoteWeeks.current, (week: number) => [week, previous[week] ?? ''])),
    }));
  }, [participantQuest?.id, challengeCompletions, orderedChallenges]);

  useEffect(() => {
    awardedBadgeIds.current = new Set(participantBadgeAwards.map((award: BadgeAward) => award.badge.id));
  }, [participantBadgeAwards]);

  const processBadgeAwards = async (activeQuest: ParticipantQuest, nextMarked: Set<number>, nextChallengeCount: number): Promise<void> => {
    if (!participant) return;
    const bingoCount = Math.max(0, nextMarked.size - 1);
    const overallProgress = Math.round(((bingoCount + nextChallengeCount) / 37) * 100);
    const completedPatterns = getCompletedPatterns(nextMarked);
    const newlyEarned = badges.filter((badge: TrustBadge) => {
      if (awardedBadgeIds.current.has(badge.id)) return false;
      const threshold = badge.threshold;
      if (badge.ruleTypeKey === 'BingoCount') return typeof threshold === 'number' && threshold > 0 && bingoCount >= threshold;
      if (badge.ruleTypeKey === 'ChallengeCount') return typeof threshold === 'number' && threshold > 0 && nextChallengeCount >= threshold;
      if (badge.ruleTypeKey === 'BingoPattern') return Boolean(badge.patternKey && completedPatterns.has(badge.patternKey));
      if (badge.ruleTypeKey === 'OverallProgress') return typeof threshold === 'number' && threshold > 0 && overallProgress >= threshold;
      return false;
    });
    for (const badge of newlyEarned) {
      awardedBadgeIds.current.add(badge.id);
      try {
        await createBadgeAward.mutateAsync({
          badgeAwardName: `${participant.participantName} — ${badge.name1}`,
          awardDate: format(new Date(), 'yyyy-MM-dd'),
          badge: { id: badge.id, name1: badge.name1 },
          participant: { id: participant.id, participantName: participant.participantName },
          participantQuest: { id: activeQuest.id, questName: activeQuest.questName },
        });
        toast.success(`Badge earned: ${badge.name1}`);
      } catch (error: unknown) {
        awardedBadgeIds.current.delete(badge.id);
        toast.error(error instanceof Error ? error.message : `Unable to award ${badge.name1}`);
      }
    }
  };
  const currentWeek = getProgramWeek(participantQuest?.startDate ?? startDate, participantQuest?.endDate ?? endDate);
  const currentChallenge = orderedChallenges.find((challenge: WeeklyChallenge) => challenge.weekNumber === currentWeek) ?? orderedChallenges[0];
  const bingoProgress = (marked.size - 1) / 24;
  const challengeProgress = completedChallenges.size / 13;
  const badgeProgress = participantBadgeAwards.length / Math.max(1, badges.length);
  const progress = Math.min(100, Math.round(bingoProgress * 45 + challengeProgress * 40 + badgeProgress * 15));
  const levelIndex = Math.min(levels.length - 1, Math.floor(progress / 17));
  const achievements = getLineAchievements(marked);
  const earnedBadgeIds = new Set(participantBadgeAwards.map((award: BadgeAward) => award.badge.id));
  const earnedBadges = badges.filter((badge: TrustBadge) => earnedBadgeIds.has(badge.id));
  const completedSquareIds = new Set(participantBingoCompletions.map((completion: BingoCompletion) => completion.bingoSquare.id));
  const trustComponents = (['Credibility', 'Reliability', 'Intimacy', 'Low Self-Orientation'] as const).map((component: BingoSquare['equationComponent']) => {
    const availableSquares = bingoCard.filter((square: BingoSquare | null): square is BingoSquare => square !== null && square.equationComponent === component && square.weight > 0);
    const availableWeight = availableSquares.reduce((total: number, square: BingoSquare) => total + square.weight, 0);
    const earnedWeight = availableSquares.filter((square: BingoSquare) => completedSquareIds.has(square.id)).reduce((total: number, square: BingoSquare) => total + square.weight, 0);
    const completionRatio = availableWeight > 0 ? Math.min(1, earnedWeight / availableWeight) : 0;
    return { component, score: 1 + 9 * Math.pow(completionRatio, 0.7), completionRatio, earnedWeight, availableWeight };
  });
  const trustScore = trustComponents.reduce((total: number, item: { score: number }) => total + item.score, 0) / trustComponents.length;
  const weeklyData = orderedChallenges.map((challenge: WeeklyChallenge) => {
    const completedParticipantIds = new Set(cohortChallengeCompletions.filter((completion: ChallengeCompletion) => completion.weeklyChallenge.id === challenge.id).map((completion: ChallengeCompletion) => completion.participant.id));
    return {
      week: `W${challenge.weekNumber}`,
      participation: Math.round((completedParticipantIds.size / Math.max(1, reportParticipantIds.size)) * 100),
    };
  });
  const leaderboardEntries = currentCohortQuests.map((quest: ParticipantQuest) => {
    const cohortParticipant = participants.find((item: Participant) => item.id === quest.participant.id);
    const mapCount = new Set(completions.filter((completion: BingoCompletion) => completion.participantQuest.id === quest.id).map((completion: BingoCompletion) => completion.bingoSquare.id)).size;
    const challengeCount = new Set(challengeCompletions.filter((completion: ChallengeCompletion) => completion.participantQuest.id === quest.id).map((completion: ChallengeCompletion) => completion.weeklyChallenge.id)).size;
    const awardCount = new Set(badgeAwards.filter((award: BadgeAward) => award.participantQuest.id === quest.id).map((award: BadgeAward) => award.badge.id)).size;
    return {
      id: quest.id,
      participantId: quest.participant.id,
      name: cohortParticipant?.participantName || quest.participant.participantName || 'Trust Quest participant',
      progress: Math.min(100, Math.round((mapCount / 24) * 45 + (challengeCount / 13) * 40 + (awardCount / Math.max(1, badges.length)) * 15)),
    };
  });
  const leaderboard = leaderboardEntries
    .sort((a: { name: string; progress: number }, b: { name: string; progress: number }) => b.progress - a.progress || a.name.localeCompare(b.name));
  const facilitatorRows = reportCohortQuests.map((quest: ParticipantQuest) => {
    const mapCount = new Set(cohortBingoCompletions.filter((completion: BingoCompletion) => completion.participantQuest.id === quest.id).map((completion: BingoCompletion) => completion.bingoSquare.id)).size;
    const challengeCount = new Set(cohortChallengeCompletions.filter((completion: ChallengeCompletion) => completion.participantQuest.id === quest.id).map((completion: ChallengeCompletion) => completion.weeklyChallenge.id)).size;
    const badgeCount = new Set(cohortBadgeAwards.filter((award: BadgeAward) => award.participantQuest.id === quest.id).map((award: BadgeAward) => award.badge.id)).size;
    return {
      id: quest.id,
      name: quest.participant.participantName || participants.find((item: Participant) => item.id === quest.participant.id)?.participantName || 'Trust Quest participant',
      mapCount,
      challengeCount,
      badgeCount,
      progress: Math.min(100, Math.round((mapCount / 24) * 45 + (challengeCount / 13) * 40 + (badgeCount / Math.max(1, badges.length)) * 15)),
    };
  }).sort((a: { name: string; progress: number }, b: { name: string; progress: number }) => b.progress - a.progress || a.name.localeCompare(b.name));
  const selectedCohort = cohortOptions.find((option: { key: string }) => option.key === effectiveCohortKey);
  const ensureParticipantQuest = async (): Promise<ParticipantQuest | undefined> => {
    if (participantQuest) return participantQuest;
    if (questCreationPromise.current) return questCreationPromise.current;
    if (!participant) {
      toast.info(createParticipant.isPending ? 'Your participant record is being created. Try again in a moment.' : 'Your participant record is not ready yet. Refresh the page or try again.');
      return undefined;
    }
    if (!hasRequiredParams) {
      toast.error('Email, startDate, and endDate are required before progress can be saved.');
      return undefined;
    }
    questCreationPromise.current = (async (): Promise<ParticipantQuest | undefined> => {
      try {
        return await createParticipantQuest.mutateAsync({
          questName: `${participant.participantName} — Trust Quest — ${startDate}`,
          participant: { id: participant.id, participantName: participant.participantName },
          seedInput,
          startDate,
          endDate,
          statusKey: 'Active',
        });
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : 'Unable to initialize this participant quest');
        return undefined;
      } finally {
        questCreationPromise.current = null;
      }
    })();
    return questCreationPromise.current;
  };


  const toggleSquare = async (index: number) => {
    if (index === 12) return;
    const square = cardCells[index];
    if (!square) return;
    const activityKey = `bingo:${square.id}`;
    if (pendingActivityKeys.current.has(activityKey)) return;
    pendingActivityKeys.current.add(activityKey);
    try {
      const activeQuest = await ensureParticipantQuest();
      if (!participant || !activeQuest) return;
      const existing = participantBingoCompletions.find((completion: BingoCompletion) => completion.bingoSquare.id === square.id);
      const nextMarked = new Set(marked);
      if (existing) {
        await deleteBingoCompletion.mutateAsync(existing.id);
        nextMarked.delete(index);
      } else {
        await createBingoCompletion.mutateAsync({ bingoCompletionName: `${participant.participantName} — ${square.title}`, bingoSquare: { id: square.id, title: square.title }, completionDate: format(new Date(), 'yyyy-MM-dd'), participant: { id: participant.id, participantName: participant.participantName }, participantQuest: { id: activeQuest.id, questName: activeQuest.questName } });
        nextMarked.add(index);
      }
      await processBadgeAwards(activeQuest, nextMarked, completedChallenges.size);
      toast.success('Map progress saved');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Unable to save map progress');
    } finally {
      pendingActivityKeys.current.delete(activityKey);
    }
  };

  const saveChallengeNotes = (week: number, value: string): Promise<void> => {
    const challenge = orderedChallenges.find((item: WeeklyChallenge) => item.weekNumber === week);
    const completion = participantChallengeCompletions.find((item: ChallengeCompletion) => item.weeklyChallenge.id === challenge?.id);
    if (!completion) return Promise.resolve();
    const previousSave = noteSavePromises.current.get(completion.id);
    if (!previousSave && value === (completion.notes ?? '')) return Promise.resolve();
    const save = (previousSave ?? Promise.resolve()).then(async () => {
      try {
        await updateChallengeNotes.mutateAsync({ id: completion.id, notes: value });
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : 'Unable to save challenge notes');
      }
    }).finally(() => {
      if (noteSavePromises.current.get(completion.id) === save) noteSavePromises.current.delete(completion.id);
    });
    noteSavePromises.current.set(completion.id, save);
    return save;
  };

  const toggleChallenge = async (week: number) => {
    const challenge = orderedChallenges.find((item: WeeklyChallenge) => item.weekNumber === week);
    if (!challenge) {
      toast.error('This challenge is unavailable.');
      return;
    }
    const activityKey = `challenge:${challenge.id}`;
    if (pendingActivityKeys.current.has(activityKey)) return;
    pendingActivityKeys.current.add(activityKey);
    try {
      const activeQuest = await ensureParticipantQuest();
      if (!participant || !activeQuest) return;
      const existing = participantChallengeCompletions.find((completion: ChallengeCompletion) => completion.weeklyChallenge.id === challenge.id);
      let nextChallengeCount = completedChallenges.size;
      if (existing) {
        await noteSavePromises.current.get(existing.id);
        await deleteChallengeCompletion.mutateAsync(existing.id);
        nextChallengeCount = Math.max(0, nextChallengeCount - 1);
      } else {
        await createChallengeCompletion.mutateAsync({ challengeCompletionName: `${participant.participantName} — Week ${week}`, completionDate: format(new Date(), 'yyyy-MM-dd'), notes: notes[week]?.trim() || undefined, participant: { id: participant.id, participantName: participant.participantName }, participantQuest: { id: activeQuest.id, questName: activeQuest.questName }, weeklyChallenge: { id: challenge.id, title: challenge.title } });
        nextChallengeCount += 1;
      }
      await processBadgeAwards(activeQuest, marked, nextChallengeCount);
      toast.success('Challenge progress saved');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Unable to save challenge progress');
    } finally {
      pendingActivityKeys.current.delete(activityKey);
    }
  };

  const addInvitee = (emailValue: string): void => {
    const normalizedEmail = emailValue.trim().toLowerCase();
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
    if (!isValidEmail) {
      toast.error('Enter a valid email address.');
      return;
    }
    setInviteeEmails((current: string[]) => current.includes(normalizedEmail) ? current : [...current, normalizedEmail]);
    setManualEmail('');
  };

  const selectQuestStartDate = (date: Date | undefined): void => {
    setQuestStartDate(date);
    if (date) setQuestEndDate(addWeeks(date, 12));
  };

  const createParticipantLinks = async (): Promise<void> => {
    if (!questStartDate || !questEndDate || inviteeEmails.length === 0) {
      toast.error('Select at least one participant and both quest dates.');
      return;
    }
    const durationDays = differenceInCalendarDays(questEndDate, questStartDate);
    if (durationDays < 84) {
      toast.error('The end date must be at least 12 weeks after the start.');
      return;
    }
    setIsCreatingQuest(true);
    const start = format(questStartDate, 'yyyy-MM-dd');
    const end = format(questEndDate, 'yyyy-MM-dd');
    const createdLinks: Array<{ email: string; url: string }> = [];
    let activeInviteeEmail = '';
    try {
      let invitationBaseUrl = new URL(window.location.href);
      if (!['localhost', '127.0.0.1', '[::1]'].includes(invitationBaseUrl.hostname)) {
        const context = await getContext();
        if (!context.app.appId || !context.app.environmentId) {
          throw new Error('The Power Apps launch context is missing the app or environment ID.');
        }
        invitationBaseUrl = new URL(`https://apps.powerapps.com/play/e/${encodeURIComponent(context.app.environmentId)}/a/${encodeURIComponent(context.app.appId)}`);
      }
      for (const inviteeEmail of inviteeEmails) {
        activeInviteeEmail = inviteeEmail;
        const existingParticipant = participants.find((item: Participant) => item.email.toLowerCase() === inviteeEmail);
        if (!existingParticipant) {
          const derivedName = inviteeEmail.split('@')[0].split(/[._-]/).filter(Boolean).map((part: string) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
          await createParticipant.mutateAsync({
            participantName: derivedName || inviteeEmail,
            email: inviteeEmail,
            startDate: start,
            endDate: end,
            seedInput: `${inviteeEmail}|${start}|${end}`,
          });
        }
        const url = new URL(invitationBaseUrl);
        url.search = '';
        url.hash = '';
        url.searchParams.set('email', inviteeEmail);
        url.searchParams.set('startDate', start);
        url.searchParams.set('endDate', end);
        createdLinks.push({ email: inviteeEmail, url: url.toString() });
      }
      setInvitationLinks(createdLinks);
      toast.success(`${createdLinks.length} participant link${createdLinks.length === 1 ? '' : 's'} created`);
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : 'The participant record was rejected by SharePoint.';
      toast.error(`Unable to create the link for ${activeInviteeEmail || 'this participant'}. ${detail}`);
    } finally {
      setIsCreatingQuest(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-white bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `linear-gradient(rgb(255 255 255 / 50%), rgb(255 255 255 / 50%)), url(${trustQuestBackground})` }}
    >
      <InMemoryDataBanner show={HAS_IN_MEMORY_TABLES} message="This app uses draft tables for testing. Data entered won't be saved. Contact the app owner to enable storage." className="border-accent bg-accent text-accent-foreground" />
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
          <div className="relative rounded-2xl border border-border bg-background/95 p-5 pb-8 text-foreground shadow-sm">
            <div>
              <div className="mb-3 flex items-center gap-3"><Mountain className="h-9 w-9 text-foreground" /><Badge>Trust Faster. Lead Better. Multiply Trust.</Badge></div>
              <h1 className="text-3xl font-semibold tracking-tight">Trust Quest</h1>
              <p className="mt-2 max-w-3xl text-muted-foreground">{launchParametersLoading ? <>Loading your Trust Quest journey…</> : hasRequiredParams ? currentWeek === 1 ? <>Welcome, {participantName}. Your 13-week Appalachian Trail journey is just beginning. Explore the tabs below and complete this week’s challenge to start making progress.</> : <>Welcome, {participantName}. You’re making progress. Explore the tabs below to review this week’s challenge and continue your journey.</> : <>The email, startDate, and endDate launch parameters are required to begin your Trust Quest journey.{launchParametersError ? ' The Power Apps context could not be loaded.' : ''}</>}</p>
            </div>
            {hasRequiredParams && <span className="absolute bottom-2 right-3 text-[10px] text-muted-foreground" aria-label={`Seed ${seed}`}>{seed}</span>}
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <Tabs defaultValue="home" className="space-y-6">
          <TabsList className={`grid h-auto w-full grid-cols-2 ${isFacilitator ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
            <TabsTrigger value="home">Home</TabsTrigger><TabsTrigger value="bingo">Map</TabsTrigger><TabsTrigger value="challenges">Challenges</TabsTrigger><TabsTrigger value="journey">Journey</TabsTrigger>{isFacilitator && <TabsTrigger value="dashboard">Facilitator</TabsTrigger>}
          </TabsList>
          <TabsContent value="home" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              {[{ label: 'Current level', value: levels[levelIndex], icon: Flag }, { label: 'Progress', value: `${progress}%`, icon: Route }, { label: 'Current week', value: `Week ${currentWeek}`, icon: Mountain }, { label: 'Earned badges', value: earnedBadges.length.toString(), icon: Award }].map(({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Flag }) => <Card key={label}><CardContent className="flex items-center gap-4 p-5"><div className="rounded-lg bg-primary p-3 text-primary-foreground"><Icon className="h-5 w-5" /></div><div><p className="text-sm text-muted-foreground">{label}</p><p className="text-xl font-semibold">{value}</p></div></CardContent></Card>)}
            </div>
            <Card><CardHeader><CardTitle>Current challenge</CardTitle><CardDescription>{currentChallenge?.title}</CardDescription></CardHeader><CardContent className="space-y-4"><p>{currentChallenge?.description}</p><Progress value={progress} /><div className="flex flex-wrap gap-2">{earnedBadges.map((badge: TrustBadge) => <Badge key={badge.id} variant="secondary"><ShieldCheck className="mr-1 h-3 w-3" />{badge.name1}</Badge>)}</div></CardContent></Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Trophy className="h-5 w-5" />Current quest leaderboard</CardTitle>
                <CardDescription>Participant progress across map activities, weekly challenges, and badges.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-hidden rounded-xl border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-20">Rank</TableHead>
                        <TableHead>Participant</TableHead>
                        <TableHead className="w-[45%]">Progress</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leaderboard.length > 0 ? leaderboard.map((entry: { id: string; name: string; progress: number }, index: number) => (
                        <TableRow key={entry.id}>
                          <TableCell className="font-semibold">#{index + 1}</TableCell>
                          <TableCell className="font-medium">{entry.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Progress value={entry.progress} aria-label={`${entry.name} progress: ${entry.progress}%`} className="h-2" />
                              <span className="w-12 text-right font-semibold tabular-nums">{entry.progress}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      )) : (
                        <TableRow>
                          <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">No participants have joined this quest yet.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="bingo" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Interactive 5x5 Map</CardTitle>
                <CardDescription>Use the question mark for details, then select the lower box to mark an activity complete. The center tile is free.</CardDescription>
              </CardHeader>
              <CardContent>
                {squaresPending || squaresError || dataSquares.length === 0 ? (
                  <div className="flex flex-wrap items-center gap-3 py-6">
                    <p role={squaresError ? 'alert' : 'status'} className="text-sm text-muted-foreground">
                      {squaresError ? 'Map activities could not be loaded from SharePoint.' : squaresPending ? 'Waiting for Map activities from SharePoint.' : 'No Map activities are available in the connected Bingo Squares list.'}
                      {squaresError && squaresLoadError instanceof Error && <span className="mt-2 block break-words">{squaresLoadError.message}</span>}
                    </p>
                    <Button type="button" variant="outline" disabled={squaresFetching} onClick={() => void refetchSquares()}>
                      <RefreshCw className="h-4 w-4" />Retry
                    </Button>
                  </div>
                ) : (
                <div className="grid grid-cols-5 gap-2">
                  {cardCells.map((square: BingoSquare | null, index: number) => square ? (
                    <div key={`${square.id}-${index}`} className="min-h-28 overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
                      <div className="flex min-h-14 items-center justify-between gap-2 border-b border-border p-2">
                        <span className="text-sm font-semibold">{square.title}</span>
                        <Dialog>
                          <DialogTrigger asChild>
                            <button type="button" data-bingo-help aria-label={`View details for ${square.title}`} className="cursor-help rounded-full bg-secondary p-2 text-secondary-foreground">
                              <CircleHelp className="h-5 w-5" />
                            </button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>{square.title}</DialogTitle>
                              <DialogDescription>{square.description.trim() || 'No additional activity details are available.'}</DialogDescription>
                            </DialogHeader>
                            <div className="flex gap-2"><Badge>{square.categoryKey}</Badge><Badge variant="outline">{square.difficultyKey}</Badge></div>
                          </DialogContent>
                        </Dialog>
                      </div>
                      <div
                        role={index === 12 ? undefined : 'button'}
                        tabIndex={index === 12 ? -1 : 0}
                        aria-pressed={index === 12 ? undefined : marked.has(index)}
                        aria-label={index === 12 ? 'Free map space' : `${marked.has(index) ? 'Mark incomplete' : 'Mark complete'}: ${square.title}`}
                        onClick={index === 12 ? undefined : () => void toggleSquare(index)}
                        onKeyDown={index === 12 ? undefined : (event: React.KeyboardEvent<HTMLDivElement>) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            void toggleSquare(index);
                          }
                        }}
                        className={`flex min-h-16 items-center justify-center p-2 text-left transition ${marked.has(index) ? 'bg-primary text-primary-foreground' : index === 12 ? 'bg-card text-card-foreground' : 'cursor-pointer bg-card text-card-foreground hover:bg-primary hover:text-primary-foreground'}`}
                      >
                        {marked.has(index) && <Check className="h-5 w-5" />}
                      </div>
                    </div>
                  ) : (
                    <div key={`blank-${index}`} aria-disabled="true" className="min-h-28 rounded-xl border border-dashed border-border bg-muted text-muted-foreground"><span className="sr-only">Map tile unavailable</span></div>
                  ))}
                </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">{achievements.map((item: string) => <Badge key={item}>{item}</Badge>)}</div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="challenges" className="space-y-4">{orderedChallenges.map((challenge: WeeklyChallenge) => <Card key={challenge.id}><CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto]"><div><Badge variant="outline">Week {challenge.weekNumber}</Badge><h3 className="mt-2 text-lg font-semibold">{challenge.title}</h3><p className="text-muted-foreground">{challenge.description}</p><Textarea className="mt-3" value={notes[challenge.weekNumber] ?? ''} onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => { dirtyNoteWeeks.current.add(challenge.weekNumber); setNotes((prev: Record<number, string>) => ({ ...prev, [challenge.weekNumber]: event.target.value })); }} onBlur={(event: React.FocusEvent<HTMLTextAreaElement>) => void saveChallengeNotes(challenge.weekNumber, event.currentTarget.value)} placeholder="Optional reflection notes" /></div><Button onClick={() => void toggleChallenge(challenge.weekNumber)} variant={completedChallenges.has(challenge.weekNumber) ? 'secondary' : 'default'}>{completedChallenges.has(challenge.weekNumber) ? 'Completed' : 'Mark complete'}</Button></CardContent></Card>)}</TabsContent>
          <TabsContent value="journey" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Mountain Journey</CardTitle>
                <CardDescription>Progress is based on map tiles, weekly challenges, and badges earned.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-6">
                  {levels.map((level: string, index: number) => (
                    <div key={level} className={`rounded-xl border p-4 ${index <= levelIndex ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-card-foreground'}`}>
                      <Mountain className="mb-3 h-6 w-6" />
                      <div className="font-semibold">{level}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Trust equation</CardTitle>
                <CardDescription>Your score grows from each square’s configured Weight and Equation Component. Low Self-Orientation rises as self-focused behavior decreases.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
                  <div className="flex min-h-44 flex-col items-center justify-center rounded-xl bg-primary p-6 text-center text-primary-foreground">
                    <ShieldCheck className="mb-3 h-10 w-10" />
                    <p className="text-4xl font-semibold tabular-nums">{trustScore.toFixed(1)}</p>
                    <p className="mt-1 font-medium">Trust score out of 10</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {trustComponents.map((item: { component: BingoSquare['equationComponent']; score: number; completionRatio: number; earnedWeight: number; availableWeight: number }) => (
                      <div key={item.component} className="rounded-xl border border-border bg-card p-4 text-card-foreground">
                        <div className="mb-2 flex items-center justify-between gap-3"><span className="font-semibold">{item.component}</span><span className="text-lg font-semibold tabular-nums">{item.score.toFixed(1)}</span></div>
                        <Progress value={item.completionRatio * 100} aria-label={`${item.component} score ${item.score.toFixed(1)} out of 10`} />
                        <p className="mt-2 text-sm text-muted-foreground">{item.earnedWeight} of {item.availableWeight} weighted points completed</p>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Each component uses 1 + 9 × weighted completion progress<sup>0.7</sup>. The overall score is the average of Credibility, Reliability, Intimacy, and Low Self-Orientation.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Earned badges</CardTitle>
                <CardDescription>Your trophy case records every badge earned during this journey.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
                  <div className="flex min-h-44 flex-col items-center justify-center rounded-xl bg-accent p-6 text-center text-accent-foreground">
                    <Trophy className="mb-3 h-12 w-12" />
                    <p className="text-3xl font-semibold">{earnedBadges.length}</p>
                    <p className="mt-1 font-medium">Badges earned</p>
                    <p className="mt-2 text-sm">Each trophy marks a trust-building milestone you completed.</p>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Badge</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Date earned</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {earnedBadges.length > 0 ? earnedBadges.map((badge: TrustBadge) => {
                          const award = participantBadgeAwards.find((item: BadgeAward) => item.badge.id === badge.id);
                          return (
                            <TableRow key={badge.id}>
                              <TableCell className="font-medium"><span className="flex items-center gap-2"><Trophy className="h-4 w-4" />{badge.name1}</span></TableCell>
                              <TableCell>{badge.description}</TableCell>
                              <TableCell>{award?.awardDate ? format(new Date(`${award.awardDate}T00:00:00`), 'MMM d, yyyy') : 'Earned'}</TableCell>
                            </TableRow>
                          );
                        }) : (
                          <TableRow>
                            <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">Complete Map tiles and Challenges to earn your first badge.</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          {isFacilitator && <TabsContent value="dashboard" className="space-y-6">
            <Card>
              <CardHeader className="gap-4 md:flex-row md:items-end md:justify-between">
                <div><CardTitle>Facilitator reporting</CardTitle><CardDescription>Select a quest cohort to review participant progress and engagement.</CardDescription></div>
                <Select value={effectiveCohortKey || undefined} onValueChange={(value: string) => setSelectedCohortKey(value)}>
                  <SelectTrigger className="w-full md:w-72"><SelectValue placeholder="Select a quest cohort" /></SelectTrigger>
                  <SelectContent>{cohortOptions.filter((option: { key: string }) => Boolean(option.key)).map((option: { key: string; startDate: string; endDate: string }) => <SelectItem key={option.key} value={option.key}>{option.startDate} — {option.endDate}</SelectItem>)}</SelectContent>
                </Select>
              </CardHeader>
            </Card>
            {selectedCohort ? <>
              <div className="grid gap-4 md:grid-cols-4">
                {[{ label: 'Participants', value: reportParticipantIds.size }, { label: 'Challenge completion', value: `${Math.round((cohortChallengeCompletions.length / Math.max(1, reportParticipantIds.size * 13)) * 100)}%` }, { label: 'Badge awards', value: cohortBadgeAwards.length }, { label: 'Map completions', value: cohortBingoCompletions.length }].map((stat: { label: string; value: number | string }) => <Card key={stat.label}><CardContent className="p-5"><p className="text-sm text-muted-foreground">{stat.label}</p><p className="text-2xl font-semibold">{stat.value}</p></CardContent></Card>)}
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <Card><CardHeader><CardTitle>Weekly participation</CardTitle><CardDescription>Percent of cohort participants completing each challenge.</CardDescription></CardHeader><CardContent><ChartContainer config={chartConfig} className="h-72"><AreaChart data={weeklyData}><CartesianGrid vertical={false} /><XAxis dataKey="week" /><YAxis domain={[0, 100]} /><ChartTooltip content={<ChartTooltipContent />} /><Area dataKey="participation" fill="var(--chart-2)" stroke="var(--chart-2)" /></AreaChart></ChartContainer></CardContent></Card>
                <Card><CardHeader><CardTitle>Badge counts</CardTitle><CardDescription>Awards earned within the selected cohort.</CardDescription></CardHeader><CardContent><ChartContainer config={chartConfig} className="h-72"><BarChart data={badges.map((badge: TrustBadge) => ({ name: badge.name1.split(' ')[0], badges: cohortBadgeAwards.filter((award: BadgeAward) => award.badge.id === badge.id).length }))}><CartesianGrid vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><ChartTooltip content={<ChartTooltipContent />} /><Bar dataKey="badges" fill="var(--chart-3)" radius={4} /></BarChart></ChartContainer></CardContent></Card>
              </div>
              <Card><CardHeader><CardTitle>Participant progress</CardTitle><CardDescription>Reporting-only detail for map, challenge, badge, and overall completion.</CardDescription></CardHeader><CardContent><div className="overflow-hidden rounded-xl border border-border"><Table><TableHeader><TableRow><TableHead>Participant</TableHead><TableHead>Map</TableHead><TableHead>Challenges</TableHead><TableHead>Badges</TableHead><TableHead className="w-[30%]">Overall progress</TableHead></TableRow></TableHeader><TableBody>{facilitatorRows.length > 0 ? facilitatorRows.map((row: { id: string; name: string; mapCount: number; challengeCount: number; badgeCount: number; progress: number }) => <TableRow key={row.id}><TableCell className="font-medium">{row.name}</TableCell><TableCell>{row.mapCount}/24</TableCell><TableCell>{row.challengeCount}/13</TableCell><TableCell>{row.badgeCount}</TableCell><TableCell><div className="flex items-center gap-3"><Progress value={row.progress} aria-label={`${row.name} progress: ${row.progress}%`} /><span className="w-12 text-right font-semibold tabular-nums">{row.progress}%</span></div></TableCell></TableRow>) : <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No participants are assigned to this cohort.</TableCell></TableRow>}</TableBody></Table></div></CardContent></Card>
            </> : <Card><CardContent className="py-12 text-center text-muted-foreground">No quest cohorts are available yet.</CardContent></Card>}
            <Card className="border-primary">
              <CardHeader><CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5" />New Quest</CardTitle><CardDescription>Select existing participants or add email addresses for 13 weekly dates spanning at least 12 weeks.</CardDescription></CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="space-y-3"><label className="text-sm font-medium">Existing participants</label><Select onValueChange={(value: string) => addInvitee(value)}><SelectTrigger><SelectValue placeholder="Choose a participant" /></SelectTrigger><SelectContent>{participants.filter((item: Participant) => Boolean(item.email) && !inviteeEmails.includes(item.email.toLowerCase())).map((item: Participant) => <SelectItem key={item.id} value={item.email}>{item.participantName} — {item.email}</SelectItem>)}</SelectContent></Select><div className="flex gap-2"><Input value={manualEmail} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setManualEmail(event.target.value)} onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); addInvitee(manualEmail); } }} placeholder="name@example.com" aria-label="Participant email" /><Button type="button" variant="outline" onClick={() => addInvitee(manualEmail)}>Add</Button></div><div className="flex flex-wrap gap-2">{inviteeEmails.map((inviteeEmail: string) => <Badge key={inviteeEmail} variant="secondary" className="gap-1">{inviteeEmail}<button type="button" aria-label={`Remove ${inviteeEmail}`} onClick={() => setInviteeEmails((current: string[]) => current.filter((emailItem: string) => emailItem !== inviteeEmail))}><X className="h-3 w-3" /></button></Badge>)}</div></div>
                  <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><label className="text-sm font-medium">Start date</label><Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start"><CalendarIcon className="mr-2 h-4 w-4" />{questStartDate ? format(questStartDate, 'PPP') : 'Pick a date'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={questStartDate} onSelect={selectQuestStartDate} initialFocus /></PopoverContent></Popover></div><div className="space-y-2"><label className="text-sm font-medium">End date</label><Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start"><CalendarIcon className="mr-2 h-4 w-4" />{questEndDate ? format(questEndDate, 'PPP') : 'Pick a date'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={questEndDate} onSelect={setQuestEndDate} disabled={questStartDate ? { before: addWeeks(questStartDate, 12) } : undefined} initialFocus /></PopoverContent></Popover>{questStartDate && questEndDate && <p className="text-sm text-muted-foreground">{differenceInCalendarDays(questEndDate, questStartDate) >= 84 ? `${differenceInCalendarDays(questEndDate, questStartDate)} days — valid` : 'Choose an end date at least 12 weeks after the start.'}</p>}</div></div>
                </div>
                <Button onClick={() => void createParticipantLinks()} disabled={isCreatingQuest || inviteeEmails.length === 0 || !questStartDate || !questEndDate || differenceInCalendarDays(questEndDate, questStartDate) < 84}>{isCreatingQuest ? 'Creating…' : 'Create participant links'}</Button>
                {invitationLinks.length > 0 && <div className="space-y-3 rounded-xl border border-border bg-muted p-4 text-muted-foreground"><h3 className="font-semibold text-foreground">Invitation links</h3>{invitationLinks.map((link: { email: string; url: string }) => <div key={link.email} className="rounded-lg bg-background p-3 text-foreground"><div className="mb-2 flex items-center justify-between gap-2"><span className="font-medium">{link.email}</span><Button size="icon-sm" variant="ghost" aria-label={`Copy link for ${link.email}`} onClick={() => { void navigator.clipboard.writeText(link.url); toast.success('Invitation link copied'); }}><Copy className="h-4 w-4" /></Button></div><p className="break-all text-sm">{link.url}</p></div>)}</div>}
              </CardContent>
            </Card>
          </TabsContent>}
        </Tabs>
      </main>
    </div>
  );
}
