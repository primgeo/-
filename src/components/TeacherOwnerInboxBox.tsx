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
  RefreshCw,
  ShieldCheck,
  Star,
} from 'lucide-react';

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
  createdAt: string;
}

export interface TeacherPendingOrderItem {
  orderCode: string;
  customerName: string;
  customerContact: string;
  finalTotal: number;
  itemsSummary: string;
  hasSlip: boolean;
  createdAt: string;
}

export interface TeacherPendingMembershipItem {
  paymentCode: string;
  memberName: string;
  memberContact: string;
  tierName: string;
  amount: number;
  hasSlip: boolean;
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

interface TeacherOwnerInboxBoxProps {
  alerts: TeacherPendingAlertsData;
  onRefresh: () => void;
  onOpenBackofficeTab: (
    tab: TeacherBackofficeTargetTab,
    scheduleSubView?: 'schedule' | 'bookings',
  ) => void;
}

export const TeacherOwnerInboxBox: React.FC<TeacherOwnerInboxBoxProps> = ({
  alerts,
  onRefresh,
  onOpenBackofficeTab,
}) => {
  const [userCollapsed, setUserCollapsed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  if (!alerts.isTeacher) return null;

  const hasPending = alerts.totalPendingCount > 0;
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
          {/* Executive Header Row — Visually Distinct from Member Green Inbox */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5 ${
              hasPending
                ? 'bg-gradient-to-r from-[#991B1B] via-[#B91C1C] to-[#B45309] text-white'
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
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444] opacity-85" />
                      <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-[#DC2626] border border-white" />
                    </span>
                  </>
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-black/25 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#FEF08A]">
                    <ShieldCheck className="h-3 w-3" />
                    เฉพาะอาจารย์ (0858363555)
                  </span>
                  {hasPending ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF08A] px-2 py-0.5 text-[11px] font-extrabold text-[#991B1B] animate-pulse">
                      ● รออาจารย์อนุมัติ {alerts.totalPendingCount} รายการ
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#10B981]/25 px-2 py-0.5 text-[11px] font-bold text-[#A7F3D0]">
                      ✓ เคลียร์งานครบแล้ว
                    </span>
                  )}
                </div>
                <h2 className="mt-0.5 font-display text-sm font-extrabold sm:text-base">
                  {hasPending
                    ? 'กล่องข้อความสมาชิกที่ติดต่อเข้ามา / รออาจารย์กดอนุมัติ'
                    : 'กล่องงานอาจารย์ — รายการจากสมาชิกทั้งหมดอนุมัติครบแล้วค่ะ'}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/25 bg-white/12 px-2.5 text-xs font-bold text-white hover:bg-white/22 cursor-pointer"
                title="เช็กรายการใหม่ล่าสุด"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">เช็กใหม่</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onOpenBackofficeTab(primaryPendingTarget.tab, primaryPendingTarget.subView)
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold shadow-xs cursor-pointer ${
                  hasPending
                    ? 'bg-[#FEF08A] text-[#7F1D1D] hover:bg-[#FDE047]'
                    : 'bg-white text-[#3B1F6B] hover:bg-[#F5F0FF]'
                }`}
              >
                <span>{hasPending ? 'เข้าหลังบ้านกดอนุมัติทันที' : 'เปิดหลังบ้านอาจารย์'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setUserCollapsed((prev) => !prev)}
                aria-label={isExpanded ? 'ย่อกล่องงานอาจารย์' : 'ขยายกล่องงานอาจารย์'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/12 text-white hover:bg-white/22 cursor-pointer"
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
                  {alerts.pendingBookings.map((bk) => (
                    <div
                      key={bk.bookingRef}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#FCA5A5] bg-[#FFF8F6] px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                            ● คิวจองดูดวงใหม่
                          </span>
                          <span className="font-display text-xs font-extrabold text-[#4C1D95] tabular-nums">
                            {bk.bookingRef}
                          </span>
                          {bk.hasSlip && (
                            <span className="rounded-md bg-[#DBEAFE] px-1.5 py-0.5 text-[10px] font-bold text-[#1E40AF]">
                              แนบสลิปแล้ว
                            </span>
                          )}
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
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenBackofficeTab('schedule', 'bookings')}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] px-4 text-xs font-extrabold text-white shadow-sm cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>เปิดกดยืนยันคิวนี้</span>
                      </button>
                    </div>
                  ))}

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
    </section>
  );
};
