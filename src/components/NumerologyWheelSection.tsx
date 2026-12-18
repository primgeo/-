import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Coins,
  Crown,
  ExternalLink,
  Hand,
  Heart,
  HeartPulse,
  MessageSquareHeart,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import {
  isSoundEnabled,
  playCardFlipReveal,
  playSiemSiShakeRattle,
  playSiemSiStickDrop,
  subscribeSoundPreference,
  toggleSoundEnabled,
  unlockAudioEngine,
} from '../services/soundEffects';
import { MembershipTier, NumerologyEntry } from '../types/jitdermtae';

interface NumerologyWheelSectionProps {
  /** STRICT ISOLATION: receives ONLY Numerology 00 & 0–99 records */
  entries: NumerologyEntry[];
  showIcons?: boolean;
  membershipTierId?: MembershipTier['id'];
  freeSpinsLeft?: number;
  freeTrialDaysUsed?: number;
  isFreeTrialExpired?: boolean;
  points?: number;
  onCompletedSpin?: (code: string) => void;
  onSpendPointsForSpin?: () => boolean;
  requiresGuestRegistration?: boolean;
  onPromptRegister?: (reason: string) => void;
  onUpgradeClick?: () => void;
  onRequestReview?: (readingType: string) => void;
  onShareReading?: (entry: NumerologyEntry) => void;
}

const EXTRA_SPIN_POINTS_COST = 30;

function pickThreeDistinctEntries(pool: NumerologyEntry[]): NumerologyEntry[] {
  if (pool.length <= 3) return [...pool];
  const indices = new Set<number>();
  while (indices.size < 3) {
    indices.add(Math.floor(Math.random() * pool.length));
  }
  return Array.from(indices).map((i) => pool[i]);
}

interface SacredSiemSiCylinderProps {
  isShaking: boolean;
  isPicking: boolean;
  displayCode: string;
  hasResult: boolean;
}

const SacredSiemSiCylinderSVG: React.FC<SacredSiemSiCylinderProps> = ({
  isShaking,
  isPicking,
  displayCode,
  hasResult,
}) => {
  const sticks = [
    { x: 76, rot: -15, h: 92 },
    { x: 88, rot: -10, h: 102 },
    { x: 100, rot: -5, h: 108 },
    { x: 112, rot: -1, h: 112 },
    { x: 124, rot: 2, h: 110 },
    { x: 136, rot: 6, h: 105 },
    { x: 148, rot: 11, h: 98 },
    { x: 158, rot: 16, h: 90 },
  ];

  return (
    <div
      className={`relative flex h-64 w-64 select-none items-center justify-center sm:h-72 sm:w-72 ${
        isShaking ? 'animate-siemsi-shake' : ''
      }`}
    >
      {/* Soft Radiant Sacred Glow Behind Cylinder */}
      <div
        className={`pointer-events-none absolute inset-4 rounded-full transition-all duration-500 ${
          isShaking
            ? 'bg-[radial-gradient(circle,rgba(252,232,166,0.52)_0%,rgba(168,59,182,0.22)_52%,transparent_75%)] scale-105'
            : 'bg-[radial-gradient(circle,rgba(252,232,166,0.34)_0%,rgba(91,33,182,0.12)_55%,transparent_75%)]'
        }`}
        aria-hidden="true"
      />

      <svg
        viewBox="0 0 240 260"
        className="relative z-10 h-full w-full drop-shadow-[0_14px_22px_rgba(44,16,84,0.28)]"
        role="img"
        aria-label="กระบอกเซียมซีจิตเดิมแท้"
      >
        <defs>
          <linearGradient id="siemsiCylinderBody" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4A124C" />
            <stop offset="22%" stopColor="#8E1C5E" />
            <stop offset="52%" stopColor="#B0246B" />
            <stop offset="78%" stopColor="#7A1858" />
            <stop offset="100%" stopColor="#3C0E42" />
          </linearGradient>
          <linearGradient id="siemsiGoldBand" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B88326" />
            <stop offset="28%" stopColor="#FCE8A6" />
            <stop offset="55%" stopColor="#E6B84C" />
            <stop offset="82%" stopColor="#FFF1BE" />
            <stop offset="100%" stopColor="#A6741D" />
          </linearGradient>
          <linearGradient id="siemsiBambooStick" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D7A455" />
            <stop offset="45%" stopColor="#FBE6B2" />
            <stop offset="100%" stopColor="#C9923F" />
          </linearGradient>
          <linearGradient id="siemsiRimInside" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#260A30" />
            <stop offset="100%" stopColor="#4F1854" />
          </linearGradient>
          <radialGradient id="siemsiMedallion" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#4E2594" />
            <stop offset="100%" stopColor="#1D1247" />
          </radialGradient>
        </defs>

        {/* Ground Shadow */}
        <ellipse cx="120" cy="242" rx="64" ry="10" fill="rgba(31, 25, 71, 0.22)" />

        {/* Inner Cylinder Opening */}
        <ellipse cx="120" cy="100" rx="54" ry="15" fill="url(#siemsiRimInside)" />

        {/* Bamboo Fortune Sticks Inside Cylinder */}
        <g className={isShaking ? 'animate-siemsi-rattle' : ''}>
          {sticks.map((stick, i) => (
            <g
              key={i}
              transform={`translate(${stick.x}, ${106 - stick.h}) rotate(${stick.rot}, 5, ${stick.h})`}
            >
              <rect
                x="0"
                y="0"
                width="10"
                height={stick.h}
                rx="4"
                fill="url(#siemsiBambooStick)"
                stroke="#9C6A22"
                strokeWidth="1"
              />
              {/* Red Lacquer Lucky Tip */}
              <rect x="0.8" y="0.8" width="8.4" height="16" rx="3.2" fill="#C92A49" />
              <line
                x1="2.5"
                y1="22"
                x2="7.5"
                y2="22"
                stroke="#A87424"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>

        {/* Cylinder Body */}
        <path
          d="M 66 100 L 74 226 C 74 238, 166 238, 166 226 L 174 100 Z"
          fill="url(#siemsiCylinderBody)"
          stroke="#52124D"
          strokeWidth="1.5"
        />

        {/* Top Gold Collar Rim */}
        <ellipse
          cx="120"
          cy="100"
          rx="55"
          ry="15"
          fill="none"
          stroke="url(#siemsiGoldBand)"
          strokeWidth="6"
        />
        <path
          d="M 65.5 103 C 76 118, 164 118, 174.5 103 L 173.8 114 C 163 128, 77 128, 66.2 114 Z"
          fill="url(#siemsiGoldBand)"
        />

        {/* Bottom Gold Foot Band */}
        <path
          d="M 73.2 214 C 84 226, 156 226, 166.8 214 L 166 226 C 156 238, 84 238, 74 226 Z"
          fill="url(#siemsiGoldBand)"
        />

        {/* Subtle Vertical Gold Decorative Lines */}
        <line x1="82" y1="126" x2="86" y2="210" stroke="rgba(252,232,166,0.28)" strokeWidth="1.2" />
        <line x1="158" y1="126" x2="154" y2="210" stroke="rgba(252,232,166,0.28)" strokeWidth="1.2" />

        {/* Center Sacred Medallion */}
        <circle
          cx="120"
          cy="168"
          r="35"
          fill="url(#siemsiMedallion)"
          stroke="url(#siemsiGoldBand)"
          strokeWidth="3.5"
        />
        <circle
          cx="120"
          cy="168"
          r="29"
          fill="none"
          stroke="rgba(252,232,166,0.45)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Medallion Top Label */}
        <text
          x="120"
          y="153"
          textAnchor="middle"
          fill="#B8F3EC"
          fontSize="9.5"
          fontWeight="700"
          fontFamily='"Noto Sans Thai", "Prompt", sans-serif'
        >
          {isShaking
            ? 'กำลังเขย่า'
            : isPicking
              ? 'เลือก 1 ไม้'
              : hasResult
                ? 'หมายเลขของคุณ'
                : 'เซียมซี'}
        </text>

        {/* Medallion Primary Number / Symbol */}
        <text
          x="120"
          y="184"
          textAnchor="middle"
          fill="#FFE89E"
          fontSize={isPicking ? '20' : '27'}
          fontWeight="800"
          fontFamily='"Noto Sans Thai", "Prompt", sans-serif'
        >
          {isShaking ? '••' : isPicking ? '3 ไม้' : displayCode}
        </text>
      </svg>
    </div>
  );
};

export const NumerologyWheelSection: React.FC<NumerologyWheelSectionProps> = ({
  entries,
  showIcons = true,
  membershipTierId = 'free',
  freeSpinsLeft = 3,
  freeTrialDaysUsed = 1,
  isFreeTrialExpired = false,
  points = 0,
  onCompletedSpin,
  onSpendPointsForSpin,
  requiresGuestRegistration = false,
  onPromptRegister,
  onUpgradeClick,
  onRequestReview,
  onShareReading,
}) => {
  const [isShaking, setIsShaking] = useState(false);
  const [candidateEntries, setCandidateEntries] = useState<NumerologyEntry[]>([]);
  const [displayCode, setDisplayCode] = useState<string>('?');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [unlockedExtraDraw, setUnlockedExtraDraw] = useState(false);
  const [showNumberPicker, setShowNumberPicker] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  const shakeIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeSoundPreference(setSoundOn);
  }, []);

  const hasUnlimitedWheel = membershipTierId !== 'free';
  const blockedByTrialEnd =
    !requiresGuestRegistration &&
    membershipTierId === 'free' &&
    isFreeTrialExpired &&
    !unlockedExtraDraw;
  const isOutOfFreeSpins =
    !requiresGuestRegistration &&
    !hasUnlimitedWheel &&
    !blockedByTrialEnd &&
    freeSpinsLeft <= 0 &&
    !unlockedExtraDraw;
  const isPickingStick = candidateEntries.length > 0;

  // Derive live selectedEntry so in-app edits reflect immediately on screen!
  const selectedEntry = selectedCode
    ? entries.find((item) => item.code === selectedCode) ?? null
    : null;

  const stopShakeSoundLoop = () => {
    if (shakeIntervalRef.current !== null) {
      window.clearInterval(shakeIntervalRef.current);
      shakeIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopShakeSoundLoop();
    };
  }, []);

  const beginCylinderShake = () => {
    unlockAudioEngine();
    stopShakeSoundLoop();
    setIsShaking(true);
    setCandidateEntries([]);
    setShowNumberPicker(false);
    setQuotaAlert(null);

    playSiemSiShakeRattle();
    shakeIntervalRef.current = window.setInterval(() => {
      playSiemSiShakeRattle();
    }, 280);
  };

  const startShake = () => {
    if (isShaking || entries.length === 0) return;
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ (ไม่ต้องกรอกข้อมูลเยอะ) เพื่อรับสิทธิ์เขย่าเซียมซีเลขศาสตร์ฟรีวันละ 3 ครั้ง ตลอด 7 วัน พร้อมแต้มต้อนรับ 300 แต้มค่ะ',
      );
      return;
    }
    if (blockedByTrialEnd) {
      setQuotaAlert(
        'ครบสิทธิ์สมาชิกฟรี 7 วันหลังลงทะเบียนแล้วค่ะ สามารถใช้ 30 แต้มเพื่อเขย่าเพิ่ม หรือสมัครสมาชิกพื้นฐาน 99 บ./เดือน เพื่อเขย่าเซียมซีไม่จำกัดค่ะ',
      );
      return;
    }
    if (isOutOfFreeSpins) {
      setQuotaAlert(
        'สิทธิ์เขย่าเซียมซีฟรีวันนี้ (3 ครั้ง/วัน) ครบแล้วค่ะ สามารถใช้ 30 แต้มเพื่อเขย่าเพิ่ม หรือสมัครสมาชิกพื้นฐาน 99 บ./เดือน เพื่อเขย่าไม่จำกัด',
      );
      return;
    }
    beginCylinderShake();
  };

  const handleRedeemAndShake = () => {
    if (isShaking || entries.length === 0) return;
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ เพื่อยืนยันบัญชีและรับแต้มต้อนรับ 300 แต้มค่ะ',
      );
      return;
    }
    if (!onSpendPointsForSpin) return;
    const ok = onSpendPointsForSpin();
    if (!ok) {
      setQuotaAlert(
        'แต้มสะสมไม่เพียงพอ (ต้องใช้ 30 แต้ม) สามารถสะสมเพิ่มจากภารกิจเช็คอินหรือชวนเพื่อนได้ค่ะ',
      );
      return;
    }
    setUnlockedExtraDraw(true);
    beginCylinderShake();
  };

  const stopShakeAndDropSticks = () => {
    if (!isShaking || entries.length === 0) return;
    unlockAudioEngine();
    stopShakeSoundLoop();
    setIsShaking(false);

    const threeSticks = pickThreeDistinctEntries(entries);
    playSiemSiStickDrop();
    setCandidateEntries(threeSticks);
  };

  const handleChooseStick = (entry: NumerologyEntry, slotIndex: number) => {
    unlockAudioEngine();
    playCardFlipReveal(slotIndex);
    setCandidateEntries([]);
    setDisplayCode(entry.code);
    setSelectedCode(entry.code);
    setQuotaAlert(null);
    if (unlockedExtraDraw) {
      setUnlockedExtraDraw(false);
    } else {
      onCompletedSpin?.(entry.code);
    }
  };

  const handleManualPick = (entry: NumerologyEntry) => {
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ เพื่อรับสิทธิ์เขย่าเซียมซีเลขศาสตร์ฟรีวันละ 3 ครั้ง ตลอด 7 วัน พร้อมแต้มต้อนรับ 300 แต้มค่ะ',
      );
      return;
    }
    if (blockedByTrialEnd) {
      setQuotaAlert(
        'ครบสิทธิ์สมาชิกฟรี 7 วันหลังลงทะเบียนแล้วค่ะ กดปุ่ม “ใช้ 30 แต้ม เขย่าเพิ่ม 1 ครั้ง” หรือสมัครสมาชิกพื้นฐาน 99 บ./เดือน เพื่อใช้งานไม่จำกัด',
      );
      return;
    }
    if (isOutOfFreeSpins) {
      setQuotaAlert(
        'สิทธิ์ฟรีวันนี้ครบ 3 ครั้งแล้วค่ะ กดปุ่ม “ใช้ 30 แต้มเพื่อเขย่าเพิ่ม” ด้านบน หรือสมัครสมาชิกพื้นฐาน 99 บ./เดือน เพื่อใช้งานไม่จำกัด',
      );
      return;
    }
    if (isShaking) {
      stopShakeSoundLoop();
      setIsShaking(false);
    }
    setCandidateEntries([]);
    playCardFlipReveal(1);
    setDisplayCode(entry.code);
    setSelectedCode(entry.code);
    setShowNumberPicker(false);
    setQuotaAlert(null);
    if (unlockedExtraDraw) {
      setUnlockedExtraDraw(false);
    } else {
      onCompletedSpin?.(entry.code);
    }
  };

  const customSafeLink = sanitizeLinkUrl(selectedEntry?.linkUrl);

  return (
    <section id="wheel" className="theme-divination scroll-mt-28 border-b-2 border-[#B9A4EC] py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#248999]">
            ระบบเซียมซีเลขศาสตร์จิตเดิมแท้ · ฐานข้อมูลคำทำนายครบ 101 หมายเลข
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
            เขย่าเซียมซีดวงรายวัน — เลข 0–99,00
          </h2>
          <p className="mt-2 text-base text-[#4B4376]">
            ตั้งจิตให้สงบ กด “เขย่าเซียมซี” เพื่อให้กระบอกไม้ไผ่เขย่า แล้วกด “หยุดเขย่า” เมื่อใจนิ่ง
            ระบบจะสุ่มไม้เซียมซีขึ้นมา 3 ไม้ ให้คุณแตะเลือก 1 ไม้ด้วยสัญชาตญาณ หรือเลือกเลข 00 และ 0–99 ด้วยตนเองค่ะ
          </p>
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
          {/* Left: Interactive Bamboo Siem Si Cylinder Shaker */}
          <div className="flex flex-col items-center rounded-2xl border border-[#D8D4F0] bg-white p-6 shadow-2xs sm:p-8 lg:col-span-5">
            {/* Daily Quota Indicator */}
            <div className="mb-4 w-full rounded-xl border border-[#DCE5F4] bg-[#F5F8FD] px-3.5 py-2 text-center text-xs text-[#3C3568]">
              {requiresGuestRegistration ? (
                <span className="font-semibold text-[#3948B3]">
                  ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ · รับสิทธิ์เขย่าเซียมซีฟรีวันละ 3 ครั้ง (7 วัน) + 300 แต้ม
                </span>
              ) : hasUnlimitedWheel ? (
                <span className="font-semibold text-[#186A76]">
                  สิทธิ์เซียมซีของคุณ: เขย่าได้ไม่จำกัดครั้งต่อวัน
                </span>
              ) : blockedByTrialEnd ? (
                <span className="font-semibold text-[#92400E]">
                  ครบสิทธิ์สมาชิกฟรี 7 วันหลังลงทะเบียนแล้ว · ใช้ {EXTRA_SPIN_POINTS_COST} แต้มเพื่อเขย่าเพิ่ม หรืออัปเกรด 99 บ./เดือน
                </span>
              ) : freeSpinsLeft > 0 ? (
                <span>
                  สมาชิกฟรี (7 วัน — วันที่ <strong className="text-[#3948B3]">{freeTrialDaysUsed}/7</strong>): เขย่าฟรีวันละ 3 ครั้ง (คงเหลือ{' '}
                  <strong className="text-[#3948B3]">{freeSpinsLeft} ครั้ง</strong> · เขย่าเพิ่มใช้{' '}
                  <strong>{EXTRA_SPIN_POINTS_COST} แต้ม/ครั้ง</strong>)
                </span>
              ) : (
                <span className="font-semibold text-[#92400E]">
                  ใช้สิทธิ์ฟรีวันนี้ครบ 3 ครั้งแล้ว · ใช้ {EXTRA_SPIN_POINTS_COST} แต้มเพื่อเขย่าเพิ่ม หรืออัปเกรด 99 บ./เดือน
                </span>
              )}
            </div>

            {/* Status Pill & Sound Toggle */}
            <div className="mb-2 flex w-full items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF5FF] px-2.5 py-1 text-[11px] font-bold text-[#6D28D9]">
                <Sparkles className="h-3.5 w-3.5 text-[#A83BB6]" />
                <span>
                  {isShaking
                    ? 'กำลังเขย่ากระบอก… กดหยุดเมื่อใจนิ่ง'
                    : isPickingStick
                      ? 'เลือกไม้เซียมซีที่ดึงดูดใจคุณ 1 ไม้'
                      : 'แตะกระบอกหรือกดปุ่มด้านล่าง'}
                </span>
              </span>

              <button
                type="button"
                onClick={() => {
                  const enabled = toggleSoundEnabled();
                  if (enabled) {
                    playSiemSiShakeRattle();
                  }
                }}
                aria-label={soundOn ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                title={soundOn ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#DCD6F2] bg-[#FAF8FF] px-2.5 text-[11px] font-semibold text-[#4B4376] transition-colors hover:border-[#2E98A6] hover:text-[#185B68]"
              >
                {soundOn ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#248999]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#9A92BA]" />
                )}
                <span>{soundOn ? 'เสียง' : 'ปิด'}</span>
              </button>
            </div>

            {/* Stage Area: Either Interactive Bamboo Cylinder OR 3 Popped Sticks Picker */}
            {!isPickingStick ? (
              <button
                type="button"
                onClick={() => {
                  if (isShaking) {
                    stopShakeAndDropSticks();
                  } else {
                    startShake();
                  }
                }}
                aria-label={isShaking ? 'แตะเพื่อหยุดเขย่าเซียมซี' : 'แตะกระบอกเพื่อเขย่าเซียมซี'}
                className="group relative my-1 flex flex-col items-center justify-center rounded-3xl p-2 transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9]"
              >
                <SacredSiemSiCylinderSVG
                  isShaking={isShaking}
                  isPicking={false}
                  displayCode={displayCode}
                  hasResult={Boolean(selectedEntry)}
                />
              </button>
            ) : (
              <div className="my-3 w-full rounded-2xl border-2 border-[#E4D4FA] bg-gradient-to-b from-[#FBF7FF] via-[#FFFDF7] to-[#F5F8FF] p-4 sm:p-5">
                <div className="mb-3 text-center">
                  <p className="font-display text-base font-extrabold text-[#3B1578]">
                    ไม้เซียมซีหล่นออกมา 3 ไม้แล้วค่ะ
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#5A4E82]">
                    หายใจลึก ๆ แล้วแตะเลือก 1 ไม้ที่ใจคุณสัมผัสได้มากที่สุด
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  {candidateEntries.map((candidate, idx) => (
                    <button
                      key={`${candidate.code}-${idx}`}
                      type="button"
                      onClick={() => handleChooseStick(candidate, idx)}
                      style={{ animationDelay: `${idx * 90}ms` }}
                      className="animate-siemsi-rise group flex flex-col items-center rounded-2xl border-2 border-[#E6C775] bg-gradient-to-b from-[#FFFDF4] to-[#FEF4D4] px-2 py-3.5 text-center shadow-sm transition-all duration-200 hover:-translate-y-1.5 hover:border-[#8E1C5E] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9]"
                    >
                      {/* Miniature Glowing Bamboo Stick */}
                      <div className="relative flex h-24 w-7 flex-col items-center overflow-hidden rounded-full border border-[#B88326] bg-gradient-to-r from-[#D9A754] via-[#FCE8B2] to-[#C88E3B] shadow-inner transition-transform group-hover:scale-105">
                        <div className="h-5 w-full bg-[#C92A49]" />
                        <div className="mt-2 h-1.5 w-3.5 rounded-full bg-[#8E1C5E]/50" />
                        <span className="mt-auto mb-2 font-display text-sm font-extrabold text-[#4E1854]">
                          ?
                        </span>
                      </div>
                      <span className="mt-2.5 font-display text-xs font-extrabold text-[#4A124C] sm:text-sm">
                        ไม้ที่ {idx + 1}
                      </span>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A350F]">
                        <Hand className="h-3 w-3" />
                        <span>แตะเลือก</span>
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-3.5 text-center">
                  <button
                    type="button"
                    onClick={beginCylinderShake}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#6D28D9] transition-colors hover:bg-[#EFE8FF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>ยังไม่เลือก · ขอเขย่ากระบอกใหม่อีกครั้ง</span>
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {!isPickingStick && (
              <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-3">
                {!isShaking ? (
                  blockedByTrialEnd || isOutOfFreeSpins ? (
                    <>
                      <button
                        type="button"
                        onClick={handleRedeemAndShake}
                        disabled={points < EXTRA_SPIN_POINTS_COST}
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#E8F8FA] px-5 text-sm font-semibold text-[#185B68] transition-colors hover:bg-[#D5F2F6] disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <Coins className="h-4 w-4 text-[#248999]" />
                        <span>
                          {points >= EXTRA_SPIN_POINTS_COST
                            ? `ใช้ ${EXTRA_SPIN_POINTS_COST} แต้ม เขย่าเพิ่ม 1 ครั้ง`
                            : `แต้มไม่พอ (ต้องใช้ ${EXTRA_SPIN_POINTS_COST} แต้ม)`}
                        </span>
                      </button>
                      {onUpgradeClick && (
                        <button
                          type="button"
                          onClick={onUpgradeClick}
                          className="prism-gradient-btn inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                        >
                          <Crown className="h-4 w-4 text-[#FCE8A6]" />
                          <span>อัปเกรด 99 บ. (เขย่าไม่จำกัด)</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={startShake}
                      className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white shadow-sm transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="h-4 w-4 text-[#FCE8A6]" />
                      <span>
                        {requiresGuestRegistration
                          ? 'ล็อกอินเบอร์โทร · เขย่าเซียมซีฟรี'
                          : selectedEntry
                            ? 'เขย่าเซียมซีอีกครั้ง'
                            : 'กดเขย่าเซียมซี'}
                      </span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={stopShakeAndDropSticks}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#2E98A6] bg-[#E8F8FA] px-6 text-sm font-bold text-[#185B68] transition-colors hover:bg-[#D5F2F6] whitespace-nowrap shrink-0"
                  >
                    <Square className="h-4 w-4 fill-current text-[#248999]" />
                    <span>กดหยุดเขย่า (ใจนิ่งแล้ว)</span>
                  </button>
                )}

                {!blockedByTrialEnd && !isOutOfFreeSpins && !isShaking && (
                  <button
                    type="button"
                    onClick={() => setShowNumberPicker((prev) => !prev)}
                    className="inline-flex h-11 items-center rounded-xl border border-[#D4D0EE] bg-[#F7F5FD] px-4 text-sm font-medium text-[#352C68] transition-colors hover:border-[#2E98A6] hover:bg-[#EAF8FA] whitespace-nowrap shrink-0"
                  >
                    {showNumberPicker ? 'ซ่อนตารางเลือกเลข' : 'เลือกเลขเอง (00, 0–99)'}
                  </button>
                )}
              </div>
            )}

            {quotaAlert && (
              <p
                role="alert"
                className="mt-3 w-full rounded-xl border border-[#F3D999] bg-[#FFFBEB] px-3.5 py-2.5 text-center text-xs font-medium text-[#78350F]"
              >
                {quotaAlert}
              </p>
            )}

            {/* Direct Manual Selector for all 101 codes ("00" and "0"–"99") */}
            {showNumberPicker && (
              <div className="mt-5 w-full border-t border-[#EFEAF9] pt-4">
                <p className="mb-3 text-xs text-[#645382]">
                  เลือกหมายเลขที่ดึงดูดใจคุณจากตารางเลขศาสตร์ 00 และ 0–99:
                </p>
                <div className="grid max-h-52 grid-cols-7 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10">
                  {entries.map((item) => {
                    const isCurrent = selectedEntry?.code === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => handleManualPick(item)}
                        className={`h-9 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                          isCurrent
                            ? 'bg-[#4C1D95] text-white'
                            : 'border border-[#EAE2F8] bg-[#FAF8FF] text-[#3B1F6B] hover:border-[#7C3AED] hover:bg-[#EFE7FC]'
                        }`}
                      >
                        {item.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Numerology Reading Display (4 Clear Categories — Original Content 100% Preserved) */}
          <div className="rounded-2xl border border-[#D8D4F0] bg-white p-6 shadow-2xs sm:p-8 lg:col-span-7">
            {selectedEntry ? (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEAF8] pb-5">
                  <div>
                    <p className="text-xs font-semibold text-[#248999]">
                      คำทำนายเซียมซีเลขศาสตร์ · หมายเลข {selectedEntry.code}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-[#1F1947] sm:text-2xl">
                      {selectedEntry.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#554D80]">
                      หัวใจพลังเลข: {selectedEntry.keyword} · {selectedEntry.energyTone}
                    </p>
                  </div>
                  <span className="font-display text-3xl font-bold tabular-nums text-[#3948B3]">
                    {selectedEntry.code}
                  </span>
                </div>

                {/* 4 Separated Reading Facets */}
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E2DFF4] bg-[#F8F6FE] p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <Briefcase className="h-4 w-4 text-[#3948B3]" />}
                      <h4>ภาพรวม / การงาน</h4>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#3F376A]">
                      {selectedEntry.overviewAndWork}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#D4EBF0] bg-[#F2FAFB] p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <Coins className="h-4 w-4 text-[#248999]" />}
                      <h4>การเงิน</h4>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#3F376A]">
                      {selectedEntry.finance}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E9D7F0] bg-[#FCF7FE] p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <Heart className="h-4 w-4 text-[#A83BB6]" />}
                      <h4>ความรัก</h4>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#3F376A]">
                      {selectedEntry.love}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#D4EBF0] bg-[#F2FAFB] p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <HeartPulse className="h-4 w-4 text-[#248999]" />}
                      <h4>สุขภาพ</h4>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#3F376A]">
                      {selectedEntry.health}
                    </p>
                  </div>
                </div>

                {/* Post-Reading Share Card & Review Invitation Banner */}
                {(onShareReading || onRequestReview) && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4C5F5] bg-gradient-to-r from-[#FAF4FE] via-[#F4F6FE] to-[#EEF9FA] px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#A83BB6] shadow-2xs">
                        <MessageSquareHeart className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#1F1947]">
                          คำทำนายตรงใจหรือช่วยเตือนสติคุณไหมคะ?
                        </p>
                        <p className="text-[11px] text-[#554D80]">
                          แชร์ภาพผลคำทำนายพร้อมรีวิว หรือเขียนรีวิวลงชุมชนรับ +30 แต้มสะสม
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {onShareReading && (
                        <button
                          type="button"
                          onClick={() => onShareReading(selectedEntry)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#5846B4] bg-white px-3.5 text-xs font-bold text-[#2E2268] transition-colors hover:bg-[#F3EEFC] whitespace-nowrap shrink-0"
                        >
                          <Share2 className="h-3.5 w-3.5 text-[#5846B4]" />
                          <span>แชร์ภาพคำทำนาย</span>
                        </button>
                      )}
                      {onRequestReview && (
                        <button
                          type="button"
                          onClick={() => onRequestReview('เซียมซีเลขศาสตร์ 0–99,00')}
                          className="prism-gradient-btn inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                        >
                          <span>เขียนรีวิวรับ +30 แต้ม</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {customSafeLink && (
                  <div className="mt-5 flex justify-end">
                    <a
                      href={customSafeLink}
                      target={customSafeLink.startsWith('#') ? undefined : '_blank'}
                      rel={customSafeLink.startsWith('#') ? undefined : 'noopener noreferrer'}
                      className="prism-gradient-btn inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white"
                    >
                      <span>{selectedEntry.linkLabel?.trim() || 'อ่านรายละเอียดเพิ่มเติม'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-[340px] flex-col items-center justify-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#BFE2E8] bg-[#EEF9FA] font-display text-2xl font-bold text-[#248999]">
                  ?
                </div>
                <h3 className="mt-5 text-lg font-semibold text-[#1F1947]">
                  พร้อมรับคำทำนายเซียมซีเลขศาสตร์ประจำวันของคุณ
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4B4376]">
                  หายใจเข้าออกลึก ๆ หนึ่งครั้ง แล้วกด “กดเขย่าเซียมซี” เมื่อใจนิ่งให้กด “กดหยุดเขย่า”
                  จากนั้นเลือก 1 ใน 3 ไม้เซียมซี เพื่ออ่านคำทำนายครบทั้ง 4 ด้าน: ภาพรวม/การงาน, การเงิน, ความรัก และสุขภาพ
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs text-[#6E5C91]">
                  <span>ภาพรวม / การงาน</span>
                  <span aria-hidden="true">·</span>
                  <span>การเงิน</span>
                  <span aria-hidden="true">·</span>
                  <span>ความรัก</span>
                  <span aria-hidden="true">·</span>
                  <span>สุขภาพ</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
