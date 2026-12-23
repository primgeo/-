import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  Plus,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  BookingScheduleConfig,
  DayScheduleOverride,
  PrivateBookingRecord,
} from '../types/jitdermtae';

interface AdminBookingScheduleTabProps {
  schedule: BookingScheduleConfig;
  todayDateKey: string;
  bookings: PrivateBookingRecord[];
  saving: boolean;
  initialSubView?: 'schedule' | 'bookings';
  subViewRequestSeq?: number;
  onSaveSchedule: (next: BookingScheduleConfig) => Promise<void>;
  onUpdateBookingStatus: (
    bookingRef: string,
    status: PrivateBookingRecord['status'],
  ) => Promise<void>;
  onPreviewSlip: (title: string, dataUrl: string) => void;
}

const THAI_MONTH_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const WEEKDAY_LABELS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const QUICK_NOTE_PRESETS = ['อาจารย์ติดสอน', 'ติดธุระส่วนตัว', 'วันหยุดพักผ่อน'];

function isSafeImageDataUrl(value?: string): value is string {
  return (
    typeof value === 'string' &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
  );
}

function getWeekday(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
}

function formatThaiDate(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${d} ${THAI_MONTH_FULL[(m || 1) - 1] ?? ''} ${y + 543}`;
}

export const AdminBookingScheduleTab: React.FC<AdminBookingScheduleTabProps> = ({
  schedule,
  todayDateKey,
  bookings,
  saving,
  initialSubView,
  subViewRequestSeq = 0,
  onSaveSchedule,
  onUpdateBookingStatus,
  onPreviewSlip,
}) => {
  const initialParts = useMemo(() => {
    const [y, m] = todayDateKey.split('-').map(Number);
    return {
      year: y || new Date().getFullYear(),
      month: m || new Date().getMonth() + 1,
    };
  }, [todayDateKey]);

  const hasInitialPending = bookings.some((b) => b.status === 'pending');
  const [subView, setSubView] = useState<'schedule' | 'bookings'>(
    initialSubView ?? (hasInitialPending ? 'bookings' : 'schedule'),
  );
  const [busyBookingRef, setBusyBookingRef] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubView) {
      setSubView(initialSubView);
    }
  }, [initialSubView, subViewRequestSeq]);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [selectedDate, setSelectedDate] = useState(todayDateKey);
  const [customNoteInput, setCustomNoteInput] = useState('');
  const [newSlotInput, setNewSlotInput] = useState('');
  const [copiedBookingRef, setCopiedBookingRef] = useState<string | null>(null);

  const handleStatusClick = async (
    bookingRef: string,
    nextStatus: PrivateBookingRecord['status'],
  ) => {
    setBusyBookingRef(bookingRef);
    try {
      await onUpdateBookingStatus(bookingRef, nextStatus);
    } finally {
      setBusyBookingRef(null);
    }
  };

  const handleCopyConfirmedMessage = (bookingRef: string, message: string) => {
    void navigator.clipboard?.writeText(message).catch(() => {});
    setCopiedBookingRef(bookingRef);
    window.setTimeout(() => {
      setCopiedBookingRef((prev) => (prev === bookingRef ? null : prev));
    }, 2500);
  };

  const bookingsByDate = useMemo(() => {
    const map: Record<string, PrivateBookingRecord[]> = {};
    for (const bk of bookings) {
      if (bk.status === 'cancelled') continue;
      if (!map[bk.preferredDate]) map[bk.preferredDate] = [];
      map[bk.preferredDate].push(bk);
    }
    return map;
  }, [bookings]);

  const isDayCurrentlyOpen = (dateKey: string): boolean => {
    const override = schedule.dateOverrides[dateKey];
    if (override?.closed) return false;
    if (override?.opened) return true;
    if (schedule.bookingMode === 'open-only') return false;
    return !schedule.closedWeekdays.includes(getWeekday(dateKey));
  };

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    const cells: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        dateKey: `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleShiftMonth = (delta: number) => {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM < 1) {
      nextM = 12;
      nextY -= 1;
    } else if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    setViewYear(nextY);
    setViewMonth(nextM);
  };

  const selectedOverride: DayScheduleOverride = schedule.dateOverrides[selectedDate] ?? {};
  const selectedDayOpen = isDayCurrentlyOpen(selectedDate);
  const selectedDaySlots =
    selectedOverride.customSlots && selectedOverride.customSlots.length > 0
      ? selectedOverride.customSlots
      : schedule.defaultSlots;
  const selectedBlockedSet = new Set(selectedOverride.blockedSlots ?? []);
  const selectedDayBookings = bookingsByDate[selectedDate] ?? [];

  const updateDateOverride = async (
    dateKey: string,
    updater: (prev: DayScheduleOverride) => DayScheduleOverride | null,
  ) => {
    const prevOverride = schedule.dateOverrides[dateKey] ?? {};
    const nextOverride = updater(prevOverride);
    const nextOverrides = { ...schedule.dateOverrides };
    if (!nextOverride || Object.keys(nextOverride).length === 0) {
      delete nextOverrides[dateKey];
    } else {
      nextOverrides[dateKey] = nextOverride;
    }
    await onSaveSchedule({
      ...schedule,
      dateOverrides: nextOverrides,
    });
  };

  const handleSetBookingMode = async (mode: 'open-by-default' | 'open-only') => {
    if (schedule.bookingMode === mode) return;
    await onSaveSchedule({
      ...schedule,
      bookingMode: mode,
    });
  };

  const handleSetDayOpenState = async (open: boolean, noteText?: string) => {
    await updateDateOverride(selectedDate, (prev) => {
      const next: DayScheduleOverride = { ...prev };
      if (open) {
        delete next.closed;
        next.opened = true;
        if (noteText !== undefined) {
          if (noteText.trim()) next.note = noteText.trim();
          else delete next.note;
        } else {
          delete next.note;
        }
      } else {
        delete next.opened;
        next.closed = true;
        const finalNote = (noteText ?? prev.note ?? '').trim();
        if (finalNote) next.note = finalNote;
      }
      return next;
    });
  };

  const handleSetDayNote = async (noteText: string) => {
    setCustomNoteInput(noteText);
    await updateDateOverride(selectedDate, (prev) => {
      const next: DayScheduleOverride = { ...prev };
      if (noteText.trim()) {
        next.note = noteText.trim();
      } else {
        delete next.note;
      }
      return next;
    });
  };

  const handleToggleSlotBlocked = async (slot: string) => {
    await updateDateOverride(selectedDate, (prev) => {
      const currentBlocked = new Set(prev.blockedSlots ?? []);
      if (currentBlocked.has(slot)) {
        currentBlocked.delete(slot);
      } else {
        currentBlocked.add(slot);
      }
      const next: DayScheduleOverride = { ...prev };
      if (currentBlocked.size > 0) {
        next.blockedSlots = Array.from(currentBlocked);
      } else {
        delete next.blockedSlots;
      }
      // If teacher unblocks a slot on a closed day, make sure the day is open
      if (!currentBlocked.has(slot) && !selectedDayOpen) {
        delete next.closed;
        next.opened = true;
      }
      return next;
    });
  };

  const handleToggleClosedWeekday = async (wd: number) => {
    const exists = schedule.closedWeekdays.includes(wd);
    const nextClosed = exists
      ? schedule.closedWeekdays.filter((d) => d !== wd)
      : [...schedule.closedWeekdays, wd].sort((a, b) => a - b);
    await onSaveSchedule({
      ...schedule,
      closedWeekdays: nextClosed,
    });
  };

  const formatSlotLabel = (raw: string): string => {
    const cleaned = raw.trim();
    const match = cleaned.match(
      /^(\d{1,2})[.:](\d{2})\s*[-–—]\s*(\d{1,2})[.:](\d{2})(?:\s*น\.?)?$/,
    );
    if (match) {
      const sh = Number(match[1]);
      const sm = Number(match[2]);
      const eh = Number(match[3]);
      const em = Number(match[4]);
      if (sh >= 0 && sh <= 23 && sm >= 0 && sm <= 59 && eh >= 0 && eh <= 24 && em >= 0 && em <= 59) {
        return `${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')} – ${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')} น.`;
      }
    }
    return cleaned;
  };

  const handleAddDefaultSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = formatSlotLabel(newSlotInput);
    if (!cleaned || schedule.defaultSlots.includes(cleaned)) return;
    setNewSlotInput('');
    await onSaveSchedule({
      ...schedule,
      defaultSlots: [...schedule.defaultSlots, cleaned],
    });
  };

  const handleRemoveDefaultSlot = async (slot: string) => {
    if (schedule.defaultSlots.length <= 1) return;
    await onSaveSchedule({
      ...schedule,
      defaultSlots: schedule.defaultSlots.filter((s) => s !== slot),
    });
  };

  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const sortedBookings = useMemo(() => {
    const rank = (status: PrivateBookingRecord['status']) =>
      status === 'pending' ? 0 : status === 'confirmed' ? 1 : status === 'completed' ? 2 : 3;
    return [...bookings].sort((a, b) => {
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [bookings]);

  return (
    <div className="space-y-5">
      {/* Top Sub-Navigation (Mobile-Friendly 2-Column Switch with Blinking Pending Alert) */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] p-1.5">
        <button
          type="button"
          onClick={() => setSubView('bookings')}
          className={`relative flex h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-extrabold transition-all cursor-pointer ${
            pendingBookingsCount > 0
              ? subView === 'bookings'
                ? 'bg-[#DC2626] text-white shadow-sm ring-2 ring-[#FCA5A5]'
                : 'border-2 border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] animate-pulse'
              : subView === 'bookings'
                ? 'bg-[#4C1D95] text-white shadow-xs'
                : 'text-[#473866] hover:bg-white'
          }`}
        >
          {pendingBookingsCount > 0 ? (
            <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FEF08A] opacity-85" />
              <BellRing className="relative h-4 w-4" />
            </span>
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          )}
          <span className="truncate">
            {pendingBookingsCount > 0
              ? `กดอนุมัติคิว (รอ ${pendingBookingsCount})`
              : `คิวลูกค้า (${bookings.length} · ครบแล้ว)`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubView('schedule')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-colors cursor-pointer ${
            subView === 'schedule'
              ? 'bg-[#4C1D95] text-white shadow-xs'
              : 'text-[#473866] hover:bg-white'
          }`}
        >
          <Calendar className="h-4 w-4 shrink-0" />
          <span className="truncate">เปิด-ปิดวันและเวลา</span>
        </button>
      </div>

      {subView === 'schedule' ? (
        <div className="space-y-5">
          {/* Live Sync Notice */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BCE5CB] bg-[#F2FCF5] px-4 py-3 text-xs text-[#14532D]">
            <span>
              <strong>อัปเดตหน้าบ้านทันที:</strong> ทุกครั้งที่อาจารย์แตะเปิดหรือปิดวัน-เวลาบนมือถือหรือคอม ระบบจะบันทึกขึ้นหน้าจองทันที ไม่ต้องอัปเดตแอปค่ะ
            </span>
            {saving && (
              <span className="rounded-full bg-[#166534] px-2.5 py-0.5 text-[11px] font-bold text-white">
                กำลังบันทึก...
              </span>
            )}
          </div>

          {/* 1. Booking Mode Switch */}
          <div className="rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-4">
            <p className="text-xs font-bold text-[#241442]">
              1. เลือกรูปแบบการเปิดรับจองหลักของอาจารย์
            </p>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSetBookingMode('open-by-default')}
                className={`rounded-xl border p-3 text-left transition-all ${
                  schedule.bookingMode === 'open-by-default'
                    ? 'border-[#166534] bg-[#ECFDF3] text-[#14532D] ring-1 ring-[#166534]'
                    : 'border-[#DDD2F4] bg-white text-[#473866] hover:bg-[#F5F2FD]'
                }`}
              >
                <p className="text-xs font-bold">เปิดรับจองทุกวัน (ปิดเฉพาะวันที่ติดสอน)</p>
                <p className="mt-0.5 text-[11px] opacity-85">
                  วันทั่วไปเปิดจองอัตโนมัติ อาจารย์แค่แตะปิดวัน/เวลาที่ติดสอนหรือติดธุระ
                </p>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSetBookingMode('open-only')}
                className={`rounded-xl border p-3 text-left transition-all ${
                  schedule.bookingMode === 'open-only'
                    ? 'border-[#4C1D95] bg-[#F3EEFC] text-[#241442] ring-1 ring-[#4C1D95]'
                    : 'border-[#DDD2F4] bg-white text-[#473866] hover:bg-[#F5F2FD]'
                }`}
              >
                <p className="text-xs font-bold">เปิดรับจองเฉพาะวันที่อาจารย์กดเปิด</p>
                <p className="mt-0.5 text-[11px] opacity-85">
                  ทุกวันจะปิดไว้ก่อน ลูกค้าจะจองได้เฉพาะวันที่อาจารย์กดเปิดรับจองเท่านั้น
                </p>
              </button>
            </div>
          </div>

          {/* 2. Interactive Mobile-Friendly Calendar + Selected Date Controls */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Calendar Picker */}
            <div className="rounded-2xl border border-[#E5DDF5] bg-white p-4 lg:col-span-6">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleShiftMonth(-1)}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] text-[#3B1F6B]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-display text-sm font-bold text-[#241442]">
                  {THAI_MONTH_FULL[viewMonth - 1]} {viewYear + 543}
                </span>
                <button
                  type="button"
                  onClick={() => handleShiftMonth(1)}
                  aria-label="เดือนถัดไป"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] text-[#3B1F6B]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-7 gap-1 text-center">
                {WEEKDAY_LABELS.map((wd) => (
                  <div key={wd} className="pb-1 text-[11px] font-semibold text-[#6E5C91]">
                    {wd}
                  </div>
                ))}
                {calendarCells.map((cell, idx) => {
                  if (cell.day === null || !cell.dateKey) {
                    return <div key={`empty-${idx}`} className="h-12 rounded-lg" />;
                  }
                  const dk = cell.dateKey;
                  const open = isDayCurrentlyOpen(dk);
                  const bookedCount = (bookingsByDate[dk] ?? []).length;
                  const blockedSlotsCount = (schedule.dateOverrides[dk]?.blockedSlots ?? []).length;
                  const isSelected = selectedDate === dk;
                  const isToday = dk === todayDateKey;

                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => {
                        setSelectedDate(dk);
                        setCustomNoteInput(schedule.dateOverrides[dk]?.note ?? '');
                      }}
                      className={`flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-semibold tabular-nums transition-all ${
                        open
                          ? 'border-[#BCE5CB] bg-[#F2FCF5] text-[#14532D]'
                          : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                      } ${isSelected ? 'ring-2 ring-[#4C1D95] ring-offset-1 shadow-xs' : ''}`}
                    >
                      <span className={isToday ? 'underline decoration-[#4C1D95] font-bold' : ''}>
                        {cell.day}
                      </span>
                      <span className="mt-0.5 text-[9px] font-bold leading-none">
                        {bookedCount > 0
                          ? `คิว ${bookedCount}`
                          : !open
                            ? 'ปิด'
                            : blockedSlotsCount > 0
                              ? `ปิด ${blockedSlotsCount} รอบ`
                              : 'เปิด'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: 1-Tap Controls for Selected Day */}
            <div className="space-y-4 rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-4 sm:p-5 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DDF5] pb-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#6D28D9]">
                    ตั้งค่าวันที่เลือก (แตะบันทึกทันที)
                  </p>
                  <h4 className="font-display text-base font-bold text-[#241442]">
                    {formatThaiDate(selectedDate)}
                  </h4>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    selectedDayOpen
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {selectedDayOpen ? 'สถานะ: เปิดรับจอง' : 'สถานะ: ปิดรับจองทั้งวัน'}
                </span>
              </div>

              {/* Big 1-Tap Day Open / Close Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSetDayOpenState(true)}
                  className={`inline-flex h-12 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedDayOpen
                      ? 'bg-[#166534] text-white shadow-sm'
                      : 'border border-[#BCE5CB] bg-white text-[#166534] hover:bg-[#ECFDF3]'
                  }`}
                >
                  <Unlock className="h-4 w-4" />
                  <span>เปิดรับจองวันนี้</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    handleSetDayOpenState(false, customNoteInput || selectedOverride.note || 'อาจารย์ติดสอน')
                  }
                  className={`inline-flex h-12 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all ${
                    !selectedDayOpen
                      ? 'bg-[#B91C1C] text-white shadow-sm'
                      : 'border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]'
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  <span>ปิดทั้งวันนี้</span>
                </button>
              </div>

              {/* Quick Reason / Note for Closed Day or Slots */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#3B1F6B]">
                  หมายเหตุหน้าบ้าน (เช่น อาจารย์ติดสอน — ไม่บังคับ)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_NOTE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={saving}
                      onClick={() => handleSetDayNote(preset)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        selectedOverride.note === preset
                          ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                          : 'border-[#DDD2F4] bg-white text-[#473866] hover:bg-[#EFEAFD]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  {selectedOverride.note && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSetDayNote('')}
                      className="rounded-lg border border-[#E5DDF5] bg-white px-2.5 py-1 text-[11px] text-[#645382] hover:bg-[#F3EEFC]"
                    >
                      ล้างหมายเหตุ
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customNoteInput}
                    onChange={(e) => setCustomNoteInput(e.target.value)}
                    placeholder="พิมพ์เหตุผลเอง เช่น ติดสอนรอบเช้า..."
                    className="h-9 flex-1 rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSetDayNote(customNoteInput)}
                    className="h-9 rounded-xl bg-[#4C1D95] px-3 text-xs font-semibold text-white hover:bg-[#3B1578]"
                  >
                    บันทึก
                  </button>
                </div>
              </div>

              {/* Per-Slot 1-Tap Toggles */}
              <div className="space-y-2 border-t border-[#E5DDF5] pt-3">
                <p className="text-xs font-bold text-[#241442]">
                  แตะเปิด-ปิดรายช่วงเวลาของวันนี้ ({selectedDaySlots.length} รอบ):
                </p>
                <div className="space-y-2">
                  {selectedDaySlots.map((slot) => {
                    const matchedBooking = selectedDayBookings.find(
                      (b) => b.preferredSlot === slot,
                    );
                    const isBlocked = !selectedDayOpen || selectedBlockedSet.has(slot);

                    return (
                      <div
                        key={slot}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                          matchedBooking
                            ? 'border-[#F5D08A] bg-[#FFFBEB]'
                            : isBlocked
                              ? 'border-[#E2E8F0] bg-[#F1F5F9]'
                              : 'border-[#BCE5CB] bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-display text-xs font-bold text-[#241442] tabular-nums">
                            {slot}
                          </p>
                          {matchedBooking ? (
                            <p className="mt-0.5 text-[11px] font-semibold text-[#92400E]">
                              จองแล้วโดย คุณ{matchedBooking.customerName} ({matchedBooking.customerContact})
                            </p>
                          ) : (
                            <p
                              className={`mt-0.5 text-[11px] ${
                                isBlocked ? 'text-[#64748B]' : 'text-[#166534]'
                              }`}
                            >
                              {isBlocked ? 'ปิดไม่ให้จองเวลานี้' : 'เปิดให้ลูกค้าจองได้'}
                            </p>
                          )}
                        </div>

                        {matchedBooking ? (
                          <button
                            type="button"
                            onClick={() => setSubView('bookings')}
                            className="shrink-0 rounded-lg bg-[#D97706] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#B45309]"
                          >
                            ดูคิวนี้
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleToggleSlotBlocked(slot)}
                            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-bold transition-colors ${
                              isBlocked
                                ? 'border border-[#BCE5CB] bg-white text-[#166534] hover:bg-[#ECFDF3]'
                                : 'bg-[#166534] text-white hover:bg-[#14532D]'
                            }`}
                          >
                            {isBlocked ? (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                <span>ปิดอยู่ (แตะเปิด)</span>
                              </>
                            ) : (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>เปิดอยู่ (แตะปิด)</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Weekly Recurring Closed Days & Default Time Slots */}
          <div className="grid gap-4 lg:grid-cols-2">
            {schedule.bookingMode === 'open-by-default' && (
              <div className="rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-4">
                <p className="text-xs font-bold text-[#241442]">
                  วันหยุดประจำสัปดาห์ (ปิดอัตโนมัติทุกสัปดาห์)
                </p>
                <p className="mt-0.5 text-[11px] text-[#645382]">
                  แตะวันที่มีสอนประจำทุกสัปดาห์เพื่อปิดอัตโนมัติ (ยังสามารถกดเปิดเฉพาะวันบนปฏิทินได้)
                </p>
                <div className="mt-3 grid grid-cols-7 gap-1.5">
                  {WEEKDAY_LABELS.map((label, wd) => {
                    const isClosedWd = schedule.closedWeekdays.includes(wd);
                    return (
                      <button
                        key={label}
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleClosedWeekday(wd)}
                        className={`flex h-10 flex-col items-center justify-center rounded-xl border text-xs font-bold transition-colors ${
                          isClosedWd
                            ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                            : 'border-[#DDD2F4] bg-white text-[#3B1F6B] hover:bg-[#EFEAFD]'
                        }`}
                      >
                        <span>{label}</span>
                        <span className="text-[9px] font-normal">
                          {isClosedWd ? 'ปิด' : 'เปิด'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-4">
              <p className="text-xs font-bold text-[#241442]">
                ช่วงเวลามาตรฐานที่เปิดรับจองต่อวัน
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {schedule.defaultSlots.map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD2F4] bg-white px-3 py-1.5 text-xs font-semibold text-[#241442]"
                  >
                    <span>{slot}</span>
                    {schedule.defaultSlots.length > 1 && (
                      <button
                        type="button"
                        aria-label={`ลบช่วงเวลา ${slot}`}
                        onClick={() => handleRemoveDefaultSlot(slot)}
                        className="text-[#B91C1C] hover:text-[#7F1D1D]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddDefaultSlot} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newSlotInput}
                  onChange={(e) => setNewSlotInput(e.target.value)}
                  placeholder="เพิ่มรอบเวลา เช่น 21:00 – 22:00 น."
                  className="h-9 flex-1 rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                />
                <button
                  type="submit"
                  disabled={saving || !newSlotInput.trim()}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#4C1D95] px-3 text-xs font-semibold text-white hover:bg-[#3B1578] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>เพิ่มรอบ</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        /* ================= BOOKINGS LIST WITH PROMINENT ONE-CLICK APPROVAL ================= */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#241442]">
                รายการจองคิวดูดวงส่วนตัว ({bookings.length} รายการ)
              </h3>
              <p className="mt-0.5 text-xs text-[#645382]">
                คิวที่ยังไม่ได้กดอนุมัติจะแสดง<strong>กรอบแดงกระพริบด้านบนสุด</strong> · กดปุ่มสีเขียว <strong>“ยืนยันคิวนี้เลย”</strong> แล้วระบบจะหยุดกระพริบและส่งลิงก์ไลน์ส่วนตัวให้อัตโนมัติค่ะ
              </p>
            </div>
            {pendingBookingsCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1 text-xs font-extrabold text-white animate-pulse">
                <BellRing className="h-3.5 w-3.5" />
                <span>รออาจารย์กดยืนยัน {pendingBookingsCount} คิว</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-extrabold text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>ยืนยันคิวครบแล้วทั้งหมด ✓</span>
              </span>
            )}
          </div>

          {sortedBookings.length === 0 ? (
            <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-10 text-center text-sm text-[#645382]">
              ยังไม่มีรายการจองคิวดูดวงส่วนตัว
            </div>
          ) : (
            <div className="space-y-3.5">
              {sortedBookings.map((bk) => {
                const isPending = bk.status === 'pending';
                const isConfirmed = bk.status === 'confirmed';
                const isCompleted = bk.status === 'completed';
                const isCancelled = bk.status === 'cancelled';
                const isBusy = busyBookingRef === bk.bookingRef;

                return (
                  <div
                    key={bk.bookingRef}
                    className={`rounded-2xl border-2 p-4 sm:p-5 transition-all ${
                      isPending
                        ? 'border-[#DC2626] bg-[#FFF8F6] shadow-sm'
                        : isConfirmed
                          ? 'border-[#10B981] bg-[#ECFDF5]'
                          : isCompleted
                            ? 'border-[#93C5FD] bg-[#F0F9FF]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-80'
                    }`}
                  >
                    {/* Clear Status Header Badge */}
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      {isPending && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1 text-xs font-extrabold text-white animate-pulse">
                          <span className="h-2 w-2 rounded-full bg-[#FEF08A]" />
                          <span>รออาจารย์กดยืนยันคิว</span>
                        </span>
                      )}
                      {isConfirmed && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3 py-1 text-xs font-extrabold text-white">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>✓ ยืนยันคิวแล้ว · ส่งลิงก์ไลน์ส่วนตัวให้ลูกค้าแล้ว</span>
                        </span>
                      )}
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] px-3 py-1 text-xs font-extrabold text-white">
                          <Check className="h-3.5 w-3.5" />
                          <span>✓ ดูดวงเสร็จสมบูรณ์แล้ว</span>
                        </span>
                      )}
                      {isCancelled && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#64748B] px-3 py-1 text-xs font-bold text-white">
                          <XCircle className="h-3.5 w-3.5" />
                          <span>ยกเลิกแล้ว (คืนช่วงเวลาว่างแล้ว)</span>
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-[#645382]">
                        จองเมื่อ {new Date(bk.createdAt).toLocaleString('th-TH')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-sm sm:text-base font-extrabold text-[#4C1D95] tabular-nums">
                          {bk.bookingRef} · {bk.packageTitle}
                        </p>
                        <p className="mt-1 text-xs sm:text-sm text-[#241442]">
                          ลูกค้า: <strong>{bk.customerName}</strong> ({bk.customerContact})
                        </p>
                        <p className="mt-0.5 text-xs sm:text-sm text-[#59487A]">
                          วันนัด: <strong className="text-[#241442]">{formatThaiDate(bk.preferredDate)}</strong> · เวลา{' '}
                          <strong className="text-[#991B1B]">{bk.preferredSlot}</strong> ({bk.duration})
                        </p>
                        {bk.topic && (
                          <p className="mt-1 text-xs text-[#473866]">หัวข้อ: {bk.topic}</p>
                        )}
                        {bk.paymentNote && (
                          <p className="mt-0.5 text-xs text-[#166534]">
                            หมายเหตุโอนเงิน: {bk.paymentNote}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <p className="font-display text-lg font-extrabold tabular-nums text-[#241442]">
                          {bk.usedFreeQuota
                            ? 'ฟรี (สิทธิ์ VIP)'
                            : `฿${bk.finalPrice.toLocaleString('th-TH')}`}
                        </p>
                      </div>
                    </div>

                    {/* INLINE PAYMENT SLIP PREVIEW FOR TEACHER VERIFICATION BEFORE CONFIRMING */}
                    {isSafeImageDataUrl(bk.slipImageDataUrl) ? (
                      <div className="mt-3.5 flex flex-wrap sm:flex-nowrap items-center gap-3.5 rounded-xl border-2 border-[#BFDBFE] bg-[#EFF6FF] p-3">
                        <button
                          type="button"
                          onClick={() =>
                            onPreviewSlip(
                              `สลิปค่าครู ${bk.bookingRef} · คุณ${bk.customerName} (ยอด ฿${bk.finalPrice.toLocaleString('th-TH')})`,
                              bk.slipImageDataUrl!,
                            )
                          }
                          title="แตะเพื่อขยายดูภาพสลิปเต็มจอ"
                          className="group relative h-28 w-24 shrink-0 overflow-hidden rounded-xl border-2 border-[#3B82F6]/40 bg-white shadow-xs cursor-pointer"
                        >
                          <img
                            src={bk.slipImageDataUrl}
                            alt={`สลิปโอนเงิน ${bk.bookingRef}`}
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          />
                          <span className="absolute inset-x-0 bottom-0 bg-[#1E3A8A]/85 py-0.5 text-center text-[10px] font-bold text-white">
                            แตะขยายดู
                          </span>
                        </button>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="text-xs sm:text-sm font-extrabold text-[#1E3A8A]">
                            หลักฐานสลิปโอนเงินที่ลูกค้าแนบมา
                          </p>
                          <p className="text-xs text-[#1E40AF]">
                            ยอดค่าครูตามแพ็กเกจ:{' '}
                            <strong>฿{bk.finalPrice.toLocaleString('th-TH')}</strong>
                            {bk.paymentNote ? ` · หมายเหตุ: ${bk.paymentNote}` : ''}
                          </p>
                          <p className="text-[11px] text-[#3B5998]">
                            กรุณาตรวจสอบยอดโอน วัน-เวลา และบัญชีปลายทางบนสลิปให้ถูกต้องก่อนกดปุ่มยืนยันคิวนะคะ
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              onPreviewSlip(
                                `สลิปค่าครู ${bk.bookingRef} · คุณ${bk.customerName} (ยอด ฿${bk.finalPrice.toLocaleString('th-TH')})`,
                                bk.slipImageDataUrl!,
                              )
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3.5 text-xs font-bold text-white hover:bg-[#1E40AF] cursor-pointer"
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            <span>ขยายภาพสลิปเต็มจอเพื่อตรวจสอบ</span>
                          </button>
                        </div>
                      </div>
                    ) : !bk.usedFreeQuota && bk.finalPrice > 0 ? (
                      <div className="mt-3.5 rounded-xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-[#92400E]">
                        ⚠ รายการนี้ยังไม่มีภาพสลิปโอนเงินแนบมา กรุณาตรวจสอบยอดโอนก่อนกดยืนยันคิวค่ะ
                      </div>
                    ) : null}

                    {/* PROMINENT ONE-CLICK ACTION BAR */}
                    {isPending && (
                      <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#FECACA] pt-3.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusClick(bk.bookingRef, 'confirmed')}
                          className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>
                            {isBusy
                              ? 'กำลังยืนยันคิว...'
                              : '✓ ตรวจสลิปแล้ว กดยืนยันคิวนี้เลย (ส่งลิงก์ไลน์ให้ลูกค้าทันที)'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusClick(bk.bookingRef, 'cancelled')}
                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] px-4 text-xs font-bold text-[#B91C1C] disabled:opacity-60 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4 shrink-0" />
                          <span>ยกเลิกคิว (คืนเวลาว่าง)</span>
                        </button>
                      </div>
                    )}

                    {isConfirmed && (
                      <div className="mt-3.5 space-y-2.5 border-t border-[#A7F3D0] pt-3.5">
                        {bk.privateContactMessage && (
                          <div className="space-y-2 rounded-xl border-2 border-emerald-300 bg-white px-3.5 py-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0 text-xs text-emerald-900">
                                <p className="inline-flex items-center gap-1.5 font-extrabold text-[#047857]">
                                  <MessageCircle className="h-4 w-4 text-[#06C755] shrink-0" />
                                  <span>
                                    ระบบส่งข้อความยืนยัน + ลิงก์ไลน์ส่วนตัวให้ลูกค้าอัตโนมัติแล้ว ✓
                                  </span>
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#3B6B76]">
                                  ส่งเข้ากล่องข้อความ &amp; ป๊อปอัปสีเขียวฝั่งลูกค้าทันทีพร้อมปุ่มกดทักไลน์ส่วนตัวอาจารย์ (อาจารย์ไม่ต้องส่งซ้ำค่ะ)
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyConfirmedMessage(bk.bookingRef, bk.privateContactMessage!)
                                }
                                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#06C755] px-3.5 text-xs font-bold text-white hover:bg-[#05B34C] cursor-pointer"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                <span>
                                  {copiedBookingRef === bk.bookingRef
                                    ? 'คัดลอกข้อความแล้ว ✓'
                                    : 'คัดลอกข้อความสำรอง'}
                                </span>
                              </button>
                            </div>
                            <div className="rounded-lg border border-emerald-100 bg-[#F0FDF4] px-3 py-2 text-[11px] leading-relaxed text-[#14532D] whitespace-pre-line">
                              {bk.privateContactMessage}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusClick(bk.bookingRef, 'completed')}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4C1D95] hover:bg-[#3B1578] px-4 text-xs font-extrabold text-white shadow-xs disabled:opacity-60 cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                            <span>
                              {isBusy
                                ? 'กำลังอัปเดต...'
                                : 'ดูดวงเสร็จแล้ว (ปิดคิว & ส่งข้อความขอบคุณลูกค้า)'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusClick(bk.bookingRef, 'cancelled')}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] px-3.5 text-xs font-semibold text-[#B91C1C] disabled:opacity-60 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>ยกเลิกคิว</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {(isCompleted || isCancelled) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#645382]">
                        <span>ปรับสถานะย้อนหลัง:</span>
                        {!isConfirmed && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusClick(bk.bookingRef, 'confirmed')}
                            className="rounded-lg border border-[#DDD2F4] bg-white px-2.5 py-1 font-semibold text-[#473866] hover:bg-[#F3EEFC] cursor-pointer"
                          >
                            เปลี่ยนเป็นยืนยันคิว
                          </button>
                        )}
                        {!isCancelled && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusClick(bk.bookingRef, 'cancelled')}
                            className="rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            ยกเลิก (คืนเวลาว่าง)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
