import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { addWeeks, differenceInCalendarDays, format } from 'date-fns';
import { getContext } from '@microsoft/power-apps/app';
import { Award, CalendarIcon, Check, CircleHelp, Copy, Flag, Mountain, RefreshCw, Route, ShieldCheck, Trophy, UserPlus, X } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';

import trustQuestBackground from '@/assets/TrustQuest-bkgrd-4039-9cc5-8911-734fa15360d0-cee731ee.png';
import credibilityTile from '@/assets/credibility_tile.png';
import intimacyTile from '@/assets/intimacy_tile.png';
import reliabilityTile from '@/assets/reliability_tile.png';
import selfOrientationTile from '@/assets/self-orientation_tile.png';
import freeTile from '@/assets/free_tile.png';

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
  useChangeCohortEndDate,
  type BadgeAward,
  type BingoCompletion,
  type BingoSquare,
  type ChallengeCompletion,
  type Participant,
  type ParticipantQuest,
  type TrustBadge,
  type WeeklyChallenge,
} from '@/lib/sharepoint-adapter';

const emptyWeeklyChallenges: WeeklyChallenge[] = [];
const emptyBadges: TrustBadge[] = [];
const emptyBingoCompletions: BingoCompletion[] = [];
const emptyChallengeCompletions: ChallengeCompletion[] = [];
const emptyBadgeAwards: BadgeAward[] = [];

const levels = ['Trailhead', 'Base Camp', 'Ridge Walker', 'Pathfinder', 'Trail Guide', 'Summit Leader'];

const tileBackgrounds: Record<string, string> = {
  credibility: credibilityTile,
  reliability: reliabilityTile,
  accountability: reliabilityTile,
  intimacy: intimacyTile,
  empathy: intimacyTile,
  collaboration: intimacyTile,
  selforientation: selfOrientationTile,
  lowselforientation: selfOrientationTile,
};

function getTileBackground(square: BingoSquare): string {
  const category = square.categoryKey.replace(/[-\s]/g, '').toLowerCase();
  const component = square.equationComponent.replace(/[-\s]/g, '').toLowerCase();
  return tileBackgrounds[category] ?? tileBackgrounds[component];
}




function dateKey(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const isoDate = trimmed.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (isoDate) return isoDate;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? trimmed : format(parsed, 'yyyy-MM-dd');
}

function getQuestEditMessage(endDate: string, today = format(new Date(), 'yyyy-MM-dd')): string {
  const end = dateKey(endDate);
  const parsed = new Date(`${end}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== end) {
    return 'This quest has an invalid end date. Contact your facilitator before saving progress.';
  }
  return today > end ? `This quest ended on ${end}. Your progress is read-only.` : '';
}

function assertQuestEditable(endDate: string): void {
  const message = getQuestEditMessage(endDate);
  if (message) throw new Error(message);
}

function seedFromInput(input: string): number {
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

async function getQuestLink(startDate: string, endDate?: string): Promise<string> {
  let url = new URL(window.location.href);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    const context = await getContext();
    if (!context.app.appId || !context.app.environmentId) {
      throw new Error('The Power Apps launch context is missing the app or environment ID.');
    }
    url = new URL(`https://apps.powerapps.com/play/e/${encodeURIComponent(context.app.environmentId)}/a/${encodeURIComponent(context.app.appId)}`);
  }
  url.search = '';
  url.hash = '';
  url.searchParams.set('startDate', startDate);
  if (endDate) url.searchParams.set('endDate', endDate);
  return url.toString();
}

export default function HomePage() {
  const { data: dataSquares = [], isPending: squaresPending, isError: squaresError, error: squaresLoadError, isFetching: squaresFetching, refetch: refetchSquares } = useBingoSquareList();
  const { data: currentUser, isLoading: userLoading, isError: userError } = useUser();
  const { data: participantQuests = [], isLoading: participantQuestsLoading, isError: participantQuestsError, refetch: refetchParticipantQuests } = useParticipantQuestList();
  const [searchParams] = useSearchParams();
  const { data: launchParameters = {}, isLoading: launchParametersLoading, isError: launchParametersError } = useLaunchParameters();
  const emailParam = launchParameters.email || searchParams.get('email')?.trim() || '';
  const startDateParam = launchParameters.startdate || searchParams.get('startDate')?.trim() || '';
  const endDateParam = launchParameters.enddate || searchParams.get('endDate')?.trim() || '';
  const missingParams = [
    !startDateParam ? 'startDate' : '',
  ].filter((name: string) => name.length > 0);
  const { data: participants = [], isLoading: participantsLoading, isError: participantsError, refetch: refetchParticipants } = useParticipantList();
  const { data: challenges = emptyWeeklyChallenges } = useWeeklyChallengeList();
  const createBadgeAward = useCreateBadgeAward();
  const awardedBadgeIds = useRef(new Set<string>());
  const awardedBadgeQuestId = useRef('');
  const { data: completions = emptyBingoCompletions, isPending: bingoCompletionsPending, isError: bingoCompletionsError } = useBingoCompletionList();
  const { data: challengeCompletions = emptyChallengeCompletions, isPending: challengeCompletionsPending, isError: challengeCompletionsError, error: challengeCompletionsLoadError } = useChallengeCompletionList();
  const { data: badges = emptyBadges, isPending: badgesPending, isError: badgesError, error: badgesLoadError } = useBadgeList();
  const { data: badgeAwards = emptyBadgeAwards, isPending: badgeAwardsPending, isError: badgeAwardsError, error: badgeAwardsLoadError } = useBadgeAwardList();
  const createParticipant = useCreateParticipant();
  const createParticipantQuest = useCreateParticipantQuest();
  const createBingoCompletion = useCreateBingoCompletion();
  const deleteBingoCompletion = useDeleteBingoCompletion();
  const createChallengeCompletion = useCreateChallengeCompletion();
  const deleteChallengeCompletion = useDeleteChallengeCompletion();
  const updateChallengeNotes = useUpdateChallengeNotes();
  const changeCohortEndDate = useChangeCohortEndDate();
  const [editingCohort, setEditingCohort] = useState<{ key: string; startDate: string; endDate: string }>();
  const [reportEndDate, setReportEndDate] = useState<Date>();
  const [endDateSaveError, setEndDateSaveError] = useState('');
  const failedEndDateChange = useRef<{ cohort: { key: string; startDate: string; endDate: string }; endDate: Date; message: string } | undefined>(undefined);
  const noteSavePromises = useRef(new Map<string, Promise<void>>());
  const dirtyNoteWeeks = useRef(new Set<number>());
  const notesQuestId = useRef<string | undefined>(undefined);
  const pendingActivityKeys = useRef(new Set<string>());
  const [selectedCohortKey, setSelectedCohortKey] = useState('');
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [inviteeEmails, setInviteeEmails] = useState<string[]>([]);
  const [manualEmail, setManualEmail] = useState('');
  const [questStartDate, setQuestStartDate] = useState<Date>();
  const [questEndDate, setQuestEndDate] = useState<Date>();
  const [invitationLink, setInvitationLink] = useState('');
  const [isCreatingQuest, setIsCreatingQuest] = useState(false);
  const [isCopyingQuestLink, setIsCopyingQuestLink] = useState(false);
  const [today, setToday] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    const refreshToday = () => setToday(format(new Date(), 'yyyy-MM-dd'));
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timer = window.setTimeout(refreshToday, midnight.getTime() - Date.now() + 50);
    window.addEventListener('focus', refreshToday);
    document.addEventListener('visibilitychange', refreshToday);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refreshToday);
      document.removeEventListener('visibilitychange', refreshToday);
    };
  }, [today]);

  const loginEmail = currentUser?.userPrincipalName?.trim().toLowerCase() ?? '';
  const currentUserParticipant = participants.find((item: Participant) => item.email.trim().toLowerCase() === loginEmail);
  const isFacilitator = currentUserParticipant?.roleKey === 'Facilitator';
  const email = (emailParam || loginEmail).toLowerCase();
  const participant = participants.find((item: Participant) => item.email.trim().toLowerCase() === email);
  const startDate = dateKey(startDateParam);
  const hasRequiredParams = missingParams.length === 0 && Boolean(email);
  const matchingQuests = participantQuests.filter((quest: ParticipantQuest) => quest.participant.id === participant?.id && dateKey(quest.startDate) === startDate);
  const legacyEndDate = dateKey(endDateParam);
  const legacySeedInput = `${email}|${startDate}|${legacyEndDate}`;
  const participantQuest = (legacyEndDate
    ? matchingQuests.find((quest: ParticipantQuest) => quest.seedInput.toLowerCase() === legacySeedInput)
      ?? matchingQuests.find((quest: ParticipantQuest) => dateKey(quest.endDate) === legacyEndDate)
    : undefined)
    ?? (matchingQuests.length === 1 ? matchingQuests[0] : undefined);
  const endDate = participantQuest?.endDate ?? '';
  const seed = hasRequiredParams && participantQuest ? seedFromInput(participantQuest.seedInput.toLowerCase() || `${email}|${startDate}|${dateKey(endDate)}`) : 0;
  const emailDisplayName = email.split('@')[0]?.split(/[._-]/).filter(Boolean).map((part: string) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
  const participantName = participant?.participantName ?? emailDisplayName ?? 'Trust Quest participant';

  const onboardingLoading = launchParametersLoading || (!emailParam && userLoading) || participantsLoading || participantQuestsLoading;
  const onboardingError = participantsError || participantQuestsError || (!emailParam && userError);
  const activeEndDate = participantQuest?.endDate ?? endDate;
  const questEditMessage = getQuestEditMessage(activeEndDate, today);
  const canParticipate = !onboardingLoading && !onboardingError && hasRequiredParams && Boolean(participant && participantQuest) && !questEditMessage;
  const onboardingMessage = onboardingLoading
    ? 'Loading your Trust Quest journey…'
    : onboardingError
      ? 'Your login or quest enrollment could not be loaded. Refresh the page to try again.'
      : missingParams.length > 0
        ? `The startDate launch parameter is required to begin your Trust Quest journey.${launchParametersError ? ' The Power Apps context could not be loaded.' : ''}`
        : !email
          ? 'Your signed-in email could not be determined. Open this quest through Power Apps.'
          : !participant || !participantQuest
            ? matchingQuests.length > 1
              ? 'Multiple quest enrollments have this start date. Contact your facilitator for the correct quest link.'
              : 'You are not enrolled in this quest. Contact your facilitator to add you before saving progress.'
            : questEditMessage;

  useEffect(() => {
    if (!launchParametersLoading && missingParams.length > 0) {
      toast.error(`Required query parameters missing: ${missingParams.join(', ')}`);
    }
  }, [launchParametersLoading, startDateParam]);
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
  const cardCells = useMemo<Array<BingoSquare | null>>(
    () => [...bingoCard.slice(0, 12), { id: 'free', title: 'Free', description: 'Your first trust deposit starts here.', categoryKey: 'Credibility', difficultyKey: 'Easy', weight: 0, equationComponent: 'Credibility' }, ...bingoCard.slice(12, 24)],
    [bingoCard],
  );
  const orderedChallenges = useMemo(() => [...challenges].sort((a: WeeklyChallenge, b: WeeklyChallenge) => a.weekNumber - b.weekNumber), [challenges]);
  const participantBingoCompletions = useMemo(() => completions.filter((completion: BingoCompletion) => completion.participantQuest.id === participantQuest?.id), [completions, participantQuest?.id]);
  const participantChallengeCompletions = useMemo(() => challengeCompletions.filter((completion: ChallengeCompletion) => completion.participantQuest.id === participantQuest?.id), [challengeCompletions, participantQuest?.id]);
  const participantBadgeAwards = useMemo(() => badgeAwards.filter((award: BadgeAward) => award.participantQuest.id === participantQuest?.id), [badgeAwards, participantQuest?.id]);
  const launchCohortKey = startDate && activeEndDate ? `${startDate}|${dateKey(activeEndDate)}` : '';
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
  const currentCohortQuests = participantQuests.filter((quest: ParticipantQuest) => dateKey(quest.startDate) === startDate && dateKey(quest.endDate) === dateKey(activeEndDate));
  const reportCohortQuests = participantQuests.filter((quest: ParticipantQuest) => `${dateKey(quest.startDate)}|${dateKey(quest.endDate)}` === effectiveCohortKey);
  const reportQuestIds = new Set(reportCohortQuests.map((quest: ParticipantQuest) => quest.id));
  const reportParticipantIds = new Set(reportCohortQuests.map((quest: ParticipantQuest) => quest.participant.id));
  const cohortChallengeCompletions = challengeCompletions.filter((completion: ChallengeCompletion) => reportQuestIds.has(completion.participantQuest.id));
  const cohortBingoCompletions = completions.filter((completion: BingoCompletion) => reportQuestIds.has(completion.participantQuest.id));
  const cohortBadgeAwards = badgeAwards.filter((award: BadgeAward) => reportQuestIds.has(award.participantQuest.id));
  const marked = useMemo(() => new Set<number>([12, ...cardCells.map((square: BingoSquare | null, index: number) => square && participantBingoCompletions.some((completion: BingoCompletion) => completion.bingoSquare.id === square.id) ? index : -1).filter((index: number) => index >= 0)]), [cardCells, participantBingoCompletions]);
  const completedChallenges = useMemo(() => new Set<number>(orderedChallenges.filter((challenge: WeeklyChallenge) => participantChallengeCompletions.some((completion: ChallengeCompletion) => completion.weeklyChallenge.id === challenge.id)).map((challenge: WeeklyChallenge) => challenge.weekNumber)), [orderedChallenges, participantChallengeCompletions]);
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
    if (awardedBadgeQuestId.current !== participantQuest?.id) {
      awardedBadgeQuestId.current = participantQuest?.id ?? '';
      awardedBadgeIds.current = new Set();
    }
    for (const award of participantBadgeAwards) awardedBadgeIds.current.add(award.badge.id);
  }, [participantBadgeAwards, participantQuest?.id]);

  const processBadgeAwards = useCallback(async (activeQuest: ParticipantQuest, nextMarked: Set<number>, nextChallengeCount: number): Promise<void> => {
    if (getQuestEditMessage(activeQuest.endDate) || !participant || squaresPending || bingoCompletionsPending || challengeCompletionsPending || badgesPending || badgeAwardsPending
      || bingoCompletionsError || challengeCompletionsError || badgesError || badgeAwardsError) return;
    if (awardedBadgeQuestId.current !== activeQuest.id) {
      awardedBadgeQuestId.current = activeQuest.id;
      awardedBadgeIds.current = new Set();
    }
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
      if (getQuestEditMessage(activeQuest.endDate)) break;
      if (awardedBadgeIds.current.has(badge.id)) continue;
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
  }, [badges, badgeAwardsPending, badgeAwardsError, bingoCompletionsError, bingoCompletionsPending, challengeCompletionsError, challengeCompletionsPending, createBadgeAward.mutateAsync, participant, squaresPending, badgesPending, badgesError]);

  useEffect(() => {
    if (!canParticipate || !participant || !participantQuest) return;
    const challengeCount = new Set(participantChallengeCompletions.map((completion: ChallengeCompletion) => completion.weeklyChallenge.id)).size;
    void processBadgeAwards(participantQuest, marked, challengeCount);
  }, [canParticipate, participant, participantChallengeCompletions, participantQuest, processBadgeAwards, marked]);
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
  const challengeCountBadgeRules = badges.filter((badge: TrustBadge) => badge.ruleTypeKey === 'ChallengeCount');
  const completedChallengeCount = new Set(participantChallengeCompletions.map((completion: ChallengeCompletion) => completion.weeklyChallenge.id)).size;
  const completedSquareIds = new Set(participantBingoCompletions.map((completion: BingoCompletion) => completion.bingoSquare.id));
  const trustComponents = (['Credibility', 'Reliability', 'Intimacy', 'Low Self-Orientation'] as const).map((component: BingoSquare['equationComponent']) => {
    const availableSquares = bingoCard.filter((square: BingoSquare | null): square is BingoSquare => square !== null && square.equationComponent === component && square.weight > 0);
    const availableWeight = availableSquares.reduce((total: number, square: BingoSquare) => total + square.weight, 0);
    const earnedWeight = availableSquares.filter((square: BingoSquare) => completedSquareIds.has(square.id)).reduce((total: number, square: BingoSquare) => total + square.weight, 0);
    const completionRatio = availableWeight > 0 ? Math.min(1, earnedWeight / availableWeight) : 0;
    const weightedProgress = Math.pow(completionRatio, 0.7);
    const score = component === 'Low Self-Orientation' ? 10 - 9 * weightedProgress : 1 + 9 * weightedProgress;
    return { component, score, completionRatio, earnedWeight, availableWeight };
  });
  const selfOrientationScore = trustComponents.find((item) => item.component === 'Low Self-Orientation')!.score;
  const mapTrustQuotient = trustComponents
    .filter((item) => item.component !== 'Low Self-Orientation')
    .reduce((total: number, item: { score: number }) => total + item.score, 0) / selfOrientationScore;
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
  const copySelectedQuestLink = async (): Promise<void> => {
    if (!isFacilitator || !selectedCohort || isCopyingQuestLink) return;
    setIsCopyingQuestLink(true);
    try {
      const needsEndDate = cohortOptions.some((option) => option.startDate === selectedCohort.startDate && option.key !== selectedCohort.key);
      const link = await getQuestLink(selectedCohort.startDate, needsEndDate ? selectedCohort.endDate : undefined);
      await navigator.clipboard.writeText(link);
      toast.success('Quest link copied');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? `Unable to copy quest link. ${error.message}` : 'Unable to copy quest link. Try again.');
    } finally {
      setIsCopyingQuestLink(false);
    }
  };
  const minimumReportEndDate = editingCohort ? addWeeks(new Date(`${editingCohort.startDate}T00:00:00`), 12) : undefined;
  const isRetryingEndDateChange = failedEndDateChange.current?.cohort.key === editingCohort?.key;
  const isReportEndDateInvalid = (date: Date): boolean => !minimumReportEndDate || Number.isNaN(date.getTime())
    || date < minimumReportEndDate
    || (!isRetryingEndDateChange && cohortOptions.some((option) => option.key !== editingCohort?.key && option.startDate === editingCohort?.startDate && option.endDate === format(date, 'yyyy-MM-dd')));
  const saveCohortEndDate = async (): Promise<void> => {
    if (!isFacilitator || changeCohortEndDate.isPending) return;
    if (!editingCohort || !reportEndDate || isReportEndDateInvalid(reportEndDate)) {
      toast.error('Choose an end date at least 12 weeks after the start that is not already used by another cohort.');
      return;
    }
    setEndDateSaveError('');
    const newEndDate = format(reportEndDate, 'yyyy-MM-dd');
    try {
      const count = await changeCohortEndDate.mutateAsync({ ...editingCohort, newEndDate });
      failedEndDateChange.current = undefined;
      setSelectedCohortKey(`${editingCohort.startDate}|${newEndDate}`);
      setEditingCohort(undefined);
      toast.success(`End date updated for all ${count} enrollment${count === 1 ? '' : 's'}. Maps are unchanged.`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to change the cohort end date.';
      if (message.includes('Some dates may have changed.')) failedEndDateChange.current = { cohort: editingCohort, endDate: reportEndDate, message };
      setEndDateSaveError(message);
      toast.error(message);
    }
  };
  const ensureParticipantQuest = async (): Promise<ParticipantQuest | undefined> => {
    assertQuestEditable(activeEndDate);
    if (canParticipate) return participantQuest;
    toast.error(onboardingMessage || 'Contact your facilitator to enroll in this quest before saving progress.');
    return undefined;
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
      assertQuestEditable(activeQuest.endDate);
      const existing = participantBingoCompletions.find((completion: BingoCompletion) => completion.bingoSquare.id === square.id);
      const nextMarked = new Set(marked);
      if (existing) {
        await deleteBingoCompletion.mutateAsync(existing.id);
        nextMarked.delete(index);
      } else {
        await createBingoCompletion.mutateAsync({ bingoCompletionName: `${participant.participantName} — ${square.title}`, bingoSquare: { id: square.id, title: square.title }, completionDate: format(new Date(), 'yyyy-MM-dd'), participant: { id: participant.id, participantName: participant.participantName }, participantQuest: { id: activeQuest.id, questName: activeQuest.questName } });
        nextMarked.add(index);
      }
      const challengeCount = new Set(participantChallengeCompletions.map((completion: ChallengeCompletion) => completion.weeklyChallenge.id)).size;
      await processBadgeAwards(activeQuest, nextMarked, challengeCount);
      toast.success('Map progress saved');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Unable to save map progress');
    } finally {
      pendingActivityKeys.current.delete(activityKey);
    }
  };

  const saveChallengeNotes = (week: number, value: string): Promise<void> => {
    const message = getQuestEditMessage(activeEndDate);
    if (message) {
      toast.error(message);
      return Promise.resolve();
    }
    if (!canParticipate) return Promise.resolve();
    const challenge = orderedChallenges.find((item: WeeklyChallenge) => item.weekNumber === week);
    const completion = participantChallengeCompletions.find((item: ChallengeCompletion) => item.weeklyChallenge.id === challenge?.id);
    if (!completion) return Promise.resolve();
    const previousSave = noteSavePromises.current.get(completion.id);
    if (!previousSave && value === (completion.notes ?? '')) return Promise.resolve();
    const save = (previousSave ?? Promise.resolve()).then(async () => {
      try {
        assertQuestEditable(activeEndDate);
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
      assertQuestEditable(activeQuest.endDate);
      const existing = participantChallengeCompletions.find((completion: ChallengeCompletion) => completion.weeklyChallenge.id === challenge.id);
      const completedChallengeIds = new Set(participantChallengeCompletions.map((completion: ChallengeCompletion) => completion.weeklyChallenge.id));
      if (existing) {
        await noteSavePromises.current.get(existing.id);
        assertQuestEditable(activeQuest.endDate);
        await deleteChallengeCompletion.mutateAsync(existing.id);
        completedChallengeIds.delete(challenge.id);
      } else {
        await createChallengeCompletion.mutateAsync({ challengeCompletionName: `${participant.participantName} — Week ${week}`, completionDate: format(new Date(), 'yyyy-MM-dd'), notes: notes[week]?.trim() || undefined, participant: { id: participant.id, participantName: participant.participantName }, participantQuest: { id: activeQuest.id, questName: activeQuest.questName }, weeklyChallenge: { id: challenge.id, title: challenge.title } });
        completedChallengeIds.add(challenge.id);
      }
      await processBadgeAwards(activeQuest, marked, completedChallengeIds.size);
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
    if (!isFacilitator || isCreatingQuest) return;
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
    setInvitationLink('');
    let activeInviteeEmail = '';
    try {
      const [participantResult, questResult] = await Promise.all([refetchParticipants(), refetchParticipantQuests()]);
      if (participantResult.isError || questResult.isError || !participantResult.data || !questResult.data) {
        throw new Error('Existing participants and quest enrollments could not be loaded. Try again.');
      }
      const invitationUrl = await getQuestLink(start);
      for (const inviteeEmail of inviteeEmails) {
        activeInviteeEmail = inviteeEmail;
        let invitee = participantResult.data.find((item: Participant) => item.email.trim().toLowerCase() === inviteeEmail);
        const inviteeSeedInput = `${inviteeEmail}|${start}|${end}`;
        if (!invitee) {
          const derivedName = inviteeEmail.split('@')[0].split(/[._-]/).filter(Boolean).map((part: string) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
          invitee = await createParticipant.mutateAsync({
            participantName: derivedName || inviteeEmail,
            email: inviteeEmail,
            startDate: start,
            endDate: end,
            seedInput: inviteeSeedInput,
          });
        }
        const existingQuest = questResult.data.find((quest: ParticipantQuest) => quest.participant.id === invitee.id
          && (quest.seedInput.toLowerCase() === inviteeSeedInput || (dateKey(quest.startDate) === start && dateKey(quest.endDate) === end)));
        if (!existingQuest) {
          await createParticipantQuest.mutateAsync({
            questName: `${invitee.participantName} — Trust Quest — ${start}`,
            participant: { id: invitee.id, participantName: invitee.participantName },
            startDate: start,
            endDate: end,
            seedInput: inviteeSeedInput,
            statusKey: 'Active',
          });
        }
      }
      setInvitationLink(invitationUrl);
      toast.success(`${inviteeEmails.length} participant${inviteeEmails.length === 1 ? '' : 's'} enrolled. Shared quest link ready.`);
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
              <p className="mt-2 max-w-3xl text-muted-foreground">{onboardingMessage || (currentWeek === 1 ? <>Welcome, {participantName}. Your 13-week Appalachian Trail journey is just beginning. Explore the tabs below and complete this week’s challenge to start making progress.</> : <>Welcome, {participantName}. You’re making progress. Explore the tabs below to review this week’s challenge and continue your journey.</>)}</p>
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
                <CardDescription>Use the question mark at the top for details, then select the lower area to mark an activity complete. Completed tiles show a centered check on a solid green lower area. The center tile is free.</CardDescription>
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
                    <div key={`${square.id}-${index}`} className="flex min-h-28 flex-col overflow-hidden rounded-xl border border-border bg-card bg-cover bg-center text-card-foreground" style={{ backgroundImage: `url(${index === 12 ? freeTile : getTileBackground(square)})` }}>
                      <div className="flex min-h-14 items-center justify-between gap-2 border-b border-border bg-card/50 p-2">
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
                        tabIndex={index === 12 || !canParticipate ? -1 : 0}
                        aria-disabled={index === 12 ? undefined : !canParticipate}
                        aria-pressed={index === 12 ? undefined : marked.has(index)}
                        aria-label={index === 12 ? 'Free map space' : `${marked.has(index) ? 'Mark incomplete' : 'Mark complete'}: ${square.title}`}
                        onClick={index === 12 || !canParticipate ? undefined : () => void toggleSquare(index)}
                        onKeyDown={index === 12 || !canParticipate ? undefined : (event: React.KeyboardEvent<HTMLDivElement>) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            void toggleSquare(index);
                          }
                        }}
                        className={`flex min-h-16 flex-1 items-center justify-center p-2 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${marked.has(index) ? 'bg-primary text-primary-foreground' : 'bg-transparent'} ${index === 12 ? '' : canParticipate ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-primary' : 'cursor-not-allowed opacity-50'}`}
                      >
                        {marked.has(index) && <Check className="h-6 w-6" />}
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
          <TabsContent value="challenges" className="space-y-4">{orderedChallenges.map((challenge: WeeklyChallenge) => <Card key={challenge.id}><CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto]"><div><Badge variant="outline">Week {challenge.weekNumber}</Badge><h3 className="mt-2 text-lg font-semibold">{challenge.title}</h3><p className="text-muted-foreground">{challenge.description}</p><Textarea className="mt-3" disabled={!canParticipate} value={notes[challenge.weekNumber] ?? ''} onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => { dirtyNoteWeeks.current.add(challenge.weekNumber); setNotes((prev: Record<number, string>) => ({ ...prev, [challenge.weekNumber]: event.target.value })); }} onBlur={(event: React.FocusEvent<HTMLTextAreaElement>) => void saveChallengeNotes(challenge.weekNumber, event.currentTarget.value)} placeholder="Optional reflection notes" /></div><Button disabled={!canParticipate} onClick={() => void toggleChallenge(challenge.weekNumber)} variant={completedChallenges.has(challenge.weekNumber) ? 'secondary' : 'default'}>{completedChallenges.has(challenge.weekNumber) ? 'Completed' : 'Mark complete'}</Button></CardContent></Card>)}</TabsContent>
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
                <CardDescription>Your quotient grows from each square’s configured Weight and Equation Component. Credibility, Reliability, and Intimacy increase with completion; Self-Orientation decreases as Low Self-Orientation activities are completed.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
                  <div className="flex min-h-44 flex-col items-center justify-center rounded-xl bg-primary p-6 text-center text-primary-foreground">
                    <ShieldCheck className="mb-3 h-10 w-10" />
                    <p className="text-4xl font-semibold tabular-nums">{mapTrustQuotient.toFixed(1)}</p>
                    <p className="mt-1 font-medium">Map Trust Quotient</p>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-1 gap-y-3 sm:gap-x-3" role="group" aria-label="Trust equation: Credibility plus Reliability plus Intimacy over Self-Orientation">
                    {trustComponents.map((item: { component: BingoSquare['equationComponent']; score: number; completionRatio: number; earnedWeight: number; availableWeight: number }, index: number) => (
                      <div key={item.component} style={{ gridColumn: index === 3 ? '3' : `${index * 2 + 1}`, gridRow: index === 3 ? '3' : '1' }} className="h-full min-w-0 rounded-xl border border-border bg-card p-2 text-card-foreground sm:p-4">
                        <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3"><span className="break-words text-xs font-semibold sm:text-base">{item.component === 'Low Self-Orientation' ? 'Self-Orientation' : item.component}</span><span className="text-lg font-semibold tabular-nums">{item.score.toFixed(1)}</span></div>
                        <Progress value={item.completionRatio * 100} aria-label={`${item.component === 'Low Self-Orientation' ? 'Self-Orientation' : item.component} score ${item.score.toFixed(1)} out of 10; ${Math.round(item.completionRatio * 100)}% of weighted activities completed${item.component === 'Low Self-Orientation' ? '; lower scores increase trust' : ''}`} />
                        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">{item.earnedWeight} of {item.availableWeight} weighted points completed</p>
                      </div>
                    ))}
                    <span aria-hidden="true" className="col-start-2 row-start-1 text-xl font-semibold text-primary sm:text-3xl">+</span>
                    <span aria-hidden="true" className="col-start-4 row-start-1 text-xl font-semibold text-primary sm:text-3xl">+</span>
                    <div aria-hidden="true" className="col-span-5 row-start-2 h-1 rounded-full bg-primary" />
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Map Trust Quotient = (Credibility + Reliability + Intimacy) ÷ Self-Orientation. Credibility, Reliability, and Intimacy use 1 + 9 × weighted completion progress<sup>0.7</sup>; Self-Orientation uses 10 − 9 × weighted completion progress<sup>0.7</sup>. Self-Orientation stays between 1 and 10, with lower values increasing trust. Progress bars show weighted activity completion. The quotient ranges from 0.3 to 30 and reflects Map activity, not a personal assessment.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Earned badges</CardTitle>
                <CardDescription>Your trophy case records every badge earned during this journey.</CardDescription>
              </CardHeader>
              <CardContent>
                {badgesError || badgeAwardsError || challengeCompletionsError ? (
                  <div role="alert" className="mb-4 rounded-lg border border-destructive/50 bg-destructive/5 p-4 text-sm text-destructive">
                    Badge information could not be checked because SharePoint data failed to load.
                    {badgesError && badgesLoadError instanceof Error && <span className="mt-1 block break-words">Badge rules: {badgesLoadError.message}</span>}
                    {badgeAwardsError && badgeAwardsLoadError instanceof Error && <span className="mt-1 block break-words">Badge awards: {badgeAwardsLoadError.message}</span>}
                    {challengeCompletionsError && challengeCompletionsLoadError instanceof Error && <span className="mt-1 block break-words">Challenge completions: {challengeCompletionsLoadError.message}</span>}
                  </div>
                ) : !badgesPending && challengeCountBadgeRules.length === 0 ? (
                  <div role="alert" className="mb-4 rounded-lg border border-amber-500/40 bg-amber-50 p-4 text-sm text-amber-950">
                    No Challenge Count badge rule is configured in the Trust Quest Badges list. Challenge completions cannot earn a challenge badge until a facilitator adds one with Rule Type <code>ChallengeCount</code> and a threshold (for example, 3).
                  </div>
                ) : !badgesPending && challengeCountBadgeRules.length > 0 && !challengeCountBadgeRules.some((badge: TrustBadge) => typeof badge.threshold === 'number' && badge.threshold > 0 && completedChallengeCount >= badge.threshold) ? (
                  <div role="status" className="mb-4 rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                    Challenge Count badge threshold{challengeCountBadgeRules.length === 1 ? '' : 's'}: {challengeCountBadgeRules.map((badge: TrustBadge) => badge.threshold ?? 'not set').join(', ')}. You have completed {completedChallengeCount} {completedChallengeCount === 1 ? 'challenge' : 'challenges'}.
                  </div>
                ) : null}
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
                            <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">{badgesPending || badgeAwardsPending ? 'Loading badge rules and awards…' : 'Complete Map tiles and Challenges to earn your first badge.'}</TableCell>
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
                <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
                  <Select value={effectiveCohortKey || undefined} onValueChange={(value: string) => setSelectedCohortKey(value)} disabled={changeCohortEndDate.isPending}>
                    <SelectTrigger className="w-full md:w-72"><SelectValue placeholder="Select a quest cohort" /></SelectTrigger>
                    <SelectContent>{cohortOptions.filter((option: { key: string }) => Boolean(option.key)).map((option: { key: string; startDate: string; endDate: string }) => <SelectItem key={option.key} value={option.key}>{option.startDate} — {option.endDate}</SelectItem>)}</SelectContent>
                  </Select>
                  <Button variant="outline" disabled={(!selectedCohort && !failedEndDateChange.current) || participantsLoading || participantsError || participantQuestsLoading || participantQuestsError || changeCohortEndDate.isPending} onClick={() => {
                    if (failedEndDateChange.current) {
                      setEditingCohort(failedEndDateChange.current.cohort);
                      setReportEndDate(failedEndDateChange.current.endDate);
                      setEndDateSaveError(failedEndDateChange.current.message);
                      return;
                    }
                    if (!selectedCohort) return;
                    setEditingCohort(selectedCohort);
                    setReportEndDate(new Date(`${selectedCohort.endDate}T00:00:00`));
                    setEndDateSaveError('');
                  }}><CalendarIcon className="mr-2 h-4 w-4" />Change end date</Button>
                  <Button variant="outline" disabled={!selectedCohort || participantQuestsLoading || participantQuestsError || changeCohortEndDate.isPending || isCopyingQuestLink} onClick={() => void copySelectedQuestLink()}><Copy className="mr-2 h-4 w-4" />{isCopyingQuestLink ? 'Copying…' : 'Copy link to quest'}</Button>
                </div>
                <Dialog open={Boolean(editingCohort)} onOpenChange={(open) => { if (!open && !changeCohortEndDate.isPending) setEditingCohort(undefined); }}>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader><DialogTitle>Change cohort end date</DialogTitle><DialogDescription>Update every participant and enrollment in the selected cohort. Existing seeds, Maps, and progress will not change. Choose a date at least 12 weeks after {editingCohort?.startDate}; dates used by another cohort are unavailable.</DialogDescription></DialogHeader>
                    <div className="flex justify-center"><Calendar key={editingCohort?.key} mode="single" selected={reportEndDate} defaultMonth={reportEndDate} onSelect={setReportEndDate} disabled={(date) => changeCohortEndDate.isPending || isRetryingEndDateChange || isReportEndDateInvalid(date)} initialFocus /></div>
                    {endDateSaveError && <p role="alert" className="text-sm text-destructive">{endDateSaveError}</p>}
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" disabled={changeCohortEndDate.isPending} onClick={() => setEditingCohort(undefined)}>Cancel</Button>
                      <Button disabled={changeCohortEndDate.isPending || !reportEndDate || isReportEndDateInvalid(reportEndDate) || (!endDateSaveError && format(reportEndDate, 'yyyy-MM-dd') === editingCohort?.endDate)} onClick={() => void saveCohortEndDate()}>{changeCohortEndDate.isPending ? 'Saving…' : endDateSaveError ? 'Retry save' : 'Save end date'}</Button>
                    </div>
                  </DialogContent>
                </Dialog>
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
              <CardHeader><CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5" />New Quest</CardTitle><CardDescription>Select existing participants or add email addresses for 13 weekly dates spanning at least 12 weeks. Create their quest enrollments and share one link; each participant is identified by their Power Apps login.</CardDescription></CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="space-y-3"><label className="text-sm font-medium">Existing participants</label><Select onValueChange={(value: string) => addInvitee(value)}><SelectTrigger><SelectValue placeholder="Choose a participant" /></SelectTrigger><SelectContent>{participants.filter((item: Participant) => Boolean(item.email) && !inviteeEmails.includes(item.email.toLowerCase())).map((item: Participant) => <SelectItem key={item.id} value={item.email}>{item.participantName} — {item.email}</SelectItem>)}</SelectContent></Select><div className="flex gap-2"><Input value={manualEmail} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setManualEmail(event.target.value)} onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); addInvitee(manualEmail); } }} placeholder="name@example.com" aria-label="Participant email" /><Button type="button" variant="outline" onClick={() => addInvitee(manualEmail)}>Add</Button></div><div className="flex flex-wrap gap-2">{inviteeEmails.map((inviteeEmail: string) => <Badge key={inviteeEmail} variant="secondary" className="gap-1">{inviteeEmail}<button type="button" aria-label={`Remove ${inviteeEmail}`} onClick={() => setInviteeEmails((current: string[]) => current.filter((emailItem: string) => emailItem !== inviteeEmail))}><X className="h-3 w-3" /></button></Badge>)}</div></div>
                  <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><label className="text-sm font-medium">Start date</label><Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start"><CalendarIcon className="mr-2 h-4 w-4" />{questStartDate ? format(questStartDate, 'PPP') : 'Pick a date'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={questStartDate} onSelect={selectQuestStartDate} initialFocus /></PopoverContent></Popover></div><div className="space-y-2"><label className="text-sm font-medium">End date</label><Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start"><CalendarIcon className="mr-2 h-4 w-4" />{questEndDate ? format(questEndDate, 'PPP') : 'Pick a date'}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={questEndDate} onSelect={setQuestEndDate} disabled={questStartDate ? { before: addWeeks(questStartDate, 12) } : undefined} initialFocus /></PopoverContent></Popover>{questStartDate && questEndDate && <p className="text-sm text-muted-foreground">{differenceInCalendarDays(questEndDate, questStartDate) >= 84 ? `${differenceInCalendarDays(questEndDate, questStartDate)} days — valid` : 'Choose an end date at least 12 weeks after the start.'}</p>}</div></div>
                </div>
                <Button onClick={() => void createParticipantLinks()} disabled={isCreatingQuest || inviteeEmails.length === 0 || !questStartDate || !questEndDate || differenceInCalendarDays(questEndDate, questStartDate) < 84}>{isCreatingQuest ? 'Creating…' : 'Create participant links'}</Button>
                {invitationLink && <div className="space-y-3 rounded-xl border border-border bg-muted p-4 text-muted-foreground"><h3 className="font-semibold text-foreground">Shared quest link</h3><div className="rounded-lg bg-background p-3 text-foreground"><div className="mb-2 flex items-center justify-between gap-2"><span className="font-medium">Share this URL with all enrolled participants</span><Button size="icon-sm" variant="ghost" aria-label="Copy shared quest link" onClick={async () => { try { await navigator.clipboard.writeText(invitationLink); toast.success('Quest link copied'); } catch { toast.error('Unable to copy. Select and copy the URL below.'); } }}><Copy className="h-4 w-4" /></Button></div><p className="break-all text-sm">{invitationLink}</p></div></div>}
              </CardContent>
            </Card>
          </TabsContent>}
        </Tabs>
      </main>
    </div>
  );
}
