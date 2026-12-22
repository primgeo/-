import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Volume2,
  VolumeX,
  CheckCircle2,
  Copy,
  Check,
  Lock,
  Crown,
  BookOpen,
  Sun,
  Briefcase,
  Coins,
  Heart,
  HeartPulse,
  Shield,
  Compass,
  Clock,
  Repeat,
  Lightbulb,
  Loader2,
  Type,
} from 'lucide-react';
import {
  CHANT_CATEGORIES,
  SACRED_CHANTS_LIBRARY,
  ChantCategoryId,
  SacredChantItem,
} from '../data/sacredChantsData';
import {
  clearGlobalVoiceStopper,
  registerGlobalVoiceStopper,
  requestMindProgrammingTtsBlobUrl,
  tryBrowserThaiSpeechFallback,
} from '../services/mindProgrammingService';

interface SacredChantsLibraryProps {
  hasFullAccess: boolean;
  onUpgradeClick?: () => void;
  onShareSuccess?: (message: string) => void;
}

interface WeightedChantLine {
  stepNumber: 1 | 2 | 3;
  lineIndexInStep: number;
  startRatio: number;
  endRatio: number;
}

const DAILY_CHANT_STORAGE_KEY = 'jitdermtae_daily_chants_v1';

// Tiny 44-byte valid silent WAV data URI used solely to unlock iOS/Android <audio> inside a user tap
const SILENT_UNLOCK_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function getBangkokDateKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function loadTodayCompletedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DAILY_CHANT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { date?: string; ids?: string[] };
    if (parsed.date !== getBangkokDateKey() || !Array.isArray(parsed.ids)) {
      return [];
    }
    return parsed.ids.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

function saveTodayCompletedIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      DAILY_CHANT_STORAGE_KEY,
      JSON.stringify({
        date: getBangkokDateKey(),
        ids,
      }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function buildContinuousChantScript(chant: SacredChantItem): string {
  return chant.steps
    .map((step) => step.lines.map((line) => line.trim()).filter(Boolean).join(' ... '))
    .filter(Boolean)
    .join(' ... ... ');
}

const CATEGORY_ICONS: Record<ChantCategoryId, React.ComponentType<{ className?: string }>> = {
  daily: Sun,
  career: Briefcase,
  wealth: Coins,
  love: Heart,
  health: HeartPulse,
  protection: Shield,
  travel: Compass,
};

export const SacredChantsLibrary: React.FC<SacredChantsLibraryProps> = ({
  hasFullAccess,
  onUpgradeClick,
  onShareSuccess,
}) => {
  const [activeCategory, setActiveCategory] = useState<ChantCategoryId>('daily');
  const [selectedChantId, setSelectedChantId] = useState<string>(SACRED_CHANTS_LIBRARY[0].id);
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadTodayCompletedIds());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [largeText, setLargeText] = useState<boolean>(false);

  // Single continuous audio state
  const [audioStatus, setAudioStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(0);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const playSeqRef = useRef<number>(0);
  const readerTopRef = useRef<HTMLDivElement | null>(null);

  const activeCategoryMeta = useMemo(
    () => CHANT_CATEGORIES.find((cat) => cat.id === activeCategory) ?? CHANT_CATEGORIES[0],
    [activeCategory],
  );

  const categoryChants = useMemo(
    () => SACRED_CHANTS_LIBRARY.filter((item) => item.category === activeCategory),
    [activeCategory],
  );

  const selectedChant: SacredChantItem = useMemo(() => {
    const found = SACRED_CHANTS_LIBRARY.find((item) => item.id === selectedChantId);
    if (found && found.category === activeCategory) return found;
    return categoryChants[0] ?? SACRED_CHANTS_LIBRARY[0];
  }, [selectedChantId, activeCategory, categoryChants]);

  // Estimate line highlight position proportionally while continuous audio plays
  const weightedLines: WeightedChantLine[] = useMemo(() => {
    const rawItems: Array<{ stepNumber: 1 | 2 | 3; lineIndexInStep: number; weight: number }> = [];
    for (const step of selectedChant.steps) {
      step.lines.forEach((line, idx) => {
        const isStepEnd = idx === step.lines.length - 1;
        // Weight by character count + pause allowance
        const weight = Math.max(12, line.trim().length) + (isStepEnd ? 18 : 8);
        rawItems.push({ stepNumber: step.stepNumber, lineIndexInStep: idx, weight });
      });
    }
    const totalWeight = rawItems.reduce((sum, item) => sum + item.weight, 0) || 1;
    let cursor = 0;
    return rawItems.map((item) => {
      const startRatio = cursor / totalWeight;
      cursor += item.weight;
      const endRatio = cursor / totalWeight;
      return {
        stepNumber: item.stepNumber,
        lineIndexInStep: item.lineIndexInStep,
        startRatio,
        endRatio,
      };
    });
  }, [selectedChant]);

  const progressRatio = durationSec > 0 ? Math.min(1, Math.max(0, currentTimeSec / durationSec)) : 0;

  const activeWeightedLine = useMemo(() => {
    if (audioStatus !== 'playing' || durationSec <= 0) return null;
    return (
      weightedLines.find(
        (item) => progressRatio >= item.startRatio && progressRatio <= item.endRatio,
      ) ?? weightedLines[weightedLines.length - 1] ?? null
    );
  }, [audioStatus, durationSec, progressRatio, weightedLines]);

  const canReadSelectedChant = hasFullAccess || Boolean(selectedChant.isFreePreview);
  const isCompletedToday = completedIds.includes(selectedChant.id);
  const totalChantsCount = SACRED_CHANTS_LIBRARY.length;
  const completedCount = completedIds.length;

  const stopChantAudio = useCallback(() => {
    playSeqRef.current += 1;
    const audioEl = audioElRef.current;
    if (audioEl) {
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.ontimeupdate = null;
      audioEl.onloadedmetadata = null;
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
      } catch {
        // Ignore pause errors
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    setAudioStatus('idle');
    setCurrentTimeSec(0);
    setDurationSec(0);
  }, []);

  useEffect(() => {
    return () => {
      clearGlobalVoiceStopper(stopChantAudio);
      stopChantAudio();
    };
  }, [stopChantAudio]);

  // Stop audio cleanly if user switches to another chant or category
  useEffect(() => {
    clearGlobalVoiceStopper(stopChantAudio);
    stopChantAudio();
    setAudioError(null);
  }, [selectedChant.id, activeCategory, stopChantAudio]);

  const handleSingleAudioToggle = async () => {
    if (!canReadSelectedChant) return;

    // If loading or playing -> stop immediately with 1 tap
    if (audioStatus === 'loading' || audioStatus === 'playing') {
      clearGlobalVoiceStopper(stopChantAudio);
      stopChantAudio();
      return;
    }

    const fullScript = buildContinuousChantScript(selectedChant);
    if (!fullScript) return;

    registerGlobalVoiceStopper(stopChantAudio);
    setAudioError(null);
    const seq = ++playSeqRef.current;
    setAudioStatus('loading');
    setCurrentTimeSec(0);
    setDurationSec(0);

    // Synchronously unlock the persistent <audio> element inside the tap gesture for iOS Safari / Android Chrome
    const audioEl = audioElRef.current;
    if (audioEl) {
      try {
        audioEl.muted = true;
        audioEl.src = SILENT_UNLOCK_WAV;
        await audioEl.play().catch(() => undefined);
        audioEl.pause();
        audioEl.muted = false;
      } catch {
        audioEl.muted = false;
      }
    }

    try {
      const wavBlobUrl = await requestMindProgrammingTtsBlobUrl(fullScript, 'chant');
      if (seq !== playSeqRef.current) return;

      const targetAudio = audioElRef.current ?? new Audio();
      targetAudio.muted = false;
      targetAudio.volume = 1;
      targetAudio.src = wavBlobUrl;
      targetAudio.currentTime = 0;
      targetAudio.playbackRate = 0.94;

      targetAudio.onloadedmetadata = () => {
        if (seq === playSeqRef.current && Number.isFinite(targetAudio.duration)) {
          setDurationSec(targetAudio.duration);
        }
      };

      targetAudio.ontimeupdate = () => {
        if (seq === playSeqRef.current) {
          setCurrentTimeSec(targetAudio.currentTime);
          if (Number.isFinite(targetAudio.duration) && targetAudio.duration > 0) {
            setDurationSec(targetAudio.duration);
          }
        }
      };

      targetAudio.onended = () => {
        if (seq === playSeqRef.current) {
          clearGlobalVoiceStopper(stopChantAudio);
          setAudioStatus('idle');
          setCurrentTimeSec(0);
        }
      };

      targetAudio.onerror = () => {
        if (seq === playSeqRef.current) {
          clearGlobalVoiceStopper(stopChantAudio);
          setAudioStatus('idle');
          setAudioError('ไม่สามารถเล่นเสียงได้ กรุณาตรวจสอบระดับเสียงมือถือแล้วลองกดเปิดใหม่อีกครั้งค่ะ');
        }
      };

      await targetAudio.play();
      if (seq === playSeqRef.current) {
        if (Number.isFinite(targetAudio.duration) && targetAudio.duration > 0) {
          setDurationSec(targetAudio.duration);
        }
        setAudioStatus('playing');
      }
    } catch {
      if (seq !== playSeqRef.current) return;
      // Fallback to browser Thai voice if server audio is temporarily unreachable
      const started = tryBrowserThaiSpeechFallback(fullScript, {
        onStart: () => {
          if (seq === playSeqRef.current) setAudioStatus('playing');
        },
        onEnd: () => {
          if (seq === playSeqRef.current) {
            clearGlobalVoiceStopper(stopChantAudio);
            setAudioStatus('idle');
          }
        },
        onError: () => {
          if (seq === playSeqRef.current) {
            clearGlobalVoiceStopper(stopChantAudio);
            setAudioStatus('idle');
            setAudioError('ไม่สามารถเปิดเสียงได้ในขณะนี้ กรุณาตรวจสอบระดับเสียงแล้วลองกดใหม่อีกครั้งค่ะ');
          }
        },
      });

      if (started) {
        setAudioStatus('playing');
      } else {
        clearGlobalVoiceStopper(stopChantAudio);
        setAudioStatus('idle');
        setAudioError('ไม่สามารถเปิดเสียงได้ในขณะนี้ กรุณาลองกดเปิดเสียงใหม่อีกครั้งนะคะ');
      }
    }
  };

  const handleSelectCategory = (catId: ChantCategoryId) => {
    setActiveCategory(catId);
    const firstInCat = SACRED_CHANTS_LIBRARY.find((item) => item.category === catId);
    if (firstInCat) {
      setSelectedChantId(firstInCat.id);
    }
  };

  const handleSelectChant = (chant: SacredChantItem) => {
    setSelectedChantId(chant.id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && readerTopRef.current) {
      readerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleCompleted = (chantId: string) => {
    setCompletedIds((prev) => {
      const exists = prev.includes(chantId);
      const next = exists ? prev.filter((id) => id !== chantId) : [...prev, chantId];
      saveTodayCompletedIds(next);
      return next;
    });
  };

  const handleCopyChant = async (chant: SacredChantItem) => {
    const stepTextBlocks = chant.steps.map(
      (step) => `${step.heading} (${step.repeatGuide})\n${step.lines.join('\n')}`,
    );
    const formatted = [
      `【${chant.title}】`,
      `ช่วยเรื่อง: ${chant.howItHelpsSummary}`,
      '',
      ...stepTextBlocks,
      '',
      `— คลังบทสวดมนต์เสริมดวง · จิตเดิมแท้ (jitdermtae.com)`,
    ].join('\n\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedId(chant.id);
      onShareSuccess?.('คัดลอกบทสวดเรียบร้อยแล้วค่ะ นำไปอ่านหรือส่งต่อให้คนที่รักได้เลย');
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      onShareSuccess?.('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาแตะค้างที่ข้อความเพื่อคัดลอกนะคะ');
    }
  };

  const ActiveCatIcon = CATEGORY_ICONS[activeCategory];

  return (
    <div className="space-y-6">
      {/* Persistent hidden audio element unlocked cleanly inside mobile tap gestures */}
      <audio ref={audioElRef} playsInline preload="auto" className="hidden" aria-hidden="true" />

      {/* Simple 3-Step Guide Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#3B1D5E] via-[#582257] to-[#8C3F23] p-5 sm:p-6 text-white shadow-lg border border-[#E5C158]/35 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-[#FDE68A]">
              กดปุ่มเดียว ฟังเสียงสวดนำต่อเนื่องตั้งแต่ต้นจนจบ
            </p>
            <h3 className="text-lg sm:text-2xl font-bold mt-0.5">
              วิธีสวดมนต์เสริมดวง 3 ขั้นตอนง่ายๆ
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-[#FDEFD5] font-semibold shrink-0 tabular-nums">
            สวดแล้ววันนี้ {completedCount} / {totalChantsCount} บท
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
          <div className="rounded-2xl bg-black/25 border border-white/15 p-3.5 flex items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-[#F5C542] text-[#2B163F] font-extrabold text-sm flex items-center justify-center shrink-0">
              1
            </span>
            <div>
              <p className="font-bold text-white">เลือกด้านที่ต้องการ</p>
              <p className="text-xs text-[#FDEFD5]/85 mt-0.5 leading-relaxed">
                เริ่มจาก “สวดประจำวัน” ก่อน หรือเลือกด้านที่อยากเสริมวันนี้
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-black/25 border border-white/15 p-3.5 flex items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-[#F5C542] text-[#2B163F] font-extrabold text-sm flex items-center justify-center shrink-0">
              2
            </span>
            <div>
              <p className="font-bold text-white">กดปุ่มเปิดเสียงเพียงครั้งเดียว</p>
              <p className="text-xs text-[#FDEFD5]/85 mt-0.5 leading-relaxed">
                ระบบจะอ่านเรียงขั้นที่ 1 → 2 → 3 ต่อเนื่องเป็นจังหวะชัดเจนจนจบ
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-black/25 border border-white/15 p-3.5 flex items-start gap-3">
            <span className="w-7 h-7 rounded-full bg-[#F5C542] text-[#2B163F] font-extrabold text-sm flex items-center justify-center shrink-0">
              3
            </span>
            <div>
              <p className="font-bold text-white">ปิดเสียงได้ทุกเมื่อที่ต้องการ</p>
              <p className="text-xs text-[#FDEFD5]/85 mt-0.5 leading-relaxed">
                ระหว่างฟังสามารถกดปิดเสียงได้ทันที และสวดจบแล้วกดบันทึกวันนี้
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs (7 Color-Coded Categories) */}
      <div className="space-y-2.5">
        <p className="text-sm sm:text-base font-bold text-[#2C1E12] px-1">
          เลือกหมวดบทสวดที่ต้องการ (7 ด้านสำคัญ)
        </p>

        <div
          className="flex items-center gap-2 overflow-x-auto pb-1.5 -mx-1 px-1"
          role="tablist"
          aria-label="หมวดหมู่บทสวดมนต์เสริมดวง"
        >
          {CHANT_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id];
            const isActive = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectCategory(cat.id)}
                className={`shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? `${cat.activeBtnClass} border-transparent shadow-md`
                    : `${cat.surfaceBgClass} ${cat.textClass} ${cat.borderClass} hover:brightness-95`
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{cat.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Chants in Selected Category */}
        <div className="lg:col-span-4 space-y-3">
          <div
            className={`rounded-2xl border px-4 py-3 flex items-center gap-3 ${activeCategoryMeta.surfaceBgClass} ${activeCategoryMeta.borderClass}`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${activeCategoryMeta.activeBtnClass}`}
            >
              <ActiveCatIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className={`text-sm font-bold ${activeCategoryMeta.textClass}`}>
                หมวด{activeCategoryMeta.shortLabel}
              </p>
              <p className="text-xs text-[#594635] line-clamp-2">{activeCategoryMeta.subtitle}</p>
            </div>
          </div>

          {categoryChants.map((chant, idx) => {
            const isSelected = chant.id === selectedChant.id;
            const isDone = completedIds.includes(chant.id);
            const isUnlocked = hasFullAccess || Boolean(chant.isFreePreview);

            return (
              <button
                key={chant.id}
                type="button"
                onClick={() => handleSelectChant(chant)}
                className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white shadow-md ring-2 ring-offset-1'
                    : 'bg-white/95 border-[#E9DFD3] hover:border-[#D4C0A8] hover:bg-white'
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: activeCategoryMeta.accentHex,
                        boxShadow: `0 6px 20px -8px ${activeCategoryMeta.accentHex}55`,
                      }
                    : undefined
                }
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-[#7A634E]">
                      บทที่ {idx + 1} · {chant.recommendedCount}
                      {chant.isFreePreview && !hasFullAccess ? ' · ฟรี' : ''}
                    </p>
                    <h4 className="text-base font-bold text-[#2C1E12] leading-snug">
                      {chant.title}
                    </h4>
                  </div>
                  <div className="shrink-0 mt-0.5">
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-[#059669]" aria-label="สวดแล้ววันนี้" />
                    ) : !isUnlocked ? (
                      <Lock className="w-4 h-4 text-[#B45309]" aria-label="สำหรับสมาชิก" />
                    ) : (
                      <BookOpen
                        className="w-4 h-4"
                        style={{ color: activeCategoryMeta.accentHex }}
                      />
                    )}
                  </div>
                </div>
                <p className="mt-2 text-xs sm:text-sm text-[#4F3D2D] leading-relaxed">
                  {chant.howItHelpsSummary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right: Step-by-Step Prayer Reader with ONE Continuous Play/Stop Button */}
        <div
          ref={readerTopRef}
          className="lg:col-span-8 rounded-3xl bg-white border border-[#E5D8C7] shadow-sm overflow-hidden"
        >
          {/* Reader Header */}
          <div
            className="p-5 sm:p-6 text-white space-y-1.5"
            style={{
              background: `linear-gradient(135deg, ${activeCategoryMeta.accentHex}, #2A1B2E)`,
            }}
          >
            <p className="text-xs sm:text-sm text-white/90 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>หมวด{activeCategoryMeta.shortLabel}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Repeat className="w-3.5 h-3.5" />
                {selectedChant.recommendedCount}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {selectedChant.bestTime}
              </span>
            </p>
            <h4 className="text-xl sm:text-2xl font-bold leading-snug">{selectedChant.title}</h4>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Short, Easy-to-Understand Summary */}
            <div
              className={`rounded-2xl border p-4 space-y-2 ${activeCategoryMeta.surfaceBgClass} ${activeCategoryMeta.borderClass}`}
            >
              <p className={`text-sm font-bold flex items-center gap-1.5 ${activeCategoryMeta.textClass}`}>
                <Sparkles className="w-4 h-4 shrink-0" />
                บทนี้ช่วยเรื่องอะไรบ้าง
              </p>
              <ul className="space-y-1.5 text-sm text-[#35261A]">
                {selectedChant.benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                      style={{ backgroundColor: activeCategoryMeta.accentHex }}
                    />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            {canReadSelectedChant ? (
              <>
                {/* ONE SINGLE CONTINUOUS AUDIO PLAY / STOP BUTTON */}
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#E9D7B7] p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleSingleAudioToggle()}
                      aria-pressed={audioStatus === 'playing'}
                      className={`flex-1 inline-flex items-center justify-center gap-2.5 min-h-[54px] px-5 py-3 rounded-2xl text-base font-extrabold transition-all cursor-pointer shadow-sm ${
                        audioStatus === 'playing'
                          ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                          : audioStatus === 'loading'
                            ? 'bg-[#6B543E] text-white'
                            : 'text-white hover:brightness-110'
                      }`}
                      style={
                        audioStatus === 'idle'
                          ? { backgroundColor: activeCategoryMeta.accentHex }
                          : undefined
                      }
                    >
                      {audioStatus === 'loading' ? (
                        <>
                          <Loader2 className="w-5 h-5 shrink-0 animate-spin" />
                          <span>กำลังเตรียมเสียงสวดมนต์... (กดเพื่อยกเลิก)</span>
                        </>
                      ) : audioStatus === 'playing' ? (
                        <>
                          <VolumeX className="w-5 h-5 shrink-0" />
                          <span>ปิดเสียงสวดมนต์</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-5 h-5 shrink-0" />
                          <span>เปิดเสียงสวดมนต์ (อ่านต่อเนื่องจนจบ)</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setLargeText((prev) => !prev)}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[50px] px-4 rounded-2xl border text-sm font-bold cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                        largeText
                          ? 'bg-[#3B2A1A] text-white border-[#3B2A1A]'
                          : 'bg-white text-[#3B2A1A] border-[#DFD1BE] hover:bg-[#FAF4EA]'
                      }`}
                      title="ปรับขนาดตัวอักษรบทสวด"
                    >
                      <Type className="w-4 h-4 shrink-0" />
                      <span>{largeText ? 'ตัวหนังสือใหญ่' : 'ขยายตัวอักษร'}</span>
                    </button>
                  </div>

                  {/* Smooth Progress Bar While Playing Continuously */}
                  {audioStatus === 'playing' && (
                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#4A3520]">
                        <span className="flex items-center gap-1.5">
                          <Volume2
                            className="w-4 h-4 shrink-0 animate-pulse"
                            style={{ color: activeCategoryMeta.accentHex }}
                          />
                          <span>
                            {activeWeightedLine
                              ? `กำลังสวดต่อเนื่อง · ขั้นที่ ${activeWeightedLine.stepNumber} จาก 3`
                              : 'กำลังเปิดเสียงสวดมนต์ต่อเนื่องตั้งแต่ต้นจนจบ...'}
                          </span>
                        </span>
                        {durationSec > 0 && (
                          <span className="tabular-nums text-xs text-[#6E563F]">
                            {formatSeconds(currentTimeSec)} / {formatSeconds(durationSec)}
                          </span>
                        )}
                      </div>

                      {durationSec > 0 && (
                        <div className="h-2 w-full rounded-full bg-[#EFE3D0] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.round(progressRatio * 100)}%`,
                              backgroundColor: activeCategoryMeta.accentHex,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {audioError && (
                    <p
                      role="alert"
                      className="text-xs sm:text-sm font-semibold text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-3.5 py-2.5"
                    >
                      {audioError}
                    </p>
                  )}
                </div>

                {/* CLEAR 3-STEP PRAYER BOOK BLOCKS (STEP 1 -> STEP 2 -> STEP 3) */}
                <div className="space-y-4">
                  {selectedChant.steps.map((step) => {
                    const isStepActive =
                      audioStatus === 'playing' &&
                      activeWeightedLine?.stepNumber === step.stepNumber;
                    return (
                      <div
                        key={step.stepNumber}
                        className={`rounded-2xl border transition-all overflow-hidden ${
                          isStepActive
                            ? 'bg-[#FFFCF4] shadow-md'
                            : 'bg-[#FFFCF7] border-[#EADBC8]'
                        }`}
                        style={
                          isStepActive
                            ? { borderColor: activeCategoryMeta.accentHex, borderWidth: '2px' }
                            : undefined
                        }
                      >
                        {/* Step Block Header */}
                        <div className="flex items-center gap-3 px-4 sm:px-5 py-3 bg-[#F8F1E5] border-b border-[#EADBC8]">
                          <span
                            className="w-7 h-7 rounded-full text-white text-sm font-extrabold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: activeCategoryMeta.accentHex }}
                          >
                            {step.stepNumber}
                          </span>
                          <div className="min-w-0">
                            <h5 className="text-sm sm:text-base font-bold text-[#2C1E12]">
                              {step.heading}
                            </h5>
                            <p className="text-xs font-semibold text-[#7A5D40]">
                              {step.repeatGuide}
                            </p>
                          </div>
                        </div>

                        {/* Step Lines (Clean, Large, Easy to Read Along) */}
                        <div className="p-4 sm:p-5 space-y-2">
                          {step.lines.map((line, lineIdx) => {
                            const isLineActive =
                              isStepActive && activeWeightedLine?.lineIndexInStep === lineIdx;
                            return (
                              <p
                                key={lineIdx}
                                className={`rounded-xl px-3.5 py-2 transition-all leading-loose ${
                                  largeText
                                    ? 'text-xl sm:text-2xl font-semibold'
                                    : 'text-base sm:text-lg font-medium'
                                } ${
                                  isLineActive
                                    ? 'text-[#1F140A] font-bold'
                                    : 'text-[#2B1D12]'
                                }`}
                                style={
                                  isLineActive
                                    ? {
                                        backgroundColor: `${activeCategoryMeta.accentHex}1B`,
                                        outline: `2px solid ${activeCategoryMeta.accentHex}`,
                                      }
                                    : undefined
                                }
                              >
                                {line}
                              </p>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Short Meaning & Practical Tip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE0D3] p-4 space-y-1">
                    <p className="text-xs sm:text-sm font-bold text-[#3B2A1A]">ความหมายสั้นๆ</p>
                    <p className="text-sm text-[#4F3D2D] leading-relaxed">
                      {selectedChant.meaningSummary}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FFFDF5] border border-[#EFE1B8] p-4 space-y-1">
                    <p className="text-xs sm:text-sm font-bold text-[#854D0E] flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 shrink-0" />
                      เคล็ดลับง่ายๆ
                    </p>
                    <p className="text-sm text-[#4F3D2D] leading-relaxed">
                      {selectedChant.practiceTip}
                    </p>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleToggleCompleted(selectedChant.id)}
                    className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                      isCompletedToday
                        ? 'bg-[#059669] text-white shadow-sm'
                        : 'bg-[#2C1E12] hover:bg-[#432E1C] text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isCompletedToday ? 'บันทึกแล้วว่าสวดวันนี้ ✓' : 'สวดจบแล้ว · บันทึกวันนี้'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyChant(selectedChant)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#F5EFE6] hover:bg-[#EAE0D2] text-[#3B2A1A] border border-[#E0D2BE] transition-colors cursor-pointer"
                  >
                    {copiedId === selectedChant.id ? (
                      <>
                        <Check className="w-4 h-4 text-[#059669]" />
                        <span>คัดลอกบทสวดแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>คัดลอกบทสวด</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              /* Locked Chant Preview Card with Launch Promo CTA */
              <div className="rounded-2xl bg-gradient-to-br from-[#FFFBF2] via-[#FFF6E5] to-[#FDF2F8] border border-[#EBC98B] p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#B45309]/12 text-[#B45309] flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>

                <div className="space-y-1.5 max-w-md mx-auto">
                  <h5 className="text-lg font-bold text-[#2C1E12]">
                    ปลดล็อกบทสวดฉบับเต็ม + เสียงนำสวด ครบทั้ง 14 บท
                  </h5>
                  <p className="text-sm text-[#5C4735] leading-relaxed">
                    สมัครสมาชิกพื้นฐาน เปิดอ่านและฟังเสียงบทสวดต่อเนื่องตั้งแต่ต้นจนจบครบทั้ง 7 ด้าน
                    พร้อมคู่มือ 2027 ครบ 11 บท
                  </p>
                </div>

                <div className="rounded-xl bg-white/90 border border-[#E9D2A6] px-4 py-3 max-w-md mx-auto space-y-1">
                  <p className="text-xs font-bold text-[#B45309]">
                    โปรเปิดตัวแอปสำหรับสมาชิกพื้นฐาน
                  </p>
                  <p className="text-base font-extrabold text-[#2C1E12]">
                    ช่วง 3 เดือนแรกเพียง ฿99/เดือน{' '}
                    <span className="text-sm font-semibold text-[#8A7560] line-through">฿199</span>
                  </p>
                  <p className="text-xs text-[#6B5642]">
                    ครบ 3 เดือนแรกแล้วปรับเป็นราคาปกติ ฿199/เดือน
                  </p>
                </div>

                {onUpgradeClick && (
                  <button
                    type="button"
                    onClick={onUpgradeClick}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#B45309] to-[#9A3412] hover:brightness-110 text-white text-sm sm:text-base font-bold shadow-md transition-all cursor-pointer"
                  >
                    <Crown className="w-4 h-4 shrink-0" />
                    <span>สมัครสมาชิกพื้นฐาน โปรเปิดตัว ฿99/เดือน</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
