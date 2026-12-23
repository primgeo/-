import { MIND_PROGRAMMING_CARDS, MindProgrammingCard } from './mindProgrammingCards';
import { DEFAULT_ORACLE_CARDS } from './oracleCardsDatabase';
import { SOUL_CATEGORIES, SoulCategoryId } from './soulAssessmentCategories';
import {
  CHALLENGE_PATTERN_PALETTES,
  COMMUNICATION_LEVELS,
  CommunicationLevelId,
  CommunicationLevelProfile,
  POSITIVE_ALIGNMENT_PALETTES,
  resolveCommunicationLevel,
  SOUL_VISUAL_BACKDROPS,
} from './soulCommunicationLevels';
import {
  RawSoulQuestion,
  SOUL_QUESTIONS_PART_1,
} from './soulAssessmentQuestionsPart1';
import { SOUL_QUESTIONS_PART_2 } from './soulAssessmentQuestionsPart2';
import { SOUL_QUESTIONS_PART_3 } from './soulAssessmentQuestionsPart3';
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
/** Questions answered in one complete 30-day round (30 days × 20/day = 600) */
export const TOTAL_SOUL_QUESTIONS = TOTAL_SOUL_DAYS * QUESTIONS_PER_SOUL_DAY;
/** Full non-repeating bank size across all 10 categories (10 × 100 = 1,000 unique questions) */
export const TOTAL_SOUL_BANK_QUESTIONS = 1000;

const BASE_60_BY_CATEGORY: Record<SoulCategoryId, readonly RawSoulQuestion[]> = {
  ...SOUL_QUESTIONS_PART_1,
  ...SOUL_QUESTIONS_PART_2,
};

const ALL_RAW_BY_CATEGORY: Record<SoulCategoryId, readonly RawSoulQuestion[]> = {
  self_worth: [...BASE_60_BY_CATEGORY.self_worth, ...SOUL_QUESTIONS_PART_3.self_worth],
  emotional: [...BASE_60_BY_CATEGORY.emotional, ...SOUL_QUESTIONS_PART_3.emotional],
  inner_child: [...BASE_60_BY_CATEGORY.inner_child, ...SOUL_QUESTIONS_PART_3.inner_child],
  love: [...BASE_60_BY_CATEGORY.love, ...SOUL_QUESTIONS_PART_3.love],
  family: [...BASE_60_BY_CATEGORY.family, ...SOUL_QUESTIONS_PART_3.family],
  money: [...BASE_60_BY_CATEGORY.money, ...SOUL_QUESTIONS_PART_3.money],
  career: [...BASE_60_BY_CATEGORY.career, ...SOUL_QUESTIONS_PART_3.career],
  health: [...BASE_60_BY_CATEGORY.health, ...SOUL_QUESTIONS_PART_3.health],
  social: [...BASE_60_BY_CATEGORY.social, ...SOUL_QUESTIONS_PART_3.social],
  purpose: [...BASE_60_BY_CATEGORY.purpose, ...SOUL_QUESTIONS_PART_3.purpose],
};

/**
 * Deterministic Fisher-Yates shuffle for indices [0..length-1] so every 30-day cycle
 * rotates across all 100 questions per category without repeating within any 30-day round.
 */
function buildCycleCategoryIndices(bankLength: number, catOrder: number, cycleNumber: number): number[] {
  // Create a master shuffled deck of all 100 indices for this category (seeded consistently)
  const master = Array.from({ length: bankLength }, (_, i) => i);
  let s = ((catOrder + 1) * 7919 + 42197) >>> 0;
  for (let i = master.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = master[i];
    master[i] = master[j];
    master[j] = tmp;
  }

  // Advance cleanly by 60 questions per 30-day cycle so Cycle 2 serves all 400 unseen questions first!
  const safeCycle = Math.max(1, Math.floor(cycleNumber));
  const startOffset = ((safeCycle - 1) * 60) % bankLength;
  const picked: number[] = [];
  for (let i = 0; i < 60; i++) {
    picked.push(master[(startOffset + i) % bankLength]);
  }

  // For cycle 2+, lightly shuffle the 60 picked items deterministically so day order feels brand new too
  if (safeCycle > 1) {
    let cs = (safeCycle * 104729 + (catOrder + 1) * 3571) >>> 0;
    for (let i = picked.length - 1; i > 0; i--) {
      cs = (cs * 1664525 + 1013904223) >>> 0;
      const j = cs % (i + 1);
      const tmp = picked[i];
      picked[i] = picked[j];
      picked[j] = tmp;
    }
  }
  return picked;
}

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
 * Formats each reflective statement cleanly as a natural first-person reflection quote.
 */
function formatScenarioPrompt(rawText: string): string {
  const clean = rawText.trim();
  return `“${clean}”`;
}

/**
 * Deterministically builds all 30 daily sets (Day 1..30) for a given cycleNumber.
 * Behind the scenes, each day pulls 2 unique prompts from all 10 life domains (= 20/day, 600 per 30-day round)
 * rotating seamlessly through the full 1,000-question bank (10 categories × 100 questions) without repeats,
 * matches EVERY question with a category-specific AND polarity-aware (+1 vs -1) 4-choice palette,
 * and shuffles choice order deterministically on every question.
 */
const CYCLE_CACHE = new Map<number, Record<number, SoulQuestionItem[]>>();

function buildCycleDays(cycleNumber: number): Record<number, SoulQuestionItem[]> {
  const safeCycle = Math.max(1, Math.floor(cycleNumber));
  const cached = CYCLE_CACHE.get(safeCycle);
  if (cached) return cached;

  const pickedIndicesByCat = {} as Record<SoulCategoryId, number[]>;
  SOUL_CATEGORIES.forEach((cat, idx) => {
    pickedIndicesByCat[cat.id] = buildCycleCategoryIndices(
      ALL_RAW_BY_CATEGORY[cat.id].length,
      idx,
      safeCycle,
    );
  });

  const byDay: Record<number, SoulQuestionItem[]> = {};
  for (let day = 1; day <= TOTAL_SOUL_DAYS; day++) {
    const items: SoulQuestionItem[] = [];
    const offset = (day - 1 + (safeCycle - 1) * 3) % SOUL_CATEGORIES.length;
    const orderedCategories = [
      ...SOUL_CATEGORIES.slice(offset),
      ...SOUL_CATEGORIES.slice(0, offset),
    ];

    const rawPairs: Array<{ catId: SoulCategoryId; raw: RawSoulQuestion; suffix: 'a' | 'b' }> = [];
    for (const cat of orderedCategories) {
      const bank = ALL_RAW_BY_CATEGORY[cat.id];
      const slotIdx = pickedIndicesByCat[cat.id][(day - 1) * 2];
      rawPairs.push({ catId: cat.id, raw: bank[slotIdx], suffix: 'a' });
    }
    for (const cat of orderedCategories) {
      const bank = ALL_RAW_BY_CATEGORY[cat.id];
      const slotIdx = pickedIndicesByCat[cat.id][(day - 1) * 2 + 1];
      rawPairs.push({ catId: cat.id, raw: bank[slotIdx], suffix: 'b' });
    }

    rawPairs.forEach((entry, idx) => {
      const [rawText, polarity] = entry.raw;
      const palettePair =
        polarity === 1
          ? POSITIVE_ALIGNMENT_PALETTES[entry.catId]
          : CHALLENGE_PATTERN_PALETTES[entry.catId];
      // Alternate between the 2 variations cleanly so both daily questions in the same domain feel fresh
      const variantIdx = (entry.suffix === 'b' ? 1 : 0) ^ ((day + safeCycle) % 2);
      const palette = palettePair[variantIdx % palettePair.length];
      const seed = safeCycle * 7919 + day * 1009 + idx * 97 + entry.catId.length * 31;
      items.push({
        id: `d${day}-${entry.catId}-${entry.suffix}`,
        day,
        indexInDay: idx + 1,
        hiddenCategoryId: entry.catId,
        visualImageUrl: SOUL_VISUAL_BACKDROPS[(idx + day + safeCycle) % SOUL_VISUAL_BACKDROPS.length],
        leadIn: palette.leadIn,
        prompt: formatScenarioPrompt(rawText),
        choices: shuffleFourChoices(palette.choices, seed),
      });
    });

    byDay[day] = items;
  }

  CYCLE_CACHE.set(safeCycle, byDay);
  return byDay;
}

export function getSoulQuestionsForDay(day: number, cycleNumber = 1): SoulQuestionItem[] {
  const safeDay = Math.min(TOTAL_SOUL_DAYS, Math.max(1, Math.floor(day)));
  return buildCycleDays(cycleNumber)[safeDay] ?? [];
}

export function getAllSoulQuestions(cycleNumber = 1): SoulQuestionItem[] {
  const days = buildCycleDays(cycleNumber);
  const all: SoulQuestionItem[] = [];
  for (let d = 1; d <= TOTAL_SOUL_DAYS; d++) {
    all.push(...days[d]);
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
  cycleNumber = 1,
): SoulDayResultSummary {
  const questions =
    typeof filterDay === 'number'
      ? getSoulQuestionsForDay(filterDay, cycleNumber)
      : getAllSoulQuestions(cycleNumber);

  const levelCounts: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let sum = 0;
  let answeredCount = 0;
  let signatureHash = (filterDay ?? 7) * 131 + cycleNumber * 17;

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
    const res = evaluateSoulCommunication(progress.answers, day, progress.cycleNumber);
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
