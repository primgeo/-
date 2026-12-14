import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Coins,
  Crown,
  ExternalLink,
  Heart,
  HeartPulse,
  MessageSquareHeart,
  RotateCw,
  Share2,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import {
  isSoundEnabled,
  playWheelPegTick,
  playWheelStopSequence,
  subscribeSoundPreference,
  toggleSoundEnabled,
} from '../services/soundEffects';
import { MembershipTier, NumerologyEntry } from '../types/jitdermtae';
import { ReadingVoiceButton } from './ReadingVoiceButton';

interface NumerologyWheelSectionProps {
  /** STRICT ISOLATION: receives ONLY Numerology 00 & 0–99 records */
  entries: NumerologyEntry[];
  showIcons?: boolean;
  membershipTierId?: MembershipTier['id'];
  freeSpinsLeft?: number;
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
const SPIN_DEGREES_PER_SEC = 420;

export const NumerologyWheelSection: React.FC<NumerologyWheelSectionProps> = ({
  entries,
  showIcons = true,
  membershipTierId = 'free',
  freeSpinsLeft = 3,
  points = 0,
  onCompletedSpin,
  onSpendPointsForSpin,
  requiresGuestRegistration = false,
  onPromptRegister,
  onUpgradeClick,
  onRequestReview,
  onShareReading,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [displayCode, setDisplayCode] = useState<string>('?');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [showNumberPicker, setShowNumberPicker] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  const wheelDiscRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const angleRef = useRef<number>(0);
  const lastSectorRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeSoundPreference(setSoundOn);
  }, []);

  const hasUnlimitedWheel = membershipTierId !== 'free';
  const isOutOfFreeSpins = !hasUnlimitedWheel && freeSpinsLeft <= 0;

  // Derive live selectedEntry so in-app edits reflect immediately on screen!
  const selectedEntry = selectedCode
    ? entries.find((item) => item.code === selectedCode) ?? null
    : null;

  const stopAnimationLoop = () => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastFrameTimeRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopAnimationLoop();
    };
  }, []);

  const beginWheelMotion = () => {
    stopAnimationLoop();
    setIsSpinning(true);
    setShowNumberPicker(false);
    setQuotaAlert(null);
    setDisplayCode('••');

    if (wheelDiscRef.current) {
      wheelDiscRef.current.style.transition = 'none';
    }

    lastSectorRef.current = Math.floor(angleRef.current / 30);
    playWheelPegTick(1.06, 0.14);

    const tick = (now: number) => {
      if (lastFrameTimeRef.current !== null) {
        const dt = Math.min(0.05, (now - lastFrameTimeRef.current) / 1000);
        angleRef.current = (angleRef.current + SPIN_DEGREES_PER_SEC * dt) % 360000;
        const currentSector = Math.floor(angleRef.current / 30);
        if (currentSector !== lastSectorRef.current) {
          lastSectorRef.current = currentSector;
          playWheelPegTick(0.95 + (currentSector % 3) * 0.06, 0.11);
        }
        if (wheelDiscRef.current) {
          wheelDiscRef.current.style.transform = `rotate3d(0, 0, 1, ${angleRef.current.toFixed(2)}deg)`;
        }
      }
      lastFrameTimeRef.current = now;
      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  };

  const startSpin = () => {
    if (isSpinning || entries.length === 0) return;
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'คุณทดลองหมุนวงล้อฟรีครบ 2 ครั้งแล้วค่ะ ลงทะเบียนฟรี 10 วินาทีเพื่อหมุนต่อครั้งที่ 3 ของวันนี้ (สิทธิ์สมาชิกฟรี 3 ครั้ง/วัน) พร้อมเก็บแต้มสะสม 300 แต้มไม่ให้หายค่ะ',
      );
      return;
    }
    if (isOutOfFreeSpins) {
      setQuotaAlert(
        'สิทธิ์หมุนวงล้อฟรีวันนี้ (3 ครั้ง/วัน) ครบแล้วค่ะ สามารถใช้ 30 แต้มเพื่อหมุนเพิ่ม หรือสมัครสมาชิกพื้นฐาน 99 บ./เดือน เพื่อหมุนไม่จำกัด',
      );
      return;
    }
    beginWheelMotion();
  };

  const handleRedeemAndSpin = () => {
    if (isSpinning || entries.length === 0) return;
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'ลงทะเบียนฟรี 10 วินาทีเพื่อยืนยันเจ้าของแต้มสะสม 300 แต้ม และใช้ 30 แต้มหมุนวงล้อเพิ่มได้ทันทีค่ะ',
      );
      return;
    }
    if (!onSpendPointsForSpin) return;
    const ok = onSpendPointsForSpin();
    if (!ok) {
      setQuotaAlert('แต้มสะสมไม่เพียงพอ (ต้องใช้ 30 แต้ม) สามารถสะสมเพิ่มจากภารกิจเช็คอินหรือชวนเพื่อนได้ค่ะ');
      return;
    }
    beginWheelMotion();
  };

  const stopSpin = () => {
    if (!isSpinning || entries.length === 0) return;
    stopAnimationLoop();

    const finalIdx = Math.floor(Math.random() * entries.length);
    const chosen = entries[finalIdx] ?? entries[0];

    // Smooth deceleration on the wheel disc ONLY (no layout change, no page shake)
    angleRef.current += 135;
    if (wheelDiscRef.current) {
      wheelDiscRef.current.style.transition = 'transform 650ms cubic-bezier(0.16, 1, 0.3, 1)';
      wheelDiscRef.current.style.transform = `rotate3d(0, 0, 1, ${angleRef.current.toFixed(2)}deg)`;
    }

    playWheelStopSequence(650);
    setIsSpinning(false);
    setDisplayCode(chosen.code);
    setSelectedCode(chosen.code);
    onCompletedSpin?.(chosen.code);
  };

  const handleManualPick = (entry: NumerologyEntry) => {
    if (isOutOfFreeSpins) {
      setQuotaAlert(
        'สิทธิ์ฟรีวันนี้ครบ 3 ครั้งแล้วค่ะ กดปุ่ม “ใช้ 30 แต้มเพื่อหมุนเพิ่ม” ด้านบน หรือสมัครสมาชิกพื้นฐาน 99 บ./เดือน เพื่อใช้งานไม่จำกัด',
      );
      return;
    }
    if (isSpinning) {
      stopAnimationLoop();
      setIsSpinning(false);
    }
    angleRef.current += 90;
    if (wheelDiscRef.current) {
      wheelDiscRef.current.style.transition = 'transform 550ms cubic-bezier(0.16, 1, 0.3, 1)';
      wheelDiscRef.current.style.transform = `rotate3d(0, 0, 1, ${angleRef.current.toFixed(2)}deg)`;
    }
    playWheelStopSequence(480);
    setDisplayCode(entry.code);
    setSelectedCode(entry.code);
    setShowNumberPicker(false);
    setQuotaAlert(null);
    onCompletedSpin?.(entry.code);
  };

  const rimLabels = ['00', '9', '18', '27', '36', '45', '54', '63', '72', '81', '90', '99'];
  const customSafeLink = sanitizeLinkUrl(selectedEntry?.linkUrl);

  return (
    <section id="wheel" className="prism-section-backdrop scroll-mt-28 border-b border-[#CFC9EC] py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#248999]">
            ระบบเลขศาสตร์และเซียมซีจิตเดิมแท้ · แยกฐานข้อมูลอิสระ 101 หมายเลข
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
            วงล้อดวงรายวัน — เลข 0–99,00
          </h2>
          <p className="mt-2 text-base text-[#4B4376]">
            ตั้งจิตให้สงบ กด “หมุนวงล้อ” เพื่อให้วงล้อหมุนต่อเนื่องนุ่มนวล แล้วกด “หยุดวงล้อ” ในจังหวะที่ใจนิ่งที่สุด
            หรือเลือกเลข 00 และ 0–99 ด้วยตนเอง คำทำนายส่วนนี้ดึงจากฐานข้อมูลเลขศาสตร์โดยเฉพาะ
          </p>
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
          {/* Left: Interactive Fortune Wheel (Isolated GPU Stage — Zero Mobile Shake) */}
          <div className="flex flex-col items-center rounded-2xl border border-[#D8D4F0] bg-white p-6 shadow-2xs sm:p-8 lg:col-span-5">
            {/* Daily Quota Indicator */}
            <div className="mb-4 w-full rounded-xl border border-[#DCE5F4] bg-[#F5F8FD] px-3.5 py-2 text-center text-xs text-[#3C3568]">
              {hasUnlimitedWheel ? (
                <span className="font-semibold text-[#186A76]">
                  สิทธิ์วงล้อของคุณ: หมุนได้ไม่จำกัดครั้งต่อวัน
                </span>
              ) : freeSpinsLeft > 0 ? (
                <span>
                  สิทธิ์ฟรีวันนี้ (วันละ 3 ครั้ง): <strong className="text-[#3948B3]">คงเหลือ {freeSpinsLeft} ครั้ง</strong> · หมุนเพิ่มใช้{' '}
                  <strong>{EXTRA_SPIN_POINTS_COST} แต้ม/ครั้ง</strong>
                </span>
              ) : (
                <span className="font-semibold text-[#92400E]">
                  ใช้สิทธิ์ฟรีวันนี้ครบ 3 ครั้งแล้ว · ใช้ {EXTRA_SPIN_POINTS_COST} แต้มเพื่อหมุนเพิ่ม หรืออัปเกรด 99 บ./เดือน
                </span>
              )}
            </div>

            {/* Pointer & Sound Toggle */}
            <div className="mb-2 flex w-full items-center justify-between">
              <span className="w-20" aria-hidden="true" />
              <div className="h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-[#B041BD]" />
              <div className="flex w-20 justify-end">
                <button
                  type="button"
                  onClick={() => toggleSoundEnabled()}
                  aria-label={soundOn ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                  title={soundOn ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DCD6F2] bg-[#FAF8FF] px-2.5 text-[11px] font-semibold text-[#4B4376] transition-colors hover:border-[#2E98A6] hover:text-[#185B68]"
                >
                  {soundOn ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#248999]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[#9A92BA]" />
                  )}
                  <span>{soundOn ? 'เสียง' : 'ปิด'}</span>
                </button>
              </div>
            </div>

            {/* Strictly Isolated Fixed-Size Wheel Container */}
            <div className="wheel-stage-lock relative flex h-64 w-64 shrink-0 items-center justify-center rounded-full sm:h-72 sm:w-72">
              <div
                ref={wheelDiscRef}
                style={{ transform: 'rotate3d(0, 0, 1, 0deg)' }}
                className="wheel-disc-gpu relative h-full w-full rounded-full border-4 border-[#3948B3] bg-[conic-gradient(from_0deg,#FAF0FC_0deg_30deg,#EEF2FE_30deg_60deg,#E8F8FA_60deg_90deg,#F5EEFC_90deg_120deg,#FAF0FC_120deg_150deg,#EEF2FE_150deg_180deg,#E8F8FA_180deg_210deg,#F5EEFC_210deg_240deg,#FAF0FC_240deg_270deg,#EEF2FE_270deg_300deg,#E8F8FA_300deg_330deg,#F5EEFC_330deg_360deg)] shadow-inner"
              >
                {rimLabels.map((label, idx) => {
                  const deg = idx * 30;
                  return (
                    <div
                      key={label}
                      style={{ transform: `rotate(${deg}deg)` }}
                      className="absolute inset-0 flex justify-center pt-3"
                    >
                      <span className="text-xs font-bold tabular-nums text-[#2E2563]">
                        {label}
                      </span>
                    </div>
                  );
                })}
                {/* Inner decorative ring */}
                <div className="pointer-events-none absolute inset-11 rounded-full border border-[#8FD4DD]" />
              </div>

              {/* Center Stationary Medallion showing "?" or Selected Number */}
              <div className="prism-dark-surface pointer-events-none absolute flex h-28 w-28 flex-col items-center justify-center rounded-full border-2 border-[#8FD4DD] text-white shadow-lg sm:h-32 sm:w-32">
                <span className="text-[11px] text-[#D8F3F6]">
                  {isSpinning ? 'วงล้อกำลังหมุน' : selectedEntry ? 'หมายเลขของคุณ' : 'เลขศาสตร์'}
                </span>
                <span className="mt-0.5 font-display text-4xl font-bold tabular-nums text-[#FCE8A6] sm:text-5xl">
                  {displayCode}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3">
              {!isSpinning ? (
                isOutOfFreeSpins ? (
                  <>
                    <button
                      type="button"
                      onClick={handleRedeemAndSpin}
                      disabled={points < EXTRA_SPIN_POINTS_COST}
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#E8F8FA] px-5 text-sm font-semibold text-[#185B68] transition-colors hover:bg-[#D5F2F6] disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Coins className="h-4 w-4 text-[#248999]" />
                      <span>
                        {points >= EXTRA_SPIN_POINTS_COST
                          ? `ใช้ ${EXTRA_SPIN_POINTS_COST} แต้ม หมุนเพิ่ม 1 ครั้ง`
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
                        <span>อัปเกรด 99 บ. (หมุนไม่จำกัด)</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={startSpin}
                    className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white shadow-sm transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="h-4 w-4" />
                    <span>{selectedEntry ? 'หมุนวงล้ออีกครั้ง' : 'กดหมุนวงล้อ'}</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={stopSpin}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#2E98A6] bg-[#E8F8FA] px-6 text-sm font-bold text-[#185B68] transition-colors hover:bg-[#D5F2F6] whitespace-nowrap shrink-0"
                >
                  <Square className="h-4 w-4 fill-current text-[#248999]" />
                  <span>กดหยุดวงล้อ</span>
                </button>
              )}

              {!isOutOfFreeSpins && !isSpinning && (
                <button
                  type="button"
                  onClick={() => setShowNumberPicker((prev) => !prev)}
                  className="inline-flex h-11 items-center rounded-xl border border-[#D4D0EE] bg-[#F7F5FD] px-4 text-sm font-medium text-[#352C68] transition-colors hover:border-[#2E98A6] hover:bg-[#EAF8FA] whitespace-nowrap shrink-0"
                >
                  {showNumberPicker ? 'ซ่อนตารางเลือกเลข' : 'เลือกเลขเอง (00, 0–99)'}
                </button>
              )}
            </div>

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

          {/* Right: Numerology Reading Display (4 Clear Categories) */}
          <div className="rounded-2xl border border-[#D8D4F0] bg-white p-6 shadow-2xs sm:p-8 lg:col-span-7">
            {selectedEntry ? (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEAF8] pb-5">
                  <div>
                    <p className="text-xs font-semibold text-[#248999]">
                      คำทำนายเฉพาะฐานข้อมูลเลขศาสตร์ · หมายเลข {selectedEntry.code}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-[#1F1947] sm:text-2xl">
                      {selectedEntry.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#554D80]">
                      หัวใจพลังเลข: {selectedEntry.keyword} · {selectedEntry.energyTone}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-display text-3xl font-bold tabular-nums text-[#3948B3]">
                      {selectedEntry.code}
                    </span>
                    <ReadingVoiceButton
                      readingKey={`wheel-${selectedEntry.code}`}
                      idleLabel="ฟังเสียงอ่านคำทำนาย"
                      getSpeechText={() =>
                        [
                          `คำทำนายเลขศาสตร์ หมายเลข ${selectedEntry.code} ${selectedEntry.title}`,
                          `หัวใจพลังเลขคือ ${selectedEntry.keyword}`,
                          `ภาพรวมและการงาน ... ${selectedEntry.overviewAndWork}`,
                          `ด้านการเงิน ... ${selectedEntry.finance}`,
                          `ด้านความรัก ... ${selectedEntry.love}`,
                          `ด้านสุขภาพ ... ${selectedEntry.health}`,
                        ].join(' ... ')
                      }
                    />
                  </div>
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
                          onClick={() => onRequestReview('วงล้อเลขศาสตร์ 0–99,00')}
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
                  พร้อมรับคำทำนายเลขศาสตร์ประจำวันของคุณ
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4B4376]">
                  หายใจเข้าออกลึก ๆ หนึ่งครั้ง แล้วกด “กดหมุนวงล้อ” เพื่อให้วงล้อหมุนต่อเนื่อง จากนั้นกด “กดหยุดวงล้อ” เมื่อใจนิ่ง
                  เพื่อดูรายละเอียดครบทั้ง 4 ด้าน: ภาพรวม/การงาน, การเงิน, ความรัก และสุขภาพ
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

