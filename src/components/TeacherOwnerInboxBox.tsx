import React, { useState } from 'react';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  KeyRound,
  MailOpen,
  RefreshCw,
  ShieldCheck,
  Star,
  X,
  ZoomIn,
} from 'lucide-react';

function isSafeImageDataUrl(value?: string): value is string {
  return (
    typeof value === 'string' &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
  );
}

export type TeacherBackofficeTargetTab =
  | 'overview'
  | 'schedule'
  | 'orders'
  | 'members'
  | 'reviews';

export interface TeacherPendingBookingItem {
  bookingRef: string;
  customerName: string;
  customerContact: string;
  preferredDate: string;
  preferredDateLabel: string;
  preferredSlot: string;
  packageTitle: string;
  finalPrice: number;
  usedFreeQuota: boolean;
  hasSlip: boolean;
  slipImageDataUrl?: string;
  paymentNote?: string;
  createdAt: string;
}

export interface TeacherPendingOrderItem {
  orderCode: string;
  customerName: string;
  customerContact: string;
  finalTotal: number;
  itemsSummary: string;
  hasSlip: boolean;
  slipImageDataUrl?: string;
  createdAt: string;
}

export interface TeacherPendingMembershipItem {
  paymentCode: string;
  memberName: string;
  memberContact: string;
  tierName: string;
  amount: number;
  hasSlip: boolean;
  slipImageDataUrl?: string;
  createdAt: string;
}

export interface TeacherPendingReviewItem {
  id: string;
  authorName: string;
  readingType: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface TeacherPinAlertItem {
  memberId: string;
  name: string;
  contactChannel: string;
  reason: string;
}

export interface TeacherPendingAlertsData {
  isTeacher: boolean;
  pendingBookingsCount: number;
  pendingOrdersCount: number;
  pendingMembershipsCount: number;
  pendingReviewsCount: number;
  pinAlertCount: number;
  totalPendingCount: number;
  latestPendingBooking: {
    bookingRef: string;
    customerName: string;
    customerContact: string;
    preferredDate: string;
    preferredSlot: string;
    packageTitle: string;
  } | null;
  pendingBookings: TeacherPendingBookingItem[];
  pendingOrders: TeacherPendingOrderItem[];
  pendingMemberships: TeacherPendingMembershipItem[];
  pendingReviews: TeacherPendingReviewItem[];
  pinAlertMembers: TeacherPinAlertItem[];
}

export const EMPTY_TEACHER_PENDING_ALERTS: TeacherPendingAlertsData = {
  isTeacher: false,
  pendingBookingsCount: 0,
  pendingOrdersCount: 0,
  pendingMembershipsCount: 0,
  pendingReviewsCount: 0,
  pinAlertCount: 0,
  totalPendingCount: 0,
  latestPendingBooking: null,
  pendingBookings: [],
  pendingOrders: [],
  pendingMemberships: [],
  pendingReviews: [],
  pinAlertMembers: [],
};

export interface TeacherStickyRedAlertBarProps {
  alerts: TeacherPendingAlertsData;
  unreadMessageCount?: number;
  onOpenTeacherInbox: () => void;
  onOpenBackofficeTab: (
    tab: TeacherBackofficeTargetTab,
    scheduleSubView?: 'schedule' | 'bookings',
  ) => void;
}

export const TeacherStickyRedAlertBar: React.FC<TeacherStickyRedAlertBarProps> = ({
  alerts,
  unreadMessageCount = 0,
  onOpenTeacherInbox,
  onOpenBackofficeTab,
}) => {
  const totalIncoming = alerts.totalPendingCount > 0 ? alerts.totalPendingCount : unreadMessageCount;
  if (!alerts.isTeacher || totalIncoming <= 0) return null;

  const firstBooking = alerts.pendingBookings[0];
  const firstOrder = alerts.pendingOrders[0];
  const firstMembership = alerts.pendingMemberships[0];

  const primaryTarget: { tab: TeacherBackofficeTargetTab; subView?: 'bookings' } =
    alerts.pendingBookingsCount > 0
      ? { tab: 'schedule', subView: 'bookings' }
      : alerts.pendingOrdersCount > 0
        ? { tab: 'orders' }
        : alerts.pendingMembershipsCount > 0
          ? { tab: 'overview' }
          : alerts.pendingReviewsCount > 0
            ? { tab: 'reviews' }
            : alerts.pinAlertCount > 0
              ? { tab: 'members' }
              : { tab: 'schedule', subView: 'bookings' };

  const latestText = firstBooking
    ? `คิวดูดวงใหม่: คุณ${firstBooking.customerName} (${firstBooking.preferredDateLabel} ${firstBooking.preferredSlot})`
    : firstOrder
      ? `สั่งซื้อใหม่: คุณ${firstOrder.customerName} · ฿${firstOrder.finalTotal.toLocaleString('th-TH')}`
      : firstMembership
        ? `แจ้งโอนสมัครสมาชิก: คุณ${firstMembership.memberName} (${firstMembership.tierName})`
        : alerts.pendingReviewsCount > 0
          ? `มีรีวิวใหม่รอตรวจ ${alerts.pendingReviewsCount} รายการ`
          : alerts.pinAlertCount > 0
            ? `มีสมาชิกขอปลดล็อก/รีเซ็ต PIN ${alerts.pinAlertCount} รายการ`
            : `มีข้อความแจ้งเตือนจากสมาชิกเข้าใหม่ ${unreadMessageCount} ข้อความ`;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="sticky top-[88px] sm:top-[102px] z-[35] animate-teacher-red-blink border-y-2 border-[#FDE047] bg-[#DC2626] px-3 py-2.5 text-white shadow-lg sm:px-6"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onOpenTeacherInbox}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF08A] text-[#991B1B] shadow-xs">
            <BellRing className="h-5 w-5 animate-bounce" />
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-90" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-[#FEF08A] border-2 border-[#991B1B]" />
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-extrabold text-[#FEF08A] leading-tight">
              แจ้งเตือนด่วนอาจารย์ · มีข้อความ/รายการจากสมาชิกเข้าใหม่ {totalIncoming} รายการ!
            </p>
            <p className="truncate text-xs sm:text-sm font-bold text-white mt-0.5">
              {latestText}
            </p>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <button
            type="button"
            onClick={onOpenTeacherInbox}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#FEF08A] bg-white px-3 py-1.5 text-xs font-extrabold text-[#991B1B] hover:bg-[#FEF2F2] shadow-xs cursor-pointer"
          >
            <BellRing className="h-3.5 w-3.5 shrink-0" />
            <span>เปิดกล่องข้อความ ({totalIncoming})</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenBackofficeTab(primaryTarget.tab, primaryTarget.subView)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] px-3 py-1.5 text-xs font-extrabold text-[#7F1D1D] shadow-xs cursor-pointer"
          >
            <span>เข้าหลังบ้านอนุมัติ</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface TeacherOwnerInboxBoxProps {
  alerts: TeacherPendingAlertsData;
  unreadMessageCount?: number;
  onRefresh: () => void;
  onOpenTeacherInbox?: () => void;
  onOpenBackofficeTab: (
    tab: TeacherBackofficeTargetTab,
    scheduleSubView?: 'schedule' | 'bookings',
  ) => void;
}

export const TeacherOwnerInboxBox: React.FC<TeacherOwnerInboxBoxProps> = ({
  alerts,
  unreadMessageCount = 0,
  onRefresh,
  onOpenTeacherInbox,
  onOpenBackofficeTab,
}) => {
  const [userCollapsed, setUserCollapsed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [previewSlip, setPreviewSlip] = useState<{ title: string; dataUrl: string } | null>(null);

  if (!alerts.isTeacher) return null;

  const hasPending = alerts.totalPendingCount > 0 || unreadMessageCount > 0;
  const totalAlertDisplayCount =
    alerts.totalPendingCount > 0 ? alerts.totalPendingCount : unreadMessageCount;
  // Auto-open whenever there are pending tasks unless teacher explicitly collapsed
  const isExpanded = hasPending ? !userCollapsed : !userCollapsed;

  const handleRefresh = () => {
    setRefreshing(true);
    onRefresh();
    window.setTimeout(() => setRefreshing(false), 700);
  };

  const categoryCards: Array<{
    key: string;
    label: string;
    count: number;
    icon: React.FC<{ className?: string }>;
    targetTab: TeacherBackofficeTargetTab;
    scheduleSubView?: 'bookings';
  }> = [
    {
      key: 'bookings',
      label: 'คิวจองดูดวง',
      count: alerts.pendingBookingsCount,
      icon: Calendar,
      targetTab: 'schedule',
      scheduleSubView: 'bookings',
    },
    {
      key: 'orders',
      label: 'สั่งซื้อ Ebook/สินค้า',
      count: alerts.pendingOrdersCount,
      icon: BookOpen,
      targetTab: 'orders',
    },
    {
      key: 'memberships',
      label: 'แจ้งโอนสมัครสมาชิก',
      count: alerts.pendingMembershipsCount,
      icon: Crown,
      targetTab: 'overview',
    },
    {
      key: 'reviews',
      label: 'รีวิวรอตรวจ',
      count: alerts.pendingReviewsCount,
      icon: Star,
      targetTab: 'reviews',
    },
  ];

  const primaryPendingTarget: {
    tab: TeacherBackofficeTargetTab;
    subView?: 'bookings';
  } =
    alerts.pendingBookingsCount > 0
      ? { tab: 'schedule', subView: 'bookings' }
      : alerts.pendingOrdersCount > 0
        ? { tab: 'orders' }
        : alerts.pendingMembershipsCount > 0
          ? { tab: 'overview' }
          : alerts.pendingReviewsCount > 0
            ? { tab: 'reviews' }
            : alerts.pinAlertCount > 0
              ? { tab: 'members' }
              : { tab: 'schedule', subView: 'bookings' };

  return (
    <section
      aria-label="กล่องข้อความและงานรออนุมัติเฉพาะอาจารย์"
      className={`border-b-2 px-3 py-3 sm:px-6 ${
        hasPending
          ? 'border-[#DC2626] bg-gradient-to-r from-[#450A0A] via-[#7F1D1D] to-[#78350F]'
          : 'border-[#D9A72A] bg-gradient-to-r from-[#24114A] via-[#3B1F6B] to-[#1E3A5F]'
      }`}
    >
      <div className="mx-auto max-w-[1280px]">
        <div
          className={`overflow-hidden rounded-2xl border-2 shadow-lg ${
            hasPending
              ? 'border-[#FDE047] bg-white'
              : 'border-[#F5C542]/60 bg-white/95'
          }`}
        >
          {/* Executive Header Row — Visually Distinct Red Blinking Header matching Desktop & Mobile */}
          <div
            className={`flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
              hasPending
                ? 'animate-teacher-red-blink bg-[#DC2626] text-white'
                : 'bg-gradient-to-r from-[#31165C] via-[#4C1D95] to-[#1E3A5F] text-white'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${
                  hasPending
                    ? 'bg-[#FEF08A] text-[#991B1B]'
                    : 'bg-[#10B981]/20 text-[#6EE7B7] border border-[#6EE7B7]/40'
                }`}
              >
                {hasPending ? (
                  <>
                    <BellRing className="h-5 w-5 animate-bounce" />
                    <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-90" />
                      <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-[#FEF08A] border-2 border-[#991B1B]" />
                    </span>
                  </>
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-black/30 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#FEF08A]">
                    <ShieldCheck className="h-3 w-3" />
                    เฉพาะอาจารย์ (0858363555)
                  </span>
                  {hasPending ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF08A] px-2 py-0.5 text-[11px] font-extrabold text-[#991B1B]">
                      ● มีข้อความ/รายการเข้าใหม่ {totalAlertDisplayCount} รายการ
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#10B981]/25 px-2 py-0.5 text-[11px] font-bold text-[#A7F3D0]">
                      ✓ เคลียร์งานครบแล้ว
                    </span>
                  )}
                </div>
                <h2 className="mt-0.5 font-display text-sm font-extrabold sm:text-base leading-snug">
                  {hasPending
                    ? 'กล่องข้อความสมาชิกที่ติดต่อเข้ามา / รออาจารย์กดอนุมัติ'
                    : 'กล่องงานอาจารย์ — รายการจากสมาชิกทั้งหมดอนุมัติครบแล้วค่ะ'}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
                title="เช็กรายการใหม่ล่าสุด"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>เช็กใหม่</span>
              </button>

              {onOpenTeacherInbox && (
                <button
                  type="button"
                  onClick={onOpenTeacherInbox}
                  className="inline-flex min-h-[40px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-[#FEF08A] bg-white px-3.5 text-xs font-extrabold text-[#991B1B] hover:bg-[#FEF2F2] shadow-xs cursor-pointer"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  <span>เปิดกล่องข้อความเต็มจอ</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onOpenBackofficeTab(primaryPendingTarget.tab, primaryPendingTarget.subView)
                }
                className={`inline-flex min-h-[40px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold shadow-xs cursor-pointer ${
                  hasPending
                    ? 'bg-[#FEF08A] text-[#7F1D1D] hover:bg-[#FDE047]'
                    : 'bg-white text-[#3B1F6B] hover:bg-[#F5F0FF]'
                }`}
              >
                <span>{hasPending ? 'เข้าหลังบ้านอนุมัติทันที' : 'เปิดหลังบ้านอาจารย์'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setUserCollapsed((prev) => !prev)}
                aria-label={isExpanded ? 'ย่อกล่องงานอาจารย์' : 'ขยายกล่องงานอาจารย์'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {isExpanded && (
            <div className="space-y-3.5 p-4 sm:p-5">
              {/* 4 Live Category Blinking Indicators */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {categoryCards.map((cat) => {
                  const Icon = cat.icon;
                  const active = cat.count > 0;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => onOpenBackofficeTab(cat.targetTab, cat.scheduleSubView)}
                      className={`group relative flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] shadow-xs hover:bg-[#FEE2E2]'
                          : 'border-[#D1FAE5] bg-[#F0FDF4] text-[#166534] hover:border-[#6EE7B7]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            active
                              ? 'bg-[#DC2626] text-white'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          <Icon className={`h-4 w-4 ${active ? 'animate-pulse' : ''}`} />
                          {active && (
                            <span className="absolute -top-1 -right-1 flex h-3 w-3">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444]" />
                              <span className="relative inline-flex h-3 w-3 rounded-full bg-[#DC2626] border border-white" />
                            </span>
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold">{cat.label}</p>
                          <p className="text-[11px] font-bold">
                            {active ? `รออนุมัติ ${cat.count}` : '✓ ครบแล้ว'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex min-w-[24px] h-6 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-extrabold tabular-nums ${
                          active
                            ? 'bg-[#DC2626] text-white animate-pulse'
                            : 'bg-[#DCFCE7] text-[#15803D]'
                        }`}
                      >
                        {active ? cat.count : '✓'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Pending Items Feed from Other Members */}
              {hasPending ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold text-[#7F1D1D]">
                    รายการจากสมาชิกที่กำลังรออาจารย์กดอนุมัติ (แตะเพื่อเปิดหน้านั้นทันที):
                  </p>

                  {/* Pending Bookings */}
                  {alerts.pendingBookings.map((bk) => {
                    const hasValidSlip = isSafeImageDataUrl(bk.slipImageDataUrl);
                    return (
                      <div
                        key={bk.bookingRef}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#FCA5A5] bg-[#FFF8F6] px-3.5 py-3"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          {hasValidSlip && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewSlip({
                                  title: `สลิปโอนจองคิว ${bk.bookingRef} · คุณ${bk.customerName} (฿${bk.finalPrice.toLocaleString('th-TH')})`,
                                  dataUrl: bk.slipImageDataUrl!,
                                })
                              }
                              title="แตะเพื่อขยายดูภาพสลิปเต็มจอ"
                              className="group relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-[#4C1D95]/30 bg-white shadow-xs cursor-pointer"
                            >
                              <img
                                src={bk.slipImageDataUrl}
                                alt={`สลิปโอนเงิน ${bk.bookingRef}`}
                                className="h-full w-full object-cover transition-transform group-hover:scale-105"
                              />
                              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-0.5 bg-[#241442]/80 py-0.5 text-[9px] font-bold text-white">
                                <ZoomIn className="h-2.5 w-2.5" />
                                <span>ดูสลิป</span>
                              </span>
                            </button>
                          )}
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                                ● คิวจองดูดวงใหม่
                              </span>
                              <span className="font-display text-xs font-extrabold text-[#4C1D95] tabular-nums">
                                {bk.bookingRef}
                              </span>
                              {hasValidSlip ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewSlip({
                                      title: `สลิปโอนจองคิว ${bk.bookingRef} · คุณ${bk.customerName} (฿${bk.finalPrice.toLocaleString('th-TH')})`,
                                      dataUrl: bk.slipImageDataUrl!,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-md bg-[#DBEAFE] px-1.5 py-0.5 text-[10px] font-bold text-[#1E40AF] hover:bg-[#BFDBFE] cursor-pointer"
                                >
                                  <ZoomIn className="h-3 w-3" />
                                  <span>แนบสลิปแล้ว · แตะขยายดู</span>
                                </button>
                              ) : !bk.usedFreeQuota && bk.finalPrice > 0 ? (
                                <span className="rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                                  ⚠ ยังไม่พบภาพสลิป
                                </span>
                              ) : null}
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-[#241442]">
                              คุณ{bk.customerName}{' '}
                              <span className="font-semibold text-[#5B21B6]">({bk.customerContact})</span>{' '}
                              · {bk.packageTitle}
                            </p>
                            <p className="text-xs font-semibold text-[#991B1B]">
                              วันนัด: {bk.preferredDateLabel} · เวลา {bk.preferredSlot} ·{' '}
                              {bk.usedFreeQuota
                                ? 'ใช้สิทธิ์ VIP ฟรี'
                                : `ยอด ฿${bk.finalPrice.toLocaleString('th-TH')}`}
                            </p>
                            {bk.paymentNote && (
                              <p className="text-[11px] font-medium text-[#166534]">
                                หมายเหตุการโอน: {bk.paymentNote}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenBackofficeTab('schedule', 'bookings')}
                          className="inline-flex min-h-[44px] w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] px-4 text-xs sm:text-sm font-extrabold text-white shadow-sm cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>เปิดตรวจสลิป &amp; ยืนยันคิว</span>
                        </button>
                      </div>
                    );
                  })}

                  {/* Pending Orders */}
                  {alerts.pendingOrders.map((ord) => (
                    <div
                      key={ord.orderCode}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#FCD34D] bg-[#FFFDF5] px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#D97706] px-2 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                            ● คำสั่งซื้อใหม่
                          </span>
                          <span className="font-display text-xs font-extrabold text-[#4C1D95] tabular-nums">
                            {ord.orderCode}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-[#241442]">
                          คุณ{ord.customerName} ({ord.customerContact}) · ฿
                          {ord.finalTotal.toLocaleString('th-TH')}
                        </p>
                        <p className="truncate text-xs text-[#59487A]">{ord.itemsSummary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenBackofficeTab('orders')}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] px-4 text-xs font-extrabold text-white shadow-sm cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>เปิดอนุมัติคำสั่งซื้อ</span>
                      </button>
                    </div>
                  ))}

                  {/* Pending Memberships */}
                  {alerts.pendingMemberships.map((pay) => (
                    <div
                      key={pay.paymentCode}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#C4B5FD] bg-[#FAF7FF] px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#6D28D9] px-2 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                            ● แจ้งโอนสมัครสมาชิก
                          </span>
                          <span className="font-display text-xs font-extrabold text-[#4C1D95] tabular-nums">
                            {pay.paymentCode}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-[#241442]">
                          คุณ{pay.memberName} ({pay.memberContact}) · {pay.tierName} · ฿
                          {pay.amount.toLocaleString('th-TH')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenBackofficeTab('overview')}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] px-4 text-xs font-extrabold text-white shadow-sm cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>เปิดอนุมัติสมาชิก</span>
                      </button>
                    </div>
                  ))}

                  {/* Pending Reviews */}
                  {alerts.pendingReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F9A8D4] bg-[#FFF5FA] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#BE185D] px-2 py-0.5 text-[11px] font-extrabold text-white">
                          ● รีวิวรอตรวจ ({rev.rating}★)
                        </span>
                        <p className="text-xs font-bold text-[#241442]">
                          {rev.authorName} · {rev.readingType}
                        </p>
                        <p className="truncate text-xs text-[#59487A]">“{rev.comment}”</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenBackofficeTab('reviews')}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#BE185D] hover:bg-[#9D174D] px-3.5 text-xs font-extrabold text-white cursor-pointer"
                      >
                        <span>ตรวจรีวิว</span>
                      </button>
                    </div>
                  ))}

                  {/* PIN Reset Requests */}
                  {alerts.pinAlertMembers.map((pm) => (
                    <div
                      key={pm.memberId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#EF4444] bg-[#FEF2F2] px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2 text-xs">
                        <KeyRound className="h-4 w-4 shrink-0 text-[#DC2626]" />
                        <p className="font-bold text-[#991B1B]">
                          ขอปลดล็อก/รีเซ็ต PIN: คุณ{pm.name} ({pm.contactChannel}) · {pm.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenBackofficeTab('members')}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] px-3.5 text-xs font-extrabold text-white cursor-pointer"
                      >
                        <span>ปลดล็อก PIN</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-[#D1FAE5] bg-[#F0FDF4] px-3.5 py-2.5 text-xs font-semibold text-[#166534]">
                  ✓ ขณะนี้ไม่มีคิวจองดูดวง คำสั่งซื้อ หรือแจ้งโอนสมาชิกค้างรออนุมัติค่ะ เมื่อมีสมาชิกทำรายการเข้ามาใหม่ กล่องนี้จะกระพริบสีแดงแจ้งเตือนให้อาจารย์เห็นทันทีค่ะ
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Payment Slip Lightbox for TeacherOwnerInboxBox */}
      {previewSlip && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={previewSlip.title}
          onClick={() => setPreviewSlip(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#EAE2F8] bg-[#241442] px-4 py-3 text-white">
              <p className="truncate text-xs sm:text-sm font-bold">{previewSlip.title}</p>
              <button
                type="button"
                onClick={() => setPreviewSlip(null)}
                aria-label="ปิดภาพสลิป"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-[#F8F5FF] p-3 text-center">
              <img
                src={previewSlip.dataUrl}
                alt={previewSlip.title}
                className="mx-auto max-h-[75vh] w-auto rounded-xl object-contain shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

/* ============================================================================
 * 2. Floating Teacher-Only Alert Popup (Strictly for 0858363555 — Distinct Crimson-Gold)
 *    Appears automatically on the front of the app even when NOT inside Backoffice
 * ============================================================================ */
interface TeacherFloatingAlertPopupProps {
  alerts: TeacherPendingAlertsData;
  visible: boolean;
  onDismiss: () => void;
  onOpenTeacherInbox: () => void;
  onOpenBackofficeTab: (
    tab: TeacherBackofficeTargetTab,
    scheduleSubView?: 'schedule' | 'bookings',
  ) => void;
}

export const TeacherFloatingAlertPopup: React.FC<TeacherFloatingAlertPopupProps> = ({
  alerts,
  visible,
  onDismiss,
  onOpenTeacherInbox,
  onOpenBackofficeTab,
}) => {
  if (!visible || !alerts.isTeacher || alerts.totalPendingCount <= 0) return null;

  const primaryTarget: { tab: TeacherBackofficeTargetTab; subView?: 'bookings' } =
    alerts.pendingBookingsCount > 0
      ? { tab: 'schedule', subView: 'bookings' }
      : alerts.pendingOrdersCount > 0
        ? { tab: 'orders' }
        : alerts.pendingMembershipsCount > 0
          ? { tab: 'overview' }
          : alerts.pendingReviewsCount > 0
            ? { tab: 'reviews' }
            : { tab: 'members' };

  const firstBooking = alerts.pendingBookings[0];
  const firstOrder = alerts.pendingOrders[0];
  const firstMembership = alerts.pendingMemberships[0];

  const headlineSummary = firstBooking
    ? `คิวจองดูดวงใหม่: คุณ${firstBooking.customerName} (${firstBooking.customerContact})`
    : firstOrder
      ? `คำสั่งซื้อใหม่: คุณ${firstOrder.customerName} · ฿${firstOrder.finalTotal.toLocaleString('th-TH')}`
      : firstMembership
        ? `แจ้งโอนสมัครสมาชิก: คุณ${firstMembership.memberName} · ${firstMembership.tierName}`
        : alerts.pendingReviewsCount > 0
          ? `มีรีวิวใหม่รอตรวจ ${alerts.pendingReviewsCount} รายการ`
          : `มีสมาชิกขอปลดล็อก/รีเซ็ต PIN ${alerts.pinAlertCount} รายการ`;

  const subDetailSummary = firstBooking
    ? `${firstBooking.packageTitle} · วันนัด ${firstBooking.preferredDateLabel} เวลา ${firstBooking.preferredSlot}`
    : firstOrder
      ? firstOrder.itemsSummary
      : firstMembership
        ? `ยอดโอน ฿${firstMembership.amount.toLocaleString('th-TH')} · รหัส ${firstMembership.paymentCode}`
        : 'แตะเปิดกล่องข้อความอาจารย์เพื่อดูรายละเอียด หรือเข้าหลังบ้านดำเนินการต่อได้เลยค่ะ';

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed bottom-3 left-3 right-3 z-[60] mx-auto max-w-lg sm:bottom-6 sm:left-auto sm:right-6"
    >
      <div className="overflow-hidden rounded-3xl border-2 border-[#FDE047] bg-white shadow-2xl">
        {/* Distinct Flashing Crimson-Gold Strip (Identical High-Visibility on Mobile & Desktop) */}
        <div className="animate-teacher-red-blink flex items-center justify-between gap-2 bg-[#DC2626] px-4 py-3 text-white">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF08A] text-[#991B1B]">
              <BellRing className="h-4 w-4 animate-bounce" />
              <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-[#FEF08A] border border-[#991B1B]" />
              </span>
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold tracking-wide text-[#FEF08A]">
                เฉพาะอาจารย์ (0858363555) · กล่องแจ้งเตือนด่วน
              </p>
              <p className="truncate text-xs sm:text-sm font-extrabold text-white">
                มีเรื่องจากสมาชิกรออาจารย์อนุมัติ {alerts.totalPendingCount} รายการ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="พับแถบแจ้งเตือนอาจารย์"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary Content */}
        <div className="space-y-3 p-4 sm:p-5">
          {/* Pending Topic Badges */}
          <div className="flex flex-wrap gap-1.5">
            {alerts.pendingBookingsCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-extrabold text-[#991B1B] animate-pulse">
                ● คิวดูดวง {alerts.pendingBookingsCount}
              </span>
            )}
            {alerts.pendingOrdersCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E] animate-pulse">
                ● สั่งซื้อ {alerts.pendingOrdersCount}
              </span>
            )}
            {alerts.pendingMembershipsCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#EDE9FE] px-2 py-0.5 text-[11px] font-extrabold text-[#5B21B6] animate-pulse">
                ● สมัครสมาชิก {alerts.pendingMembershipsCount}
              </span>
            )}
            {alerts.pendingReviewsCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FCE7F3] px-2 py-0.5 text-[11px] font-extrabold text-[#9D174D]">
                ● รีวิว {alerts.pendingReviewsCount}
              </span>
            )}
            {alerts.pinAlertCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-extrabold text-[#991B1B]">
                ● ปลดล็อก PIN {alerts.pinAlertCount}
              </span>
            )}
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-[#FECACA] bg-[#FFF8F6] px-3.5 py-2.5">
            {firstBooking && isSafeImageDataUrl(firstBooking.slipImageDataUrl) && (
              <button
                type="button"
                onClick={onOpenTeacherInbox}
                className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-[#4C1D95]/30 bg-white shadow-xs cursor-pointer"
                title="กดดูภาพสลิปโอนเงิน"
              >
                <img
                  src={firstBooking.slipImageDataUrl}
                  alt={`สลิป ${firstBooking.bookingRef}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 bg-[#241442]/80 py-0.5 text-center text-[8px] font-bold text-white">
                  สลิปโอน
                </span>
              </button>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-extrabold text-[#241442] leading-snug">
                {headlineSummary}
              </p>
              <p className="mt-1 text-xs font-medium text-[#7F1D1D] leading-relaxed">
                {subDetailSummary}
              </p>
              {firstBooking && isSafeImageDataUrl(firstBooking.slipImageDataUrl) && (
                <p className="mt-1 text-[11px] font-bold text-[#1E40AF]">
                  ✓ ลูกค้าแนบภาพสลิปโอนเงินมาแล้ว — แตะ “กดดูรายละเอียดทั้งหมด” เพื่อขยายตรวจสอบก่อนยืนยันคิวค่ะ
                </p>
              )}
            </div>
          </div>

          {/* 2 Clear Action Buttons: Inspect Details First OR Jump Straight to Backoffice */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenTeacherInbox}
              className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#B91C1C] bg-[#FFF5F5] hover:bg-[#FEE2E2] px-3.5 text-xs sm:text-sm font-extrabold text-[#991B1B] cursor-pointer"
            >
              <MailOpen className="h-4 w-4 shrink-0" />
              <span>กดดูรายละเอียดทั้งหมด</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onDismiss();
                onOpenBackofficeTab(primaryTarget.tab, primaryTarget.subView);
              }}
              className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B45309] hover:from-[#7F1D1D] hover:to-[#92400E] px-4 text-xs sm:text-sm font-extrabold text-[#FEF08A] shadow-sm cursor-pointer"
            >
              <span>เข้าหลังบ้านดำเนินการ</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Dedicated Teacher Inbox Modal (Strictly for 0858363555)
 *    Lets the teacher read all incoming member notifications cleanly BEFORE entering Backoffice
 * ============================================================================ */
interface TeacherInboxModalProps {
  isOpen: boolean;
  alerts: TeacherPendingAlertsData;
  onClose: () => void;
  onRefresh: () => void;
  onOpenBackofficeTab: (
    tab: TeacherBackofficeTargetTab,
    scheduleSubView?: 'schedule' | 'bookings',
  ) => void;
  onOpenGeneralMemberInbox?: () => void;
}

export const TeacherInboxModal: React.FC<TeacherInboxModalProps> = ({
  isOpen,
  alerts,
  onClose,
  onRefresh,
  onOpenBackofficeTab,
  onOpenGeneralMemberInbox,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [previewSlip, setPreviewSlip] = useState<{ title: string; dataUrl: string } | null>(null);

  if (!isOpen || !alerts.isTeacher) return null;

  const hasPending = alerts.totalPendingCount > 0;

  const handleRefresh = () => {
    setRefreshing(true);
    onRefresh();
    window.setTimeout(() => setRefreshing(false), 700);
  };

  const jumpToBackoffice = (
    tab: TeacherBackofficeTargetTab,
    scheduleSubView?: 'schedule' | 'bookings',
  ) => {
    onClose();
    onOpenBackofficeTab(tab, scheduleSubView);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1A0A0A]/65 p-0 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="กล่องข้อความแจ้งเตือนเฉพาะอาจารย์"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border-2 border-[#F5C542] bg-white shadow-2xl">
        {/* Executive Crimson-Gold Header */}
        <div
          className={`flex items-center justify-between gap-3 px-5 py-4 text-white ${
            hasPending
              ? 'bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#B45309]'
              : 'bg-gradient-to-r from-[#31165C] via-[#4C1D95] to-[#1E3A5F]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FEF08A] text-[#991B1B]">
              {hasPending ? (
                <BellRing className="h-5 w-5 animate-bounce" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-[#059669]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 rounded-md bg-black/25 px-2 py-0.5 text-[10px] font-bold text-[#FEF08A]">
                <ShieldCheck className="h-3 w-3" />
                กล่องข้อความเฉพาะอาจารย์ (0858363555)
              </p>
              <h3 className="mt-0.5 font-display text-base sm:text-lg font-extrabold truncate">
                {hasPending
                  ? `มีเรื่องจากสมาชิกรอดำเนินการ ${alerts.totalPendingCount} รายการ`
                  : 'เคลียร์งานจากสมาชิกครบทั้งหมดแล้วค่ะ ✓'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRefresh}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              title="เช็กรายการใหม่ล่าสุด"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดกล่องข้อความอาจารย์"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Pending Requests Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#FFFBF9]">
          {/* Quick Category Overview Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              {
                key: 'bookings',
                label: 'คิวจองดูดวง',
                count: alerts.pendingBookingsCount,
                tab: 'schedule' as TeacherBackofficeTargetTab,
                sub: 'bookings' as const,
              },
              {
                key: 'orders',
                label: 'สั่งซื้อสินค้า',
                count: alerts.pendingOrdersCount,
                tab: 'orders' as TeacherBackofficeTargetTab,
              },
              {
                key: 'memberships',
                label: 'สมัครสมาชิก',
                count: alerts.pendingMembershipsCount,
                tab: 'overview' as TeacherBackofficeTargetTab,
              },
              {
                key: 'reviews',
                label: 'รีวิวรอตรวจ',
                count: alerts.pendingReviewsCount,
                tab: 'reviews' as TeacherBackofficeTargetTab,
              },
            ].map((item) => {
              const active = item.count > 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => jumpToBackoffice(item.tab, item.sub)}
                  className={`rounded-xl border-2 px-3 py-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                      : 'border-[#D1FAE5] bg-[#F0FDF4] text-[#166534]'
                  }`}
                >
                  <p className="text-[11px] font-bold truncate">{item.label}</p>
                  <p
                    className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                      active ? 'animate-pulse' : ''
                    }`}
                  >
                    {active ? `● รอ ${item.count} รายการ` : '✓ ครบแล้ว'}
                  </p>
                </button>
              );
            })}
          </div>

          {!hasPending ? (
            <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-6 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#059669]" />
              <p className="text-base font-extrabold text-[#065F46]">
                ไม่มีรายการค้างรออนุมัติในขณะนี้ค่ะ
              </p>
              <p className="text-xs sm:text-sm text-[#047857]">
                เมื่อมีสมาชิกจองดูดวง สั่งซื้อ Ebook/ชุดไพ่ หรือแจ้งโอนสมัครสมาชิกเข้ามา ระบบจะเด้งแจ้งเตือนสีแดง-ทองให้ท่านอาจารย์ทราบที่นี่ทันทีค่ะ
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Pending Bookings */}
              {alerts.pendingBookings.map((bk) => {
                const hasValidSlip = isSafeImageDataUrl(bk.slipImageDataUrl);
                return (
                  <div
                    key={bk.bookingRef}
                    className="rounded-2xl border-2 border-[#FCA5A5] bg-white p-4 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                        ● จองคิวดูดวงใหม่
                      </span>
                      <span className="font-display text-xs font-extrabold text-[#4C1D95] tabular-nums">
                        รหัส {bk.bookingRef}
                      </span>
                    </div>
                    <div className="space-y-1 text-xs sm:text-sm text-[#241442]">
                      <p className="font-extrabold">
                        ผู้จอง: คุณ{bk.customerName}{' '}
                        <span className="text-[#5B21B6]">({bk.customerContact})</span>
                      </p>
                      <p className="font-semibold text-[#473866]">แพ็กเกจ: {bk.packageTitle}</p>
                      <p className="font-bold text-[#991B1B]">
                        วันนัด: {bk.preferredDateLabel} · เวลา {bk.preferredSlot} ·{' '}
                        {bk.usedFreeQuota
                          ? 'ใช้สิทธิ์ VIP ฟรี'
                          : `ยอด ฿${bk.finalPrice.toLocaleString('th-TH')}`}
                      </p>
                      {bk.paymentNote && (
                        <p className="text-xs font-medium text-[#166534]">
                          หมายเหตุการโอน: {bk.paymentNote}
                        </p>
                      )}
                    </div>

                    {/* Inline Payment Slip Verification Box inside Teacher Alert Modal */}
                    {hasValidSlip ? (
                      <div className="flex items-center gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewSlip({
                              title: `สลิปโอนจองคิว ${bk.bookingRef} · คุณ${bk.customerName} (฿${bk.finalPrice.toLocaleString('th-TH')})`,
                              dataUrl: bk.slipImageDataUrl!,
                            })
                          }
                          className="group relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-[#3B82F6]/40 bg-white shadow-xs cursor-pointer"
                        >
                          <img
                            src={bk.slipImageDataUrl}
                            alt={`สลิปโอนเงิน ${bk.bookingRef}`}
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          />
                          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-0.5 bg-[#1E3A8A]/85 py-0.5 text-[9px] font-bold text-white">
                            <ZoomIn className="h-2.5 w-2.5" />
                            <span>ขยายดู</span>
                          </span>
                        </button>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="text-xs font-extrabold text-[#1E3A8A]">
                            หลักฐานสลิปโอนเงินที่ลูกค้าแนบมา
                          </p>
                          <p className="text-[11px] text-[#1E40AF]">
                            ยอดที่ต้องโอน: <strong>฿{bk.finalPrice.toLocaleString('th-TH')}</strong> · แตะภาพเพื่อขยายตรวจสอบความถูกต้องก่อนเข้าหลังบ้านกดยืนยันคิวค่ะ
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewSlip({
                                title: `สลิปโอนจองคิว ${bk.bookingRef} · คุณ${bk.customerName} (฿${bk.finalPrice.toLocaleString('th-TH')})`,
                                dataUrl: bk.slipImageDataUrl!,
                              })
                            }
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 text-[11px] font-bold text-white hover:bg-[#1E40AF] cursor-pointer"
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                            <span>ขยายภาพสลิปเต็มจอ</span>
                          </button>
                        </div>
                      </div>
                    ) : !bk.usedFreeQuota && bk.finalPrice > 0 ? (
                      <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-[#92400E]">
                        ⚠ รายการนี้ยังไม่พบภาพสลิปโอนเงินแนบมา กรุณาตรวจสอบก่อนกดยืนยันคิวค่ะ
                      </p>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => jumpToBackoffice('schedule', 'bookings')}
                      className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-4 text-xs sm:text-sm font-extrabold text-white shadow-sm cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>เข้าหลังบ้านไปเช็กคิว &amp; กดยืนยันคิวนี้เลย →</span>
                    </button>
                  </div>
                );
              })}

              {/* Pending Orders */}
              {alerts.pendingOrders.map((ord) => (
                <div
                  key={ord.orderCode}
                  className="rounded-2xl border-2 border-[#FCD34D] bg-white p-4 shadow-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706] px-2.5 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                      ● สั่งซื้อสินค้า / Ebook ใหม่
                    </span>
                    <span className="font-display text-xs font-extrabold text-[#4C1D95] tabular-nums">
                      {ord.orderCode}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs sm:text-sm text-[#241442]">
                    <p className="font-extrabold">
                      ผู้สั่งซื้อ: คุณ{ord.customerName} ({ord.customerContact}) · ยอด ฿
                      {ord.finalTotal.toLocaleString('th-TH')}
                    </p>
                    <p className="text-xs text-[#59487A]">{ord.itemsSummary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToBackoffice('orders')}
                    className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>เข้าหลังบ้านไปตรวจสลิป &amp; อนุมัติคำสั่งซื้อนี้ →</span>
                  </button>
                </div>
              ))}

              {/* Pending Memberships */}
              {alerts.pendingMemberships.map((pay) => (
                <div
                  key={pay.paymentCode}
                  className="rounded-2xl border-2 border-[#C4B5FD] bg-white p-4 shadow-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6D28D9] px-2.5 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                      ● แจ้งโอนสมัครสมาชิก
                    </span>
                    <span className="font-display text-xs font-extrabold text-[#4C1D95] tabular-nums">
                      {pay.paymentCode}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#241442]">
                    คุณ{pay.memberName} ({pay.memberContact}) · {pay.tierName} · ยอด ฿
                    {pay.amount.toLocaleString('th-TH')}
                  </p>
                  <button
                    type="button"
                    onClick={() => jumpToBackoffice('overview')}
                    className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>เข้าหลังบ้านไปอนุมัติเปิดสิทธิ์สมาชิก →</span>
                  </button>
                </div>
              ))}

              {/* Pending Reviews */}
              {alerts.pendingReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-[#F9A8D4] bg-white p-3.5 space-y-2"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#BE185D] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                    ● รีวิวรอตรวจ ({rev.rating}★) · {rev.authorName}
                  </span>
                  <p className="text-xs text-[#473866]">“{rev.comment}”</p>
                  <button
                    type="button"
                    onClick={() => jumpToBackoffice('reviews')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#BE185D] hover:bg-[#9D174D] px-4 text-xs font-extrabold text-white cursor-pointer"
                  >
                    <span>เข้าหลังบ้านไปอนุมัติรีวิว →</span>
                  </button>
                </div>
              ))}

              {/* PIN Reset Alerts */}
              {alerts.pinAlertMembers.map((pm) => (
                <div
                  key={pm.memberId}
                  className="rounded-2xl border-2 border-[#EF4444] bg-[#FEF2F2] p-3.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#991B1B]">
                    <KeyRound className="h-4 w-4 shrink-0 text-[#DC2626]" />
                    <span>
                      ขอปลดล็อก/รีเซ็ต PIN: คุณ{pm.name} ({pm.contactChannel}) · {pm.reason}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToBackoffice('members')}
                    className="inline-flex h-9 items-center rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] px-3.5 text-xs font-extrabold text-white cursor-pointer"
                  >
                    <span>ปลดล็อก PIN →</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F3E8E2] bg-white px-5 py-3.5">
          {onOpenGeneralMemberInbox ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGeneralMemberInbox();
              }}
              className="text-xs font-semibold text-[#645382] hover:text-[#4C1D95] underline cursor-pointer"
            >
              ดูข้อความระบบทั่วไป
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#DDD6F3] bg-white px-4 text-xs font-bold text-[#4C1D95] hover:bg-[#F5F2FD] cursor-pointer"
            >
              ปิดหน้าต่าง
            </button>
            <button
              type="button"
              onClick={() =>
                jumpToBackoffice(
                  alerts.pendingBookingsCount > 0
                    ? 'schedule'
                    : alerts.pendingOrdersCount > 0
                      ? 'orders'
                      : alerts.pendingMembershipsCount > 0
                        ? 'overview'
                        : 'schedule',
                  'bookings',
                )
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7F1D1D] to-[#B45309] px-4 text-xs font-extrabold text-[#FEF08A] hover:from-[#991B1B] hover:to-[#92400E] cursor-pointer"
            >
              <span>เข้าสู่ระบบหลังบ้านอาจารย์</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Full-Screen Payment Slip Lightbox inside TeacherInboxModal */}
      {previewSlip && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={previewSlip.title}
          onClick={() => setPreviewSlip(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#EAE2F8] bg-[#241442] px-4 py-3 text-white">
              <p className="truncate text-xs sm:text-sm font-bold">{previewSlip.title}</p>
              <button
                type="button"
                onClick={() => setPreviewSlip(null)}
                aria-label="ปิดภาพสลิป"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-[#F8F5FF] p-3 text-center">
              <img
                src={previewSlip.dataUrl}
                alt={previewSlip.title}
                className="mx-auto max-h-[75vh] w-auto rounded-xl object-contain shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
