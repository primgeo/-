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
  Share2,
  Sparkles,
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
  playBreathExhaleChime,
  playBreathInhaleChime,
  playBreathSecondTick,
  playCardFlipReveal,
  playLotusOrbsRevealChime,
  subscribeSoundPreference,
  toggleSoundEnabled,
  unlockAudioEngine,
} from '../services/soundEffects';
import { MembershipTier } from '../types/jitdermtae';
import { ReadingVoiceButton } from './ReadingVoiceButton';
import { ShareSiemSiImageModal } from './ShareSiemSiImageModal';

interface MindProgrammingSectionProps {
  membershipTierId: MembershipTier['id'];
  isAdminUnlocked?: boolean;
  isFreeTrialExpired?: boolean;
  requiresGuestRegistration?: boolean;
  onPromptRegister?: (reason: string) => void;
  refreshTrigger?: number;
  brandThai?: string;
  logoUrl?: string;
  contactLineLabel?: string;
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
 * Delicate Sacred Lotus SVG Mark used inside the Luminous Square Breath Frame and 3 Choice Chambers.
 */
const SacredLotusMark: React.FC<{
  petalPrimary: string;
  petalSecondary: string;
  coreColor: string;
  className?: string;
}> = ({ petalPrimary, petalSecondary, coreColor, className = 'h-14 w-14' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    {/* Outer gentle petals */}
    <path
      d="M60 92 C35 88 18 70 18 52 C34 55 48 68 60 88 Z"
      fill={petalSecondary}
      opacity="0.82"
    />
    <path
      d="M60 92 C85 88 102 70 102 52 C86 55 72 68 60 88 Z"
      fill={petalSecondary}
      opacity="0.82"
    />
    {/* Mid petals */}
    <path
      d="M60 90 C38 78 30 52 38 30 C50 42 57 62 60 88 Z"
      fill={petalPrimary}
      opacity="0.92"
    />
    <path
      d="M60 90 C82 78 90 52 82 30 C70 42 63 62 60 88 Z"
      fill={petalPrimary}
      opacity="0.92"
    />
    {/* Center crown petal */}
    <path
      d="M60 18 C73 38 74 68 60 90 C46 68 47 38 60 18 Z"
      fill={coreColor}
    />
    {/* Inner radiance */}
    <circle cx="60" cy="64" r="5.5" fill="#FFFFFF" opacity="0.92" />
    <ellipse cx="60" cy="95" rx="26" ry="4" fill={petalSecondary} opacity="0.45" />
  </svg>
);

const BREATH_SQUARE_SIDES = [
  {
    index: 0,
    x1: 66,
    y1: 274,
    x2: 66,
    y2: 66,
    isInhale: true,
    action: 'หายใจเข้า',
    shortLabel: '↑ หายใจเข้า 1–4',
    sideName: 'ด้านซ้าย (ด้านที่ 1/4)',
    guideText: 'หายใจเข้าช้าๆ ลึกๆ ตามลำแสงสีทองที่ค่อยๆ เลื่อนขึ้น นับ 1 · 2 · 3 · 4',
    beamOuter: '#F59E0B',
    beamMid: '#FFD65A',
    beamCore: '#FFFDF0',
  },
  {
    index: 1,
    x1: 66,
    y1: 66,
    x2: 274,
    y2: 66,
    isInhale: false,
    action: 'หายใจออก',
    shortLabel: 'หายใจออก 1–4 →',
    sideName: 'ด้านบน (ด้านที่ 2/4)',
    guideText: 'ผ่อนลมหายใจออกช้าๆ ปล่อยความกังวลตามลำแสงสีฟ้าใส นับ 1 · 2 · 3 · 4',
    beamOuter: '#06B6D4',
    beamMid: '#7DF9FF',
    beamCore: '#F4FEFF',
  },
  {
    index: 2,
    x1: 274,
    y1: 66,
    x2: 274,
    y2: 274,
    isInhale: true,
    action: 'หายใจเข้า',
    shortLabel: 'หายใจเข้า 1–4 ↓',
    sideName: 'ด้านขวา (ด้านที่ 3/4)',
    guideText: 'สูดลมหายใจรับพลังความสงบเข้าสู่หัวใจอย่างนุ่มนวล นับ 1 · 2 · 3 · 4',
    beamOuter: '#F59E0B',
    beamMid: '#FFD65A',
    beamCore: '#FFFDF0',
  },
  {
    index: 3,
    x1: 274,
    y1: 274,
    x2: 66,
    y2: 274,
    isInhale: false,
    action: 'หายใจออก',
    shortLabel: '← หายใจออก 1–4',
    sideName: 'ด้านล่าง (ด้านที่ 4/4)',
    guideText: 'ผ่อนลมหายใจออกช้าๆ จบครบรอบด้วยสติที่นิ่งและเบาสบาย นับ 1 · 2 · 3 · 4',
    beamOuter: '#06B6D4',
    beamMid: '#7DF9FF',
    beamCore: '#F4FEFF',
  },
] as const;

const BREATH_SIDE_MS = 4000;
const BREATH_TOTAL_MS = BREATH_SIDE_MS * 4;

/**
 * Interactive Luminous Square Breath Light Frame ("วงแสงลมหายใจ · กรอบสี่เหลี่ยมแห่งสติ")
 * Glowing light beam glides slowly second-by-second around all 4 edges:
 * Left (Inhale 1-2-3-4) -> Top (Exhale 1-2-3-4) -> Right (Inhale 1-2-3-4) -> Bottom (Exhale 1-2-3-4).
 */
const BreathSquareFrameVisual: React.FC<{
  isBreathing: boolean;
  isCompletedFlash: boolean;
  elapsedMs: number;
  disabled?: boolean;
  onStart: () => void;
}> = ({ isBreathing, isCompletedFlash, elapsedMs, disabled = false, onStart }) => {
  const clampedMs = Math.max(0, Math.min(BREATH_TOTAL_MS, elapsedMs));
  const rawSideIndex = Math.floor(clampedMs / BREATH_SIDE_MS);
  const activeSideIndex = Math.min(3, rawSideIndex);
  const activeSide = BREATH_SQUARE_SIDES[activeSideIndex];
  const sideProgress = isCompletedFlash
    ? 1
    : isBreathing
      ? Math.min(1, (clampedMs - activeSideIndex * BREATH_SIDE_MS) / BREATH_SIDE_MS)
      : 0;
  const secondCount = (Math.min(4, Math.floor((clampedMs % BREATH_SIDE_MS) / 1000) + 1) as
    | 1
    | 2
    | 3
    | 4);

  // Current luminous light orb head coordinates along the active square edge
  const headX = activeSide.x1 + (activeSide.x2 - activeSide.x1) * sideProgress;
  const headY = activeSide.y1 + (activeSide.y2 - activeSide.y1) * sideProgress;

  const isInhaleActive = isBreathing && !isCompletedFlash && activeSide.isInhale;
  const isExhaleActive = isBreathing && !isCompletedFlash && !activeSide.isInhale;

  const activeBeamOuter = isCompletedFlash ? '#F59E0B' : activeSide.beamOuter;
  const activeBeamMid = isCompletedFlash ? '#FFE89E' : activeSide.beamMid;

  return (
    <div className="relative mx-auto w-full max-w-[356px] overflow-hidden rounded-3xl border-2 border-[#4B368F] bg-gradient-to-b from-[#170F35] via-[#21134A] to-[#11243E] p-3 shadow-xl select-none sm:max-w-[384px] sm:p-4">
      {/* Ambient Sanctuary Halo behind the square */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-6 rounded-3xl blur-3xl transition-all duration-1000 ${
          isCompletedFlash
            ? 'scale-105 bg-radial from-[#FFE89E]/45 via-[#F59E0B]/20 to-transparent opacity-100'
            : isInhaleActive
              ? 'scale-105 bg-radial from-[#FFD54F]/35 via-[#A855F7]/20 to-transparent opacity-100'
              : isExhaleActive
                ? 'scale-95 bg-radial from-[#67E8F9]/32 via-[#3B82F6]/18 to-transparent opacity-95'
                : 'scale-95 bg-radial from-[#C084FC]/24 via-[#FFE89E]/14 to-transparent opacity-80'
        }`}
      />

      {/* Luminous Square Light Frame SVG */}
      <div className="relative z-10 aspect-square w-full">
        <svg
          viewBox="0 0 340 340"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="breathOrbHaloGold" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="28%" stopColor="#FFE584" stopOpacity="0.95" />
              <stop offset="62%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="breathOrbHaloAqua" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="28%" stopColor="#A5F3FC" stopOpacity="0.95" />
              <stop offset="62%" stopColor="#22D3EE" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle Inner Sanctuary Panel inside the Square */}
          <rect
            x="78"
            y="78"
            width="184"
            height="184"
            rx="16"
            fill="rgba(255, 255, 255, 0.04)"
            stroke="rgba(255, 232, 158, 0.16)"
            strokeWidth="1"
          />

          {/* Base Geometric Square Track */}
          <rect
            x="66"
            y="66"
            width="208"
            height="208"
            fill="none"
            stroke="rgba(255, 232, 158, 0.24)"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Idle Soft Preview Luminous Border on Left Side to invite starting */}
          {!isBreathing && !isCompletedFlash && (
            <g className="animate-breath-idle">
              <line
                x1="66"
                y1="274"
                x2="66"
                y2="178"
                stroke="#F59E0B"
                strokeWidth="12"
                strokeLinecap="round"
                opacity="0.28"
              />
              <line
                x1="66"
                y1="274"
                x2="66"
                y2="178"
                stroke="#FFD65A"
                strokeWidth="6.5"
                strokeLinecap="round"
                opacity="0.72"
              />
              <line
                x1="66"
                y1="274"
                x2="66"
                y2="178"
                stroke="#FFFDF0"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Completed Sides Stay Softly Illuminated in Warm Sacred Light */}
          {BREATH_SQUARE_SIDES.map((side) => {
            const isDone = isCompletedFlash || (isBreathing && side.index < activeSideIndex);
            if (!isDone) return null;
            return (
              <g key={`done-${side.index}`}>
                <line
                  x1={side.x1}
                  y1={side.y1}
                  x2={side.x2}
                  y2={side.y2}
                  stroke={side.isInhale ? '#F59E0B' : '#06B6D4'}
                  strokeWidth={isCompletedFlash ? '15' : '10'}
                  strokeLinecap="round"
                  opacity={isCompletedFlash ? '0.26' : '0.18'}
                />
                <line
                  x1={side.x1}
                  y1={side.y1}
                  x2={side.x2}
                  y2={side.y2}
                  stroke={side.isInhale ? '#FFD65A' : '#7DF9FF'}
                  strokeWidth={isCompletedFlash ? '8' : '5'}
                  strokeLinecap="round"
                  opacity={isCompletedFlash ? '0.72' : '0.5'}
                />
                <line
                  x1={side.x1}
                  y1={side.y1}
                  x2={side.x2}
                  y2={side.y2}
                  stroke={side.isInhale ? '#FFF4C4' : '#CCFBF1'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity={isCompletedFlash ? '0.95' : '0.8'}
                />
              </g>
            );
          })}

          {/* Active Side Vivid Sweeping Radiant Light Beam (GPU-friendly layered translucent glow) */}
          {isBreathing && !isCompletedFlash && (
            <g>
              {/* Wide radiant outer halo */}
              <line
                x1={activeSide.x1}
                y1={activeSide.y1}
                x2={headX}
                y2={headY}
                stroke={activeBeamOuter}
                strokeWidth="22"
                strokeLinecap="round"
                opacity="0.2"
              />
              <line
                x1={activeSide.x1}
                y1={activeSide.y1}
                x2={headX}
                y2={headY}
                stroke={activeBeamOuter}
                strokeWidth="13"
                strokeLinecap="round"
                opacity="0.38"
              />
              {/* Intense luminous beam ribbon */}
              <line
                x1={activeSide.x1}
                y1={activeSide.y1}
                x2={headX}
                y2={headY}
                stroke={activeBeamMid}
                strokeWidth="7.5"
                strokeLinecap="round"
                opacity="0.95"
              />
              {/* Pure luminous white core */}
              <line
                x1={activeSide.x1}
                y1={activeSide.y1}
                x2={headX}
                y2={headY}
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* 1-2-3-4 Second Milestone Nodes along Each Edge */}
          {BREATH_SQUARE_SIDES.map((side) =>
            [0.25, 0.5, 0.75, 1].map((frac, stepIdx) => {
              const nx = side.x1 + (side.x2 - side.x1) * frac;
              const ny = side.y1 + (side.y2 - side.y1) * frac;
              const isCorner = frac === 1;
              const isReached =
                isCompletedFlash ||
                (isBreathing &&
                  (side.index < activeSideIndex ||
                    (side.index === activeSideIndex && sideProgress >= frac - 0.015)));
              return (
                <g key={`tick-${side.index}-${stepIdx}`}>
                  {isReached && (
                    <circle
                      cx={nx}
                      cy={ny}
                      r={isCorner ? 9 : 6.5}
                      fill={side.isInhale ? '#F59E0B' : '#06B6D4'}
                      opacity="0.28"
                    />
                  )}
                  <circle
                    cx={nx}
                    cy={ny}
                    r={isCorner ? (isReached ? 5.2 : 3.8) : isReached ? 3.5 : 2.1}
                    fill={
                      isReached
                        ? side.isInhale
                          ? '#FFF5C0'
                          : '#C8FAFF'
                        : 'rgba(255, 232, 158, 0.32)'
                    }
                  />
                </g>
              );
            }),
          )}

          {/* Starting Corner Starlight Anchor (Bottom-Left) */}
          <circle cx="66" cy="274" r="11" fill="#F59E0B" opacity="0.24" />
          <circle
            cx="66"
            cy="274"
            r={isBreathing || isCompletedFlash ? 5.5 : 6.5}
            fill="#FFE89E"
          />

          {/* Glowing Comet Light Orb Head Traveling Slowly Along the Square Perimeter */}
          {isBreathing && !isCompletedFlash && (
            <g transform={`translate(${headX}, ${headY})`}>
              {/* Outer radial light bloom */}
              <circle
                cx="0"
                cy="0"
                r="28"
                fill={activeSide.isInhale ? 'url(#breathOrbHaloGold)' : 'url(#breathOrbHaloAqua)'}
              />
              {/* Bright radiant orb ring */}
              <circle cx="0" cy="0" r="11" fill={activeBeamMid} opacity="0.88" />
              {/* Delicate 4-point star flare */}
              <path
                d="M0 -16 L2.4 -2.4 L16 0 L2.4 2.4 L0 16 L-2.4 2.4 L-16 0 L-2.4 -2.4 Z"
                fill="#FFFFFF"
                opacity="0.92"
              />
              {/* Pure light core */}
              <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
            </g>
          )}

          {/* 4 Edge Directional Breath Labels Around the Square */}
          {/* Side 0: Left — หายใจเข้า 1–4 */}
          <text
            x="29"
            y="170"
            textAnchor="middle"
            transform="rotate(-90 29 170)"
            fill={
              isBreathing && !isCompletedFlash && activeSideIndex === 0
                ? '#FFE89E'
                : 'rgba(232, 224, 255, 0.62)'
            }
            fontSize={isBreathing && activeSideIndex === 0 ? '13' : '11.5'}
            fontWeight={isBreathing && activeSideIndex === 0 ? '800' : '600'}
          >
            หายใจเข้า 1–4 →
          </text>

          {/* Side 1: Top — หายใจออก 1–4 */}
          <text
            x="170"
            y="36"
            textAnchor="middle"
            fill={
              isBreathing && !isCompletedFlash && activeSideIndex === 1
                ? '#8CF7FF'
                : 'rgba(232, 224, 255, 0.62)'
            }
            fontSize={isBreathing && activeSideIndex === 1 ? '13' : '11.5'}
            fontWeight={isBreathing && activeSideIndex === 1 ? '800' : '600'}
          >
            หายใจออก 1–4 →
          </text>

          {/* Side 2: Right — หายใจเข้า 1–4 */}
          <text
            x="311"
            y="170"
            textAnchor="middle"
            transform="rotate(90 311 170)"
            fill={
              isBreathing && !isCompletedFlash && activeSideIndex === 2
                ? '#FFE89E'
                : 'rgba(232, 224, 255, 0.62)'
            }
            fontSize={isBreathing && activeSideIndex === 2 ? '13' : '11.5'}
            fontWeight={isBreathing && activeSideIndex === 2 ? '800' : '600'}
          >
            หายใจเข้า 1–4 →
          </text>

          {/* Side 3: Bottom — หายใจออก 1–4 */}
          <text
            x="170"
            y="314"
            textAnchor="middle"
            fill={
              isBreathing && !isCompletedFlash && activeSideIndex === 3
                ? '#8CF7FF'
                : 'rgba(232, 224, 255, 0.62)'
            }
            fontSize={isBreathing && activeSideIndex === 3 ? '13' : '11.5'}
            fontWeight={isBreathing && activeSideIndex === 3 ? '800' : '600'}
          >
            ← หายใจออก 1–4
          </text>
        </svg>

        {/* Center Inner Sanctuary Overlay (Inside the Square) */}
        <div className="pointer-events-none absolute inset-[23%] flex flex-col items-center justify-center text-center">
          {isCompletedFlash ? (
            <div className="animate-breath-count flex flex-col items-center">
              <SacredLotusMark
                petalPrimary="#FFE584"
                petalSecondary="#F8B4D9"
                coreColor="#FFFFFF"
                className="h-14 w-14 drop-shadow"
              />
              <p className="mt-1.5 font-display text-base font-extrabold text-[#FFE89E]">
                ใจสงบครบรอบแล้ว ✨
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#E0F7FA]">
                กำลังเปิด 3 ช่องแสงพลังใจ…
              </p>
            </div>
          ) : isBreathing ? (
            <div className="flex flex-col items-center">
              <div
                className="transition-transform duration-1000 ease-in-out"
                style={{ transform: isInhaleActive ? 'scale(1.12)' : 'scale(0.92)' }}
              >
                <SacredLotusMark
                  petalPrimary={isInhaleActive ? '#FFD65A' : '#7DF9FF'}
                  petalSecondary={isInhaleActive ? '#F4A261' : '#38BDF8'}
                  coreColor="#FFFFFF"
                  className="h-11 w-11 drop-shadow sm:h-12 sm:w-12"
                />
              </div>

              <p
                className={`mt-1 font-display text-base font-extrabold tracking-wide sm:text-lg ${
                  isInhaleActive ? 'text-[#FFE89E]' : 'text-[#8CF7FF]'
                }`}
              >
                {activeSide.action}ช้าๆ
              </p>

              {/* Big Calm 1-2-3-4 Second Counter */}
              <div
                key={`${activeSideIndex}-${secondCount}`}
                className={`animate-breath-count font-display text-5xl leading-none font-extrabold tabular-nums sm:text-6xl ${
                  isInhaleActive ? 'text-white' : 'text-[#E6FCFF]'
                }`}
                style={{
                  textShadow: isInhaleActive
                    ? '0 0 22px rgba(255, 214, 90, 0.72)'
                    : '0 0 22px rgba(125, 249, 255, 0.72)',
                }}
              >
                {secondCount}
              </div>

              {/* 4 Tactile Second Dots (1 · 2 · 3 · 4) */}
              <div className="mt-2.5 flex items-center gap-2" aria-hidden="true">
                {[1, 2, 3, 4].map((dotNum) => {
                  const lit = dotNum <= secondCount;
                  return (
                    <span
                      key={dotNum}
                      className={`h-2 w-2 rounded-full transition-all duration-200 ${
                        lit
                          ? isInhaleActive
                            ? 'scale-115 bg-[#FFE89E] shadow-[0_0_8px_#FFD65A]'
                            : 'scale-115 bg-[#8CF7FF] shadow-[0_0_8px_#22D3EE]'
                          : 'bg-white/25'
                      }`}
                    />
                  );
                })}
              </div>

              <p className="mt-2 text-[11px] font-semibold text-white/75 tabular-nums">
                {activeSide.sideName}
              </p>
            </div>
          ) : (
            /* Idle Interactive Start Sanctuary Button inside the Square */
            <button
              type="button"
              disabled={disabled}
              onClick={onStart}
              aria-label="แตะเริ่มฝึกหายใจตามแสงกรอบสี่เหลี่ยม 4 ด้าน ด้านละ 4 วินาที"
              className="pointer-events-auto group flex h-full w-full flex-col items-center justify-center rounded-2xl px-3 transition-transform duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE89E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <SacredLotusMark
                petalPrimary="#FFE584"
                petalSecondary="#E8A9FF"
                coreColor="#FFFFFF"
                className="h-14 w-14 drop-shadow transition-transform duration-300 group-hover:scale-110 sm:h-16 sm:w-16"
              />
              <span className="mt-2 font-display text-sm font-extrabold text-[#FFE89E] sm:text-base">
                แตะเริ่มฝึกหายใจตามแสง
              </span>
              <span className="mt-1 text-[11px] font-semibold text-[#D8E9FA] tabular-nums">
                4 ด้าน × นับ 1–4 (16 วินาที)
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Compact 4-Side Sequence Progress Strip at Bottom of Sanctuary Card */}
      <div className="relative z-10 mt-1 grid grid-cols-4 gap-1.5 border-t border-white/10 pt-2.5 text-center text-[11px]">
        {BREATH_SQUARE_SIDES.map((side) => {
          const isCurrent = isBreathing && !isCompletedFlash && activeSideIndex === side.index;
          const isDone = isCompletedFlash || (isBreathing && side.index < activeSideIndex);
          return (
            <div
              key={`strip-${side.index}`}
              className={`rounded-lg px-1 py-1 font-bold transition-colors ${
                isCurrent
                  ? side.isInhale
                    ? 'bg-[#FFE89E]/20 text-[#FFE89E]'
                    : 'bg-[#7DF9FF]/20 text-[#8CF7FF]'
                  : isDone
                    ? 'bg-white/10 text-white/90'
                    : 'text-white/50'
              }`}
            >
              <div>{side.action}</div>
              <div className="text-[10px] font-semibold opacity-85 tabular-nums">1–4</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const BREATH_LOTUS_SLOTS = [
  {
    name: 'ช่องแสงที่ 1',
    title: 'ดอกบัวแห่งความสงบ',
    subtitle: 'แสงม่วงชมพูอ่อนโยน · ใจนิ่งผ่อนคลาย',
    cardBorder: 'border-[#D9A7F0] hover:border-[#8B24B5]',
    cardBg: 'from-[#FDF7FF] via-[#F7EAFF] to-[#EFE0FF]',
    frameBg: 'from-[#2A145E] via-[#62239E] to-[#A74CE0]',
    frameGlow: 'from-[#F6C8FF]/55 via-[#D584F7]/20 to-transparent',
    petalPrimary: '#FFE89E',
    petalSecondary: '#F8B4E8',
    coreColor: '#FFFFFF',
    ctaBg: 'bg-[#6B21A8] group-hover:bg-[#86198F]',
  },
  {
    name: 'ช่องแสงที่ 2',
    title: 'ดอกบัวแห่งความกระจ่าง',
    subtitle: 'แสงทองสว่างปัญญา · ใจชัดมั่นคง',
    cardBorder: 'border-[#E6C06A] hover:border-[#B45309]',
    cardBg: 'from-[#FFFDF4] via-[#FFF6D9] to-[#FBE8B2]',
    frameBg: 'from-[#632F06] via-[#B4690D] to-[#EFC04A]',
    frameGlow: 'from-[#FFF1B0]/60 via-[#F8C954]/25 to-transparent',
    petalPrimary: '#FFF9DE',
    petalSecondary: '#FFD66B',
    coreColor: '#FFFFFF',
    ctaBg: 'bg-[#9A5208] group-hover:bg-[#B45309]',
  },
  {
    name: 'ช่องแสงที่ 3',
    title: 'ดอกบัวแห่งพลังเมตตา',
    subtitle: 'แสงฟ้าใสละมุน · ใจอบอุ่นเบาสบาย',
    cardBorder: 'border-[#86D5DE] hover:border-[#0F6E7A]',
    cardBg: 'from-[#F3FDFF] via-[#E2F7FA] to-[#CBEFF2]',
    frameBg: 'from-[#0A4A57] via-[#107E8E] to-[#4ED5DE]',
    frameGlow: 'from-[#A5F7FB]/55 via-[#38C5D0]/20 to-transparent',
    petalPrimary: '#FFE89E',
    petalSecondary: '#9AF7F5',
    coreColor: '#FFFFFF',
    ctaBg: 'bg-[#0F6E7A] group-hover:bg-[#0B5761]',
  },
] as const;

export const MindProgrammingSection: React.FC<MindProgrammingSectionProps> = ({
  membershipTierId,
  isAdminUnlocked = false,
  isFreeTrialExpired = false,
  requiresGuestRegistration = false,
  onPromptRegister,
  refreshTrigger = 0,
  brandThai = 'จิตเดิมแท้',
  logoUrl,
  contactLineLabel,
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
  const [breathElapsedMs, setBreathElapsedMs] = useState<number>(0);
  const [isBreathCompletedFlash, setIsBreathCompletedFlash] = useState<boolean>(false);
  const [candidateStickIds, setCandidateStickIds] = useState<number[]>([]);

  const [readOutLoudCount, setReadOutLoudCount] = useState<number>(0);
  const [copiedCard, setCopiedCard] = useState<boolean>(false);
  const [isShareImageOpen, setIsShareImageOpen] = useState<boolean>(false);
  const [showAllKeywordsModal, setShowAllKeywordsModal] = useState<boolean>(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState<boolean>(true);
  const [confirmingReset, setConfirmingReset] = useState<boolean>(false);

  const breathRafRef = useRef<number | null>(null);
  const breathIntervalRef = useRef<number | null>(null);
  const breathCompleteTimeoutRef = useRef<number | null>(null);
  const breathStartTsRef = useRef<number>(0);
  const lastUiFrameTsRef = useRef<number>(0);
  const lastAnnouncedSideRef = useRef<number>(-1);
  const lastAnnouncedSecondRef = useRef<number>(-1);
  const breathFinishedRef = useRef<boolean>(false);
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
    if (breathRafRef.current !== null) {
      window.cancelAnimationFrame(breathRafRef.current);
      breathRafRef.current = null;
    }
    if (breathIntervalRef.current !== null) {
      window.clearInterval(breathIntervalRef.current);
      breathIntervalRef.current = null;
    }
    if (breathCompleteTimeoutRef.current !== null) {
      window.clearTimeout(breathCompleteTimeoutRef.current);
      breathCompleteTimeoutRef.current = null;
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
  const blockedByFreeExpiry = !isVipUnlocked && membershipTierId === 'free' && isFreeTrialExpired;
  const isLockedForNewDraw = !isVipUnlocked && (trialsRemaining === 0 || blockedByFreeExpiry);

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
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ (ไม่ต้องกรอกข้อมูลเยอะ) เพื่อรับสิทธิ์ทดลองวงแสงลมหายใจ 3 ครั้ง ภายใน 7 วันหลังลงทะเบียน พร้อมแต้มต้อนรับ 300 แต้มค่ะ',
      );
      return;
    }
    if (isLockedForNewDraw) {
      onNotify?.(
        blockedByFreeExpiry
          ? 'ครบสิทธิ์สมาชิกฟรี 7 วันหลังลงทะเบียนแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกวงแสงลมหายใจ 99 ชุดไม่จำกัดค่ะ'
          : isBasicTier
            ? 'คุณใช้สิทธิ์สมาชิกพื้นฐานเปิดฟรีวงแสงลมหายใจครบ 7 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ'
            : 'คุณใช้สิทธิ์สมาชิกฟรีทดลองวงแสงลมหายใจครบ 3 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ',
      );
      onUpgradeClick();
      return;
    }
    stopShakeTimers();
    setCandidateStickIds([]);
    setBreathElapsedMs(0);
    setIsBreathCompletedFlash(false);
    setPhase('step2-ready');
    rightStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const openThreeLightSlots = () => {
    stopShakeTimers();
    setIsBreathCompletedFlash(false);
    playLotusOrbsRevealChime();

    // Pick 3 distinct candidate messages from the 99 cards so the user chooses 1 Light Chamber by intuition
    const pool =
      drawnCard && allCards.length > 3
        ? allCards.filter((c) => c.id !== drawnCard.id)
        : [...allCards];
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const threeIds = shuffled.slice(0, 3).map((c) => c.id);
    setCandidateStickIds(threeIds);
    setPhase('step2-pick');
  };

  const handleStartShaking = () => {
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ เพื่อรับสิทธิ์ทดลองวงแสงลมหายใจ 3 ครั้ง ภายใน 7 วันหลังลงทะเบียน พร้อมแต้มต้อนรับ 300 แต้มค่ะ',
      );
      return;
    }
    if (isLockedForNewDraw) {
      onNotify?.(
        blockedByFreeExpiry
          ? 'ครบสิทธิ์สมาชิกฟรี 7 วันหลังลงทะเบียนแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกวงแสงลมหายใจ 99 ชุดไม่จำกัดค่ะ'
          : isBasicTier
            ? 'คุณใช้สิทธิ์สมาชิกพื้นฐานเปิดฟรีวงแสงลมหายใจครบ 7 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ'
            : 'คุณใช้สิทธิ์สมาชิกฟรีทดลองวงแสงลมหายใจครบ 3 ครั้งแล้วค่ะ กรุณาอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดค่ะ',
      );
      onUpgradeClick();
      return;
    }

    try {
      unlockAudioEngine();
    } catch {
      // Non-blocking if browser blocks audio context
    }
    stopShakeTimers();
    setCandidateStickIds([]);
    setBreathElapsedMs(0);
    setIsBreathCompletedFlash(false);
    setPhase('step2-shaking');

    const startNow = performance.now();
    breathStartTsRef.current = startNow;
    lastUiFrameTsRef.current = startNow;
    lastAnnouncedSideRef.current = 0;
    lastAnnouncedSecondRef.current = 0;
    breathFinishedRef.current = false;

    try {
      playBreathInhaleChime();
      playBreathSecondTick(1, true);
    } catch {
      // Never block breathing flow if sound synthesis throws
    }

    const stepProgress = (forceUiUpdate = false) => {
      if (breathFinishedRef.current) return;
      const nowTs = performance.now();
      const elapsed = Math.max(0, nowTs - breathStartTsRef.current);

      if (elapsed >= BREATH_TOTAL_MS) {
        breathFinishedRef.current = true;
        stopShakeTimers();
        setBreathElapsedMs(BREATH_TOTAL_MS);
        setIsBreathCompletedFlash(true);
        breathCompleteTimeoutRef.current = window.setTimeout(() => {
          openThreeLightSlots();
        }, 420);
        return;
      }

      if (forceUiUpdate || nowTs - lastUiFrameTsRef.current >= 40) {
        lastUiFrameTsRef.current = nowTs;
        setBreathElapsedMs(elapsed);
      }

      const sideIdx = Math.max(0, Math.min(3, Math.floor(elapsed / BREATH_SIDE_MS)));
      const globalSec = Math.max(0, Math.floor(elapsed / 1000));
      const countInSide = ((globalSec % 4) + 1) as 1 | 2 | 3 | 4;
      const sideMeta = BREATH_SQUARE_SIDES[sideIdx] ?? BREATH_SQUARE_SIDES[0];
      const isInhale = sideMeta.isInhale;

      if (sideIdx !== lastAnnouncedSideRef.current) {
        lastAnnouncedSideRef.current = sideIdx;
        try {
          if (isInhale) {
            playBreathInhaleChime();
          } else {
            playBreathExhaleChime();
          }
        } catch {
          // Ignore audio errors
        }
      }

      if (globalSec !== lastAnnouncedSecondRef.current) {
        lastAnnouncedSecondRef.current = globalSec;
        try {
          playBreathSecondTick(countInSide, isInhale);
        } catch {
          // Ignore audio errors
        }
      }
    };

    const tick = () => {
      if (breathFinishedRef.current) return;
      stepProgress(false);
      if (!breathFinishedRef.current) {
        breathRafRef.current = window.requestAnimationFrame(tick);
      }
    };

    // Failsafe interval heartbeat ensures breathing completes smoothly even if mobile rAF is throttled
    breathIntervalRef.current = window.setInterval(() => {
      stepProgress(true);
    }, 200);
    breathRafRef.current = window.requestAnimationFrame(tick);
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
            'คุณใช้สิทธิ์สมาชิกพื้นฐานเปิดฟรีวงแสงลมหายใจครบ 7 ครั้งแล้วค่ะ อัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกครบทั้ง 99 ชุดได้ไม่จำกัดทุกวันค่ะ',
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
            'คุณใช้สิทธิ์สมาชิกฟรีทดลองวงแสงลมหายใจครบ 3 ครั้งแล้วค่ะ อัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกครบทั้ง 99 ชุดได้ไม่จำกัดทุกวันค่ะ',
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
      `🪷 วงแสงลมหายใจ · สาส์นพลังใจจิตเดิมแท้ — ชุดข้อความที่ ${drawnCard.id}/99`,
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

  const safeElapsedMs = Math.max(0, Math.min(BREATH_TOTAL_MS, breathElapsedMs));
  const activeBreathSide =
    BREATH_SQUARE_SIDES[Math.max(0, Math.min(3, Math.floor(safeElapsedMs / BREATH_SIDE_MS)))] ??
    BREATH_SQUARE_SIDES[0];
  const activeBreathCount = Math.max(
    1,
    Math.min(4, Math.floor((safeElapsedMs % BREATH_SIDE_MS) / 1000) + 1),
  );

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
              🪷 โปรแกรมจิตพลังคำพูดบวก · ฝึกสติและลมหายใจตามลำแสงกรอบสี่เหลี่ยม 1-2-3-4 ก่อนเปิดรับสาส์นพลังใจ
            </p>
          </div>

          <div className="flex flex-col gap-5 px-5 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-[#1A1342] sm:text-4xl">
                <span className="text-[#7A1FA2]">วงแสงลมหายใจ</span>{' '}
                <span className="text-[#1A1342]">—</span>{' '}
                <span className="text-[#0F6E7A]">สาส์นพลังใจจิตเดิมแท้ 99 ชุดข้อความ</span>
              </h2>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#3F366B] sm:text-base">
                ครบทั้ง <strong className="font-extrabold text-[#5E28A8]">99 ชุดข้อความพลังบวก</strong>{' '}
                · ฝึกหายใจเข้า–ออกตามลำแสงกรอบสี่เหลี่ยมทีละวินาที (นับ 1–4 ครบ 4 ด้าน) แล้วเลือก 1 ใน 3 ช่องแสงด้วยสัญชาตญาณ พร้อมฝึกอ่านออกเสียงต่อเนื่อง{' '}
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
                โหมดอาจารย์เปิดใช้งาน — ปลดล็อกวงแสงลมหายใจครบทั้ง 99 ชุดข้อความไม่จำกัดค่ะ
              </p>
            ) : isVipUnlocked ? (
              <p className="font-bold text-[#0E5661]">
                สิทธิ์สมาชิก VIP เปิดใช้งานสมบูรณ์ — ฝึกวงแสงลมหายใจและฟังเสียงอ่านครบทั้ง 99 ชุดได้ไม่จำกัดทุกวันค่ะ
              </p>
            ) : isBasicTier ? (
              <div className="space-y-1">
                <p className="font-bold text-[#1F1947]">
                  สิทธิ์สมาชิกพื้นฐาน (฿99/เดือน) เปิดฟรีวงแสงลมหายใจ 99 ชุด:{' '}
                  <span className="rounded-lg bg-[#0F6E7A] px-2.5 py-0.5 text-sm font-extrabold text-[#FFE89E] tabular-nums">
                    เหลือ {trialsRemaining} / {MAX_BASIC_TRIALS} ครั้ง
                  </span>
                </p>
                <p className="text-xs font-medium text-[#4F457D] sm:text-sm">
                  เปิดฟรีได้ 7 ครั้ง จากนั้นอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกใช้งานไม่จำกัดทุกวันค่ะ
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="font-bold text-[#1F1947]">
                  สิทธิ์สมาชิกฟรี ทดลองวงแสงลมหายใจ:{' '}
                  <span className="rounded-lg bg-[#5B2EA8] px-2.5 py-0.5 text-sm font-extrabold text-[#FFE89E] tabular-nums">
                    เหลือ {trialsRemaining} / {MAX_FREE_TRIALS} ครั้ง
                  </span>
                </p>
                <p className="text-xs font-medium text-[#4F457D] sm:text-sm">
                  ทดลองฟรีได้ 3 ครั้ง จากนั้นอัปเกรดเป็น VIP รายเดือน 999 บาท/เดือน เพื่อปลดล็อกครบ 99 ชุดไม่จำกัดทุกวันค่ะ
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
                <span>สมัคร VIP ฿999</span>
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
                title: 'ขั้นที่ 1 · ตั้งจิต & เลือกคำถาม',
                desc: 'เลือกหมวดคำถามนำทางหรือตั้งจิตเรื่องที่ต้องการพลังใจในวันนี้',
              },
              {
                num: 2 as const,
                title: 'ขั้นที่ 2 · หายใจตามลำแสงกรอบสี่เหลี่ยม',
                desc: 'หายใจเข้า–ออกตามลำแสงทีละวินาที (1–4 ครบ 4 ด้าน) แล้วเลือก 1 ใน 3 ช่องแสง',
              },
              {
                num: 3 as const,
                title: 'ขั้นที่ 3 · อ่านออกเสียงโปรแกรมจิต',
                desc: 'รับสาส์นพลังใจ ฟังเสียงอ่านนำ และฝึกอ่านออกเสียง 1–3 รอบ',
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
                          อัปเกรดเป็น <strong className="text-[#8B1F9E]">VIP รายเดือน ราคาพิเศษ 999 บาท/เดือน (จากราคาปกติ 3,500 บาท)</strong> เพื่อปลดล็อกวงแสงลมหายใจครบทั้ง 99 ชุดข้อความ ฝึกหายใจรับพลังใจและฟังเสียงอ่านได้ทุกวันไม่จำกัด พร้อมสิทธิ์เปิดไพ่ไม่จำกัดค่ะ
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onUpgradeClick}
                      className="prism-gradient-btn mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
                    >
                      <Crown className="h-4 w-4" />
                      <span>อัปเกรดเป็น VIP รายเดือน 999 บ./เดือน (ปกติ 3,500 บ.)</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleProceedToShaker}
                    className="prism-gradient-btn inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl px-6 text-base font-bold text-white shadow-md transition-transform duration-150 hover:scale-[1.01] whitespace-nowrap"
                  >
                    <span>พร้อมแล้ว · ไปขั้นที่ 2 ฝึกหายใจตามวงแสง</span>
                    <ArrowRight className="h-5 w-5" />
                  </button>
                )}
                <p className="mt-3 text-center text-xs font-medium text-[#544B82]">
                  {MIND_PROGRAMMING_INTRO.dailyPracticeNote}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Step 2 (Interactive Square Breath Light Frame + 3 Luminous Choice Chambers) & Step 3 (Drawn Card Result) */}
          <div ref={rightStageRef} className="lg:col-span-7">
            {phase === 'step3-result' && drawnCard ? (
              <article className="overflow-hidden rounded-2xl border-2 border-[#C8BCEF] bg-white shadow-md">
                {/* Vivid Jewel-Toned Card Banner */}
                <div className="bg-gradient-to-br from-[#231654] via-[#51258F] to-[#0F6E7D] px-6 py-7 text-white sm:px-8 sm:py-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 pb-3.5 text-xs sm:text-sm">
                    <span className="font-extrabold tracking-wide text-[#FFE89E] tabular-nums">
                      🪷 ขั้นตอนที่ 3 · สาส์นพลังใจหมายเลข {String(drawnCard.id).padStart(2, '0')} / 99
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
                  <div className="mt-1.5 flex flex-wrap items-end justify-between gap-3">
                    <h3 className="font-display leading-tight">
                      <span className="mr-2 text-xl font-bold text-white/90 sm:text-2xl">คำว่า</span>
                      <span className="text-3xl font-extrabold tracking-tight text-[#FFE89E] sm:text-5xl">
                        “{drawnCard.keyword}”
                      </span>
                    </h3>

                    <button
                      type="button"
                      onClick={() => setIsShareImageOpen(true)}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#FFE89E]/75 bg-[#FFE89E] px-4 text-xs font-extrabold text-[#26124A] shadow-sm transition-transform hover:scale-[1.02] hover:bg-[#FFF0B8] whitespace-nowrap shrink-0 sm:text-sm"
                    >
                      <Share2 className="h-4 w-4 text-[#5B21B6]" />
                      <span>สร้างภาพสำหรับแชร์</span>
                    </button>
                  </div>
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
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setIsShareImageOpen(true)}
                        className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-extrabold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
                      >
                        <Share2 className="h-4 w-4 text-[#FFE89E]" />
                        <span>สร้างภาพ & กดแชร์เลย</span>
                      </button>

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
                            <span>คัดลอกข้อความ</span>
                          </>
                        )}
                      </button>
                    </div>

                    {!isLockedForNewDraw ? (
                      <button
                        type="button"
                        onClick={handleProceedToShaker}
                        className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#16818F] bg-[#E5F7F9] px-5 text-sm font-bold text-[#0F5963] transition-colors hover:bg-[#D1EFF4] whitespace-nowrap"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>ฝึกหายใจรับสาส์นพลังใจใหม่</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onUpgradeClick}
                        className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
                      >
                        <Crown className="h-4 w-4" />
                        <span>อัปเกรด VIP รายเดือน 999 บ./เดือน (ปกติ 3,500 บ.)</span>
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
                        ต้องการใช้งานวงแสงลมหายใจครบทั้ง 99 ชุดข้อความและฟังเสียงอ่านนำต่อทุกวันไม่จำกัด แนะนำอัปเกรดเป็น <strong>VIP รายเดือน ราคาพิเศษ 999 บาท/เดือน (จากราคาปกติ 3,500 บาท)</strong> ได้เลยค่ะ
                      </p>
                    </div>
                  )}
                </div>
              </article>
            ) : (
              /* Interactive Luminous Square Breath Light Frame Stage (Step 1 Waiting / Step 2 Ready / Step 2 Breathing / Step 2 Pick 1 of 3 Light Chambers) */
              <div className="overflow-hidden rounded-2xl border-2 border-[#CFC4F2] bg-white shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#281A63] via-[#51258F] to-[#0F6E7D] px-6 py-4 text-white">
                  <div>
                    <p className="text-xs font-extrabold tracking-wide text-[#FFE89E]">
                      {phase === 'step1-focus'
                        ? 'เตรียมพร้อมฝึกสติและลมหายใจตามลำแสงกรอบสี่เหลี่ยม'
                        : phase === 'step2-shaking'
                          ? 'ขั้นตอนที่ 2 · ตามลำแสงเรืองแสงทีละวินาที (1–2–3–4)'
                          : phase === 'step2-pick'
                            ? 'ขั้นตอนที่ 2 · แตะเลือก 1 ใน 3 ช่องแสงด้วยสัญชาตญาณ'
                            : 'ขั้นตอนที่ 2 · วงแสงลมหายใจ · สาส์นพลังใจจิตเดิมแท้'}
                    </p>
                    <h3 className="mt-0.5 font-display text-xl font-extrabold text-white sm:text-2xl">
                      🪷 วงแสงลมหายใจ · 99 สาส์นพลังใจ
                    </h3>
                  </div>

                  {/* Calming Breath Chime Toggle */}
                  <button
                    type="button"
                    onClick={() => toggleSoundEnabled()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3 text-xs font-bold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
                  >
                    {soundOn ? (
                      <>
                        <Volume2 className="h-4 w-4 text-[#FFE89E]" />
                        <span>เสียงจังหวะลมหายใจ: เปิด</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-4 w-4 text-white/80" />
                        <span>เสียงจังหวะลมหายใจ: ปิด</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-gradient-to-b from-[#FAF7FF] via-white to-[#F2FAFB] px-5 py-6 sm:px-8 sm:py-7">
                  {/* Show current intention reminder */}
                  <div className="mb-5 rounded-xl border border-[#DFD6F7] bg-white px-4 py-3 text-center">
                    <p className="text-[11px] font-extrabold text-[#7A1FA2]">คำถามนำทางที่คุณตั้งจิตไว้</p>
                    <p className="mt-0.5 text-sm font-bold text-[#1F1554] sm:text-base">
                      “{effectiveIntention}”
                    </p>
                  </div>

                  {/* Phase: Pick 1 of 3 Luminous Square-Lotus Chambers */}
                  {phase === 'step2-pick' && candidateStickIds.length > 0 ? (
                    <div className="py-3 text-center">
                      <p className="font-display text-lg font-extrabold text-[#1F1554] sm:text-xl">
                        ✨ หายใจตามลำแสงครบรอบแล้ว · 3 ช่องแสงพลังใจเปิดสว่างขึ้น
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#4F457D]">
                        ใช้สัญชาตญาณในความสงบ แตะเลือก <strong>1 ช่องแสงที่ดึงดูดใจคุณมากที่สุด</strong> เพื่อเปิดรับข้อความโปรแกรมจิตค่ะ
                      </p>

                      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        {candidateStickIds.map((slotCardId, idx) => {
                          const style = BREATH_LOTUS_SLOTS[idx % BREATH_LOTUS_SLOTS.length];
                          return (
                            <button
                              key={slotCardId}
                              type="button"
                              onClick={() => handleSelectStick(slotCardId)}
                              style={{ animationDelay: `${idx * 105}ms` }}
                              className={`animate-lotus-bloom group relative flex flex-col items-center rounded-2xl border-2 bg-gradient-to-b ${style.cardBg} ${style.cardBorder} px-4 py-6 shadow-sm transition-all duration-200 hover:-translate-y-1.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-[#7A1FA2]`}
                            >
                              {/* Glowing Square Sanctuary Window with Floating Lotus */}
                              <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#FFE89E]/90 shadow-md transition-transform duration-200 group-hover:scale-105">
                                <div
                                  className={`absolute inset-0 bg-gradient-to-br ${style.frameBg}`}
                                />
                                <div
                                  aria-hidden="true"
                                  className={`pointer-events-none absolute inset-0 bg-radial ${style.frameGlow}`}
                                />
                                {/* Delicate inner luminous square frame */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-2 rounded-xl border border-[#FFE89E]/45"
                                />
                                <div
                                  className="animate-lotus-float relative z-10"
                                  style={{ animationDelay: `${idx * 420}ms` }}
                                >
                                  <SacredLotusMark
                                    petalPrimary={style.petalPrimary}
                                    petalSecondary={style.petalSecondary}
                                    coreColor={style.coreColor}
                                    className="h-16 w-16 drop-shadow"
                                  />
                                </div>
                              </div>

                              <p className="mt-3.5 font-display text-sm font-extrabold text-[#1F1554]">
                                {style.title}
                              </p>
                              <p className="mt-0.5 text-[11px] font-medium text-[#5A4D80]">
                                {style.subtitle}
                              </p>

                              <span
                                className={`mt-3.5 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-[#FFE89E] shadow-2xs transition-colors ${style.ctaBg}`}
                              >
                                <Hand className="h-3.5 w-3.5" />
                                <span>เลือก{style.name}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-6">
                        <button
                          type="button"
                          onClick={handleStartShaking}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#CFC5EF] bg-white px-4 text-xs font-bold text-[#46397A] hover:bg-[#F5F0FF]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>ขอฝึกหายใจตามลำแสงใหม่อีกรอบ</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Luminous Square Breath Frame + Start / Guided Rhythm Controls */
                    <div className="flex flex-col items-center text-center">
                      <BreathSquareFrameVisual
                        isBreathing={phase === 'step2-shaking'}
                        isCompletedFlash={isBreathCompletedFlash}
                        elapsedMs={breathElapsedMs}
                        disabled={isLockedForNewDraw}
                        onStart={handleStartShaking}
                      />

                      <div className="mt-4 max-w-md">
                        {phase === 'step2-shaking' ? (
                          <>
                            <p
                              className={`font-display text-lg font-extrabold ${
                                activeBreathSide.isInhale ? 'text-[#7A1FA2]' : 'text-[#0F6E7A]'
                              }`}
                            >
                              {isBreathCompletedFlash
                                ? '✨ ฝึกหายใจครบทั้ง 4 ด้านเรียบร้อยแล้วค่ะ'
                                : `${activeBreathSide.action} · นับ ${activeBreathCount} / 4 (${activeBreathSide.sideName})`}
                            </p>
                            <p className="mt-1 text-sm font-medium text-[#4D437B]">
                              {isBreathCompletedFlash
                                ? 'กำลังเปิดช่องแสงพลังใจ 3 ช่องให้คุณเลือกด้วยสัญชาตญาณ…'
                                : activeBreathSide.guideText}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-display text-lg font-extrabold text-[#1F1554]">
                              {phase === 'step1-focus'
                                ? 'เริ่มจากขั้นที่ 1 ด้านซ้าย หรือแตะเริ่มฝึกหายใจตามลำแสงได้เลยค่ะ'
                                : 'ตั้งจิตเรียบร้อยแล้ว · แตะเริ่มฝึกหายใจตามลำแสงกรอบสี่เหลี่ยมค่ะ'}
                            </p>
                            <p className="mt-1 text-sm font-medium text-[#4D437B]">
                              ลำแสงจะค่อยๆ เลื่อนทีละวินาที: <strong>ด้านซ้าย หายใจเข้า 1–4</strong> →{' '}
                              <strong>ด้านบน หายใจออก 1–4</strong> → <strong>ด้านขวา หายใจเข้า 1–4</strong> →{' '}
                              <strong>ด้านล่าง หายใจออก 1–4</strong> เมื่อครบทั้ง 4 ด้านจะเปิด 3 ช่องแสงให้เลือกค่ะ
                            </p>
                          </>
                        )}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                        {phase === 'step2-shaking' ? (
                          <>
                            <button
                              type="button"
                              onClick={handleStartShaking}
                              className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#CFC5EF] bg-white px-4 text-sm font-bold text-[#3B267D] transition-colors hover:bg-[#F5F0FF] whitespace-nowrap"
                            >
                              <RotateCcw className="h-4 w-4" />
                              <span>เริ่มนับ 1 ใหม่</span>
                            </button>
                            {!isBreathCompletedFlash && (
                              <button
                                type="button"
                                onClick={openThreeLightSlots}
                                className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#0F6E7A] bg-[#E6F8FA] px-5 text-sm font-extrabold text-[#0B5761] transition-colors hover:bg-[#D1EFF4] whitespace-nowrap"
                              >
                                <Sparkles className="h-4 w-4" />
                                <span>ใจสงบแล้ว · ไปเลือก 3 ช่องแสงเลย</span>
                              </button>
                            )}
                          </>
                        ) : isLockedForNewDraw ? (
                          <button
                            type="button"
                            onClick={onUpgradeClick}
                            className="prism-gradient-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-sm whitespace-nowrap"
                          >
                            <Crown className="h-4 w-4" />
                            <span>อัปเกรด VIP ฿999 เพื่อเปิดไม่จำกัด</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStartShaking}
                            className="prism-gradient-btn inline-flex h-13 items-center gap-2.5 rounded-xl px-8 text-base font-extrabold text-white shadow-md transition-transform hover:scale-[1.02] whitespace-nowrap"
                          >
                            <Play className="h-4 w-4 fill-current text-[#FFE89E]" />
                            <span>เริ่มฝึกหายใจตามลำแสง (16 วินาที)</span>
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
                  ประวัติการรับสาส์นวงแสงลมหายใจรายวัน ({dailyHistory.length} รายการ)
                </p>
                <p className="text-xs font-medium text-[#574D84]">
                  ย้อนดูสาส์นพลังใจที่ได้รับในวันก่อนๆ แตะเพื่อกลับมาอ่านหรือฟังเสียงซ้ำได้ทันที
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
                  ยังไม่มีประวัติการรับสาส์นวงแสงลมหายใจค่ะ — ฝึกหายใจตามลำแสงกรอบสี่เหลี่ยมและเลือก 1 ใน 3 ช่องแสงเพื่อบันทึกวันแรกของคุณได้เลย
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

            <div className="overflow-y-auto bg-gradient-to-b from-[#FAF5FF] to-[#F3E8FF]/60 p-5 sm:p-6">
              <p className="mb-4 rounded-xl border-2 border-[#C4A1F7] bg-white px-4 py-3 text-sm font-semibold text-[#311663] shadow-2xs">
                คลังชุดข้อความโปรแกรมจิตพลังบวกครบทั้ง <strong className="text-[#6D28D9]">99 พลังคำ</strong> (แตะคำใดก็ได้เพื่อเปิดอ่านและฟังเสียงอ่านทันที)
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
                    className="group flex items-center gap-2 rounded-xl border-2 border-[#B993F5] bg-gradient-to-br from-[#FBF7FF] via-[#F2E6FF] to-[#E9D7FE] px-3 py-2.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#6D28D9] hover:from-[#F3E8FF] hover:to-[#DEC4FE] hover:shadow-md"
                  >
                    <span className="inline-flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6D28D9] to-[#8B31D8] px-1.5 text-xs font-extrabold text-[#FEF08A] tabular-nums shadow-2xs group-hover:from-[#5B21B6] group-hover:to-[#7C3AED]">
                      {String(card.id).padStart(2, '0')}
                    </span>
                    <span className="truncate text-sm font-extrabold text-[#240B52] group-hover:text-[#4C1D95]">
                      {card.keyword}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shareable Siem Si Image Modal (Pure Image + Instant Share, No Question Text) */}
      <ShareSiemSiImageModal
        isOpen={isShareImageOpen}
        card={drawnCard}
        brandThai={brandThai}
        logoUrl={logoUrl}
        contactLineLabel={contactLineLabel}
        onClose={() => setIsShareImageOpen(false)}
        onNotify={onNotify}
      />
    </section>
  );
};
