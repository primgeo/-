import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Hand,
  History,
  Lock,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MIND_PROGRAMMING_CARDS,
  MIND_PROGRAMMING_INTRO,
  MIND_PROGRAMMING_QUESTION_CATEGORIES,
  MindProgrammingCard,
  MindProgrammingQuestionCategory,
} from '../data/mindProgrammingCards';
import {
  buildMindProgrammingSpeechScript,
  fetchMindProgrammingOverrides,
  mergeMindProgrammingCards,
  MindProgrammingOverridesMap,
} from '../services/mindProgrammingService';
import { copyTextReliably } from '../services/shareLink';
import {
  isSoundEnabled,
  playCardFlipReveal,
  playSiemSiShakeRattle,
  playSiemSiStickDrop,
  subscribeSoundPreference,
  toggleSoundEnabled,
} from '../services/soundEffects';
import { MembershipTier } from '../types/jitdermtae';
import { ReadingVoiceButton } from './ReadingVoiceButton';

interface MindProgrammingSectionProps {
  membershipTierId: MembershipTier['id'];
  isAdminUnlocked?: boolean;
  refreshTrigger?: number;
  onUpgradeClick: () => void;
  onNotify?: (message: string) => void;
}

interface DailyMindHistoryItem {
  id: string;
  dateKey: string;
  drawnAtIso: string;
  cardId: number;
  keyword: string;
  intention: string;
  readRounds: number;
}

type ShakerPhase = 'step1-focus' | 'step2-ready' | 'step2-shaking' | 'step2-pick' | 'step3-result';

const FREE_TRIAL_USED_STORAGE_KEY = 'jitdermtae_mind_programming_trials_v1';
const BASIC_TRIAL_USED_STORAGE_KEY = 'jitdermtae_mind_programming_basic_trials_v1';
const PRACTICE_DAYS_STORAGE_KEY = 'jitdermtae_mind_programming_practice_days_v1';
const SAVED_CARD_STORAGE_KEY = 'jitdermtae_mind_programming_active_card_v1';
const DAILY_HISTORY_STORAGE_KEY = 'jitdermtae_mind_programming_history_v1';
const MAX_FREE_TRIALS = 3;
const MAX_BASIC_TRIALS = 7;

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

function getThailandDateKey(date = new Date()): string {
  const bkkMs = date.getTime() + 7 * 60 * 60 * 1000;
  return new Date(bkkMs).toISOString().slice(0, 10);
}

function formatThaiDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const bkk = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const day = bkk.getUTCDate();
  const month = THAI_SHORT_MONTHS[bkk.getUTCMonth()] ?? '';
  const thaiYear = bkk.getUTCFullYear() + 543;
  const hh = String(bkk.getUTCHours()).padStart(2, '0');
  const mm = String(bkk.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${thaiYear} · ${hh}:${mm} น.`;
}

function loadTrialCount(storageKey: string): number {
  try {
    const raw = localStorage.getItem(storageKey);
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function loadPracticeDays(): string[] {
  try {
    const raw = localStorage.getItem(PRACTICE_DAYS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      : [];
  } catch {
    return [];
  }
}

function loadSavedCardId(): number | null {
  try {
    const raw = localStorage.getItem(SAVED_CARD_STORAGE_KEY);
    const id = Number(raw);
    if (Number.isInteger(id) && id >= 1 && id <= MIND_PROGRAMMING_CARDS.length) {
      return id;
    }
    return null;
  } catch {
    return null;
  }
}

function loadDailyHistory(): DailyMindHistoryItem[] {
  try {
    const raw = localStorage.getItem(DAILY_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is DailyMindHistoryItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as DailyMindHistoryItem).id === 'string' &&
          typeof (item as DailyMindHistoryItem).cardId === 'number' &&
          typeof (item as DailyMindHistoryItem).keyword === 'string',
      )
      .slice(0, 60);
  } catch {
    return [];
  }
}

function renderHighlightedAffirmation(text: string, keyword: string): React.ReactNode {
  const trimmed = text.trim();
  const leadMatch = trimmed.match(/^(วันนี้\s*ฉัน)/);
  const leadPhrase = leadMatch ? leadMatch[1] : '';
  const body = leadPhrase ? trimmed.slice(leadPhrase.length) : trimmed;

  const cleanKeyword = keyword.trim();
  const renderKeywordSegments = (input: string) => {
    if (!cleanKeyword || cleanKeyword.length < 2) return input;
    const parts = input.split(cleanKeyword);
    if (parts.length <= 1) return input;
    return parts.map((segment, idx) => (
      <React.Fragment key={idx}>
        {segment}
        {idx < parts.length - 1 && (
          <mark className="rounded-md bg-[#FFF0B5] px-1.5 py-0.5 font-extrabold text-[#53127A]">
            {cleanKeyword}
          </mark>
        )}
      </React.Fragment>
    ));
  };

  return (
    <>
      {leadPhrase && <span className="font-extrabold text-[#A31B9C]">{leadPhrase}</span>}
      {renderKeywordSegments(body)}
    </>
  );
}

/**
 * Illustrated Sacred Bamboo & Burnished-Gold Siem Si Cylinder
 */
const SiemSiCylinderVisual: React.FC<{ isShaking: boolean; stickCountLabel?: string }> = ({
  isShaking,
  stickCountLabel = '99 ไม้พลังบวก',
}) => {
  const sticks = [
    { x: 64, rot: -16, h: 72, delay: '0ms' },
    { x: 75, rot: -11, h: 82, delay: '50ms' },
    { x: 86, rot: -6, h: 88, delay: '100ms' },
    { x: 96, rot: -2, h: 92, delay: '30ms' },
    { x: 106, rot: 3, h: 90, delay: '80ms' },
    { x: 117, rot: 8, h: 84, delay: '120ms' },
    { x: 128, rot: 14, h: 76, delay: '60ms' },
  ];

  return (
    <div className="relative mx-auto flex h-60 w-56 items-center justify-center select-none">
      {/* Radiant Golden Halo Behind Cylinder */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-4 rounded-full bg-radial from-[#FFE89E]/45 via-[#C466DE]/20 to-transparent blur-xl transition-opacity duration-300 ${
          isShaking ? 'opacity-100' : 'opacity-65'
        }`}
      />

      {/* Sparkling accents around cylinder when shaking */}
      {isShaking && (
        <>
          <Sparkles
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-5 h-6 w-6 animate-pulse text-[#F5C542]"
          />
          <Sparkles
            aria-hidden="true"
            className="pointer-events-none absolute top-8 right-4 h-5 w-5 animate-pulse text-[#2E98A6]"
          />
          <Sparkles
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 left-3 h-5 w-5 animate-pulse text-[#C448C7]"
          />
        </>
      )}

      <div className={`relative h-56 w-52 ${isShaking ? 'animate-siemsi-shake' : ''}`}>
        <svg viewBox="0 0 200 220" className="h-full w-full drop-shadow-lg" aria-hidden="true">
          <defs>
            <linearGradient id="siemsiBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#321A66" />
              <stop offset="32%" stopColor="#5C2D9B" />
              <stop offset="68%" stopColor="#4A2585" />
              <stop offset="100%" stopColor="#1B5B6E" />
            </linearGradient>
            <linearGradient id="siemsiGoldBand" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C98A1A" />
              <stop offset="38%" stopColor="#FFE99A" />
              <stop offset="62%" stopColor="#F5C445" />
              <stop offset="100%" stopColor="#B87A14" />
            </linearGradient>
            <linearGradient id="bambooStickGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E6B86A" />
              <stop offset="50%" stopColor="#FFF0C2" />
              <stop offset="100%" stopColor="#D39D4A" />
            </linearGradient>
          </defs>

          {/* Back inside rim of cylinder */}
          <ellipse cx="100" cy="86" rx="46" ry="14" fill="#1D1142" stroke="#F5C445" strokeWidth="2.5" />

          {/* Bamboo Fortune Sticks sticking out */}
          {sticks.map((s, idx) => (
            <g
              key={idx}
              className={isShaking ? 'animate-siemsi-rattle' : ''}
              style={{ animationDelay: s.delay }}
            >
              <g transform={`rotate(${s.rot} ${s.x} 95)`}>
                <rect
                  x={s.x - 4.5}
                  y={96 - s.h}
                  width="9"
                  height={s.h + 12}
                  rx="3.5"
                  fill="url(#bambooStickGrad)"
                  stroke="#9C691F"
                  strokeWidth="1"
                />
                {/* Red/plum sacred tip mark */}
                <rect
                  x={s.x - 4}
                  y={96 - s.h + 2}
                  width="8"
                  height="11"
                  rx="2"
                  fill={idx % 2 === 0 ? '#A8268C' : '#167A89'}
                />
              </g>
            </g>
          ))}

          {/* Cylinder Body */}
          <path
            d="M54 86 L61 196 C61 205 139 205 139 196 L146 86 Z"
            fill="url(#siemsiBodyGrad)"
            stroke="#F5C445"
            strokeWidth="2.2"
          />

          {/* Decorative Golden Collar Bands */}
          <path
            d="M54 86 Q100 100 146 86 L145 99 Q100 113 55 99 Z"
            fill="url(#siemsiGoldBand)"
          />
          <path
            d="M59 178 Q100 190 141 178 L140 189 Q100 201 60 189 Z"
            fill="url(#siemsiGoldBand)"
          />

          {/* Sacred Center Medallion */}
          <circle
            cx="100"
            cy="142"
            r="26"
            fill="#241352"
            stroke="url(#siemsiGoldBand)"
            strokeWidth="3"
          />
          <text
            x="100"
            y="138"
            textAnchor="middle"
            fill="#FFE89E"
            fontSize="11"
            fontWeight="800"
          >
            เซียมซี
          </text>
          <text
            x="100"
            y="153"
            textAnchor="middle"
            fill="#9DECF2"
            fontSize="9.5"
            fontWeight="700"
          >
            จิตเดิมแท้
          </text>

          {/* Bottom Rim */}
          <ellipse cx="100" cy="197" rx="39" ry="9" fill="#241352" stroke="#F5C445" strokeWidth="2" />
        </svg>

        <span className="pointer-events-none absolute right-0 bottom-0 left-0 text-center text-[11px] font-bold text-[#5A488C]">
          {stickCountLabel}
        </span>
      </div>
    </div>
  );
};

export const MindProgrammingSection: React.FC<MindProgrammingSectionProps> = ({
  membershipTierId,
  isAdminUnlocked = false,
  refreshTrigger = 0,
  onUpgradeClick,
  onNotify,
}) => {
  const isVipUnlocked =
    isAdminUnlocked ||
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';

  const [overrides, setOverrides] = useState<MindProgrammingOverridesMap>({});
  const allCards = useMemo(
    () => mergeMindProgrammingCards(MIND_PROGRAMMING_CARDS, overrides),
    [overrides],
  );

  const [freeTrialsUsed, setFreeTrialsUsed] = useState<number>(() =>
    loadTrialCount(FREE_TRIAL_USED_STORAGE_KEY),
  );
  const [basicTrialsUsed, setBasicTrialsUsed] = useState<number>(() =>
    loadTrialCount(BASIC_TRIAL_USED_STORAGE_KEY),
  );
  const [practiceDays, setPracticeDays] = useState<string[]>(() => loadPracticeDays());
  const [dailyHistory, setDailyHistory] = useState<DailyMindHistoryItem[]>(() =>
    loadDailyHistory(),
  );
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  const [selectedCategoryId, setSelectedCategoryId] =
    useState<MindProgrammingQuestionCategory['id']>('general');
  const [selectedIntention, setSelectedIntention] = useState<string>(
    MIND_PROGRAMMING_QUESTION_CATEGORIES[0].questions[0],
  );
  const [customIntention, setCustomIntention] = useState<string>('');
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const [drawnCardId, setDrawnCardId] = useState<number | null>(() => loadSavedCardId());
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [phase, setPhase] = useState<ShakerPhase>(() =>
    loadSavedCardId() ? 'step3-result' : 'step1-focus',
  );
  const [shakeSeconds, setShakeSeconds] = useState<number>(0);
  const [candidateStickIds, setCandidateStickIds] = useState<number[]>([]);

  const [readOutLoudCount, setReadOutLoudCount] = useState<number>(0);
  const [copiedCard, setCopiedCard] = useState<boolean>(false);
  const [showAllKeywordsModal, setShowAllKeywordsModal] = useState<boolean>(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState<boolean>(true);
  const [confirmingReset, setConfirmingReset] = useState<boolean>(false);

  const shakeAudioTimerRef = useRef<number | null>(null);
  const shakeClockTimerRef = useRef<number | null>(null);
  const rightStageRef = useRef<HTMLDivElement | null>(null);

  const drawnCard: MindProgrammingCard | null = useMemo(
    () => (drawnCardId ? (allCards.find((c) => c.id === drawnCardId) ?? null) : null),
    [allCards, drawnCardId],
  );

  useEffect(() => {
    let active = true;
    fetchMindProgrammingOverrides().then((loaded) => {
      if (active) setOverrides(loaded);
    });
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  useEffect(() => {
    return subscribeSoundPreference((enabled) => setSoundOn(enabled));
  }, []);

  const stopShakeTimers = () => {
    if (shakeAudioTimerRef.current !== null) {
      window.clearInterval(shakeAudioTimerRef.current);
      shakeAudioTimerRef.current = null;
    }
    if (shakeClockTimerRef.current !== null) {
      window.clearInterval(shakeClockTimerRef.current);
      shakeClockTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopShakeTimers();
  }, []);

  const todayKey = getThailandDateKey();
  const practicedToday = practiceDays.includes(todayKey);
  const isBasicTier = membershipTierId === 'basic';
  const maxTrialsForTier = isBasicTier ? MAX_BASIC_TRIALS : MAX_FREE_TRIALS;
  const activeTrialsUsed = isBasicTier ? basicTrialsUsed : freeTrialsUsed;
  const trialsRemaining = Math.max(0, maxTrialsForTier - activeTrialsUsed);
  const isLockedForNewDraw = !isVipUnlocked && trialsRemaining === 0;

  const activeCategory = useMemo(
    () =>
      MIND_PROGRAMMING_QUESTION_CATEGORIES.find((cat) => cat.id === selectedCategoryId) ??
      MIND_PROGRAMMING_QUESTION_CATEGORIES[0],
    [selectedCategoryId],
  );

  const effectiveIntention = customIntention.trim() || selectedIntention;

  const currentStepNumber: 1 | 2 | 3 =
    phase === 'step1-focus' ? 1 : phase === 'step3-result' ? 3 : 2;

  const persistHistory = (next: DailyMindHistoryItem[]) => {
    setDailyHistory(next);
    try {
      localStorage.setItem(DAILY_HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSelectCategory = (catId: MindProgrammingQuestionCategory['id']) => {
    setSelectedCategoryId(catId);
    const found = MIND_PROGRAMMING_QUESTION_CATEGORIES.find((c) => c.id === catId);
    if (found && found.questions[0]) {
      setSelectedIntention(found.questions[0]);
      setCustomIntention('');
    }
  };

  const handleProceedToShaker = () => {
    if (isLockedForNewDraw) {
      onNotify?.(
        isBasicTier
          ? 'คุณใช้สิทธิ์สมาชิกพื้นฐานเปิดฟรีเซียมซีจิตเดิมแท้ครบ 7 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ'
          : 'คุณใช้สิทธิ์สมาชิกฟรีทดลองเซียมซีจิตเดิมแท้ครบ 3 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ',
      );
      onUpgradeClick();
      return;
    }
    stopShakeTimers();
    setCandidateStickIds([]);
    setShakeSeconds(0);
    setPhase('step2-ready');
    rightStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleStartShaking = () => {
    if (isLockedForNewDraw) {
      onNotify?.(
        isBasicTier
          ? 'คุณใช้สิทธิ์สมาชิกพื้นฐานเปิดฟรีเซียมซีจิตเดิมแท้ครบ 7 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ'
          : 'คุณใช้สิทธิ์สมาชิกฟรีทดลองเซียมซีจิตเดิมแท้ครบ 3 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ',
      );
      onUpgradeClick();
      return;
    }
    stopShakeTimers();
    setCandidateStickIds([]);
    setShakeSeconds(0);
    setPhase('step2-shaking');

    // Immediate first wooden bamboo rattle + repeating loop while shaking
    playSiemSiShakeRattle();
    shakeAudioTimerRef.current = window.setInterval(() => {
      playSiemSiShakeRattle();
    }, 290);

    shakeClockTimerRef.current = window.setInterval(() => {
      setShakeSeconds((prev) => prev + 1);
    }, 1000);
  };

  const handleStopShaking = () => {
    stopShakeTimers();
    playSiemSiStickDrop();

    // Pick 3 distinct candidate sticks from the 99 cards so the user chooses 1 stick by intuition
    const pool =
      drawnCard && allCards.length > 3
        ? allCards.filter((c) => c.id !== drawnCard.id)
        : [...allCards];
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const threeIds = shuffled.slice(0, 3).map((c) => c.id);
    setCandidateStickIds(threeIds);
    setPhase('step2-pick');
  };

  const handleSelectStick = (pickedId: number) => {
    const picked = allCards.find((c) => c.id === pickedId) ?? allCards[0];
    if (!picked) return;

    playCardFlipReveal(1);
    setDrawnCardId(picked.id);
    setReadOutLoudCount(0);
    setCopiedCard(false);
    setCandidateStickIds([]);
    setPhase('step3-result');

    try {
      localStorage.setItem(SAVED_CARD_STORAGE_KEY, String(picked.id));
    } catch {
      // Ignore storage errors
    }

    // Record into daily history log
    const historyEntry: DailyMindHistoryItem = {
      id: `mp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      dateKey: todayKey,
      drawnAtIso: new Date().toISOString(),
      cardId: picked.id,
      keyword: picked.keyword,
      intention: effectiveIntention,
      readRounds: 0,
    };
    setActiveHistoryId(historyEntry.id);
    persistHistory([historyEntry, ...dailyHistory].slice(0, 60));

    if (!isVipUnlocked) {
      if (isBasicTier) {
        const nextTrials = Math.min(MAX_BASIC_TRIALS, basicTrialsUsed + 1);
        setBasicTrialsUsed(nextTrials);
        try {
          localStorage.setItem(BASIC_TRIAL_USED_STORAGE_KEY, String(nextTrials));
        } catch {
          // Ignore storage errors
        }
        if (nextTrials >= MAX_BASIC_TRIALS) {
          onNotify?.(
            'คุณใช้สิทธิ์สมาชิกพื้นฐานเปิดฟรีเซียมซีจิตเดิมแท้ครบ 7 ครั้งแล้วค่ะ อัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อเปิดใช้งานครบทั้ง 99 ชุดได้ไม่จำกัดทุกวันค่ะ',
          );
        }
      } else {
        const nextTrials = Math.min(MAX_FREE_TRIALS, freeTrialsUsed + 1);
        setFreeTrialsUsed(nextTrials);
        try {
          localStorage.setItem(FREE_TRIAL_USED_STORAGE_KEY, String(nextTrials));
        } catch {
          // Ignore storage errors
        }
        if (nextTrials >= MAX_FREE_TRIALS) {
          onNotify?.(
            'คุณใช้สิทธิ์สมาชิกฟรีทดลองเซียมซีจิตเดิมแท้ครบ 3 ครั้งแล้วค่ะ อัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อเปิดใช้งานครบทั้ง 99 ชุดได้ไม่จำกัดทุกวันค่ะ',
          );
        }
      }
    }
  };

  const handleMarkReadOutLoud = () => {
    const nextCount = Math.min(3, readOutLoudCount + 1);
    setReadOutLoudCount(nextCount);

    // Update read rounds inside the active daily history item
    if (activeHistoryId) {
      const updatedHistory = dailyHistory.map((item) =>
        item.id === activeHistoryId
          ? { ...item, readRounds: Math.max(item.readRounds, nextCount) }
          : item,
      );
      persistHistory(updatedHistory);
    }

    if (!practicedToday) {
      const nextDays = Array.from(new Set([...practiceDays, todayKey])).slice(-21);
      setPracticeDays(nextDays);
      try {
        localStorage.setItem(PRACTICE_DAYS_STORAGE_KEY, JSON.stringify(nextDays));
      } catch {
        // Ignore storage errors
      }
      onNotify?.(
        `บันทึกการฝึกอ่านออกเสียงโปรแกรมจิตวันนี้เรียบร้อยแล้วค่ะ (สะสม ${nextDays.length} / 21 วัน)`,
      );
    } else if (nextCount === 3) {
      onNotify?.('ยอดเยี่ยมมากค่ะ! คุณอ่านออกเสียงโปรแกรมจิตครบ 3 รอบแล้ว ขอให้วันนี้เปี่ยมด้วยพลังบวกนะคะ');
    }
  };

  const handleResetPracticeHistory = () => {
    stopShakeTimers();
    setPracticeDays([]);
    setDailyHistory([]);
    setDrawnCardId(null);
    setActiveHistoryId(null);
    setReadOutLoudCount(0);
    setCandidateStickIds([]);
    setConfirmingReset(false);
    setPhase('step1-focus');

    try {
      localStorage.removeItem(PRACTICE_DAYS_STORAGE_KEY);
      localStorage.removeItem(DAILY_HISTORY_STORAGE_KEY);
      localStorage.removeItem(SAVED_CARD_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    onNotify?.('ล้างประวัติการฝึกและรีเซ็ตเป็นวันที่ 1 ใหม่เรียบร้อยแล้วค่ะ พร้อมเริ่มต้นฝึกพลังคำพูดบวกครั้งใหม่ได้เลย');
  };

  const handleOpenHistoryItem = (item: DailyMindHistoryItem) => {
    stopShakeTimers();
    setDrawnCardId(item.cardId);
    setActiveHistoryId(item.id);
    setReadOutLoudCount(item.readRounds);
    setPhase('step3-result');
    try {
      localStorage.setItem(SAVED_CARD_STORAGE_KEY, String(item.cardId));
    } catch {
      // Ignore storage errors
    }
    rightStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCopyCardText = async () => {
    if (!drawnCard) return;
    const text = [
      `เซียมซีจิตเดิมแท้ — ชุดข้อความที่ ${drawnCard.id}/99`,
      effectiveIntention ? `วันนี้คุณมีคำถามว่า: ${effectiveIntention}` : '',
      `และคุณได้รับข้อความจากจิตเดิมแท้ว่า “${drawnCard.keyword}”`,
      '',
      `หมายถึง:`,
      drawnCard.reflectionText,
      '',
      `และพูดออกเสียงกับตัวเองว่า:`,
      `“${drawnCard.affirmationText}”`,
      '',
      `สิ่งที่ฉันควรทำคือ:`,
      `“${drawnCard.todayAction}”`,
      '',
      '— จิตเดิมแท้ (JITDERMTAE) · https://jitdermtae.com',
    ]
      .filter((line, idx) => line !== '' || idx > 1)
      .join('\n');

    const ok = await copyTextReliably(text);
    if (ok) {
      setCopiedCard(true);
      onNotify?.('คัดลอกชุดข้อความโปรแกรมจิตเรียบร้อยแล้วค่ะ เก็บไว้อ่านออกเสียงระหว่างวันได้เลย');
      window.setTimeout(() => setCopiedCard(false), 2500);
    }
  };

  return (
    <section
      id="mind-programming"
      className="theme-siemsi scroll-mt-28 border-y-2 border-[#E8AEAD] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Highlighted Section Header */}
        <div className="overflow-hidden rounded-2xl border-2 border-[#D4C7F4] bg-white shadow-xs">
          <div className="bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#117382] px-5 py-3 text-white sm:px-7">
            <p className="text-xs font-bold tracking-wide text-[#FFE89E] sm:text-sm">
              โปรแกรมจิตพลังคำพูดบวก · เขย่ากระบอกเซียมซี เลือกไม้ที่ดึงดูดใจ และฝึกอ่านออกเสียงให้จิตใต้สำนึกแข็งแรง
            </p>
          </div>

          <div className="flex flex-col gap-5 px-5 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-[#1A1342] sm:text-4xl">
                <span className="text-[#7A1FA2]">เซียมซีจิตเดิมแท้</span>{' '}
                <span className="text-[#1A1342]">—</span>{' '}
                <span className="text-[#0F6E7A]">การ์ดโปรแกรมจิต 99 ชุดข้อความ</span>
              </h2>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#3F366B] sm:text-base">
                ครบทั้ง <strong className="font-extrabold text-[#5E28A8]">99 ชุดข้อความพลังบวก</strong>{' '}
                · ทำสมาธิตั้งจิต เขย่ากระบอกเซียมซีจนใจนิ่ง กดหยุด เลือกไม้ และอ่านออกเสียงวันละ 1 ครั้ง ต่อเนื่อง{' '}
                <strong className="font-extrabold text-[#0F6E7A]">7–21 วัน</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowGuide((prev) => !prev)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#5D3EB2] bg-[#F5F0FF] px-4 text-sm font-bold text-[#3B1E82] transition-colors hover:bg-[#EAE0FF] whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 text-[#5D3EB2]" />
                <span>วิธีใช้ 5 ขั้นตอน & ปรัชญา</span>
                {showGuide ? (
                  <ChevronUp className="h-4 w-4 text-[#5D3EB2]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5D3EB2]" />
                )}
              </button>

              {isVipUnlocked && (
                <button
                  type="button"
                  onClick={() => setShowAllKeywordsModal(true)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#16818F] bg-[#E5F7F9] px-4 text-sm font-bold text-[#0F5963] transition-colors hover:bg-[#D2F0F4] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 text-[#117382]" />
                  <span>ดูรายชื่อครบ 99 พลังคำ</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Access Quota & 7-21 Day Practice Summary Strip */}
        <div
          className={`mt-5 flex flex-col gap-3 rounded-2xl border-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
            isVipUnlocked
              ? 'border-[#6BC2CC] bg-gradient-to-r from-[#E6F8F9] via-[#F2F7FF] to-[#FBF2FF]'
              : 'border-[#C7B3F0] bg-gradient-to-r from-[#F6F1FF] via-[#FFF9F2] to-[#F2F7FF]'
          }`}
        >
          <div className="text-sm sm:text-base">
            {isAdminUnlocked ? (
              <p className="font-bold text-[#8A3B00]">
                โหมดอาจารย์เปิดใช้งาน — ปลดล็อกเซียมซีจิตเดิมแท้ครบทั้ง 99 ชุดข้อความไม่จำกัดค่ะ
              </p>
            ) : membershipTierId === 'vip-lifetime' ? (
              <p className="font-bold text-[#0E5661]">
                สิทธิ์ VIP ตลอดชีพเปิดใช้งานสมบูรณ์ — เขย่าเซียมซีและฟังเสียงอ่านครบทั้ง 99 ชุดได้ไม่จำกัดทุกวันค่ะ
              </p>
            ) : isVipUnlocked ? (
              <p className="font-bold text-[#0E5661]">
                สิทธิ์สมาชิก VIP เปิดใช้งานสมบูรณ์ — เขย่าเซียมซีรับข้อความโปรแกรมจิต 99 ชุดได้ไม่จำกัดทุกวันค่ะ
              </p>
            ) : isBasicTier ? (
              <div className="space-y-1">
                <p className="font-bold text-[#1F1947]">
                  สิทธิ์สมาชิกพื้นฐาน (฿99/เดือน) เปิดฟรีเซียมซีจิตเดิมแท้ 99 ชุด:{' '}
                  <span className="rounded-lg bg-[#0F6E7A] px-2.5 py-0.5 text-sm font-extrabold text-[#FFE89E] tabular-nums">
                    เหลือ {trialsRemaining} / {MAX_BASIC_TRIALS} ครั้ง
                  </span>
                </p>
                <p className="text-xs font-medium text-[#4F457D] sm:text-sm">
                  เปิดฟรีได้ 7 ครั้ง จากนั้นอัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดทุกวันค่ะ
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="font-bold text-[#1F1947]">
                  สิทธิ์สมาชิกฟรี ทดลองเซียมซีจิตเดิมแท้:{' '}
                  <span className="rounded-lg bg-[#5B2EA8] px-2.5 py-0.5 text-sm font-extrabold text-[#FFE89E] tabular-nums">
                    เหลือ {trialsRemaining} / {MAX_FREE_TRIALS} ครั้ง
                  </span>
                </p>
                <p className="text-xs font-medium text-[#4F457D] sm:text-sm">
                  ทดลองฟรีได้ 3 ครั้ง จากนั้นอัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน เพื่อปลดล็อกครบ 99 ชุดไม่จำกัดทุกวันค่ะ
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[#C7DCE0] bg-white px-3.5 py-2 text-right">
              <p className="text-xs font-semibold text-[#5A5184]">สถิติฝึกอ่านต่อเนื่อง</p>
              <p className="text-base font-extrabold text-[#1A1342] tabular-nums">
                {practiceDays.length} / 21 วัน
                {practicedToday && (
                  <span className="ml-1.5 text-xs font-bold text-[#0F6E7A]">· ฝึกวันนี้แล้ว</span>
                )}
              </p>
            </div>
            {!isVipUnlocked && (
              <button
                type="button"
                onClick={onUpgradeClick}
                className="prism-gradient-btn inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
              >
                <Crown className="h-4 w-4" />
                <span>สมัคร VIP ฿299</span>
              </button>
            )}
          </div>
        </div>

        {/* 3-Step Sequential Journey Bar */}
        <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
          {(
            [
              {
                num: 1 as const,
                title: 'ขั้นที่ 1 · ทำสมาธิ & เลือกคำถาม',
                desc: 'หายใจลึกๆ เลือกหมวดคำถามนำทางหรือตั้งจิตเรื่องที่ต้องการ',
              },
              {
                num: 2 as const,
                title: 'ขั้นที่ 2 · เขย่ากระบอก & เลือกไม้',
                desc: 'กดเขย่ากระบอกเซียมซีจนพอใจ กดหยุด แล้วแตะเลือก 1 ไม้',
              },
              {
                num: 3 as const,
                title: 'ขั้นที่ 3 · อ่านออกเสียงโปรแกรมจิต',
                desc: 'รับชุดข้อความ ฟังเสียงอ่านนำ และฝึกอ่านออกเสียง 1–3 รอบ',
              },
            ] as const
          ).map((step) => {
            const isActive = currentStepNumber === step.num;
            const isCompleted = currentStepNumber > step.num;
            return (
              <div
                key={step.num}
                className={`rounded-2xl border-2 px-4 py-3.5 transition-colors ${
                  isActive
                    ? 'border-[#6D28D9] bg-gradient-to-r from-[#F4EEFF] to-[#EBF9FA] shadow-2xs'
                    : isCompleted
                      ? 'border-[#7ED0D8] bg-[#EFFBFC]'
                      : 'border-[#E2DCF5] bg-white/90'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                      isActive
                        ? 'bg-[#6D28D9] text-[#FFE89E]'
                        : isCompleted
                          ? 'bg-[#0F6E7A] text-white'
                          : 'bg-[#E9E4F8] text-[#5B4F8A]'
                    }`}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : step.num}
                  </span>
                  <p
                    className={`text-xs font-extrabold sm:text-sm ${
                      isActive
                        ? 'text-[#3B1578]'
                        : isCompleted
                          ? 'text-[#0E5963]'
                          : 'text-[#4B427A]'
                    }`}
                  >
                    {step.title}
                  </p>
                </div>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#574D84]">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Collapsible Philosophy & 5-Step Guide */}
        {showGuide && (
          <div className="mt-5 overflow-hidden rounded-2xl border-2 border-[#CFC2F2] bg-white shadow-xs">
            <div className="grid lg:grid-cols-12">
              <div className="bg-[#FAF7FF] p-6 sm:p-7 lg:col-span-6">
                <p className="text-xs font-extrabold tracking-wide text-[#9A1B96] uppercase">
                  {MIND_PROGRAMMING_INTRO.brandThai} ({MIND_PROGRAMMING_INTRO.brandEn})
                </p>
                <h3 className="mt-1.5 font-display text-xl font-extrabold text-[#1F1947]">
                  แก่นปรัชญา “จิตเดิมแท้”
                </h3>
                <div className="mt-3.5 space-y-3 text-sm font-medium leading-relaxed text-[#332A5F] sm:text-[15px]">
                  {MIND_PROGRAMMING_INTRO.philosophyParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>

              <div className="border-t-2 border-[#E3DCFA] bg-[#F2FBFB] p-6 sm:p-7 lg:col-span-6 lg:border-t-0 lg:border-l-2">
                <p className="text-xs font-extrabold tracking-wide text-[#0F6E7A] uppercase">
                  แนวทางฝึกปฏิบัติ 5 ขั้นตอน
                </p>
                <h3 className="mt-1.5 font-display text-xl font-extrabold text-[#0E3940]">
                  {MIND_PROGRAMMING_INTRO.usageHeadline}
                </h3>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#24535B] sm:text-[15px]">
                  {MIND_PROGRAMMING_INTRO.usageIntro}
                </p>
                <ol className="mt-4 space-y-3 text-sm font-medium text-[#153A42] sm:text-[15px]">
                  {MIND_PROGRAMMING_INTRO.usageSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F6E7A] text-xs font-extrabold text-white tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* Main 2-Column Interactive Workspace */}
        <div className="mt-7 grid items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Step 1 — Pre-Draw Mindfulness & Guided Intention Selector */}
          <div className="overflow-hidden rounded-2xl border-2 border-[#D2C7F2] bg-white shadow-xs lg:col-span-5">
            <div className="bg-[#34267D] px-6 py-4 text-white">
              <p className="text-xs font-extrabold tracking-wide text-[#FFE89E]">
                ขั้นตอนที่ 1 · ทำสมาธิและตั้งจิต
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                จดจ่อลมหายใจและเลือกคำถามนำทาง
              </h3>
            </div>

            <div className="p-6 sm:p-7">
              <p className="rounded-xl border border-[#DFD8F7] bg-[#F7F4FF] px-4 py-3.5 text-sm font-medium leading-relaxed text-[#2C235B] sm:text-[15px]">
                {MIND_PROGRAMMING_INTRO.preDrawMindfulnessNote}
              </p>

              {/* 4 Question Categories Segmented Control */}
              <div className="mt-6">
                <p className="text-sm font-extrabold text-[#0F6E7A]">
                  เลือกตัวอย่างคำถามนำทาง (4 หมวด)
                </p>
                <div
                  role="tablist"
                  aria-label="หมวดคำถามตั้งจิต"
                  className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EAE4FA] p-1.5"
                >
                  {MIND_PROGRAMMING_QUESTION_CATEGORIES.map((cat) => {
                    const active = cat.id === selectedCategoryId;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectCategory(cat.id)}
                        className={`h-10 rounded-lg px-2.5 text-xs font-bold transition-colors whitespace-nowrap sm:text-sm ${
                          active
                            ? 'bg-[#462B9A] text-white shadow-xs'
                            : 'text-[#392E6D] hover:bg-white/70 hover:text-[#1A1342]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3.5 space-y-2.5">
                  {activeCategory.questions.map((q, idx) => {
                    const isPicked = !customIntention.trim() && selectedIntention === q;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedIntention(q);
                          setCustomIntention('');
                        }}
                        className={`w-full rounded-xl border-2 px-4 py-3 text-left text-sm leading-relaxed transition-colors ${
                          isPicked
                            ? 'border-[#5D33B3] bg-[#F2ECFF] font-bold text-[#1F1554]'
                            : 'border-[#E6E0F7] bg-[#FCFBFF] font-medium text-[#3D3469] hover:border-[#B9A7EC]'
                        }`}
                      >
                        <span
                          className={`mr-1.5 font-extrabold ${
                            isPicked ? 'text-[#7A1FA2]' : 'text-[#5A4F96]'
                          }`}
                        >
                          {idx + 1}.
                        </span>
                        {q}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="mind-programming-custom-intention"
                    className="block text-sm font-bold text-[#2A205C]"
                  >
                    หรือพิมพ์เรื่องที่ต้องการแนวทางด้วยตัวเอง (ไม่บังคับ)
                  </label>
                  <input
                    id="mind-programming-custom-intention"
                    type="text"
                    value={customIntention}
                    onChange={(e) => setCustomIntention(e.target.value)}
                    placeholder="เช่น วันนี้ฉันควรใช้พลังใจด้านไหนเพื่อสร้างความสำเร็จอย่างราบรื่น"
                    className="mt-2 h-12 w-full rounded-xl border-2 border-[#CFC5EF] bg-white px-4 text-sm font-medium text-[#1A1342] placeholder:text-[#8A80B8] focus:border-[#5D33B3] focus:outline-none"
                  />
                </div>
              </div>

              {/* Step 1 -> Step 2 Proceed Action or VIP Upgrade Gate */}
              <div className="mt-6 border-t-2 border-[#EDE8FA] pt-5">
                {isLockedForNewDraw ? (
                  <div className="rounded-xl border-2 border-[#D49FE3] bg-[#FDF5FF] p-4">
                    <div className="flex items-start gap-3">
                      <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#8B1F9E]" />
                      <div className="text-sm leading-relaxed text-[#35265E]">
                        <p className="font-extrabold text-[#1F1554]">
                          {isBasicTier
                            ? 'คุณใช้สิทธิ์สมาชิกพื้นฐานเปิดฟรีครบ 7 ครั้งแล้วค่ะ'
                            : 'คุณใช้สิทธิ์สมาชิกฟรีทดลองครบ 3 ครั้งแล้วค่ะ'}
                        </p>
                        <p className="mt-1">
                          อัปเกรดเป็น <strong className="text-[#8B1F9E]">VIP รายเดือน 299 บาท/เดือน</strong> เพื่อปลดล็อกกระบอกเซียมซีจิตเดิมแท้ครบทั้ง 99 ชุดข้อความ เขย่าและฟังเสียงอ่านได้ทุกวันไม่จำกัด พร้อมสิทธิ์เปิดไพ่ไม่จำกัดค่ะ
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onUpgradeClick}
                      className="prism-gradient-btn mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
                    >
                      <Crown className="h-4 w-4" />
                      <span>อัปเกรดเป็น VIP รายเดือน 299 บาท/เดือน</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleProceedToShaker}
                    className="prism-gradient-btn inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl px-6 text-base font-bold text-white shadow-md transition-transform duration-150 hover:scale-[1.01] whitespace-nowrap"
                  >
                    <span>พร้อมแล้ว · ไปขั้นที่ 2 เขย่ากระบอกเซียมซี</span>
                    <ArrowRight className="h-5 w-5" />
                  </button>
                )}
                <p className="mt-3 text-center text-xs font-medium text-[#544B82]">
                  {MIND_PROGRAMMING_INTRO.dailyPracticeNote}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Step 2 (Interactive Siem Si Cylinder Shaker + Pick Stick) & Step 3 (Drawn Card Result) */}
          <div ref={rightStageRef} className="lg:col-span-7">
            {phase === 'step3-result' && drawnCard ? (
              <article className="overflow-hidden rounded-2xl border-2 border-[#C8BCEF] bg-white shadow-md">
                {/* Vivid Jewel-Toned Card Banner */}
                <div className="bg-gradient-to-br from-[#231654] via-[#51258F] to-[#0F6E7D] px-6 py-7 text-white sm:px-8 sm:py-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 pb-3.5 text-xs sm:text-sm">
                    <span className="font-extrabold tracking-wide text-[#FFE89E] tabular-nums">
                      ขั้นตอนที่ 3 · ไม้เซียมซีหมายเลข {String(drawnCard.id).padStart(2, '0')} / 99
                    </span>
                    <span className="rounded-lg bg-white/15 px-3 py-1 text-xs font-bold text-[#E6FAFC]">
                      {drawnCard.source === 'teacher-original'
                        ? 'ต้นฉบับอาจารย์วนีย์ณัท'
                        : 'ชุดขยายพลังบวกจิตเดิมแท้'}
                    </span>
                  </div>

                  {effectiveIntention && (
                    <div className="mt-4 rounded-xl bg-white/12 px-4 py-2.5 text-xs font-medium leading-relaxed text-[#EEFBFD] sm:text-sm">
                      <span className="font-extrabold text-[#FFE89E]">วันนี้คุณมีคำถามว่า:</span>{' '}
                      “{effectiveIntention}”
                    </div>
                  )}

                  <p className="mt-5 text-xs font-bold tracking-wide text-[#B9F2F7] sm:text-sm">
                    และคุณได้รับข้อความจากจิตเดิมแท้ว่า
                  </p>
                  <h3 className="mt-1.5 font-display leading-tight">
                    <span className="mr-2 text-xl font-bold text-white/90 sm:text-2xl">คำว่า</span>
                    <span className="text-3xl font-extrabold tracking-tight text-[#FFE89E] sm:text-5xl">
                      “{drawnCard.keyword}”
                    </span>
                  </h3>
                </div>

                {/* Card Content Body with Distinct Color Bands & Natural Self-Dialogue Flow */}
                <div className="space-y-6 p-5 sm:p-7">
                  {/* 01. Today's Reflection Message — Royal Indigo Band */}
                  <div className="overflow-hidden rounded-2xl border-2 border-[#C5CEF7] bg-[#F5F7FF]">
                    <div className="flex items-center gap-2.5 bg-[#2B3696] px-4 py-2.5 text-white sm:px-5">
                      <span className="text-sm font-extrabold text-[#FFE89E] tabular-nums">01</span>
                      <p className="text-sm font-bold sm:text-base">
                        หมายถึง… (ข้อความจากจิตเดิมแท้ถึงตัวคุณ)
                      </p>
                    </div>
                    <div className="px-5 py-5 sm:px-6">
                      <p className="text-base font-medium leading-[1.9] text-[#1A1442] sm:text-lg">
                        <span className="mr-1.5 font-extrabold text-[#2B3696]">หมายถึง</span>
                        {drawnCard.reflectionText}
                      </p>
                    </div>
                  </div>

                  {/* 02. Spoken Affirmation Box — Signature Plum & Gold Emphasis Band */}
                  <div className="overflow-hidden rounded-2xl border-2 border-[#C77CD9] bg-gradient-to-br from-[#FFF7FF] via-[#FFFDF7] to-[#F5EEFF] shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#7A1FA2] via-[#5E2BA8] to-[#8C22A6] px-4 py-3 text-white sm:px-5">
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-extrabold text-[#FFE89E] tabular-nums">02</span>
                        <p className="text-sm font-bold sm:text-base">
                          และพูดออกเสียงคุยกับตัวเองให้ชัดเจน
                        </p>
                      </div>

                      <ReadingVoiceButton
                        readingKey={`mind-${drawnCard.id}-${effectiveIntention.slice(0, 30)}-${drawnCard.affirmationText.slice(0, 20)}`}
                        getSpeechText={() =>
                          buildMindProgrammingSpeechScript(drawnCard, effectiveIntention)
                        }
                        idleLabel="ฟังเสียงอ่านนำทั้งชุด (เสียงไทยชัดเจน)"
                        variant="banner"
                      />
                    </div>

                    <div className="px-5 py-6 sm:px-7">
                      <p className="mb-2 text-xs font-extrabold tracking-wide text-[#8E24AA] sm:text-sm">
                        และพูดกับตัวเองด้วยน้ำเสียงมั่นใจว่า…
                      </p>
                      <p className="font-display text-xl font-bold leading-[1.85] text-[#240D48] sm:text-[26px]">
                        “{renderHighlightedAffirmation(drawnCard.affirmationText, drawnCard.keyword)}”
                      </p>

                      {/* Interactive Read-Aloud Counter (1-3 rounds) */}
                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#E6D4F4] pt-4">
                        <div className="text-xs sm:text-sm">
                          <p className="font-bold text-[#2D175A]">
                            ฝึกอ่านออกเสียงแล้ว:{' '}
                            <span className="rounded-md bg-[#6B21A8] px-2 py-0.5 font-extrabold text-[#FFE89E] tabular-nums">
                              {readOutLoudCount} / 3 รอบ
                            </span>
                          </p>
                          <p className="mt-1 text-xs font-medium text-[#5A4684]">
                            อ่านออกเสียงให้ตัวเองฟังเสมือนกำลังคุยกับตัวเองด้วยความรักและความมั่นใจทุกคำ
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleMarkReadOutLoud}
                          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F6E7A] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0B5761] whitespace-nowrap"
                        >
                          <Check className="h-4 w-4" />
                          <span>
                            {readOutLoudCount >= 3
                              ? 'อ่านครบ 3 รอบแล้ว (บันทึกวันนี้เรียบร้อย)'
                              : 'ฉันอ่านออกเสียงแล้ว (+1 รอบ)'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 03. Today's Concrete Action — Vivid Emerald-Teal Band */}
                  <div className="overflow-hidden rounded-2xl border-2 border-[#7ED0D8] bg-[#EBF9FA]">
                    <div className="flex items-center gap-2.5 bg-[#0F6E7A] px-4 py-2.5 text-white sm:px-5">
                      <span className="text-sm font-extrabold text-[#FFE89E] tabular-nums">03</span>
                      <p className="text-sm font-bold sm:text-base">สิ่งที่ฉันควรทำในวันนี้คือ…</p>
                    </div>
                    <div className="px-5 py-5 sm:px-6">
                      <p className="text-base font-semibold leading-[1.85] text-[#0D3940] sm:text-lg">
                        <span className="mr-1.5 font-extrabold text-[#0F6E7A]">สิ่งที่ฉันควรทำคือ</span>
                        “{drawnCard.todayAction}”
                      </p>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#ECE6FA] pt-5">
                    <button
                      type="button"
                      onClick={handleCopyCardText}
                      className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#CFC5EF] bg-white px-4 text-sm font-bold text-[#2D2166] transition-colors hover:border-[#5D33B3] hover:bg-[#F5F0FF] whitespace-nowrap"
                    >
                      {copiedCard ? (
                        <>
                          <Check className="h-4 w-4 text-[#0F6E7A]" />
                          <span>คัดลอกข้อความแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 text-[#5D33B3]" />
                          <span>คัดลอกเก็บไว้อ่านระหว่างวัน</span>
                        </>
                      )}
                    </button>

                    {!isLockedForNewDraw ? (
                      <button
                        type="button"
                        onClick={handleProceedToShaker}
                        className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#16818F] bg-[#E5F7F9] px-5 text-sm font-bold text-[#0F5963] transition-colors hover:bg-[#D1EFF4] whitespace-nowrap"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>เขย่ากระบอกเซียมซีเปิดใหม่</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onUpgradeClick}
                        className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
                      >
                        <Crown className="h-4 w-4" />
                        <span>อัปเกรด VIP รายเดือน 299 บ./เดือน</span>
                      </button>
                    )}
                  </div>

                  {isLockedForNewDraw && (
                    <div className="rounded-xl border-2 border-[#D49FE3] bg-[#FDF5FF] px-4 py-3.5 text-sm text-[#35265E]">
                      <p className="font-extrabold text-[#6E188F]">
                        {isBasicTier
                          ? 'ครบสิทธิ์สมาชิกพื้นฐานเปิดฟรี 7 ครั้งแล้วค่ะ'
                          : 'ครบสิทธิ์สมาชิกฟรีทดลอง 3 ครั้งแล้วค่ะ'}
                      </p>
                      <p className="mt-1 leading-relaxed">
                        ต้องการเขย่าเซียมซีจิตเดิมแท้ครบทั้ง 99 ชุดข้อความและฟังเสียงอ่านนำต่อทุกวันไม่จำกัด แนะนำอัปเกรดเป็น <strong>VIP รายเดือน 299 บาท/เดือน</strong> ได้เลยค่ะ
                      </p>
                    </div>
                  )}
                </div>
              </article>
            ) : (
              /* Interactive Siem Si Cylinder Shaker Stage (Step 1 Waiting / Step 2 Ready / Step 2 Shaking / Step 2 Pick 1 of 3 Sticks) */
              <div className="overflow-hidden rounded-2xl border-2 border-[#CFC4F2] bg-white shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#281A63] via-[#51258F] to-[#0F6E7D] px-6 py-4 text-white">
                  <div>
                    <p className="text-xs font-extrabold tracking-wide text-[#FFE89E]">
                      {phase === 'step1-focus'
                        ? 'เตรียมพร้อมเขย่ากระบอกเซียมซี'
                        : phase === 'step2-shaking'
                          ? 'ขั้นตอนที่ 2 · กำลังเขย่ากระบอกเซียมซี'
                          : phase === 'step2-pick'
                            ? 'ขั้นตอนที่ 2 · แตะเลือก 1 ไม้เซียมซีที่ดึงดูดใจ'
                            : 'ขั้นตอนที่ 2 · เขย่ากระบอกเซียมซีจิตเดิมแท้'}
                    </p>
                    <h3 className="mt-0.5 font-display text-xl font-extrabold text-white sm:text-2xl">
                      กระบอกเซียมซีจิตเดิมแท้ 99 พลังคำ
                    </h3>
                  </div>

                  {/* Sound Effects Mute/Unmute Toggle */}
                  <button
                    type="button"
                    onClick={() => toggleSoundEnabled()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3 text-xs font-bold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
                  >
                    {soundOn ? (
                      <>
                        <Volume2 className="h-4 w-4 text-[#FFE89E]" />
                        <span>เสียงเขย่า: เปิด</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-4 w-4 text-white/80" />
                        <span>เสียงเขย่า: ปิด</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-gradient-to-b from-[#FAF7FF] via-white to-[#F2FAFB] px-6 py-7 sm:px-8">
                  {/* Show current intention reminder */}
                  <div className="mb-5 rounded-xl border border-[#DFD6F7] bg-white px-4 py-3 text-center">
                    <p className="text-[11px] font-extrabold text-[#7A1FA2]">คำถามนำทางที่คุณตั้งจิตไว้</p>
                    <p className="mt-0.5 text-sm font-bold text-[#1F1554] sm:text-base">
                      “{effectiveIntention}”
                    </p>
                  </div>

                  {/* Phase: Pick 1 of 3 Popped Fortune Sticks */}
                  {phase === 'step2-pick' && candidateStickIds.length > 0 ? (
                    <div className="py-3 text-center">
                      <p className="font-display text-lg font-extrabold text-[#1F1554] sm:text-xl">
                        หยุดเขย่าเรียบร้อยแล้ว · ไม้เซียมซี 3 ไม้ลอยเด่นขึ้นมา
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#4F457D]">
                        หลับตาหายใจเข้าลึกๆ 1 ครั้ง แล้วแตะเลือก <strong>1 ไม้ที่ดึงดูดใจคุณมากที่สุด</strong> เพื่อเปิดอ่านชุดข้อความค่ะ
                      </p>

                      <div className="mt-7 grid grid-cols-3 gap-3 sm:gap-5">
                        {candidateStickIds.map((stickCardId, idx) => (
                          <button
                            key={stickCardId}
                            type="button"
                            onClick={() => handleSelectStick(stickCardId)}
                            style={{ animationDelay: `${idx * 90}ms` }}
                            className="animate-siemsi-rise group flex flex-col items-center rounded-2xl border-2 border-[#D4B46A] bg-gradient-to-b from-[#FFFDF4] via-[#FFF6D6] to-[#F7E3A8] px-3 py-5 shadow-sm transition-all duration-200 hover:-translate-y-1.5 hover:border-[#7A1FA2] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-[#7A1FA2]"
                          >
                            {/* Bamboo Stick Graphic */}
                            <div className="relative flex h-28 w-10 flex-col items-center justify-between rounded-t-xl rounded-b-md border-2 border-[#B38028] bg-gradient-to-r from-[#E8BD70] via-[#FFF3CC] to-[#D6A14A] py-2 shadow-inner transition-transform group-hover:scale-105">
                              <span className="h-4 w-6 rounded-sm bg-[#8D1F9E]" />
                              <span className="font-display text-base font-extrabold text-[#4E2278]">
                                ?
                              </span>
                              <span className="text-[9px] font-bold text-[#6E470A]">จิตเดิมแท้</span>
                            </div>

                            <span className="mt-3.5 inline-flex items-center gap-1 rounded-lg bg-[#4A1C88] px-3 py-1 text-xs font-extrabold text-[#FFE89E] group-hover:bg-[#7A1FA2]">
                              <Hand className="h-3.5 w-3.5" />
                              <span>เลือกไม้ที่ {idx + 1}</span>
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="mt-6">
                        <button
                          type="button"
                          onClick={handleStartShaking}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#CFC5EF] bg-white px-4 text-xs font-bold text-[#46397A] hover:bg-[#F5F0FF]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>ขอเขย่ากระบอกใหม่อีกครั้ง</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Cylinder Visual + Start / Stop Shake Controls */
                    <div className="flex flex-col items-center text-center">
                      <SiemSiCylinderVisual
                        isShaking={phase === 'step2-shaking'}
                        stickCountLabel={
                          phase === 'step2-shaking'
                            ? `กำลังเขย่ากระบอกเซียมซี (${shakeSeconds} วินาที)...`
                            : 'บรรจุไม้เซียมซีพลังคำบวก 99 ชุด'
                        }
                      />

                      <div className="mt-4 max-w-md">
                        {phase === 'step2-shaking' ? (
                          <>
                            <p className="font-display text-lg font-extrabold text-[#6E188F]">
                              กำลังเขย่ากระบอกเซียมซี… ทำจิตให้นิ่งและจดจ่อ
                            </p>
                            <p className="mt-1 text-sm font-medium text-[#4D437B]">
                              เขย่าต่อได้นานเท่าที่พอใจ เมื่อรู้สึกว่าจิตนิ่งและพร้อมแล้ว กดปุ่ม <strong>“หยุดเขย่า”</strong> ได้เลยค่ะ
                            </p>
                          </>
                        ) : phase === 'step1-focus' ? (
                          <>
                            <p className="font-display text-lg font-extrabold text-[#1F1554]">
                              เริ่มจากขั้นที่ 1 ด้านซ้าย หรือกดเขย่ากระบอกเซียมซีได้เลยค่ะ
                            </p>
                            <p className="mt-1 text-sm font-medium text-[#4D437B]">
                              เลือกคำถามนำทางที่ตรงกับใจคุณก่อน จากนั้นกด <strong>“เริ่มเขย่ากระบอกเซียมซี”</strong> จะมีเสียงไม้เซียมซีกระทบกันเหมือนเขย่าจริงค่ะ
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-display text-lg font-extrabold text-[#1F1554]">
                              ตั้งจิตเรียบร้อยแล้ว · กดเริ่มเขย่ากระบอกเซียมซีได้เลยค่ะ
                            </p>
                            <p className="mt-1 text-sm font-medium text-[#4D437B]">
                              กดเขย่าจนใจนิ่งและพอใจ จากนั้นกด <strong>“หยุดเขย่า”</strong> แล้วเลือกไม้เซียมซีที่ดึงดูดใจคุณค่ะ
                            </p>
                          </>
                        )}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        {phase === 'step2-shaking' ? (
                          <button
                            type="button"
                            onClick={handleStopShaking}
                            className="inline-flex h-13 items-center gap-2.5 rounded-xl border-2 border-[#0F6E7A] bg-[#0F6E7A] px-8 text-base font-extrabold text-white shadow-md transition-transform hover:scale-[1.02] hover:bg-[#0B5761] whitespace-nowrap"
                          >
                            <Square className="h-4 w-4 fill-current text-[#FFE89E]" />
                            <span>หยุดเขย่า & เลือกไม้เซียมซี</span>
                          </button>
                        ) : isLockedForNewDraw ? (
                          <button
                            type="button"
                            onClick={onUpgradeClick}
                            className="prism-gradient-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-sm whitespace-nowrap"
                          >
                            <Crown className="h-4 w-4" />
                            <span>อัปเกรด VIP ฿299 เพื่อเขย่าไม่จำกัด</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStartShaking}
                            className="prism-gradient-btn inline-flex h-13 items-center gap-2.5 rounded-xl px-8 text-base font-extrabold text-white shadow-md transition-transform hover:scale-[1.02] whitespace-nowrap"
                          >
                            <Play className="h-4 w-4 fill-current text-[#FFE89E]" />
                            <span>เริ่มเขย่ากระบอกเซียมซี</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Daily History & Reset Practice Progress Panel */}
        <div className="mt-8 overflow-hidden rounded-2xl border-2 border-[#D4CBF0] bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4F0FD] px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={() => setShowHistoryDrawer((prev) => !prev)}
              className="flex items-center gap-2.5 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4A208C] text-[#FFE89E]">
                <History className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#1F1554] sm:text-base">
                  ประวัติการเปิดเซียมซีจิตเดิมแท้รายวัน ({dailyHistory.length} รายการ)
                </p>
                <p className="text-xs font-medium text-[#574D84]">
                  ย้อนดูข้อความที่เปิดได้ในวันก่อนๆ แตะเพื่อกลับมาอ่านหรือฟังเสียงซ้ำได้ทันที
                </p>
              </div>
              {showHistoryDrawer ? (
                <ChevronUp className="ml-1 h-4 w-4 text-[#5D33B3]" />
              ) : (
                <ChevronDown className="ml-1 h-4 w-4 text-[#5D33B3]" />
              )}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {confirmingReset ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#E6B3B3] bg-[#FFF5F5] px-3 py-1.5">
                  <span className="text-xs font-bold text-[#9B1C1C]">
                    ยืนยันล้างประวัติและเริ่มนับวันที่ 1 ใหม่?
                  </span>
                  <button
                    type="button"
                    onClick={handleResetPracticeHistory}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#B91C1C] px-3 text-xs font-bold text-white hover:bg-[#991B1B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ยืนยันล้างเริ่มใหม่</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="inline-flex h-8 items-center rounded-lg border border-[#D4C9E8] bg-white px-3 text-xs font-bold text-[#473A72]"
                  >
                    ยกเลิก
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  disabled={dailyHistory.length === 0 && practiceDays.length === 0 && !drawnCardId}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D8CEF2] bg-white px-3.5 text-xs font-bold text-[#5C3A8C] transition-colors hover:border-[#C04868] hover:bg-[#FFF5F8] hover:text-[#9B1C3A] disabled:opacity-45 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>ล้างข้อมูลเริ่มฝึกใหม่ (วันที่ 1)</span>
                </button>
              )}
            </div>
          </div>

          {showHistoryDrawer && (
            <div className="p-5 sm:p-6">
              {dailyHistory.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#D8D1F0] bg-[#FAF8FF] px-4 py-6 text-center text-sm font-medium text-[#5F558B]">
                  ยังไม่มีประวัติการเปิดเซียมซีจิตเดิมแท้ค่ะ — เขย่ากระบอกและเลือกไม้เซียมซีเพื่อบันทึกวันแรกของคุณได้เลย
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {dailyHistory.slice(0, 12).map((item) => {
                    const isCurrent = item.id === activeHistoryId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenHistoryItem(item)}
                        className={`flex flex-col justify-between rounded-xl border-2 p-4 text-left transition-colors ${
                          isCurrent
                            ? 'border-[#6D28D9] bg-[#F5F0FF]'
                            : 'border-[#E5DFF6] bg-[#FCFBFF] hover:border-[#7A1FA2] hover:bg-[#F8F3FF]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#5D528A]">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3.5 w-3.5 text-[#0F6E7A]" />
                              {formatThaiDateTime(item.drawnAtIso)}
                            </span>
                            <span className="rounded-md bg-[#EAE2FA] px-2 py-0.5 text-[#4A1C88] tabular-nums">
                              #{String(item.cardId).padStart(2, '0')}
                            </span>
                          </div>
                          <p className="mt-2 font-display text-base font-extrabold text-[#1F1554]">
                            คำว่า “<span className="text-[#7A1FA2]">{item.keyword}</span>”
                          </p>
                          {item.intention && (
                            <p className="mt-1 line-clamp-2 text-xs font-medium text-[#574D84]">
                              เรื่องที่ตั้งจิต: {item.intention}
                            </p>
                          )}
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-[#ECE7FA] pt-2 text-[11px] font-bold">
                          <span
                            className={
                              item.readRounds >= 3 ? 'text-[#0F6E7A]' : 'text-[#6D28D9]'
                            }
                          >
                            ฝึกอ่านออกเสียง {item.readRounds} / 3 รอบ
                          </span>
                          <span className="text-[#5B2EA8]">แตะเปิดอ่าน →</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* VIP / Admin Modal: Browse All 99 Keywords */}
      {showAllKeywordsModal && isVipUnlocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="รายชื่อครบ 99 พลังคำโปรแกรมจิต"
          onClick={() => setShowAllKeywordsModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F2D]/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#281A63] via-[#51258F] to-[#0F6E7D] px-6 py-4 text-white">
              <div>
                <p className="text-xs font-bold text-[#FFE89E]">สิทธิ์ VIP / โหมดอาจารย์</p>
                <h4 className="text-lg font-extrabold text-white">
                  รายชื่อชุดข้อความโปรแกรมจิตครบทั้ง 99 พลังคำ
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowAllKeywordsModal(false)}
                className="rounded-xl border border-white/30 bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
              >
                ปิดหน้าต่าง
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              <p className="mb-4 rounded-xl border border-[#DFD8F7] bg-[#F7F4FF] px-4 py-3 text-sm font-medium text-[#352B66]">
                <strong className="text-[#7A1FA2]">ชุดที่ 1–43</strong> คือต้นฉบับการ์ดโปรแกรมจิตของอาจารย์วนีย์ณัท ·{' '}
                <strong className="text-[#0F6E7A]">ชุดที่ 44–99</strong> คือชุดขยายพลังบวกจิตเดิมแท้ (แตะคำใดก็ได้เพื่อเปิดอ่านและฟังเสียงอ่านทันที)
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {allCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      stopShakeTimers();
                      setDrawnCardId(card.id);
                      setActiveHistoryId(null);
                      setReadOutLoudCount(0);
                      setPhase('step3-result');
                      setShowAllKeywordsModal(false);
                      try {
                        localStorage.setItem(SAVED_CARD_STORAGE_KEY, String(card.id));
                      } catch {
                        // Ignore storage errors
                      }
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                      card.source === 'teacher-original'
                        ? 'border-[#DFCDF7] bg-[#FAF6FF] hover:border-[#7A1FA2] hover:bg-[#F3E8FF]'
                        : 'border-[#C6E5EA] bg-[#F2FAFB] hover:border-[#0F6E7A] hover:bg-[#E2F5F7]'
                    }`}
                  >
                    <span className="truncate text-sm font-bold text-[#1A1442]">
                      <span
                        className={`mr-1.5 font-extrabold tabular-nums ${
                          card.source === 'teacher-original' ? 'text-[#7A1FA2]' : 'text-[#0F6E7A]'
                        }`}
                      >
                        {String(card.id).padStart(2, '0')}.
                      </span>
                      {card.keyword}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
