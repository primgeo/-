import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  Lock,
  Plus,
  Trash2,
  Unlock,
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

  const [subView, setSubView] = useState<'schedule' | 'bookings'>('schedule');
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [selectedDate, setSelectedDate] = useState(todayDateKey);
  const [customNoteInput, setCustomNoteInput] = useState('');
  const [newSlotInput, setNewSlotInput] = useState('');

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

  return (
    <div className="space-y-5">
      {/* Top Sub-Navigation (Mobile-Friendly 2-Column Switch) */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] p-1.5">
        <button
          type="button"
          onClick={() => setSubView('schedule')}
          className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
            subView === 'schedule'
              ? 'bg-[#4C1D95] text-white shadow-xs'
              : 'text-[#473866] hover:bg-white'
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>เปิด-ปิดวันและเวลา</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('bookings')}
          className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
            subView === 'bookings'
              ? 'bg-[#4C1D95] text-white shadow-xs'
              : 'text-[#473866] hover:bg-white'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>
            คิวลูกค้า ({bookings.length}
            {pendingBookingsCount > 0 ? ` · รอยืนยัน ${pendingBookingsCount}` : ''})
          </span>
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
        /* ================= BOOKINGS LIST WITH SLIP PREVIEW ================= */
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#241442]">
              รายการจองคิวดูดวงส่วนตัวทั้งหมด ({bookings.length} รายการ)
            </h3>
            <p className="mt-0.5 text-xs text-[#645382]">
              คิวที่สถานะ “รอยืนยัน / ยืนยันคิวแล้ว / ดูดวงเสร็จแล้ว” จะถูกล็อกเป็น <strong>มีผู้จองแล้ว</strong> หน้าบ้านอัตโนมัติ · หากกด <strong>“ยกเลิก”</strong> ช่วงเวลานั้นจะคืนเป็นว่างให้คนอื่นจองได้ทันทีค่ะ
            </p>
          </div>

          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-10 text-center text-sm text-[#645382]">
              ยังไม่มีรายการจองคิวดูดวงส่วนตัว
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((bk) => (
                <div
                  key={bk.bookingRef}
                  className={`rounded-2xl border p-4 sm:p-5 ${
                    bk.status === 'cancelled'
                      ? 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
                      : bk.status === 'pending'
                        ? 'border-[#F3D999] bg-[#FFFDF5]'
                        : 'border-[#BCE5CB] bg-[#F5FCF7]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-sm font-bold text-[#4C1D95] tabular-nums">
                        {bk.bookingRef} · {bk.packageTitle}
                      </p>
                      <p className="mt-1 text-xs text-[#241442]">
                        ลูกค้า: <strong>{bk.customerName}</strong> ({bk.customerContact})
                      </p>
                      <p className="mt-0.5 text-xs text-[#59487A]">
                        วันนัด: <strong>{formatThaiDate(bk.preferredDate)}</strong> · เวลา{' '}
                        <strong className="text-[#4C1D95]">{bk.preferredSlot}</strong> ({bk.duration})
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
                      <p className="font-display text-lg font-bold tabular-nums text-[#241442]">
                        ฿{bk.finalPrice.toLocaleString('th-TH')}
                      </p>
                      {isSafeImageDataUrl(bk.slipImageDataUrl) && (
                        <button
                          type="button"
                          onClick={() =>
                            onPreviewSlip(`สลิปค่าครู ${bk.bookingRef} (${bk.customerName})`, bk.slipImageDataUrl!)
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#4C1D95] bg-white px-2.5 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          <span>ดูสลิปโอนเงิน</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EAE2F8] pt-3">
                    <span className="text-xs text-[#645382]">สถานะคิว:</span>
                    {(
                      [
                        ['pending', 'รอยืนยัน (ล็อกคิว)'],
                        ['confirmed', 'ยืนยันคิวแล้ว'],
                        ['completed', 'ดูดวงเสร็จแล้ว'],
                        ['cancelled', 'ยกเลิก (คืนเวลาว่าง)'],
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateBookingStatus(bk.bookingRef, st)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                          bk.status === st
                            ? st === 'cancelled'
                              ? 'bg-[#B91C1C] text-white'
                              : 'bg-[#4C1D95] text-white'
                            : 'border border-[#DDD2F4] bg-white text-[#473866]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
