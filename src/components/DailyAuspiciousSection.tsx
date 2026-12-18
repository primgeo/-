import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Flame,
  Heart,
  Landmark,
  Megaphone,
  Moon,
  Palette,
  Pin,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Sun,
} from 'lucide-react';
import {
  addDaysToDateKey,
  CALENDAR_MAX_YEAR_CE,
  CALENDAR_MIN_YEAR_CE,
  ColorSwatch,
  DailyAuspiciousInfo,
  formatDateKey,
  getBangkokTodayDateKey,
  getDailyAuspiciousInfo,
  getUpcomingSacredAlerts,
  parseDateKey,
  THAI_MONTHS_FULL,
  THAI_WEEKDAYS_FULL,
  THAI_WEEKDAYS_SHORT,
  UbakongSlot,
  WeekdayIndex,
} from '../data/dailyAuspiciousEngine';
import { AnnouncementCategory, TeacherAnnouncement } from '../types/jitdermtae';

const BIRTH_WEEKDAY_STORAGE_KEY = 'jitdermtae_birth_weekday_v1';
const CHECKLIST_STORAGE_PREFIX = 'jitdermtae_daily_checklist_v1_';

type DailySubView = 'today' | 'calendar' | 'board';
type CalendarFilter = 'all' | 'thongchai' | 'athibodi' | 'wan-phra' | 'new-moon' | 'wan-fu';

const ANNOUNCEMENT_CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  highlight: 'เรื่องเด่นจากอาจารย์',
  auspicious: 'ฤกษ์ & วันสำคัญ',
  mindset: 'แง่คิดจิตเดิมแท้',
  news: 'ข่าวสาร & อัปเดตแอป',
  event: 'กิจกรรม & คอร์ส',
};

interface DailyAuspiciousSectionProps {
  announcements: TeacherAnnouncement[];
  onNavigateSection: (sectionId: string) => void;
  initialSubView?: DailySubView;
}

const ColorSwatchList: React.FC<{
  label: string;
  swatches: ColorSwatch[];
  isAvoid?: boolean;
}> = ({ label, swatches, isAvoid = false }) => (
  <div
    className={`flex flex-col gap-2 rounded-xl border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between ${
      isAvoid
        ? 'border-[#F3C6C6] bg-[#FFF7F7]'
        : 'border-[#E6DDF7] bg-[#FCFAFF]'
    }`}
  >
    <span
      className={`text-sm font-bold ${
        isAvoid ? 'text-[#991B1B]' : 'text-[#2E1F63]'
      }`}
    >
      {label}
    </span>
    <div className="flex flex-wrap items-center gap-3">
      {swatches.map((swatch) => (
        <div key={`${label}-${swatch.name}`} className="flex items-center gap-2">
          <span
            className="h-6 w-6 shrink-0 rounded-full shadow-xs"
            style={{
              backgroundColor: swatch.hex,
              border: `1.5px solid ${swatch.borderHex ?? 'rgba(30,20,70,0.22)'}`,
            }}
            aria-hidden="true"
          />
          <span
            className={`text-sm font-semibold ${
              isAvoid ? 'text-[#7F1D1D]' : 'text-[#3A2E6E]'
            }`}
          >
            {swatch.name}
          </span>
        </div>
      ))}
    </div>
  </div>
);

const CompassSvg: React.FC<{
  luckyDegrees: number;
  avoidDegrees: number;
}> = ({ luckyDegrees, avoidDegrees }) => (
  <svg
    viewBox="0 0 180 180"
    className="h-36 w-36 shrink-0 sm:h-40 sm:w-40"
    role="img"
    aria-label="เข็มทิศมงคลประจำวัน"
  >
    <defs>
      <radialGradient id="compassDialGrad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFDF7" />
        <stop offset="100%" stopColor="#F4EEFF" />
      </radialGradient>
    </defs>
    <circle
      cx="90"
      cy="90"
      r="82"
      fill="url(#compassDialGrad)"
      stroke="#C9B8EE"
      strokeWidth="2.5"
    />
    <circle
      cx="90"
      cy="90"
      r="64"
      fill="none"
      stroke="#E2D8F7"
      strokeWidth="1"
      strokeDasharray="3 4"
    />
    {/* Cardinal labels */}
    <text x="90" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#4C1D95">
      เหนือ
    </text>
    <text x="90" y="164" textAnchor="middle" fontSize="11" fontWeight="700" fill="#6D5E9C">
      ใต้
    </text>
    <text x="158" y="94" textAnchor="middle" fontSize="11" fontWeight="700" fill="#6D5E9C">
      ออก
    </text>
    <text x="22" y="94" textAnchor="middle" fontSize="11" fontWeight="700" fill="#6D5E9C">
      ตก
    </text>

    {/* Avoid direction muted marker */}
    <g transform={`rotate(${avoidDegrees} 90 90)`}>
      <line
        x1="90"
        y1="90"
        x2="90"
        y2="42"
        stroke="#DC2626"
        strokeWidth="2.5"
        strokeDasharray="3 3"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="90" cy="40" r="4.5" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.5" />
    </g>

    {/* Lucky direction golden needle */}
    <g transform={`rotate(${luckyDegrees} 90 90)`}>
      <polygon points="90,30 98,90 90,82 82,90" fill="#C27803" />
      <polygon points="90,126 95,90 90,96 85,90" fill="#5B21B6" opacity="0.45" />
    </g>
    <circle cx="90" cy="90" r="6" fill="#4C1D95" stroke="#FFE89E" strokeWidth="2.5" />
  </svg>
);

const UbakongMarkVisual: React.FC<{ mark: UbakongSlot['mark'] }> = ({ mark }) => {
  if (mark === '4-dots') {
    return (
      <span className="grid h-7 w-7 grid-cols-2 place-items-center gap-0.5 rounded-lg bg-[#FEF3C7] p-1.5 text-[#92400E]" aria-hidden="true">
        <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
      </span>
    );
  }
  if (mark === '2-dots') {
    return (
      <span className="flex h-7 w-7 items-center justify-center gap-1 rounded-lg bg-[#ECFDF5] text-[#065F46]" aria-hidden="true">
        <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
      </span>
    );
  }
  if (mark === '1-dot') {
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]" aria-hidden="true">
        <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
      </span>
    );
  }
  if (mark === 'cross') {
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEF2F2] text-sm font-extrabold text-[#B91C1C]" aria-hidden="true">
        ✕
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F5F3FF] text-sm font-bold text-[#6D28D9]" aria-hidden="true">
      ○
    </span>
  );
};

function formatThaiIsoDate(iso?: string): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const { yearCE, month, day } = parseDateKey(iso);
    return `${day} ${THAI_MONTHS_FULL[month - 1]} พ.ศ. ${yearCE + 543}`;
  }
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const bkk = new Date(dt.getTime() + 7 * 60 * 60 * 1000);
  const y = bkk.getUTCFullYear() + 543;
  const m = THAI_MONTHS_FULL[bkk.getUTCMonth()];
  const d = bkk.getUTCDate();
  return `${d} ${m} พ.ศ. ${y}`;
}

export const DailyAuspiciousSection: React.FC<DailyAuspiciousSectionProps> = ({
  announcements,
  onNavigateSection,
  initialSubView = 'today',
}) => {
  const todayKey = useMemo(() => getBangkokTodayDateKey(), []);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [subView, setSubView] = useState<DailySubView>(initialSubView);
  const [birthWeekday, setBirthWeekday] = useState<WeekdayIndex | null>(() => {
    try {
      const saved = window.localStorage.getItem(BIRTH_WEEKDAY_STORAGE_KEY);
      if (saved === null || saved === '') return null;
      const num = Number(saved);
      if (Number.isInteger(num) && num >= 0 && num <= 6) {
        return num as WeekdayIndex;
      }
    } catch {
      // Ignore storage access errors
    }
    return null;
  });

  // Calendar browsing month/year state
  const initialParts = useMemo(() => parseDateKey(todayKey), [todayKey]);
  const [calYearCE, setCalYearCE] = useState<number>(initialParts.yearCE);
  const [calMonth, setCalMonth] = useState<number>(initialParts.month);
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>('all');

  // Checklist state per date
  const [checkedItems, setCheckedItems] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [copiedPrayer, setCopiedPrayer] = useState(false);

  // Announcements board filters & expanded reader
  const [boardCategory, setBoardCategory] = useState<'all' | AnnouncementCategory>('all');
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (birthWeekday === null) {
        window.localStorage.removeItem(BIRTH_WEEKDAY_STORAGE_KEY);
      } else {
        window.localStorage.setItem(BIRTH_WEEKDAY_STORAGE_KEY, String(birthWeekday));
      }
    } catch {
      // Ignore storage errors
    }
  }, [birthWeekday]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`${CHECKLIST_STORAGE_PREFIX}${selectedDateKey}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 3) {
          setCheckedItems([Boolean(parsed[0]), Boolean(parsed[1]), Boolean(parsed[2])]);
          return;
        }
      }
    } catch {
      // Ignore parse errors
    }
    setCheckedItems([false, false, false]);
  }, [selectedDateKey]);

  const toggleChecklistItem = (index: 0 | 1 | 2) => {
    setCheckedItems((prev) => {
      const next: [boolean, boolean, boolean] = [...prev] as [boolean, boolean, boolean];
      next[index] = !next[index];
      try {
        window.localStorage.setItem(
          `${CHECKLIST_STORAGE_PREFIX}${selectedDateKey}`,
          JSON.stringify(next),
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const dailyInfo: DailyAuspiciousInfo = useMemo(
    () => getDailyAuspiciousInfo(selectedDateKey, birthWeekday),
    [selectedDateKey, birthWeekday],
  );

  const upcomingAlerts = useMemo(() => getUpcomingSacredAlerts(todayKey, 7), [todayKey]);

  // Build 100-year month calendar cells
  const calendarDays = useMemo(() => {
    const firstUtc = new Date(Date.UTC(calYearCE, calMonth - 1, 1));
    const leadingBlanks = firstUtc.getUTCDay(); // 0 = Sun .. 6 = Sat
    const daysInMonth = new Date(Date.UTC(calYearCE, calMonth, 0)).getUTCDate();
    const cells: Array<{ blank: true; key: string } | { blank: false; info: DailyAuspiciousInfo }> =
      [];

    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ blank: true, key: `blank-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dk = formatDateKey(calYearCE, calMonth, d);
      cells.push({ blank: false, info: getDailyAuspiciousInfo(dk, birthWeekday) });
    }
    return cells;
  }, [calYearCE, calMonth, birthWeekday]);

  const yearOptionsCE = useMemo(() => {
    const arr: number[] = [];
    for (let y = CALENDAR_MIN_YEAR_CE; y <= CALENDAR_MAX_YEAR_CE; y++) {
      arr.push(y);
    }
    return arr;
  }, []);

  const matchesCalendarFilter = (info: DailyAuspiciousInfo): boolean => {
    if (calendarFilter === 'all') return true;
    if (calendarFilter === 'thongchai') return info.kalayok === 'thongchai';
    if (calendarFilter === 'athibodi') return info.kalayok === 'athibodi';
    if (calendarFilter === 'wan-phra') return info.lunar.isWanPhra;
    if (calendarFilter === 'new-moon') return info.lunar.isNewMoon;
    if (calendarFilter === 'wan-fu') return info.isWanFu;
    return true;
  };

  const handleSelectDate = (dateKey: string, switchToTodayView = false) => {
    setSelectedDateKey(dateKey);
    const parts = parseDateKey(dateKey);
    setCalYearCE(parts.yearCE);
    setCalMonth(parts.month);
    if (switchToTodayView) {
      setSubView('today');
    }
  };

  const handlePrevMonth = () => {
    if (calMonth === 1) {
      if (calYearCE > CALENDAR_MIN_YEAR_CE) {
        setCalYearCE((y) => y - 1);
        setCalMonth(12);
      }
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 12) {
      if (calYearCE < CALENDAR_MAX_YEAR_CE) {
        setCalYearCE((y) => y + 1);
        setCalMonth(1);
      }
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleCopyPrayer = async () => {
    try {
      await navigator.clipboard.writeText(dailyInfo.mindset.shortPrayer30Sec);
      setCopiedPrayer(true);
      window.setTimeout(() => setCopiedPrayer(false), 2000);
    } catch {
      setCopiedPrayer(false);
    }
  };

  const filteredAnnouncements = useMemo(() => {
    if (boardCategory === 'all') return announcements;
    return announcements.filter((a) => a.category === boardCategory);
  }, [announcements, boardCategory]);

  const topAnnouncement = announcements[0] ?? null;

  const isViewingToday = selectedDateKey === todayKey;

  const gradeToneClass =
    dailyInfo.dayGrade === 'great'
      ? 'text-[#92400E]'
      : dailyInfo.dayGrade === 'caution'
        ? 'text-[#991B1B]'
        : 'text-[#4C1D95]';

  return (
    <section
      id="daily-auspicious"
      className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8"
    >
      {/* Editorial Hero Header */}
      <div className="overflow-hidden rounded-3xl border-2 border-[#D4C3F5] bg-gradient-to-br from-[#2B1557] via-[#45218A] to-[#23124A] text-white shadow-md">
        <div className="px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2.5">
              <p className="text-xs font-bold tracking-wide text-[#FFE89E]">
                บริการฟรีประจำวันสำหรับทุกคน · อัปเดตอัตโนมัติทุกเช้า · ไม่ต้องกรอกวันเกิดก็ดูได้
              </p>
              <h2 className="font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                พลังมงคลประจำวัน & ปฏิทิน 100 ปี จิตเดิมแท้
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-[#EFE7FF] tabular-nums">
                <span>{dailyInfo.fullThaiDate}</span>
                <span aria-hidden="true" className="text-[#FFE89E]/70">·</span>
                <span>
                  {dailyInfo.lunar.label} {dailyInfo.lunar.thaiMonthLabel} {dailyInfo.lunar.zodiacYearLabel}
                </span>
                <span aria-hidden="true" className="text-[#FFE89E]/70">·</span>
                <span className="font-extrabold text-[#FFE89E]">{dailyInfo.kalayokLabel}</span>
                {dailyInfo.lunar.isWanPhra && (
                  <>
                    <span aria-hidden="true" className="text-[#FFE89E]/70">·</span>
                    <span className="font-extrabold text-[#FDE68A]">
                      {dailyInfo.lunar.isFullMoon ? 'วันพระใหญ่ (วันเพ็ญ)' : 'วันพระ'}
                    </span>
                  </>
                )}
                {dailyInfo.lunar.isNewMoon && (
                  <>
                    <span aria-hidden="true" className="text-[#FFE89E]/70">·</span>
                    <span className="font-extrabold text-[#FDE68A]">วันขอเงินพระจันทร์ (วันอมาวสี)</span>
                  </>
                )}
                {dailyInfo.isWanFu && (
                  <>
                    <span aria-hidden="true" className="text-[#FFE89E]/70">·</span>
                    <span className="text-[#A7F3D0]">วันฟู</span>
                  </>
                )}
                {dailyInfo.isWanJom && (
                  <>
                    <span aria-hidden="true" className="text-[#FFE89E]/70">·</span>
                    <span className="text-[#FECACA]">วันจม</span>
                  </>
                )}
              </div>
            </div>

            {/* Quick Date Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectDate(addDaysToDateKey(selectedDateKey, -1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>วันก่อน</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectDate(todayKey)}
                disabled={isViewingToday}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-colors ${
                  isViewingToday
                    ? 'bg-[#FFE89E] text-[#2B1557]'
                    : 'border border-[#FFE89E]/60 bg-[#FFE89E]/15 text-[#FFE89E] hover:bg-[#FFE89E]/25'
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>วันนี้</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectDate(addDaysToDateKey(selectedDateKey, 1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <span>วันถัดไป</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 3-Tab Segmented Navigation */}
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setSubView('today')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all ${
                subView === 'today'
                  ? 'border-[#FFE89E] bg-[#FFE89E] text-[#2B1557] shadow-sm'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              <Sun className="h-4 w-4" />
              <span>พลังมงคลประจำวัน (ครบ 6 หัวข้อ)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('calendar')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all ${
                subView === 'calendar'
                  ? 'border-[#FFE89E] bg-[#FFE89E] text-[#2B1557] shadow-sm'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              <span>ปฏิทิน 100 ปี (พ.ศ. 2470–2610)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('board')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all ${
                subView === 'board'
                  ? 'border-[#FFE89E] bg-[#FFE89E] text-[#2B1557] shadow-sm'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              <Megaphone className="h-4 w-4" />
              <span>เรื่องเด่น & ประกาศจากอาจารย์ ({announcements.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Automatic Sacred Day Alerts (1–7 Days Ahead) */}
      {upcomingAlerts.length > 0 && (
        <div className="mt-5 rounded-2xl border border-[#E7D8A8] bg-gradient-to-r from-[#FFFDF4] via-[#FFF9E6] to-[#FFFDF4] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#78350F]">
              <Bell className="h-4 w-4 text-[#B45309]" />
              <h3 className="font-display text-sm font-extrabold sm:text-base">
                แจ้งเตือนวันพระ & ฤกษ์สำคัญล่วงหน้า 7 วัน
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSubView('calendar')}
              className="text-xs font-bold text-[#92400E] underline-offset-2 hover:underline"
            >
              ดูทั้งเดือนในปฏิทิน 100 ปี
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingAlerts.map((alert) => (
              <button
                key={`${alert.type}-${alert.dateKey}`}
                type="button"
                onClick={() => handleSelectDate(alert.dateKey, true)}
                className="flex flex-col items-start gap-1 rounded-xl border border-[#EAD497] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#C27803] hover:bg-[#FFFBF0]"
              >
                <div className="flex w-full items-center justify-between gap-2 text-xs font-extrabold tabular-nums">
                  <span className="text-[#92400E]">{alert.countdownLabel}</span>
                  <span className="text-[#6D5B8E]">{alert.thaiDateShort}</span>
                </div>
                <p className="font-display text-sm font-extrabold text-[#2B1557]">
                  {alert.title}
                </p>
                <p className="line-clamp-2 text-xs leading-relaxed text-[#574A7A]">
                  {alert.shortTip}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== VIEW 1: DAILY AUSPICIOUS 6-TOPIC GUIDE ==================== */}
      {subView === 'today' && (
        <div className="mt-6 space-y-6">
          {/* Optional Birth Weekday Selector (Works without birthdate too!) */}
          <div className="rounded-2xl border border-[#DDD5F3] bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="font-display text-sm font-extrabold text-[#2B1557]">
                  โหมดสีมงคล: {birthWeekday === null ? `สีมงคลประจำ${dailyInfo.weekdayThai} (ใช้ได้ทุกคนโดยไม่ต้องกรอกวันเกิด)` : `สีมงคลเฉพาะคนเกิด${THAI_WEEKDAYS_FULL[birthWeekday]} (ตำรามหาทักษา)`}
                </p>
                <p className="mt-0.5 text-xs text-[#5E5286]">
                  ไม่จำเป็นต้องกรอกวันเดือนปีเกิดก็ดูพลังมงคลประจำวันได้ครบทุกข้อ หรือเลือกวันเกิดด้านขวาเพื่อดูสีมงคลเฉพาะบุคคลเพิ่มเติมค่ะ
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBirthWeekday(null)}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                    birthWeekday === null
                      ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                      : 'border-[#DDD5F3] bg-[#FAF8FF] text-[#3B2A72] hover:bg-[#EFE9FE]'
                  }`}
                >
                  ทุกคน (ตามวันนี้)
                </button>
                {([0, 1, 2, 3, 4, 5, 6] as WeekdayIndex[]).map((wd) => (
                  <button
                    key={wd}
                    type="button"
                    onClick={() => setBirthWeekday(wd)}
                    className={`min-h-[38px] rounded-xl border px-2.5 text-xs font-bold transition-colors ${
                      birthWeekday === wd
                        ? 'border-[#92400E] bg-[#92400E] text-white'
                        : 'border-[#DDD5F3] bg-[#FAF8FF] text-[#3B2A72] hover:bg-[#EFE9FE]'
                    }`}
                  >
                    {THAI_WEEKDAYS_SHORT[wd]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2-Column Primary Bento Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 1) สีมงคลประจำวัน */}
            <div className="rounded-3xl border border-[#DDD5F3] bg-white p-5 shadow-2xs sm:p-6 lg:col-span-7">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#5B21B6]">
                    <Palette className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#2B1557]">
                      1. สีมงคลประจำวัน
                    </h3>
                    <p className="text-xs font-medium text-[#5E5286]">
                      {birthWeekday === null
                        ? `เกณฑ์สีมงคลประจำ${dailyInfo.weekdayThai}`
                        : `เกณฑ์สีมหาทักษาสำหรับผู้เกิด${THAI_WEEKDAYS_FULL[birthWeekday]}`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <ColorSwatchList label="เสริมการงาน & ความมั่นคง" swatches={dailyInfo.colors.work} />
                <ColorSwatchList label="เสริมการเงิน & โชคลาภ" swatches={dailyInfo.colors.wealth} />
                <ColorSwatchList label="เสริมเมตตา & ความรัก" swatches={dailyInfo.colors.love} />
                <ColorSwatchList
                  label="สีกาลกิณี (ควรเลี่ยง)"
                  swatches={dailyInfo.colors.avoid}
                  isAvoid
                />
              </div>
            </div>

            {/* 2) ทิศมงคล & ทิศที่ควรเลี่ยง */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#DDD5F3] bg-white p-5 shadow-2xs sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF6DC] text-[#92400E]">
                    <Compass className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#2B1557]">
                      2. ทิศมงคลประจำวัน
                    </h3>
                    <p className="text-xs font-medium text-[#5E5286]">
                      ทิศหันหน้าเริ่มงาน เจรจา หรือออกเดินทาง
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
                  <CompassSvg
                    luckyDegrees={dailyInfo.direction.luckyDegrees}
                    avoidDegrees={dailyInfo.direction.avoidDegrees}
                  />
                  <div className="w-full space-y-3 text-left">
                    <div className="rounded-xl border border-[#EAD497] bg-[#FFFDF4] px-3.5 py-2.5">
                      <p className="text-xs font-bold text-[#92400E]">ทิศมงคล (เข็มสีทอง)</p>
                      <p className="font-display text-base font-extrabold text-[#2B1557]">
                        {dailyInfo.direction.luckyDirection}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#F3C6C6] bg-[#FFF7F7] px-3.5 py-2.5">
                      <p className="text-xs font-bold text-[#991B1B]">ทิศที่ควรเลี่ยง (เส้นประแดง)</p>
                      <p className="font-display text-base font-extrabold text-[#7F1D1D]">
                        {dailyInfo.direction.avoidDirection}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-4 rounded-xl bg-[#FAF8FF] px-3.5 py-3 text-xs leading-relaxed text-[#463A6E]">
                <strong className="font-bold text-[#2B1557]">วิธีใช้จริง: </strong>
                {dailyInfo.direction.usageTip}
              </p>
            </div>

            {/* 3) ฤกษ์ดี & ช่วงเวลาที่ควรระวัง (ยามอุบากอง) */}
            <div className="rounded-3xl border border-[#DDD5F3] bg-white p-5 shadow-2xs sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#5B21B6]">
                    <Clock className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#2B1557]">
                      3. ฤกษ์ดี & ช่วงเวลาควรระวัง (ยามอุบากอง)
                    </h3>
                    <p className="text-xs font-medium text-[#5E5286]">
                      ตารางยามอุบากองประจำ{dailyInfo.weekdayThai} เพื่อเลือกจังหวะลงมือทำอย่างมีสติ
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-[#D4EEDB] bg-[#F3FCF6] px-3.5 py-2.5">
                  <p className="text-xs font-bold text-[#065F46]">ช่วงเวลาฤกษ์ดีเด่น</p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#064E3B] tabular-nums">
                    {dailyInfo.bestTimeSummary}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F3C6C6] bg-[#FFF7F7] px-3.5 py-2.5">
                  <p className="text-xs font-bold text-[#991B1B]">ช่วงเวลาที่ควรรอบคอบ</p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#7F1D1D] tabular-nums">
                    {dailyInfo.cautionTimeSummary}
                  </p>
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#EDE8FA] rounded-2xl border border-[#E5DDF7]">
                {dailyInfo.ubakongSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <UbakongMarkVisual mark={slot.mark} />
                      <div>
                        <p className="text-sm font-extrabold text-[#2B1557] tabular-nums">
                          {slot.timeRange}
                          <span className="ml-2 text-xs font-semibold text-[#6D5E9C]">
                            ({slot.periodLabel})
                          </span>
                        </p>
                        <p className="text-xs text-[#54477B]">{slot.advice}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-extrabold sm:text-right ${
                        slot.level === 'best'
                          ? 'text-[#92400E]'
                          : slot.level === 'good'
                            ? 'text-[#065F46]'
                            : slot.level === 'caution'
                              ? 'text-[#B91C1C]'
                              : 'text-[#5B4D8A]'
                      }`}
                    >
                      {slot.statusLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 4) สรุปวันมงคล (กาลโยค & ความเหมาะสมของวัน) + สถานที่ขอพร */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {/* สรุปภาพรวมฤกษ์ประจำวัน */}
              <div className="rounded-3xl border border-[#DDD5F3] bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF6DC] text-[#92400E]">
                      <Calendar className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-extrabold text-[#2B1557]">
                        4. ฤกษ์ประจำวัน & กาลโยค
                      </h3>
                      <p className={`text-xs font-extrabold ${gradeToneClass}`}>
                        {dailyInfo.dayGradeLabel} · {dailyInfo.kalayokLabel}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#43376B]">
                  {dailyInfo.kalayokDescription}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#D4EEDB] bg-[#F5FDF8] p-3">
                    <p className="text-xs font-extrabold text-[#065F46]">กิจกรรมที่เหมาะสม</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#1B4332]">
                      {dailyInfo.suitableFor.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-[#F3C6C6] bg-[#FFF8F8] p-3">
                    <p className="text-xs font-extrabold text-[#991B1B]">ข้อควรระวัง / ควรชะลอ</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#7F1D1D]">
                      {dailyInfo.cautionActivities.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSubView('calendar')}
                  className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9B8EE] bg-[#F7F3FF] px-4 text-sm font-extrabold text-[#4C1D95] transition-colors hover:bg-[#EDE4FF]"
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>เปิดปฏิทิน 100 ปี เช็กวันดีล่วงหน้า</span>
                </button>
              </div>

              {/* 5) สถานที่ขอพรประจำวัน */}
              <div className="rounded-3xl border border-[#DDD5F3] bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDECF8] text-[#9D174D]">
                    <Landmark className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#2B1557]">
                      5. สถานที่ขอพรแนะนำประจำวัน
                    </h3>
                    <p className="text-xs font-medium text-[#5E5286]">
                      แนะนำสำหรับ{dailyInfo.weekdayThai} + ทางเลือกไหว้พระที่บ้าน
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="rounded-xl border border-[#F2D5EA] bg-[#FFF8FD] p-3.5">
                    <p className="font-display text-base font-extrabold text-[#701A75]">
                      {dailyInfo.sacredPlace.primaryPlace}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#86198F]">
                      พื้นที่: {dailyInfo.sacredPlace.locationArea}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#4A3562]">
                      <strong className="font-bold text-[#2B1557]">เด่นเรื่อง: </strong>
                      {dailyInfo.sacredPlace.blessingFocus}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5DDF7] bg-[#FAF8FF] p-3.5">
                    <p className="text-xs font-extrabold text-[#4C1D95]">
                      หากไม่สะดวกเดินทาง (ทำได้ที่บ้าน)
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#463A6E]">
                      {dailyInfo.sacredPlace.homeAlternative}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6) คำแนะนำเสริมดวงประจำวัน + เช็กลิสต์ 3 สิ่งควรทำ / 1 สิ่งควรวาง + คำอธิษฐาน 30 วินาที */}
          <div className="rounded-3xl border border-[#E6D5A7] bg-gradient-to-br from-[#FFFDF7] via-white to-[#FAF6FF] p-5 shadow-2xs sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
                  <Heart className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[#2B1557] sm:text-xl">
                    6. คำแนะนำเสริมดวง & ตั้งหลักจิตเดิมแท้ประจำวัน
                  </h3>
                  <p className="text-xs font-medium text-[#5E5286]">
                    ทำบุญเสริมพลัง · เช็กลิสต์ลงมือทำจริง · คำอธิษฐานสั้น 30 วินาที
                  </p>
                </div>
              </div>
              <p className="text-xs font-bold text-[#78350F] tabular-nums">
                ทำสำเร็จแล้ว {checkedItems.filter(Boolean).length}/3 ข้อ
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: Merit + 3 To-Do Checklist + 1 To Let Go */}
              <div className="space-y-4 lg:col-span-7">
                <div className="rounded-2xl border border-[#EFE2BE] bg-[#FFFBF0] p-4">
                  <p className="text-xs font-extrabold text-[#92400E]">
                    แง่คิดจิตเดิมแท้ประจำวัน
                  </p>
                  <p className="mt-1 font-display text-base font-bold leading-relaxed text-[#2B1557]">
                    “{dailyInfo.mindset.mindfulQuote}”
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#5C4520]">
                    <strong className="font-bold">การทำบุญเสริมดวงแนะนำ: </strong>
                    {dailyInfo.mindset.meritAction}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-extrabold text-[#2B1557]">
                    เช็กลิสต์ 3 สิ่งควรทำวันนี้ (แตะเพื่อติ๊กเมื่อทำเสร็จ)
                  </p>
                  <div className="space-y-2">
                    {dailyInfo.mindset.threeToDo.map((task, idx) => {
                      const typedIdx = idx as 0 | 1 | 2;
                      const isDone = checkedItems[typedIdx];
                      return (
                        <button
                          key={task}
                          type="button"
                          onClick={() => toggleChecklistItem(typedIdx)}
                          className={`flex min-h-[44px] w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                            isDone
                              ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#14532D]'
                              : 'border-[#E2D9F5] bg-white text-[#2B1557] hover:bg-[#FAF8FF]'
                          }`}
                        >
                          {isDone ? (
                            <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                          ) : (
                            <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" />
                          )}
                          <span
                            className={`text-sm font-medium leading-snug ${
                              isDone ? 'line-through opacity-80' : ''
                            }`}
                          >
                            {task}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D1C6] bg-[#FFF9F6] px-4 py-3">
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" />
                  <p className="text-xs leading-relaxed text-[#7C2D12]">
                    <strong className="font-extrabold">1 สิ่งที่ควรปล่อยวางวันนี้: </strong>
                    {dailyInfo.mindset.oneToLetGo}
                  </p>
                </div>
              </div>

              {/* Right: 30-Second Prayer + Quick Actions */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#D8C8F5] bg-[#2B1557] p-5 text-white lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#FFE89E]">
                      คำอธิษฐานจิตเดิมแท้ (อ่านออกเสียง 30 วินาที)
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyPrayer}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-white/15 px-2.5 text-xs font-bold text-white transition-colors hover:bg-white/25"
                    >
                      {copiedPrayer ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#A7F3D0]" />
                          <span>คัดลอกแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>คัดลอก</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-3 font-display text-base leading-relaxed text-[#FAF6FF]">
                    “{dailyInfo.mindset.shortPrayer30Sec}”
                  </p>
                </div>

                <div className="space-y-2 border-t border-white/15 pt-4">
                  <p className="text-xs font-semibold text-[#E2D5FF]">
                    ต่อยอดพลังใจของคุณในวันนี้
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onNavigateSection('wheel')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#FFE89E] px-3 text-xs font-extrabold text-[#2B1557] transition-colors hover:bg-[#FDE084]"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>เขย่าเซียมซีฟรี</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('mind-programming')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 text-xs font-extrabold text-white transition-colors hover:bg-white/20"
                    >
                      <Moon className="h-4 w-4" />
                      <span>วงแสงลมหายใจ</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Teaser of Latest Pinned Announcement from Teacher */}
          {topAnnouncement && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#D4C3F5] bg-[#FAF7FF] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="space-y-1">
                <p className="text-xs font-extrabold text-[#6D28D9]">
                  {topAnnouncement.pinned ? 'ปักหมุดเรื่องเด่นจากอาจารย์' : 'อัปเดตล่าสุดจากอาจารย์'} ·{' '}
                  {ANNOUNCEMENT_CATEGORY_LABELS[topAnnouncement.category]}
                </p>
                <p className="font-display text-base font-extrabold text-[#2B1557]">
                  {topAnnouncement.title}
                </p>
                <p className="text-xs leading-relaxed text-[#54477B]">
                  {topAnnouncement.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setExpandedPostId(topAnnouncement.id);
                  setSubView('board');
                }}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 text-sm font-bold text-white transition-colors hover:bg-[#3B1578]"
              >
                <span>อ่านเรื่องเด่นทั้งหมด</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 2: 100-YEAR THAI LUNAR CALENDAR ==================== */}
      {subView === 'calendar' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Calendar Grid Column */}
          <div className="rounded-3xl border border-[#DDD5F3] bg-white p-4 shadow-2xs sm:p-6 lg:col-span-8">
            {/* Controls Bar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D8CDF2] bg-[#FAF8FF] text-[#3B1578] hover:bg-[#EFE9FE]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <select
                  aria-label="เลือกเดือน"
                  value={calMonth}
                  onChange={(e) => setCalMonth(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-[#D8CDF2] bg-white px-3 text-sm font-bold text-[#2B1557]"
                >
                  {THAI_MONTHS_FULL.map((name, idx) => (
                    <option key={name} value={idx + 1}>
                      {name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="เลือกปี พ.ศ."
                  value={calYearCE}
                  onChange={(e) => setCalYearCE(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-[#D8CDF2] bg-white px-3 text-sm font-bold text-[#2B1557] tabular-nums"
                >
                  {yearOptionsCE.map((yr) => (
                    <option key={yr} value={yr}>
                      พ.ศ. {yr + 543} ({yr})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="เดือนถัดไป"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D8CDF2] bg-[#FAF8FF] text-[#3B1578] hover:bg-[#EFE9FE]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleSelectDate(todayKey)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E6D096] bg-[#FFFBF0] px-3.5 text-xs font-extrabold text-[#92400E] hover:bg-[#FEF3C7]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>กลับเดือนปัจจุบัน</span>
              </button>
            </div>

            {/* Highlight Filter Buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'แสดงทั้งหมด' },
                  { id: 'thongchai', label: 'วันธงชัย' },
                  { id: 'athibodi', label: 'วันอธิบดี' },
                  { id: 'wan-phra', label: 'วันพระ' },
                  { id: 'new-moon', label: 'วันขอเงินพระจันทร์' },
                  { id: 'wan-fu', label: 'วันฟู' },
                ] as Array<{ id: CalendarFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCalendarFilter(f.id)}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                    calendarFilter === f.id
                      ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                      : 'border-[#E2D9F5] bg-[#FAF8FF] text-[#4B3D78] hover:bg-[#EFE9FE]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Weekday Header */}
            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-extrabold text-[#5E5286]">
              {([0, 1, 2, 3, 4, 5, 6] as WeekdayIndex[]).map((wd) => (
                <div
                  key={wd}
                  className={`py-2 ${wd === 0 ? 'text-[#B91C1C]' : wd === 6 ? 'text-[#5B21B6]' : ''}`}
                >
                  {THAI_WEEKDAYS_SHORT[wd]}
                </div>
              ))}
            </div>

            {/* Month Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarDays.map((cell) => {
                if (cell.blank) {
                  return <div key={cell.key} className="min-h-[64px] sm:min-h-[78px]" />;
                }
                const { info } = cell;
                const isSelected = info.dateKey === selectedDateKey;
                const isTodayCell = info.dateKey === todayKey;
                const isMatched = matchesCalendarFilter(info);
                const shortLunar = `${info.lunar.phase === 'waxing' ? 'ข.' : 'ร.'}${info.lunar.dayNumber}`;

                return (
                  <button
                    key={info.dateKey}
                    type="button"
                    onClick={() => setSelectedDateKey(info.dateKey)}
                    className={`flex min-h-[64px] flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-all sm:min-h-[78px] sm:p-2 ${
                      isSelected
                        ? 'border-[#4C1D95] bg-[#4C1D95] text-white shadow-sm'
                        : isTodayCell
                          ? 'border-[#C27803] bg-[#FFFBEB] text-[#2B1557]'
                          : info.kalayok === 'thongchai'
                            ? 'border-[#E6D096] bg-[#FFFDF4] text-[#2B1557] hover:border-[#C27803]'
                            : info.kalayok === 'ubat' || info.kalayok === 'lokawinat'
                              ? 'border-[#F3D4D4] bg-[#FFF9F9] text-[#2B1557] hover:border-[#DC2626]'
                              : 'border-[#EAE4F8] bg-white text-[#2B1557] hover:border-[#A78BFA]'
                    } ${!isMatched ? 'opacity-30' : ''}`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-extrabold tabular-nums sm:text-sm">
                        {info.day}
                      </span>
                      <span
                        className={`text-[10px] font-semibold tabular-nums ${
                          isSelected ? 'text-[#FFE89E]' : 'text-[#6E5F9A]'
                        }`}
                      >
                        {shortLunar}
                      </span>
                    </div>

                    <div className="w-full space-y-0.5 text-[10px] font-bold leading-tight">
                      {info.lunar.isNewMoon ? (
                        <p className={isSelected ? 'text-[#FDE68A]' : 'text-[#92400E]'}>
                          ขอเงินฯ
                        </p>
                      ) : info.lunar.isWanPhra ? (
                        <p className={isSelected ? 'text-[#FDE68A]' : 'text-[#B45309]'}>
                          {info.lunar.isFullMoon ? 'วันเพ็ญ' : 'วันพระ'}
                        </p>
                      ) : null}

                      {info.kalayok === 'thongchai' && (
                        <p className={isSelected ? 'text-[#A7F3D0]' : 'text-[#047857]'}>
                          ธงชัย
                        </p>
                      )}
                      {info.kalayok === 'athibodi' && (
                        <p className={isSelected ? 'text-[#DDD6FE]' : 'text-[#5B21B6]'}>
                          อธิบดี
                        </p>
                      )}
                      {(info.kalayok === 'ubat' || info.kalayok === 'lokawinat') && (
                        <p className={isSelected ? 'text-[#FECACA]' : 'text-[#B91C1C]'}>
                          {info.kalayok === 'ubat' ? 'อุบาทว์' : 'โลกาฯ'}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Clean Legend (Text + Symbol, no static pills) */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#EDE8FA] pt-3 text-xs text-[#54477B]">
              <span><strong className="text-[#047857]">ธงชัย</strong> = วันดีที่สุด</span>
              <span><strong className="text-[#5B21B6]">อธิบดี</strong> = วันใหญ่เป็นหลัก</span>
              <span><strong className="text-[#B45309]">วันพระ / วันเพ็ญ</strong> = วันทำบุญตั้งจิต</span>
              <span><strong className="text-[#92400E]">ขอเงินฯ</strong> = วันอมาวสี</span>
              <span><strong className="text-[#B91C1C]">อุบาทว์ / โลกาฯ</strong> = ควรเลี่ยงงานมงคลใหญ่</span>
              <span><strong>ข./ร.</strong> = ข้างขึ้น / ข้างแรม</span>
            </div>
          </div>

          {/* Selected Date Inspection Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#DDD5F3] bg-[#FAF8FF] p-5 sm:p-6 lg:col-span-4">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-extrabold text-[#6D28D9]">รายละเอียดวันที่เลือก</p>
                <h3 className="mt-1 font-display text-xl font-extrabold text-[#2B1557] tabular-nums">
                  {dailyInfo.fullThaiDate}
                </h3>
                <p className="mt-1 text-xs font-semibold text-[#574A7A]">
                  {dailyInfo.lunar.label} · {dailyInfo.lunar.thaiMonthLabel} · {dailyInfo.lunar.zodiacYearLabel}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2D8F7] bg-white p-4">
                <p className={`font-display text-base font-extrabold ${gradeToneClass}`}>
                  {dailyInfo.kalayokLabel} — {dailyInfo.dayGradeLabel}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4B3E73]">
                  {dailyInfo.kalayokDescription}
                </p>
                {(dailyInfo.lunar.isWanPhra || dailyInfo.lunar.isNewMoon || dailyInfo.isWanFu || dailyInfo.isWanJom) && (
                  <p className="mt-2 border-t border-[#F0EBFC] pt-2 text-xs font-bold text-[#92400E]">
                    {[
                      dailyInfo.lunar.isNewMoon ? 'วันขอเงินพระจันทร์ (วันอมาวสี)' : null,
                      dailyInfo.lunar.isFullMoon ? 'วันพระใหญ่ (วันเพ็ญ)' : dailyInfo.lunar.isWanPhra ? 'วันพระ' : null,
                      dailyInfo.isWanFu ? 'วันฟู (เหมาะแก่การเริ่มต้น)' : null,
                      dailyInfo.isWanJom ? 'วันจม (ควรเลี่ยงวางรากฐานใหม่)' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div className="space-y-2 rounded-2xl border border-[#E2D8F7] bg-white p-4 text-xs">
                <p className="font-extrabold text-[#065F46]">เหมาะสำหรับ</p>
                <p className="leading-relaxed text-[#2F4F3E]">
                  {dailyInfo.suitableFor.join(' · ')}
                </p>
                <p className="pt-1 font-extrabold text-[#991B1B]">ควรระวัง / เลี่ยง</p>
                <p className="leading-relaxed text-[#7F1D1D]">
                  {dailyInfo.cautionActivities.join(' · ')}
                </p>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-[#E2D8F7] bg-white p-4 text-xs text-[#43376B]">
                <p>
                  <strong className="text-[#2B1557]">ทิศมงคล: </strong>
                  {dailyInfo.direction.luckyDirection}
                </p>
                <p className="tabular-nums">
                  <strong className="text-[#2B1557]">ฤกษ์ยามดีเด่น: </strong>
                  {dailyInfo.bestTimeSummary}
                </p>
                <p>
                  <strong className="text-[#2B1557]">สีมงคลเด่น: </strong>
                  {[...dailyInfo.colors.work, ...dailyInfo.colors.wealth]
                    .slice(0, 3)
                    .map((c) => c.name)
                    .join(', ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubView('today')}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B21B6] to-[#3730A3] px-4 text-sm font-extrabold text-white shadow-xs transition-opacity hover:opacity-95"
            >
              <span>ดูสีมงคล ทิศ & ยามอุบากองเต็มของวันนี้</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== VIEW 3: TEACHER'S HIGHLIGHTS & ANNOUNCEMENTS BOARD ==================== */}
      {subView === 'board' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#DDD5F3] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h3 className="font-display text-lg font-extrabold text-[#2B1557]">
                กระดานเรื่องเด่น & สาระสำคัญจากอาจารย์วนีย์ณัท
              </h3>
              <p className="text-xs text-[#5E5286]">
                รวมฤกษ์เด่นประจำเดือน ข่าวสารสำคัญของแอป แง่คิดดีๆ และกิจกรรมอัปเดตสำหรับสมาชิกทุกท่าน
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'highlight', label: 'เรื่องเด่น' },
                  { id: 'auspicious', label: 'ฤกษ์ & วันสำคัญ' },
                  { id: 'mindset', label: 'แง่คิด' },
                  { id: 'news', label: 'ข่าวสารแอป' },
                  { id: 'event', label: 'กิจกรรม' },
                ] as Array<{ id: 'all' | AnnouncementCategory; label: string }>
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setBoardCategory(cat.id)}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                    boardCategory === cat.id
                      ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                      : 'border-[#E2D9F5] bg-[#FAF8FF] text-[#4B3D78] hover:bg-[#EFE9FE]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAnnouncements.length === 0 ? (
            <div className="rounded-3xl border border-[#DDD5F3] bg-white px-6 py-12 text-center">
              <Megaphone className="mx-auto h-9 w-9 text-[#A78BFA]" />
              <p className="mt-3 font-display text-base font-bold text-[#2B1557]">
                ยังไม่มีประกาศในหมวดนี้ในขณะนี้ค่ะ
              </p>
              <p className="mt-1 text-xs text-[#5E5286]">
                สามารถเลือกดูหมวด “ทั้งหมด” เพื่ออ่านเรื่องเด่นและสาระสำคัญจากอาจารย์ได้เลยค่ะ
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredAnnouncements.map((post) => {
                const isExpanded = expandedPostId === post.id;
                return (
                  <article
                    key={post.id}
                    className={`flex flex-col justify-between rounded-3xl border p-5 transition-colors sm:p-6 ${
                      post.pinned
                        ? 'border-[#E2C275] bg-gradient-to-b from-[#FFFDF5] to-white'
                        : 'border-[#DDD5F3] bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold">
                        {post.pinned && (
                          <span className="inline-flex items-center gap-1 text-[#92400E]">
                            <Pin className="h-3.5 w-3.5" />
                            ปักหมุด
                          </span>
                        )}
                        <span className="text-[#5B21B6]">
                          {ANNOUNCEMENT_CATEGORY_LABELS[post.category]}
                        </span>
                        <span aria-hidden="true" className="text-[#B8ADD6]">·</span>
                        <span className="text-[#6E5F9A] tabular-nums">
                          {formatThaiIsoDate(post.updatedAt)}
                        </span>
                        {post.eventDate && (
                          <>
                            <span aria-hidden="true" className="text-[#B8ADD6]">·</span>
                            <span className="text-[#92400E] tabular-nums">
                              วันสำคัญ: {formatThaiIsoDate(post.eventDate)}
                            </span>
                          </>
                        )}
                      </div>

                      <h4 className="mt-2 font-display text-lg font-extrabold leading-snug text-[#2B1557]">
                        {post.title}
                      </h4>

                      <p className="mt-2 text-sm leading-relaxed text-[#4B3E73]">
                        {post.summary}
                      </p>

                      {isExpanded && (
                        <div className="mt-3 whitespace-pre-line rounded-2xl border border-[#ECE6FA] bg-[#FAF8FF] p-4 text-sm leading-relaxed text-[#2E225B]">
                          {post.content}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAF9] pt-3.5">
                      <span className="text-xs font-semibold text-[#6D5E9C]">
                        โดย {post.authorName}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                          className="inline-flex min-h-[40px] items-center rounded-xl border border-[#D4C7F2] bg-[#FAF8FF] px-3.5 text-xs font-extrabold text-[#4C1D95] hover:bg-[#EFE9FE]"
                        >
                          {isExpanded ? 'ย่อเนื้อหา' : 'อ่านรายละเอียด'}
                        </button>
                        {post.ctaTarget && post.ctaTarget !== 'daily-auspicious' && (
                          <button
                            type="button"
                            onClick={() => onNavigateSection(post.ctaTarget!)}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#4C1D95] px-3.5 text-xs font-extrabold text-white hover:bg-[#3B1578]"
                          >
                            <span>{post.ctaLabel || 'เปิดดูทันที'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Honest Disclaimer Footer */}
      <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#E5DDF7] bg-[#FAF8FF] px-4 py-3 text-xs leading-relaxed text-[#5E5286]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#6D28D9]" />
        <p>
          ข้อมูลสีมงคล ทิศมงคล ยามอุบากอง และปฏิทิน 100 ปี คำนวณตามหลักโหราศาสตร์ไทยและดาราศาสตร์จันทรคติเพื่อเป็นแนวทางวางแผนชีวิตและสร้างพลังใจอย่างมีสติ เป็นวิจารณญาณส่วนบุคคลค่ะ
        </p>
      </div>
    </section>
  );
};
