import { MIND_PROGRAMMING_CARDS, MindProgrammingCard } from './mindProgrammingCards';
import { DEFAULT_ORACLE_CARDS } from './oracleCardsDatabase';
import { SOUL_CATEGORIES, SoulCategoryId } from './soulAssessmentCategories';
import {
  COMMUNICATION_LEVELS,
  CommunicationLevelId,
  CommunicationLevelProfile,
  resolveCommunicationLevel,
  SITUATIONAL_CHOICE_PALETTES,
  SOUL_VISUAL_BACKDROPS,
} from './soulCommunicationLevels';
import {
  RawSoulQuestion,
  SOUL_QUESTIONS_PART_1,
} from './soulAssessmentQuestionsPart1';
import { SOUL_QUESTIONS_PART_2 } from './soulAssessmentQuestionsPart2';
import { OracleCard } from '../types/jitdermtae';

export interface ShuffledSoulChoice {
  choiceKey: 'ก' | 'ข' | 'ค' | 'ง';
  text: string;
  /** Internal communication level score (1=ยอมจำนน, 2=รู้สึกผิด, 3=ตัดสินใจ, 4=แปลงร่าง) — NEVER shown during quiz */
  levelScore: 1 | 2 | 3 | 4;
}

export interface SoulQuestionItem {
  id: string;
  day: number; // 1..30
  indexInDay: number; // 1..20
  /** Kept strictly internal for balanced daily coverage — never shown during the quiz */
  hiddenCategoryId: SoulCategoryId;
  /** Visual header image cycling gently without giving away any category */
  visualImageUrl: string;
  /** Lead-in framing sentence */
  leadIn: string;
  /** Core life scenario/topic prompt */
  prompt: string;
  /** 4 shuffled non-guessable choices (order randomized deterministically per question) */
  choices: ShuffledSoulChoice[];
}

export interface SoulDayResultSummary {
  answeredCount: number;
  scorePercent: number; // 0..100 mapped linearly across the 4 levels
  level: CommunicationLevelProfile;
  levelCounts: Record<1 | 2 | 3 | 4, number>;
  recommendedMindCard: MindProgrammingCard;
  recommendedOracleCard: OracleCard;
}

export interface SoulCompletedCycleSnapshot {
  cycleNumber: number;
  completedAt: string;
  overallPercent: number;
  levelId: CommunicationLevelId;
}

export interface SoulAssessmentProgress {
  cycleNumber: number;
  /** Map of questionId -> internal levelScore (1 | 2 | 3 | 4) */
  answers: Record<string, 1 | 2 | 3 | 4>;
  /** Completed day numbers (1..30) */
  completedDays: number[];
  /** ISO timestamp of latest activity */
  lastActivityAt: string | null;
  /** Historical completed 30-day cycles */
  previousCycles: SoulCompletedCycleSnapshot[];
}

export const TOTAL_SOUL_DAYS = 30;
export const QUESTIONS_PER_SOUL_DAY = 20;
export const TOTAL_SOUL_QUESTIONS = TOTAL_SOUL_DAYS * QUESTIONS_PER_SOUL_DAY; // 600

const ALL_RAW_BY_CATEGORY: Record<SoulCategoryId, readonly RawSoulQuestion[]> = {
  ...SOUL_QUESTIONS_PART_1,
  ...SOUL_QUESTIONS_PART_2,
};

/**
 * Deterministic Fisher-Yates shuffle for a 4-item array so choice order is completely unpredictable
 * across all 600 questions yet stable if the user navigates back/forth.
 */
function shuffleFourChoices(
  choices: { 1: string; 2: string; 3: string; 4: string },
  seed: number,
): ShuffledSoulChoice[] {
  const scores: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  for (let i = scores.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = scores[i];
    scores[i] = scores[j];
    scores[j] = tmp;
  }
  const letters: Array<'ก' | 'ข' | 'ค' | 'ง'> = ['ก', 'ข', 'ค', 'ง'];
  return scores.map((score, idx) => ({
    choiceKey: letters[idx],
    text: choices[score],
    levelScore: score,
  }));
}

/**
 * Converts a raw reflective statement into a crisp neutral topic prompt
 * so it pairs smoothly with any of the 20 situational inner-dialogue choice sets.
 */
function formatScenarioPrompt(rawText: string): string {
  const clean = rawText.trim();
  return `ประเด็นสะท้อนใจ: “${clean}”`;
}

/**
 * Deterministically builds all 30 daily sets (Day 1..30).
 * Behind the scenes, each day pulls 2 unique prompts from all 10 life domains (= 20/day, 600 total),
 * assigns each of the 20 questions a unique situational 4-choice palette (no repeating choices in a day!),
 * and scrambles choice order uniquely on every single question.
 */
const BUILT_DAYS: Record<number, SoulQuestionItem[]> = (() => {
  const byDay: Record<number, SoulQuestionItem[]> = {};
  for (let day = 1; day <= TOTAL_SOUL_DAYS; day++) {
    const items: SoulQuestionItem[] = [];
    const offset = (day - 1) % SOUL_CATEGORIES.length;
    const orderedCategories = [
      ...SOUL_CATEGORIES.slice(offset),
      ...SOUL_CATEGORIES.slice(0, offset),
    ];

    const rawPairs: Array<{ catId: SoulCategoryId; raw: RawSoulQuestion; suffix: 'a' | 'b' }> = [];
    for (const cat of orderedCategories) {
      const bank = ALL_RAW_BY_CATEGORY[cat.id];
      rawPairs.push({ catId: cat.id, raw: bank[((day - 1) * 2) % bank.length], suffix: 'a' });
    }
    for (const cat of orderedCategories) {
      const bank = ALL_RAW_BY_CATEGORY[cat.id];
      rawPairs.push({ catId: cat.id, raw: bank[((day - 1) * 2 + 1) % bank.length], suffix: 'b' });
    }

    rawPairs.forEach((entry, idx) => {
      // Pick 1 of the 20 distinct palettes with a daily rotation so Day 1..30 feel fresh
      const palette =
        SITUATIONAL_CHOICE_PALETTES[(idx + day * 3) % SITUATIONAL_CHOICE_PALETTES.length];
      const seed = day * 1009 + idx * 97 + entry.catId.length * 31;
      items.push({
        id: `d${day}-${entry.catId}-${entry.suffix}`,
        day,
        indexInDay: idx + 1,
        hiddenCategoryId: entry.catId,
        visualImageUrl: SOUL_VISUAL_BACKDROPS[(idx + day) % SOUL_VISUAL_BACKDROPS.length],
        leadIn: palette.leadIn,
        prompt: formatScenarioPrompt(entry.raw[0]),
        choices: shuffleFourChoices(palette.choices, seed),
      });
    });

    byDay[day] = items;
  }
  return byDay;
})();

export function getSoulQuestionsForDay(day: number): SoulQuestionItem[] {
  const safeDay = Math.min(TOTAL_SOUL_DAYS, Math.max(1, Math.floor(day)));
  return BUILT_DAYS[safeDay] ?? [];
}

export function getAllSoulQuestions(): SoulQuestionItem[] {
  const all: SoulQuestionItem[] = [];
  for (let d = 1; d <= TOTAL_SOUL_DAYS; d++) {
    all.push(...BUILT_DAYS[d]);
  }
  return all;
}

/**
 * Evaluates a user's answers (either for a single day or cumulatively across completed questions)
 * using the teacher's exact 4-level communication scale (0–25, 26–50, 51–75, 76–100)
 * and prescribes 1 real Mind Programming Card (วงแสงลมหายใจ) + 1 real Oracle Card (ไพ่จิตเดิมแท้).
 */
export function evaluateSoulCommunication(
  answers: Record<string, 1 | 2 | 3 | 4>,
  filterDay?: number,
): SoulDayResultSummary {
  const questions =
    typeof filterDay === 'number' ? getSoulQuestionsForDay(filterDay) : getAllSoulQuestions();

  const levelCounts: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let sum = 0;
  let answeredCount = 0;
  let signatureHash = (filterDay ?? 7) * 131;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const score = answers[q.id];
    if (!score) continue;
    levelCounts[score] += 1;
    sum += score;
    answeredCount += 1;
    signatureHash = (signatureHash * 31 + score * (i + 3)) % 100003;
  }

  // Linear map: avg 1.0 -> 0%, avg 2.0 -> 33%, avg 3.0 -> 67%, avg 4.0 -> 100%
  const scorePercent =
    answeredCount > 0 ? Math.round(((sum - answeredCount) / (answeredCount * 3)) * 100) : 0;

  const level = resolveCommunicationLevel(scorePercent);

  const mindCardId = level.mindCardIds[signatureHash % level.mindCardIds.length];
  const recommendedMindCard =
    MIND_PROGRAMMING_CARDS.find((c) => c.id === mindCardId) ?? MIND_PROGRAMMING_CARDS[0];

  const oracleCardId = level.oracleCardIds[(signatureHash >> 2) % level.oracleCardIds.length];
  const recommendedOracleCard =
    DEFAULT_ORACLE_CARDS.find((c) => c.id === oracleCardId) ?? DEFAULT_ORACLE_CARDS[0];

  return {
    answeredCount,
    scorePercent,
    level,
    levelCounts,
    recommendedMindCard,
    recommendedOracleCard,
  };
}

export function getCompletedDaySummaries(
  progress: SoulAssessmentProgress,
): Array<{ day: number; scorePercent: number; level: CommunicationLevelProfile }> {
  return progress.completedDays.map((day) => {
    const res = evaluateSoulCommunication(progress.answers, day);
    return {
      day,
      scorePercent: res.scorePercent,
      level: res.level,
    };
  });
}

// Use v2 key so earlier 1..5 Likert answers never collide with the new 1..4 Communication Level answers
const STORAGE_PREFIX = 'jitdermtae_soul600_comm4_v2_';

export function createEmptySoulProgress(): SoulAssessmentProgress {
  return {
    cycleNumber: 1,
    answers: {},
    completedDays: [],
    lastActivityAt: null,
    previousCycles: [],
  };
}

export function loadSoulAssessmentProgress(memberKey: string): SoulAssessmentProgress {
  try {
    const key = `${STORAGE_PREFIX}${(memberKey || 'guest').toLowerCase()}`;
    const raw = localStorage.getItem(key);
    if (!raw) return createEmptySoulProgress();
    const parsed = JSON.parse(raw) as Partial<SoulAssessmentProgress>;
    const cleanAnswers: Record<string, 1 | 2 | 3 | 4> = {};
    if (parsed.answers && typeof parsed.answers === 'object') {
      for (const [k, v] of Object.entries(parsed.answers)) {
        if (v === 1 || v === 2 || v === 3 || v === 4) {
          cleanAnswers[k] = v;
        }
      }
    }
    return {
      cycleNumber: Math.max(1, Math.floor(Number(parsed.cycleNumber) || 1)),
      answers: cleanAnswers,
      completedDays: Array.isArray(parsed.completedDays)
        ? Array.from(
            new Set(
              parsed.completedDays
                .map((d) => Math.floor(Number(d)))
                .filter((d) => d >= 1 && d <= TOTAL_SOUL_DAYS),
            ),
          ).sort((a, b) => a - b)
        : [],
      lastActivityAt: typeof parsed.lastActivityAt === 'string' ? parsed.lastActivityAt : null,
      previousCycles: Array.isArray(parsed.previousCycles) ? parsed.previousCycles : [],
    };
  } catch {
    return createEmptySoulProgress();
  }
}

export function saveSoulAssessmentProgress(
  memberKey: string,
  progress: SoulAssessmentProgress,
): void {
  try {
    const key = `${STORAGE_PREFIX}${(memberKey || 'guest').toLowerCase()}`;
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSoulTierMaxAllowedDays(
  membershipTierId: string,
  isAdminUnlocked: boolean,
): number {
  if (isAdminUnlocked) return 30;
  if (
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime'
  ) {
    return 30;
  }
  if (membershipTierId === 'basic') {
    return 3;
  }
  return 1;
}

export { COMMUNICATION_LEVELS };
