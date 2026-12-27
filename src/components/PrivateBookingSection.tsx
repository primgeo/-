import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Crown,
  ExternalLink,
  Gift,
  Lock,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { PRIVATE_PACKAGES } from '../data/catalogData';
import { readFileAsDataUrl } from '../services/imageStore';
import {
  BookingAvailabilityDay,
  BookingAvailabilityResponse,
  ClientBookingStatusItem,
  MemberInboxMessage,
  MemberProfile,
  MembershipTier,
  PrivatePackage,
} from '../types/jitdermtae';
import { PaymentInfoCard } from './PaymentInfoCard';

interface PrivateBookingSectionProps {
  availablePoints: number;
  membershipTierId: MembershipTier['id'];
  member?: MemberProfile | null;
  memberToken?: string | null;
  refreshTrigger?: number;
  onRefreshMemberProfile?: (identifier: string) => void | Promise<void>;
  onBookingConfirmed: (
    pkg: PrivatePackage,
    customerName: string,
    pointsUsed: number,
    finalPrice: number,
    bookingRef: string,
    createdMessage?: MemberInboxMessage,
  ) => void;
  onOpenLegalTerms?: () => void;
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

const WEEKDAY_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function getCurrentBangkokYearMonth(): { year: number; month: number; todayKey: string } {
  const bkk = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const year = bkk.getUTCFullYear();
  const month = bkk.getUTCMonth() + 1;
  const day = bkk.getUTCDate();
  return {
    year,
    month,
    todayKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  };
}

function formatYearMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function formatThaiDateReadable(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${d} ${THAI_MONTH_FULL[(m || 1) - 1] ?? ''} ${y + 543}`;
}

export const PrivateBookingSection: React.FC<PrivateBookingSectionProps> = ({
  availablePoints,
  membershipTierId,
  member = null,
  memberToken = null,
  refreshTrigger = 0,
  onRefreshMemberProfile,
  onBookingConfirmed,
  onOpenLegalTerms,
}) => {
  const initialDate = useMemo(() => getCurrentBangkokYearMonth(), []);
  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);
  const [availability, setAvailability] = useState<BookingAvailabilityResponse | null>(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  const [selectedPkg, setSelectedPkg] = useState<PrivatePackage | null>(null);
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [preferredDate, setPreferredDate] = useState(initialDate.todayKey);
  const [preferredSlot, setPreferredSlot] = useState('');
  const [topic, setTopic] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [slipImageDataUrl, setSlipImageDataUrl] = useState('');
  const [usePoints, setUsePoints] = useState(false);
  const [useFreeQuota, setUseFreeQuota] = useState(false);
  const [acceptedBookingTerms, setAcceptedBookingTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedInfo, setConfirmedInfo] = useState<{
    ref: string;
    finalPrice: number;
    preferredDate: string;
    preferredSlot: string;
    usedFreeQuota?: boolean;
    freeTotal?: number;
    freeUsed?: number;
    freeRemaining?: number;
  } | null>(null);

  const defaultFreeTotal =
    membershipTierId === 'vip-yearly' || membershipTierId === 'vip-lifetime'
      ? 12
      : membershipTierId === 'vip-monthly'
        ? 1
        : 0;
  const freeQuotaTotal = member?.freePrivateReadingTotal ?? defaultFreeTotal;
  const freeQuotaUsed = member?.freePrivateReadingUsed ?? 0;
  const freeQuotaRemaining =
    member?.freePrivateReadingRemaining ?? Math.max(0, freeQuotaTotal - freeQuotaUsed);

  useEffect(() => {
    if (member) {
      setName((prev) => prev || member.name);
      setContactInfo((prev) => prev || (member.contactChannel !== '-' ? member.contactChannel : ''));
    }
  }, [member]);

  const viewYearMonth = formatYearMonthKey(viewYear, viewMonth);

  const fetchAvailability = useCallback(async (ym: string) => {
    setLoadingSchedule(true);
    try {
      const res = await fetch(`/api/booking-availability?month=${encodeURIComponent(ym)}`);
      if (!res.ok) return;
      const data = (await res.json()) as BookingAvailabilityResponse;
      setAvailability(data);
    } catch {
      // Non-blocking fallback
    } finally {
      setLoadingSchedule(false);
    }
  }, []);

  useEffect(() => {
    void fetchAvailability(viewYearMonth);
  }, [viewYearMonth, refreshTrigger, fetchAvailability]);

  // Keep live schedule synced periodically while tab is visible
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchAvailability(viewYearMonth);
      }
    }, 90_000);
    return () => window.clearInterval(id);
  }, [viewYearMonth, fetchAvailability]);

  // --- Client Booking Status & Confirmed Private LINE Contact Unlock ---
  const [myBookings, setMyBookings] = useState<ClientBookingStatusItem[]>([]);
  const [loadingMyBookings, setLoadingMyBookings] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupRef, setLookupRef] = useState('');
  const [lookupContact, setLookupContact] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<ClientBookingStatusItem | null>(null);
  const [copiedLinkRef, setCopiedLinkRef] = useState<string | null>(null);

  const fetchMyBookings = useCallback(async () => {
    if (!memberToken) {
      setMyBookings([]);
      return;
    }
    setLoadingMyBookings(true);
    try {
      const res = await fetch('/api/bookings/my-bookings', {
        headers: { Authorization: `Bearer ${memberToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { bookings?: ClientBookingStatusItem[] };
      if (Array.isArray(data.bookings)) {
        setMyBookings(data.bookings);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setLoadingMyBookings(false);
    }
  }, [memberToken]);

  useEffect(() => {
    void fetchMyBookings();
    if (!memberToken) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchMyBookings();
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, [memberToken, refreshTrigger, fetchMyBookings]);

  const handleLookupBookingStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    const refClean = lookupRef.trim().toUpperCase();
    const contactClean = lookupContact.trim();
    if (!refClean || !contactClean) {
      setLookupError('กรุณากรอกรหัสการจอง และเบอร์โทรหรือ LINE ID ที่ใช้จองค่ะ');
      return;
    }
    setLookupBusy(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await fetch('/api/bookings/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingRef: refClean,
          contactInfo: contactClean,
        }),
      });
      const data = (await res.json()) as { booking?: ClientBookingStatusItem; error?: string };
      if (!res.ok || !data.booking) {
        setLookupError(data.error || 'ไม่พบข้อมูลคิวนี้ กรุณาตรวจสอบอีกครั้งค่ะ');
        return;
      }
      setLookupResult(data.booking);
    } catch {
      setLookupError('ไม่สามารถตรวจสอบสถานะคิวได้ในขณะนี้ กรุณาลองใหม่อีกครั้งค่ะ');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleCopyPrivateLink = (refCode: string, link: string) => {
    void navigator.clipboard?.writeText(link).catch(() => {});
    setCopiedLinkRef(refCode);
    window.setTimeout(() => {
      setCopiedLinkRef((prev) => (prev === refCode ? null : prev));
    }, 2500);
  };

  const renderClientBookingCard = (bk: ClientBookingStatusItem) => {
    const isConfirmed = bk.status === 'confirmed';
    const isPending = bk.status === 'pending';
    const isCompleted = bk.status === 'completed';

    return (
      <div
        key={bk.bookingRef}
        className={`rounded-2xl border p-4 ${
          isConfirmed
            ? 'border-emerald-300 bg-gradient-to-br from-emerald-50/90 via-white to-[#FFFBEB]'
            : isPending
              ? 'border-[#F3D999] bg-[#FFFDF5]'
              : 'border-[#E5DDF5] bg-white'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xs font-bold text-[#4C1D95] tabular-nums">
                {bk.bookingRef}
              </span>
              <span className="text-xs font-bold text-[#1F1947]">{bk.packageTitle}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isConfirmed
                    ? 'bg-emerald-600 text-white'
                    : isPending
                      ? 'bg-amber-100 text-amber-800'
                      : isCompleted
                        ? 'bg-[#EDE9FE] text-[#5B21B6]'
                        : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isConfirmed
                  ? 'ยืนยันคิวแล้ว ✓'
                  : isPending
                    ? 'รออาจารย์ยืนยันคิว'
                    : isCompleted
                      ? 'ดูดวงเสร็จสิ้นแล้ว'
                      : 'ยกเลิกแล้ว'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#4B4376]">
              วันนัด: <strong>{formatThaiDateReadable(bk.preferredDate)}</strong> · เวลา{' '}
              <strong className="text-[#4C1D95]">{bk.preferredSlot}</strong> ({bk.duration})
            </p>
          </div>
          <span className="font-display text-sm font-bold text-[#241442] tabular-nums">
            {bk.usedFreeQuota ? 'ฟรี (สิทธิ์ VIP)' : `฿${bk.finalPrice.toLocaleString('th-TH')}`}
          </span>
        </div>

        {isConfirmed && bk.privateContactLink ? (
          <div className="mt-3 rounded-xl border border-emerald-300 bg-white p-4 shadow-2xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-emerald-800">
                  อาจารย์ยืนยันคิวนัดของคุณเรียบร้อยแล้วค่ะ
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-relaxed text-[#1F1947]">
                  ช่องทางการติดต่อ กดที่ลิงก์ด้านล่าง แล้วทักท่านอาจารย์นะคะ เพื่อพูดคุยกับท่านอาจารย์ค่ะ👇
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href={bk.privateContactLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#06C755] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#05B34C]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>กดทักไลน์ส่วนตัวอาจารย์ก่อนเวลานัด 5 นาทีนะคะ</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyPrivateLink(bk.bookingRef, bk.privateContactLink!)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>
                      {copiedLinkRef === bk.bookingRef ? 'คัดลอกลิงก์แล้ว ✓' : 'คัดลอกลิงก์ไลน์'}
                    </span>
                  </button>
                </div>
                <p className="mt-2 break-all text-xs font-medium text-[#3948B3]">
                  {bk.privateContactLink}
                </p>
                {bk.privateContactLineId && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs">
                    <span className="font-extrabold text-emerald-900">
                      ไอดีไลน์ : {bk.privateContactLineId}
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      (เผื่อกรณีลิงก์กดไม่ได้ สามารถเพิ่มเพื่อนด้วยไอดีไลน์นี้ได้เลยค่ะ)
                    </span>
                  </div>
                )}
                <p className="mt-1.5 text-xs font-semibold text-[#554D80]">
                  ขอบคุณค่ะ 🙏✨ (สามารถทักแจ้งรหัสจอง {bk.bookingRef} ก่อนเวลานัด 5 นาทีได้เลยค่ะ)
                </p>
              </div>
            </div>
          </div>
        ) : isPending ? (
          <p className="mt-2.5 rounded-xl border border-[#F3D999]/70 bg-white/80 px-3 py-2 text-xs text-[#92400E]">
            เมื่ออาจารย์ตรวจสอบและกด <strong>“ยืนยันคิวแล้ว”</strong> ช่องทางการติดต่อและลิงก์ไลน์ส่วนตัวของท่านอาจารย์จะแสดงขึ้นที่นี่อัตโนมัติค่ะ
          </p>
        ) : null}
      </div>
    );
  };

  const todayDateKey = availability?.todayDateKey || initialDate.todayKey;

  const selectedDayInfo: BookingAvailabilityDay | null = useMemo(() => {
    if (!availability || !preferredDate) return null;
    return availability.days[preferredDate] ?? null;
  }, [availability, preferredDate]);

  // Keep preferredSlot synced to an actually available slot when the selected date changes or refreshes
  useEffect(() => {
    if (!selectedDayInfo) return;
    const stillAvailable = selectedDayInfo.slots.some(
      (s) => s.slot === preferredSlot && s.status === 'available',
    );
    if (!stillAvailable) {
      const firstAvail = selectedDayInfo.slots.find((s) => s.status === 'available');
      setPreferredSlot(firstAvail ? firstAvail.slot : '');
    }
  }, [selectedDayInfo, preferredSlot]);

  // Auto-select first open day with available slots if today has none on initial load
  useEffect(() => {
    if (!availability) return;
    const current = availability.days[preferredDate];
    if (current && !current.isPast && current.availableCount > 0) return;
    const sortedKeys = Object.keys(availability.days).sort();
    const firstOpenKey = sortedKeys.find((k) => {
      const d = availability.days[k];
      return d && !d.isPast && d.availableCount > 0;
    });
    if (firstOpenKey && (!current || current.isPast)) {
      setPreferredDate(firstOpenKey);
    }
  }, [availability]);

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

  // Uniform 10% member discount for Basic 99, VIP Monthly 999, and VIP Yearly 6,999
  const vipRate = membershipTierId !== 'free' ? 0.1 : 0;

  const openModal = (pkg: PrivatePackage) => {
    setSelectedPkg(pkg);
    setFormError('');
    setConfirmedInfo(null);
    setUsePoints(false);
    setAcceptedBookingTerms(false);
    setUseFreeQuota(
      Boolean(member && freeQuotaRemaining > 0 && pkg.id === 'private-gypsy-basic'),
    );
    setSlipImageDataUrl('');
    setPaymentNote('');
    void fetchAvailability(viewYearMonth);
  };

  const closeModal = () => {
    setSelectedPkg(null);
    setFormError('');
    setUsePoints(false);
    setUseFreeQuota(false);
    setAcceptedBookingTerms(false);
  };

  const handleSlipFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setFormError('กรุณาเลือกไฟล์ภาพสลิปขนาดไม่เกิน 2MB');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setSlipImageDataUrl(dataUrl);
      setFormError('');
    } catch {
      setFormError('ไม่สามารถอ่านไฟล์ภาพสลิปได้');
    } finally {
      e.target.value = '';
    }
  };

  const canApplyFreeQuota = Boolean(
    member && freeQuotaRemaining > 0 && selectedPkg?.id === 'private-gypsy-basic',
  );
  const effectiveUseFreeQuota = canApplyFreeQuota && useFreeQuota;
  const modalVipDiscount = selectedPkg
    ? effectiveUseFreeQuota
      ? selectedPkg.price
      : Math.round(selectedPkg.price * vipRate)
    : 0;
  const modalAfterVip = selectedPkg ? Math.max(0, selectedPkg.price - modalVipDiscount) : 0;
  const maxRedeemablePoints = effectiveUseFreeQuota
    ? 0
    : Math.min(Math.floor(availablePoints / 100) * 100, modalAfterVip * 100);
  const modalPointsDiscount =
    !effectiveUseFreeQuota && usePoints ? Math.floor(maxRedeemablePoints / 100) : 0;
  const modalFinalPrice = effectiveUseFreeQuota
    ? 0
    : Math.max(0, modalAfterVip - modalPointsDiscount);
  const digitsOnly = (value?: string) => (value || '').replace(/\D/g, '');
  const isTestNoSlipPhone =
    digitsOnly(member?.contactChannel) === '0642644446' ||
    digitsOnly(contactInfo) === '0642644446' ||
    member?.memberId === 'MEM-TEACHER-TEST-0642644446';
  const requiresPaymentSlip = !effectiveUseFreeQuota && !isTestNoSlipPhone && modalFinalPrice > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    if (!name.trim() || !contactInfo.trim() || !preferredDate || !preferredSlot) {
      setFormError('กรุณากรอกชื่อ ช่องทางติดต่อ และเลือกวันที่กับช่วงเวลาที่ว่างอยู่ค่ะ');
      return;
    }

    if (requiresPaymentSlip && !slipImageDataUrl) {
      setFormError(
        `กรุณาแนบภาพสลิปโอนเงินตามรายการดูดวงที่เลือก (ยอด ฿${modalFinalPrice.toLocaleString('th-TH')}) ก่อนกดยืนยันการจองคิวค่ะ`,
      );
      return;
    }

    if (!acceptedBookingTerms) {
      setFormError('กรุณาติ๊กยอมรับเงื่อนไขการเลื่อนนัดล่วงหน้า 24 ชม. ข้อจำกัดความรับผิดชอบ และนโยบาย PDPA ก่อนยืนยันค่ะ');
      return;
    }

    setSubmitting(true);
    setFormError('');
    const pointsUsed = !effectiveUseFreeQuota && usePoints ? maxRedeemablePoints : 0;

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (memberToken) {
        headers.Authorization = `Bearer ${memberToken}`;
      }
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          packageId: selectedPkg.id,
          packageTitle: selectedPkg.title,
          duration: selectedPkg.duration,
          customerName: name.trim(),
          customerContact: contactInfo.trim(),
          memberId: member?.memberId,
          memberEmail: member?.email,
          useFreeQuota: effectiveUseFreeQuota,
          preferredDate,
          preferredSlot,
          topic: topic.trim(),
          paymentNote: paymentNote.trim(),
          slipImageDataUrl: effectiveUseFreeQuota ? undefined : slipImageDataUrl || undefined,
          originalPrice: selectedPkg.price,
          vipDiscount: modalVipDiscount,
          pointsUsed,
        }),
      });
      const data = (await res.json()) as {
        bookingRef?: string;
        finalPrice?: number;
        preferredDate?: string;
        preferredSlot?: string;
        usedFreeQuota?: boolean;
        freePrivateReadingTotal?: number;
        freePrivateReadingUsed?: number;
        freePrivateReadingRemaining?: number;
        createdMessage?: MemberInboxMessage;
        error?: string;
      };
      if (!res.ok || !data.bookingRef) {
        setFormError(data.error || 'ไม่สามารถส่งคำขอจองคิวได้ กรุณาลองใหม่');
        void fetchAvailability(viewYearMonth);
        return;
      }

      const finalPaid = data.finalPrice ?? modalFinalPrice;
      const bookedDate = data.preferredDate || preferredDate;
      const bookedSlot = data.preferredSlot || preferredSlot;
      setConfirmedInfo({
        ref: data.bookingRef,
        finalPrice: finalPaid,
        preferredDate: bookedDate,
        preferredSlot: bookedSlot,
        usedFreeQuota: Boolean(data.usedFreeQuota),
        freeTotal: data.freePrivateReadingTotal,
        freeUsed: data.freePrivateReadingUsed,
        freeRemaining: data.freePrivateReadingRemaining,
      });
      onBookingConfirmed(
        selectedPkg,
        name.trim(),
        pointsUsed,
        finalPaid,
        data.bookingRef,
        data.createdMessage,
      );
      const memberIdentifier = member?.email || member?.contactChannel || member?.memberId;
      if (memberIdentifier && onRefreshMemberProfile) {
        void onRefreshMemberProfile(memberIdentifier);
      }
      setTopic('');
      setPaymentNote('');
      setSlipImageDataUrl('');
      setUsePoints(false);
      setUseFreeQuota(false);
      // Immediately refresh live availability & member booking status list
      void fetchAvailability(viewYearMonth);
      void fetchMyBookings();
    } catch {
      setFormError('ไม่สามารถเชื่อมต่อระบบจองคิวได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const renderLiveCalendarAndSlots = (compact?: boolean) => (
    <div
      className={`rounded-2xl border border-[#D8D4F0] bg-white ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#3948B3]">
            ตารางวันและเวลาที่อาจารย์เปิดรับจอง (อัปเดตสดแบบเรียลไทม์)
          </p>
          <p className="mt-0.5 text-[11px] text-[#5B5385]">
            แตะเลือกวันที่ต้องการ เพื่อตรวจสอบช่วงเวลาที่ว่างและช่วงเวลาที่มีผู้จองแล้ว
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchAvailability(viewYearMonth)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4CCF2] bg-[#FAF8FF] px-2.5 text-[11px] font-semibold text-[#3948B3] hover:bg-[#EFEAFD]"
        >
          <RefreshCw className={`h-3 w-3 ${loadingSchedule ? 'animate-spin' : ''}`} />
          <span>อัปเดตล่าสุด</span>
        </button>
      </div>

      {/* Month navigation */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-[#ECE8F9] bg-[#F8F6FE] px-3 py-2">
        <button
          type="button"
          onClick={() => handleShiftMonth(-1)}
          aria-label="เดือนก่อนหน้า"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#382F70] shadow-2xs hover:bg-[#EFEAFD]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-display text-sm font-bold text-[#1F1947]">
          {THAI_MONTH_FULL[viewMonth - 1]} {viewYear + 543}
        </span>
        <button
          type="button"
          onClick={() => handleShiftMonth(1)}
          aria-label="เดือนถัดไป"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#382F70] shadow-2xs hover:bg-[#EFEAFD]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Legend */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#554D80]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
          ว่างพร้อมจอง
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
          เต็มแล้ว (มีผู้จองครบ)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
          ปิดรับจอง / ติดสอน
        </span>
      </div>

      {/* Calendar Grid */}
      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_SHORT.map((wd) => (
          <div key={wd} className="pb-1 text-[11px] font-semibold text-[#6E649B]">
            {wd}
          </div>
        ))}

        {calendarCells.map((cell, idx) => {
          if (cell.day === null || !cell.dateKey) {
            return <div key={`empty-${idx}`} className="h-11 rounded-lg" />;
          }
          const dayData = availability?.days[cell.dateKey];
          const isPast = cell.dateKey < todayDateKey;
          const isSelected = preferredDate === cell.dateKey;
          const isToday = cell.dateKey === todayDateKey;
          const isOpen = Boolean(dayData?.isDayOpen);
          const availCount = dayData?.availableCount ?? 0;
          const bookedCount = dayData?.bookedCount ?? 0;
          const isFullBooked = isOpen && availCount === 0 && bookedCount > 0;

          let toneClass =
            'border-[#E7E3F7] bg-[#F8F7FC] text-[#9A92BA]';
          if (!isPast) {
            if (isOpen && availCount > 0) {
              toneClass =
                'border-[#BCE5CB] bg-[#F2FCF5] text-[#14532D] hover:border-[#16A34A]';
            } else if (isFullBooked) {
              toneClass =
                'border-[#F5D08A] bg-[#FFFBEB] text-[#92400E] hover:border-[#D97706]';
            } else {
              toneClass =
                'border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] hover:border-[#CBD5E1]';
            }
          }

          return (
            <button
              key={cell.dateKey}
              type="button"
              disabled={isPast}
              onClick={() => setPreferredDate(cell.dateKey!)}
              className={`relative flex h-11 flex-col items-center justify-center rounded-xl border text-xs font-semibold tabular-nums transition-all disabled:cursor-not-allowed disabled:opacity-45 ${toneClass} ${
                isSelected ? 'ring-2 ring-[#4C1D95] ring-offset-1 shadow-xs' : ''
              }`}
            >
              <span className={isToday ? 'underline decoration-[#A83BB6] underline-offset-2' : ''}>
                {cell.day}
              </span>
              {!isPast && dayData && (
                <span className="mt-0.5 text-[9px] font-bold leading-none">
                  {isOpen && availCount > 0
                    ? `ว่าง ${availCount}`
                    : isFullBooked
                      ? 'เต็ม'
                      : 'ปิด'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Time Slots */}
      <div className="mt-4 border-t border-[#ECE8F9] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#1F1947]">
            ช่วงเวลาของวันที่ {formatThaiDateReadable(preferredDate)}
          </p>
          {selectedDayInfo && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                selectedDayInfo.availableCount > 0
                  ? 'bg-[#DCFCE7] text-[#166534]'
                  : selectedDayInfo.bookedCount > 0 && selectedDayInfo.isDayOpen
                    ? 'bg-[#FEF3C7] text-[#92400E]'
                    : 'bg-[#E2E8F0] text-[#475569]'
              }`}
            >
              {selectedDayInfo.availableCount > 0
                ? `เปิดรับจอง · ว่าง ${selectedDayInfo.availableCount}/${selectedDayInfo.totalSlots} รอบ`
                : selectedDayInfo.note || 'ไม่มีช่วงเวลาว่าง'}
            </span>
          )}
        </div>

        {selectedDayInfo && !selectedDayInfo.isDayOpen && selectedDayInfo.note && (
          <div className="mt-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-medium text-[#475569]">
            หมายเหตุจากอาจารย์: <strong>{selectedDayInfo.note}</strong> — กรุณาเลือกวันสีเขียวที่เปิดรับจองค่ะ
          </div>
        )}

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(selectedDayInfo?.slots ?? []).map((slotObj) => {
            const isAvailable = slotObj.status === 'available';
            const isBooked =
              slotObj.status === 'booked' || slotObj.status === 'pending_booked';
            const isPicked = isAvailable && preferredSlot === slotObj.slot;

            return (
              <button
                key={slotObj.slot}
                type="button"
                disabled={!isAvailable}
                onClick={() => {
                  if (isAvailable) setPreferredSlot(slotObj.slot);
                }}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  isPicked
                    ? 'border-[#4C1D95] bg-[#4C1D95] text-white shadow-sm'
                    : isAvailable
                      ? 'border-[#BCE5CB] bg-[#F3FCF6] text-[#14532D] hover:border-[#16A34A] hover:bg-[#E7F9ED]'
                      : isBooked
                        ? 'cursor-not-allowed border-[#F5D08A] bg-[#FFFBEB] text-[#92400E]'
                        : 'cursor-not-allowed border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold tabular-nums">{slotObj.slot}</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      isPicked
                        ? 'text-[#FCE8A6]'
                        : isAvailable
                          ? 'text-[#166534]'
                          : isBooked
                            ? 'text-[#B45309] font-semibold'
                            : 'text-[#64748B]'
                    }`}
                  >
                    {isPicked ? 'เลือกเวลานี้แล้ว ✓' : slotObj.label}
                  </p>
                </div>

                {isPicked ? (
                  <Check className="h-4 w-4 shrink-0 text-[#FCE8A6]" />
                ) : isAvailable ? (
                  <Clock className="h-4 w-4 shrink-0 text-[#16A34A]" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0 opacity-75" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="private-reading"
      className="theme-private scroll-mt-28 border-b-2 border-[#76C6D4] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#3948B3]">
            สนทนาส่วนตัวผ่าน LINE Call เสียง · ตรวจสอบคิวว่าง-คิวจองแล้วแบบเรียลไทม์
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
            ดูดวงส่วนตัว กับอาจารย์ (LINE Call เสียง)
          </h2>
          <p className="mt-2 text-base text-[#4B4376]">
            เลือกดูวันและเวลาที่อาจารย์เปิดรับจองด้านล่างได้ทันที ช่วงเวลาที่มีผู้จองและชำระเงินแล้วระบบจะล็อกแสดงว่า{' '}
            <strong>“มีผู้จองแล้ว”</strong> อัตโนมัติ (สามารถใช้แต้มสะสม 100 แต้ม = 1 บาท เป็นส่วนลดเพิ่มเติมได้)
          </p>
        </div>

        {/* VIP Free Private Consultation Quota Tracker Banner */}
        {freeQuotaTotal > 0 && (
          <div className="prism-dark-surface mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#8FD4DD]/40 p-5 text-white shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FCE8A6]">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#9EE8F0]">
                  สิทธิ์ดูดวงส่วนตัวแบบที่ 1 “ยิปซีโค้ช” ฟรี (45–60 นาที) ·{' '}
                  {membershipTierId === 'vip-yearly' || membershipTierId === 'vip-lifetime'
                    ? 'VIP รายปี (ฟรีเดือนละ 1 ครั้ง นาน 1 ปี)'
                    : 'VIP รายเดือน (ฟรี 1 ครั้ง)'}
                </p>
                <p className="mt-1 font-display text-base font-bold text-white">
                  ใช้สิทธิ์ไปแล้ว{' '}
                  <span className="tabular-nums text-[#FCE8A6]">
                    {freeQuotaUsed} / {freeQuotaTotal}
                  </span>{' '}
                  ครั้ง · คงเหลือสิทธิ์ฟรี{' '}
                  <span className="tabular-nums text-[#7AE8E0]">
                    {freeQuotaRemaining} ครั้ง
                  </span>
                </p>
                <p className="mt-1 text-xs text-white/80">
                  {freeQuotaRemaining > 0
                    ? 'เลือกวัน-เวลาที่ว่างด้านล่าง แล้วกดจองแพ็กเกจแบบที่ 1 “ยิปซีโค้ช” (ดูดวงพื้นฐานด้วยไพ่ยิปซี 45–60 นาที) เพื่อใช้สิทธิ์ฟรี 0 บาท ระบบจะบันทึกจำนวนสิทธิ์ที่เหลือให้อัตโนมัติค่ะ'
                    : 'คุณใช้สิทธิ์ดูดวงส่วนตัวฟรีครบตามรอบสมาชิกแล้ว ยังสามารถจองเพิ่มด้วยส่วนลดสมาชิก 10% ได้ตลอดค่ะ'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {freeQuotaTotal <= 3 ? (
                Array.from({ length: freeQuotaTotal }).map((_, i) => {
                  const isUsed = i < freeQuotaUsed;
                  return (
                    <div
                      key={i}
                      className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                        isUsed
                          ? 'border-white/20 bg-white/10 text-white/60 line-through'
                          : 'border-[#FCE8A6]/60 bg-[#FCE8A6]/15 text-[#FCE8A6]'
                      }`}
                    >
                      <Gift className="h-3.5 w-3.5" />
                      <span>ครั้งที่ {i + 1}</span>
                    </div>
                  );
                })
              ) : (
                <div className="flex h-10 items-center gap-2 rounded-xl border border-[#FCE8A6]/60 bg-[#FCE8A6]/15 px-3.5 text-xs font-semibold text-[#FCE8A6]">
                  <Gift className="h-4 w-4 shrink-0" />
                  <span className="tabular-nums">
                    เดือนละ 1 ครั้ง · เหลือ {freeQuotaRemaining}/{freeQuotaTotal} ครั้ง
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Automatic Booking Status & Private LINE Contact Card */}
        <div className="mt-7 rounded-2xl border border-[#C7B6EE] bg-gradient-to-br from-[#F7F3FF] via-white to-[#EEF9FB] p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#4C1D95] text-[#FDE68A] shadow-xs">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#6D28D9]">
                  ระบบแจ้งช่องทางติดต่ออัตโนมัติหลังยืนยันคิว
                </p>
                <h3 className="mt-0.5 text-base font-bold text-[#1F1947] sm:text-lg">
                  สถานะคิวดูดวงส่วนตัว &amp; ลิงก์ทักไลน์ส่วนตัวอาจารย์
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#554D80]">
                  เมื่ออาจารย์ยืนยันคิวของคุณแล้ว ระบบจะแสดงข้อความและปุ่มกดทักไลน์ส่วนตัวอาจารย์ขึ้นที่นี่โดยอัตโนมัติ (เฉพาะเจ้าของคิวที่ยืนยันแล้วเท่านั้น)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {memberToken && (
                <button
                  type="button"
                  onClick={() => void fetchMyBookings()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D4CCF2] bg-white px-3 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingMyBookings ? 'animate-spin' : ''}`} />
                  <span>อัปเดตสถานะคิว</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setLookupOpen((prev) => !prev);
                  setLookupError('');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#4C1D95] px-3.5 text-xs font-bold text-white hover:bg-[#3B1578]"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{lookupOpen ? 'ซ่อนช่องเช็กด้วยรหัสจอง' : 'เช็กคิวด้วยรหัสการจอง'}</span>
              </button>
            </div>
          </div>

          {myBookings.length > 0 && (
            <div className="mt-4 space-y-3">
              <p className="text-xs font-bold text-[#382F70]">รายการคิวนัดหมายของคุณ:</p>
              {myBookings.map(renderClientBookingCard)}
            </div>
          )}

          {lookupOpen && (
            <div className="mt-4 rounded-xl border border-[#DDD2F4] bg-white p-4">
              <form onSubmit={handleLookupBookingStatus} className="grid gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                  placeholder="รหัสการจอง เช่น JDT-BK-123456"
                  className="h-11 rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-xs text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={lookupContact}
                  onChange={(e) => setLookupContact(e.target.value)}
                  placeholder="เบอร์โทร หรือ LINE ID ที่ใช้จอง"
                  className="h-11 rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-xs text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={lookupBusy}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 text-xs font-bold text-white hover:bg-[#3B1578] disabled:opacity-50"
                >
                  <Search className="h-4 w-4" />
                  <span>{lookupBusy ? 'กำลังตรวจสอบ...' : 'ตรวจสอบสถานะคิว'}</span>
                </button>
              </form>

              {lookupError && (
                <p className="mt-2.5 text-xs font-semibold text-rose-700">{lookupError}</p>
              )}

              {lookupResult && <div className="mt-3">{renderClientBookingCard(lookupResult)}</div>}
            </div>
          )}
        </div>

        {/* Live Availability Preview Calendar right on the section */}
        <div className="mt-7">{renderLiveCalendarAndSlots(false)}</div>

        <div className="mt-9 grid gap-6 lg:grid-cols-3">
          {PRIVATE_PACKAGES.map((pkg) => (
            <article
              key={pkg.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-7 ${
                pkg.recommended
                  ? 'prism-dark-surface border-[#8FD4DD]/40 text-white shadow-md'
                  : 'border-[#DCD7F2] bg-white text-[#1F1947]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={
                      pkg.recommended ? 'font-medium text-[#F8DC88]' : 'font-medium text-[#6D28D9]'
                    }
                  >
                    {pkg.recommended ? 'แพ็กเกจแนะนำ' : 'นัดหมายส่วนตัว'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 tabular-nums ${
                      pkg.recommended ? 'text-white/80' : 'text-[#645382]'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {pkg.duration}
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-bold leading-snug">{pkg.title}</h3>
                <p
                  className={`mt-2 text-sm leading-relaxed ${
                    pkg.recommended ? 'text-white/85' : 'text-[#59487A]'
                  }`}
                >
                  {pkg.subtitle}
                </p>

                <div
                  className={`mt-5 flex items-center gap-2 border-y py-3 text-xs ${
                    pkg.recommended
                      ? 'border-white/15 text-white/85'
                      : 'border-[#EFEAF9] text-[#59487A]'
                  }`}
                >
                  <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                  <span>{pkg.method}</span>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm">
                  {pkg.includes.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          pkg.recommended ? 'text-[#F8DC88]' : 'text-[#5B21B6]'
                        }`}
                      />
                      <span className={pkg.recommended ? 'text-white/90' : 'text-[#3B2A5A]'}>
                        {inc}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 border-t border-current/10 pt-5">
                <div className="flex items-baseline justify-between">
                  <span
                    className={`text-xs ${pkg.recommended ? 'text-white/75' : 'text-[#645382]'}`}
                  >
                    {pkg.id === 'private-gypsy-basic' ? 'ค่าครูเริ่มต้น / ต่อครั้ง' : 'ค่าครู / ต่อครั้ง'}
                  </span>
                  <span
                    className={`font-display text-2xl font-bold tabular-nums ${
                      pkg.recommended ? 'text-[#F8DC88]' : 'text-[#241442]'
                    }`}
                  >
                    {pkg.id === 'private-gypsy-basic'
                      ? `เริ่มต้น ฿${pkg.price.toLocaleString('th-TH')}`
                      : `฿${pkg.price.toLocaleString('th-TH')}`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openModal(pkg)}
                  className={`mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all ${
                    pkg.recommended
                      ? 'bg-[#E8F8FA] text-[#175561] hover:bg-white'
                      : 'prism-gradient-btn text-white'
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  <span>
                    {preferredSlot
                      ? `จองคิว (${preferredSlot})`
                      : 'เลือกวัน-เวลาและจองคิว'}
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Private Booking Modal */}
      {selectedPkg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0D30]/60 p-3 sm:p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#DFD2F7] bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-[#EFEAF9] pb-4">
              <div>
                <p className="text-xs font-medium text-[#6D28D9]">จองคิวดูดวงส่วนตัวกับอาจารย์</p>
                <h3 id="booking-modal-title" className="mt-1 text-lg font-bold text-[#241442]">
                  {selectedPkg.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#645382]">
                  {selectedPkg.duration} · สนทนาส่วนตัวผ่าน LINE Call เสียง · ค่าครูปกติ ฿{selectedPkg.price.toLocaleString('th-TH')}
                </p>
              </div>
              <button
                type="button"
                aria-label="ปิดหน้าต่าง"
                onClick={closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#59487A] hover:bg-[#F3EEFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmedInfo ? (
              <div className="py-3 text-center space-y-4">
                <div className="animate-teacher-red-blink rounded-2xl border-2 border-[#FDE047] bg-[#DC2626] px-4 py-3 text-white shadow-md">
                  <p className="text-xs font-extrabold text-[#FEF08A]">
                    แจ้งเตือนด่วน · บันทึกข้อความลงกล่องแจ้งเตือนด้านบนสุดของแอปแล้ว!
                  </p>
                  <p className="mt-0.5 text-sm sm:text-base font-extrabold text-white">
                    ได้รับคำขอจองคิวดูดวงแล้ว ({confirmedInfo.ref})
                  </p>
                </div>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D] ring-4 ring-[#BBF7D0]">
                  <Check className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg sm:text-xl font-extrabold text-[#1F1947]">
                    ล็อกคิวและส่งคำขอจองเรียบร้อยแล้วค่ะ
                  </h4>
                  <p className="text-sm font-semibold text-[#59487A]">
                    รหัสอ้างอิงการจอง:{' '}
                    <span className="inline-block rounded-lg bg-[#F3EEFF] px-2.5 py-0.5 font-extrabold tabular-nums text-[#4C1D95]">
                      {confirmedInfo.ref}
                    </span>
                  </p>
                </div>

                <div className="mx-auto max-w-md rounded-2xl border-2 border-[#34D399] bg-[#ECFDF5] px-4 py-3.5 text-left text-sm text-[#064E3B] space-y-1.5 shadow-xs">
                  <p className="font-extrabold text-[#065F46]">
                    วันนัด: {formatThaiDateReadable(confirmedInfo.preferredDate)}
                  </p>
                  <p className="font-bold">
                    เวลา: {confirmedInfo.preferredSlot} (ระบบล็อกเวลานี้ให้คุณแล้ว)
                  </p>
                  <p className="font-semibold text-[#0F5963]">
                    ช่องทาง: สนทนาส่วนตัวผ่าน LINE Call เสียง
                  </p>
                  <p className="tabular-nums font-bold">
                    ยอดค่าครูสุทธิ:{' '}
                    <strong className="text-[#065F46]">
                      {confirmedInfo.usedFreeQuota
                        ? '฿0 (ใช้สิทธิ์ดูดวงส่วนตัวฟรี VIP)'
                        : `฿${confirmedInfo.finalPrice.toLocaleString('th-TH')}`}
                    </strong>
                  </p>
                  {confirmedInfo.usedFreeQuota && typeof confirmedInfo.freeTotal === 'number' && (
                    <p className="text-xs font-semibold text-[#166534]">
                      บันทึกสิทธิ์ฟรีในระบบแล้ว: ใช้ไป {confirmedInfo.freeUsed}/{confirmedInfo.freeTotal} ครั้ง · คงเหลือ {confirmedInfo.freeRemaining} ครั้ง
                    </p>
                  )}
                </div>

                {/* Direct High-Visibility LINE Contact CTA Right After Booking */}
                <div className="mx-auto max-w-md rounded-2xl border-2 border-[#06C755] bg-gradient-to-b from-[#F0FDF4] to-white p-4 text-center space-y-3 shadow-sm">
                  <p className="text-sm font-extrabold text-[#065F46]">
                    ขั้นตอนต่อไป · กดทักไลน์ติดต่ออาจารย์ได้เลยค่ะ
                  </p>
                  <p className="text-xs leading-relaxed text-[#374151]">
                    แตะปุ่มสีเขียวด้านล่างเพื่อทัก LINE <strong>@jitdermtae</strong> แจ้งรหัสจอง{' '}
                    <strong className="text-[#4C1D95]">{confirmedInfo.ref}</strong>{' '}
                    และเมื่ออาจารย์ยืนยันคิวแล้ว ระบบจะส่งลิงก์ไลน์ส่วนตัวอาจารย์แจ้งเตือนอีกครั้งในกล่องข้อความค่ะ
                  </p>
                  <a
                    href="https://lin.ee/5DMZK1r"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#06C755] hover:bg-[#05B14B] px-4 py-3 text-sm sm:text-base font-extrabold text-white shadow-md transition-transform active:scale-[0.99]"
                  >
                    <MessageCircle className="h-5 w-5 shrink-0" />
                    <span>ทักไลน์ติดต่ออาจารย์ (@jitdermtae) ทันที</span>
                    <ExternalLink className="h-4 w-4 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const summaryText = [
                        `แจ้งจองคิวดูดวงส่วนตัว (${confirmedInfo.ref})`,
                        `แพ็กเกจ: ${selectedPkg.title}`,
                        `วันนัด: ${formatThaiDateReadable(confirmedInfo.preferredDate)} เวลา ${confirmedInfo.preferredSlot}`,
                        confirmedInfo.usedFreeQuota
                          ? 'สิทธิ์: ใช้สิทธิ์ดูดวงส่วนตัวฟรี VIP'
                          : `ยอดค่าครูสุทธิ: ฿${confirmedInfo.finalPrice.toLocaleString('th-TH')}`,
                      ].join('\n');
                      void navigator.clipboard?.writeText(summaryText);
                      setCopiedLinkRef(confirmedInfo.ref);
                      window.setTimeout(() => setCopiedLinkRef(null), 2200);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-white hover:bg-[#ECFDF5] px-4 py-2 text-xs sm:text-sm font-bold text-[#065F46] cursor-pointer"
                  >
                    {copiedLinkRef === confirmedInfo.ref ? (
                      <>
                        <Check className="h-4 w-4 text-[#059669]" />
                        <span>คัดลอกรหัสจองเรียบร้อยแล้ว วางส่งใน LINE ได้เลยค่ะ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>คัดลอกรหัสจอง &amp; รายละเอียดนัด เพื่อส่งใน LINE</span>
                      </>
                    )}
                  </button>
                </div>

                {!confirmedInfo.usedFreeQuota && confirmedInfo.finalPrice > 0 && (
                  <div className="mx-auto max-w-md text-left space-y-2">
                    <p className="text-center text-xs leading-relaxed text-[#645382]">
                      หากยังไม่ได้แนบสลิปโอนเงิน สามารถโอนผ่านบัญชีไทยพาณิชย์/QR ด้านล่างแล้วส่งสลิปทาง LINE ด้านบนได้เลยค่ะ
                    </p>
                    <PaymentInfoCard amount={confirmedInfo.finalPrice} compact />
                  </div>
                )}

                <button
                  type="button"
                  onClick={closeModal}
                  className="mt-2 inline-flex min-h-[46px] w-full max-w-md items-center justify-center rounded-xl bg-[#4C1D95] px-6 text-sm font-bold text-white hover:bg-[#3B1578] cursor-pointer"
                >
                  รับทราบ · ปิดหน้าต่างนี้
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {/* Live Calendar & Slot Picker inside modal */}
                {renderLiveCalendarAndSlots(true)}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3B1F6B]">
                      ชื่อ-นามสกุล หรือ ชื่อเล่น *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="เช่น คุณพลอยใส"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3B1F6B]">
                      เบอร์โทรศัพท์ หรือ LINE ID *
                    </label>
                    <input
                      type="text"
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
                      placeholder="เช่น 08x-xxx-xxxx หรือ @lineid"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    หัวข้อที่อยากปรึกษาเพิ่มเติม (ไม่บังคับ)
                  </label>
                  <textarea
                    rows={2}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="เช่น การตัดสินใจเปลี่ยนงาน ความสัมพันธ์ หรือวันเดือนปีเกิดและเวลาเกิด"
                    className="mt-1.5 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Free VIP Private Reading Quota + Points Redemption & VIP Summary */}
                <div className="space-y-2.5 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
                  {canApplyFreeQuota && (
                    <label className="flex cursor-pointer items-start justify-between gap-2 rounded-xl border border-[#8FD4DD] bg-[#EAF8FA] p-3 text-xs">
                      <span className="flex items-start gap-2 font-semibold text-[#16515D]">
                        <input
                          type="checkbox"
                          checked={useFreeQuota}
                          onChange={(e) => {
                            setUseFreeQuota(e.target.checked);
                            if (e.target.checked) setUsePoints(false);
                          }}
                          className="mt-0.5 h-4 w-4 accent-[#248999]"
                        />
                        <span>
                          <span className="inline-flex items-center gap-1">
                            <Gift className="h-3.5 w-3.5 text-[#248999]" />
                            ใช้สิทธิ์ดูดวงแบบที่ 1 “ยิปซีโค้ช” ฟรีสำหรับสมาชิก VIP (คงเหลือ {freeQuotaRemaining}/{freeQuotaTotal} ครั้ง)
                          </span>
                          <span className="mt-0.5 block font-normal text-[#2D6975]">
                            {membershipTierId === 'vip-yearly' || membershipTierId === 'vip-lifetime'
                              ? 'สิทธิ์ VIP รายปี ใช้ได้เดือนละ 1 ครั้ง นาน 1 ปี ระบบจะบันทึกสิทธิ์คงเหลือให้อัตโนมัติ (ชำระ 0 บาท)'
                              : 'สิทธิ์ VIP รายเดือน ฟรี 1 ครั้ง ระบบจะบันทึกสิทธิ์คงเหลือให้อัตโนมัติ (ชำระ 0 บาท)'}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-[#166534]">
                        ฟรี ฿0
                      </span>
                    </label>
                  )}

                  {!effectiveUseFreeQuota && maxRedeemablePoints >= 100 && (
                    <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#241442]">
                        <input
                          type="checkbox"
                          checked={usePoints}
                          onChange={(e) => setUsePoints(e.target.checked)}
                          className="h-4 w-4 accent-[#4C1D95]"
                        />
                        <Coins className="h-3.5 w-3.5 text-[#C28A00]" />
                        ใช้แต้มสะสม {maxRedeemablePoints.toLocaleString('th-TH')} แต้ม (100 แต้ม = 1 บาท)
                      </span>
                      <span className="font-semibold tabular-nums text-[#1E6B3C]">
                        -฿{Math.floor(maxRedeemablePoints / 100).toLocaleString('th-TH')}
                      </span>
                    </label>
                  )}

                  <div className="space-y-1 border-t border-[#E5DDF5] pt-2 text-xs">
                    <div className="flex justify-between text-[#59487A]">
                      <span>วัน-เวลาที่เลือก</span>
                      <span className="font-semibold text-[#1F1947]">
                        {preferredSlot
                          ? `${formatThaiDateReadable(preferredDate)} · ${preferredSlot}`
                          : 'กรุณาเลือกช่วงเวลาที่ว่างด้านบน'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#59487A]">
                      <span>ค่าครูปกติ</span>
                      <span className="tabular-nums">
                        ฿{selectedPkg.price.toLocaleString('th-TH')}
                      </span>
                    </div>
                    {effectiveUseFreeQuota ? (
                      <div className="flex justify-between font-semibold text-[#166534]">
                        <span>ใช้สิทธิ์ดูดวงส่วนตัวฟรี VIP (ครั้งที่ {freeQuotaUsed + 1}/{freeQuotaTotal})</span>
                        <span className="tabular-nums">
                          -฿{selectedPkg.price.toLocaleString('th-TH')}
                        </span>
                      </div>
                    ) : (
                      <>
                        {modalVipDiscount > 0 && (
                          <div className="flex justify-between text-[#6D28D9]">
                            <span>ส่วนลดสมาชิก ({Math.round(vipRate * 100)}%)</span>
                            <span className="tabular-nums">
                              -฿{modalVipDiscount.toLocaleString('th-TH')}
                            </span>
                          </div>
                        )}
                        {modalPointsDiscount > 0 && (
                          <div className="flex justify-between text-[#1E6B3C]">
                            <span>ส่วนลดแต้มสะสม</span>
                            <span className="tabular-nums">
                              -฿{modalPointsDiscount.toLocaleString('th-TH')}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                    <div className="flex justify-between pt-1 text-sm font-bold text-[#241442]">
                      <span>ยอดค่าครูสุทธิ</span>
                      <span className="tabular-nums text-[#4C1D95]">
                        ฿{modalFinalPrice.toLocaleString('th-TH')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Temporary Test-Mode Notice strictly for 0642644446 */}
                {isTestNoSlipPhone && !effectiveUseFreeQuota && modalFinalPrice > 0 && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                    เปิดสิทธิ์ทดสอบเฉพาะเบอร์ <strong>0642644446</strong>: สามารถกดยืนยันจองคิวดูดวงได้ทันทีโดยไม่ต้องแนบสลิปโอนเงินค่ะ
                  </div>
                )}

                {/* SCB Bank & PromptPay QR Payment Info + Mandatory Slip Upload (hidden when using VIP free quota, test bypass, or 0 baht) */}
                {requiresPaymentSlip && (
                  <>
                    <PaymentInfoCard amount={modalFinalPrice} compact />

                    <div
                      className={`space-y-3 rounded-2xl border-2 p-3.5 ${
                        slipImageDataUrl
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : 'border-amber-300 bg-amber-50/50'
                      }`}
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#3B1F6B]">
                            แนบสลิปโอนเงินตามรายการที่เลือก{' '}
                            <span className="text-[#DC2626]">* (บังคับ)</span>
                          </label>
                          <label
                            className={`mt-1 flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-3 text-xs font-bold transition-colors ${
                              slipImageDataUrl
                                ? 'border-emerald-400 bg-white text-emerald-700 hover:bg-emerald-50'
                                : 'border-[#D97706] bg-white text-[#92400E] hover:bg-amber-50'
                            }`}
                          >
                            <Upload className="h-4 w-4 shrink-0" />
                            <span>
                              {slipImageDataUrl
                                ? 'แนบสลิปเรียบร้อย ✓ (แตะเปลี่ยนภาพ)'
                                : `เลือกภาพสลิปโอนเงิน (฿${modalFinalPrice.toLocaleString('th-TH')})`}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handleSlipFile}
                              className="hidden"
                            />
                          </label>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#3B1F6B]">
                            วัน-เวลาที่โอนค่าครู (ไม่บังคับ)
                          </label>
                          <input
                            type="text"
                            value={paymentNote}
                            onChange={(e) => setPaymentNote(e.target.value)}
                            placeholder="เช่น โอนแล้ว 14:20 น."
                            className="mt-1 h-11 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                          />
                        </div>
                      </div>

                      {slipImageDataUrl ? (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-white p-2.5">
                          <img
                            src={slipImageDataUrl}
                            alt="ตัวอย่างสลิปโอนเงินที่แนบ"
                            className="h-16 w-14 shrink-0 rounded-lg border border-emerald-200 object-cover"
                          />
                          <div className="min-w-0 flex-1 text-xs">
                            <p className="font-bold text-emerald-800">
                              แนบภาพสลิปโอนเงินเรียบร้อยแล้วค่ะ ✓
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#59487A]">
                              ภาพสลิปนี้จะส่งตรงไปให้ท่านอาจารย์ตรวจสอบก่อนกดยืนยันเวลาการจองค่ะ
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSlipImageDataUrl('')}
                            className="shrink-0 rounded-lg border border-[#FCA5A5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                          >
                            ลบภาพ
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] font-semibold text-[#92400E]">
                          * กรุณาโอนจองยอด{' '}
                          <strong>฿{modalFinalPrice.toLocaleString('th-TH')}</strong> ตามรายการ{' '}
                          <strong>{selectedPkg.title}</strong> และแนบภาพสลิปโอนเงินก่อน จึงจะกดปุ่มยืนยันการจองคิวได้ค่ะ
                        </p>
                      )}
                    </div>
                  </>
                )}

                {/* 24-hr Reschedule & PDPA / Disclaimer Consent */}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] p-3 text-[11px] leading-relaxed text-[#3B2A5A]">
                  <input
                    type="checkbox"
                    checked={acceptedBookingTerms}
                    onChange={(e) => setAcceptedBookingTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#4C1D95]"
                  />
                  <span>
                    ข้าพเจ้ารับทราบเงื่อนไขการจองคิว (หากต้องการเลื่อนนัดกรุณาแจ้งล่วงหน้าอย่างน้อย <strong>24 ชั่วโมง</strong> ทาง LINE OA @jitdermtae · ไม่คืนเงินค่าบริการเมื่อล็อกคิวแล้ว), รับทราบว่าคำทำนายและโค้ชชิ่งเป็นแนวทางปรัชญาและจิตวิทยาเพื่อพัฒนาตนเอง และยอมรับ{' '}
                    {onOpenLegalTerms ? (
                      <button
                        type="button"
                        onClick={onOpenLegalTerms}
                        className="font-bold text-[#4C1D95] underline hover:text-[#6D28D9]"
                      >
                        ข้อตกลงการใช้งานและ PDPA
                      </button>
                    ) : (
                      <strong>ข้อตกลงการใช้งานและ PDPA</strong>
                    )}
                  </span>
                </label>

                {formError && (
                  <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="h-11 rounded-xl border border-[#DDD2F4] px-4 text-sm font-medium text-[#59487A] hover:bg-[#FAF8FF]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !preferredSlot || (requiresPaymentSlip && !slipImageDataUrl)}
                    className="h-11 rounded-xl bg-[#F5C542] px-6 text-sm font-semibold text-[#241442] hover:bg-[#EAB62B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting
                      ? 'กำลังล็อกคิว...'
                      : effectiveUseFreeQuota
                        ? 'ยืนยันจองคิวด้วยสิทธิ์ฟรี (0 บาท)'
                        : requiresPaymentSlip && !slipImageDataUrl
                          ? 'กรุณาแนบสลิปโอนเงินก่อนยืนยันคิว'
                          : 'ยืนยันการจองคิว'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
