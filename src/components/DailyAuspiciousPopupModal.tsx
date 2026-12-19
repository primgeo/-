import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Clock,
  Compass,
  Crown,
  Megaphone,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getBangkokTodayDateKey,
  getDailyAuspiciousInfo,
  getUpcomingSacredAlerts,
} from '../data/dailyAuspiciousEngine';
import { TeacherAnnouncement } from '../types/jitdermtae';

export const DAILY_POPUP_SEEN_STORAGE_KEY = 'jitdermtae_daily_popup_seen_v1';

interface DailyAuspiciousPopupModalProps {
  isOpen: boolean;
  latestAnnouncement: TeacherAnnouncement | null;
  autoAdvanceSeconds?: number;
  hasNextZonePopup?: boolean;
  isFreeTrialExpired?: boolean;
  isUnlockedDaily?: boolean;
  freeTrialDaysUsed?: number;
  onDismissForToday: () => void;
  onOpenFullGuide: () => void;
  onOpenMembership?: () => void;
}

export const DailyAuspiciousPopupModal: React.FC<DailyAuspiciousPopupModalProps> = ({
  isOpen,
  latestAnnouncement,
  autoAdvanceSeconds = 0,
  hasNextZonePopup = false,
  isFreeTrialExpired = false,
  isUnlockedDaily = false,
  freeTrialDaysUsed,
  onDismissForToday,
  onOpenFullGuide,
  onOpenMembership,
}) => {
  const todayKey = useMemo(() => getBangkokTodayDateKey(), []);
  const info = useMemo(() => getDailyAuspiciousInfo(todayKey), [todayKey]);
  const nearestAlert = useMemo(() => {
    const alerts = getUpcomingSacredAlerts(todayKey, 3);
    return alerts[0] ?? null;
  }, [todayKey]);

  const [secondsLeft, setSecondsLeft] = useState<number>(autoAdvanceSeconds);
  const dismissRef = useRef(onDismissForToday);
  dismissRef.current = onDismissForToday;

  // Countdown timer when shown as Popup #1 in the welcome sequence
  useEffect(() => {
    if (!isOpen || autoAdvanceSeconds <= 0) {
      setSecondsLeft(0);
      return;
    }

    setSecondsLeft(autoAdvanceSeconds);
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          window.setTimeout(() => dismissRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isOpen, autoAdvanceSeconds]);

  // Support Escape key to advance/close cleanly
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const topLuckySwatches = [...info.colors.work.slice(0, 2), ...info.colors.wealth.slice(0, 1)];
  const avoidSwatch = info.colors.avoid[0];
  const progressPct =
    autoAdvanceSeconds > 0
      ? Math.max(0, Math.min(100, (secondsLeft / autoAdvanceSeconds) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#180D33]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-auspicious-popup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onDismissForToday();
        }
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-[#DFC78B] bg-white shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#2B1557] via-[#4C1D95] to-[#312E81] px-5 py-5 text-white sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFE89E]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {isUnlockedDaily
                    ? 'พลังมงคลประจำวันนี้ (ปลดล็อกใช้ทุกวัน)'
                    : isFreeTrialExpired
                      ? 'พลังมงคลประจำวันนี้ (ครบสิทธิ์สมาชิกฟรี 7 วันแล้ว)'
                      : freeTrialDaysUsed
                        ? `พลังมงคลประจำวันนี้ (สิทธิ์สมาชิกฟรี วันที่ ${Math.min(7, freeTrialDaysUsed)}/7)`
                        : 'พลังมงคลประจำวันนี้ (สมาชิกฟรี 7 วัน · พื้นฐาน 99+ ทุกวัน)'}
                </span>
              </p>
              <h2
                id="daily-auspicious-popup-title"
                className="mt-1 font-display text-lg font-extrabold leading-snug text-white sm:text-xl tabular-nums"
              >
                {info.fullThaiDate}
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#E8DEFF]">
                {info.lunar.label} · {info.kalayokLabel}
                {info.lunar.isNewMoon
                  ? ' · วันขอเงินพระจันทร์'
                  : info.lunar.isWanPhra
                    ? ' · วันพระ'
                    : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissForToday}
              aria-label="ปิดหน้าต่างพลังมงคลประจำวัน"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Gentle Reading Countdown Bar when auto-advancing to 4-Zone Popup */}
        {autoAdvanceSeconds > 0 && hasNextZonePopup && (
          <div className="h-1 w-full bg-[#EDE7FA]" aria-hidden="true">
            <div
              className="h-full bg-gradient-to-r from-[#C27803] to-[#6D28D9] transition-all duration-1000 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {/* Scrollable Body */}
        <div className="space-y-3.5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* 10-second Quick Summary Grid */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {/* Colors */}
            <div className="rounded-2xl border border-[#E5DDF7] bg-[#FAF8FF] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4C1D95]">
                <Palette className="h-4 w-4" />
                <span>สีมงคลเด่นวันนี้</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {topLuckySwatches.map((sw) => (
                  <span key={sw.name} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B1557]">
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{
                        backgroundColor: sw.hex,
                        border: `1px solid ${sw.borderHex ?? 'rgba(30,20,70,0.25)'}`,
                      }}
                    />
                    {sw.name}
                  </span>
                ))}
              </div>
              {avoidSwatch && (
                <p className="mt-2 text-[11px] font-semibold text-[#991B1B]">
                  สีควรเลี่ยง: {avoidSwatch.name}
                </p>
              )}
            </div>

            {/* Direction & Best Time */}
            <div className="rounded-2xl border border-[#E5DDF7] bg-[#FAF8FF] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#92400E]">
                <Compass className="h-4 w-4" />
                <span>ทิศ & ฤกษ์ยามดีเด่น</span>
              </div>
              <p className="mt-2 text-xs font-bold text-[#2B1557]">
                ทิศมงคล: {info.direction.luckyDirection}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#065F46] tabular-nums">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{info.bestTimeSummary}</span>
              </p>
            </div>
          </div>

          {/* Mindful Quote */}
          <div className="rounded-2xl border border-[#EFE1BA] bg-[#FFFDF5] px-4 py-3">
            <p className="text-[11px] font-extrabold text-[#92400E]">ข้อคิดตั้งหลักใจเช้านี้</p>
            <p className="mt-1 font-display text-sm font-bold leading-relaxed text-[#2B1557]">
              “{info.mindset.mindfulQuote}”
            </p>
          </div>

          {/* Nearest Sacred Day Alert */}
          {nearestAlert && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAD497] bg-[#FFF9E6] px-4 py-3">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <div className="text-xs leading-relaxed text-[#5C3D0E]">
                <p className="font-extrabold text-[#78350F]">
                  {nearestAlert.countdownLabel} ({nearestAlert.thaiDateShort}): {nearestAlert.title}
                </p>
                <p className="mt-0.5">{nearestAlert.shortTip}</p>
              </div>
            </div>
          )}

          {/* Teacher's Latest Highlight */}
          {latestAnnouncement && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#D8C9F5] bg-[#F7F3FF] px-4 py-3">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#5B21B6]" />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-extrabold text-[#4C1D95]">
                  เรื่องเด่นจากอาจารย์วนีย์ณัท
                </p>
                <p className="mt-0.5 font-bold text-[#2B1557]">
                  {latestAnnouncement.title}
                </p>
              </div>
            </div>
          )}
          {/* Upgrade Prompt inside Popup when 7-day free trial expired */}
          {!isUnlockedDaily && isFreeTrialExpired && (
            <div className="rounded-2xl border border-[#E6C56A] bg-[#FFFBEB] px-4 py-3 text-xs leading-relaxed text-[#78350F]">
              <p className="font-extrabold text-[#92400E]">
                ครบกำหนดสิทธิ์สมาชิกฟรี 7 วันแล้วค่ะ
              </p>
              <p className="mt-0.5">
                อัปเกรดตั้งแต่สมาชิกพื้นฐาน 99 บ./เดือน เพื่อปลดล็อกรายละเอียดเต็ม &amp; ปฏิทิน 100 ปีใช้ได้ทุกวันไม่จำกัดค่ะ
              </p>
            </div>
          )}
        </div>

        {/* Footer CTAs */}
        <div className="border-t border-[#EDE8FA] bg-[#FAF8FF] px-5 py-4 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row">
            {!isUnlockedDaily && isFreeTrialExpired && onOpenMembership ? (
              <button
                type="button"
                onClick={onOpenMembership}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B45309] to-[#92400E] px-4 text-sm font-extrabold text-white shadow-xs transition-opacity hover:opacity-95"
              >
                <Crown className="h-4 w-4" />
                <span>อัปเกรดพื้นฐาน 99 บ./เดือน ปลดล็อกทุกวัน</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenFullGuide}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B21B6] to-[#3730A3] px-4 text-sm font-extrabold text-white shadow-xs transition-opacity hover:opacity-95"
              >
                <CalendarDays className="h-4 w-4" />
                <span>อ่านรายละเอียดเต็ม & ปฏิทิน 100 ปี</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onDismissForToday}
              className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border border-[#D6CBEF] bg-white px-4 text-sm font-bold text-[#4A3D78] transition-colors hover:bg-[#F3EEFE] tabular-nums"
            >
              {hasNextZonePopup
                ? secondsLeft > 0
                  ? `ปิด · ดู 4 โซนต่อ (${secondsLeft} วิ)`
                  : 'ปิด · ดู 4 โซนต่อ'
                : 'ปิดหน้าต่าง'}
            </button>
          </div>
          {hasNextZonePopup && secondsLeft > 0 && (
            <p className="mt-2 text-center text-[11px] font-medium text-[#6B5D95] tabular-nums">
              จะแสดงหน้าต่างเลือก 4 โซนบริการหลักต่อโดยอัตโนมัติในอีก {secondsLeft} วินาที หรือกดปิดเพื่อไปต่อทันทีค่ะ
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
