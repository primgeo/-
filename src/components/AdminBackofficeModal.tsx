import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Image as ImageIcon,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  PauseCircle,
  Receipt,
  RefreshCw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { PAYMENT_ACCOUNT_INFO } from '../data/assets';
import { EBOOK_PRODUCTS } from '../data/catalogData';
import { readFileAsDataUrl } from '../services/imageStore';
import { setConfiguredPublicAppUrl } from '../services/shareLink';
import {
  AdminDashboardStats,
  BookingScheduleConfig,
  EbookOrderRecord,
  MemberProfile,
  MembershipTier,
  OrderStatus,
  PrivateBookingRecord,
  ReviewItem,
  ReviewModerationStatus,
} from '../types/jitdermtae';
import { AdminAnnouncementsTab } from './AdminAnnouncementsTab';
import { AdminBookingScheduleTab } from './AdminBookingScheduleTab';
import { AdminMindProgrammingTab } from './AdminMindProgrammingTab';

export type AdminTab =
  | 'overview'
  | 'mind-programming'
  | 'schedule'
  | 'orders'
  | 'members'
  | 'referrals'
  | 'reviews'
  | 'announcements'
  | 'accounting'
  | 'tools';
type ToolsSubTab = 'ebook-links' | 'bookings' | 'site-editor';

interface AdminBackofficeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSiteEditor: () => void;
  onAdminSessionChange?: (isAuthenticated: boolean) => void;
  onOpenKnowledgeGuide?: () => void;
  initialTab?: AdminTab;
  initialScheduleSubView?: 'schedule' | 'bookings';
  onPendingDataChanged?: () => void;
}

const TIER_LABELS: Record<MembershipTier['id'], string> = {
  free: 'สมาชิกฟรี',
  basic: 'สมาชิกพื้นฐาน (99 บ.)',
  'vip-monthly': 'VIP รายเดือน (999 บ.)',
  'vip-yearly': 'VIP รายปี (6,999 บ.)',
  'vip-lifetime': 'VIP ตลอดชีพ (เดิม)',
};

function isSafeImageDataUrl(value?: string): value is string {
  return (
    typeof value === 'string' &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
  );
}

export const AdminBackofficeModal: React.FC<AdminBackofficeModalProps> = ({
  isOpen,
  onClose,
  onOpenSiteEditor,
  onAdminSessionChange,
  onOpenKnowledgeGuide,
  initialTab,
  initialScheduleSubView,
  onPendingDataChanged,
}) => {
  // Token kept strictly in React memory (never localStorage or sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'loading' | 'setup' | 'login'>('loading');
  const [authSource, setAuthSource] = useState<'env' | 'claimed' | 'unconfigured'>('unconfigured');

  // Auth inputs
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Back-office data
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab ?? 'overview');
  const [scheduleSubViewTarget, setScheduleSubViewTarget] = useState<'schedule' | 'bookings' | undefined>(
    initialScheduleSubView,
  );
  const [scheduleSubViewSeq, setScheduleSubViewSeq] = useState(0);
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>('ebook-links');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [orders, setOrders] = useState<EbookOrderRecord[]>([]);
  const [confirmResetPinMemberId, setConfirmResetPinMemberId] = useState<string | null>(null);
  const [bookings, setBookings] = useState<PrivateBookingRecord[]>([]);
  const [ebookLinks, setEbookLinks] = useState<Record<string, string>>({});
  const [adminReviews, setAdminReviews] = useState<ReviewItem[]>([]);
  const [bookingSchedule, setBookingSchedule] = useState<BookingScheduleConfig>({
    bookingMode: 'open-by-default',
    defaultSlots: [
      '10:00 – 11:30 น.',
      '11:30 – 13:00 น.',
      '13:00 – 14:30 น.',
      '14:30 – 16:00 น.',
      '16:00 – 17:30 น.',
      '17:30 – 19:00 น.',
      '19:00 – 20:30 น.',
      '20:30 – 22:00 น.',
      '22:00 – 23:30 น.',
    ],
    closedWeekdays: [],
    dateOverrides: {},
  });
  const [scheduleTodayKey, setScheduleTodayKey] = useState(() => {
    const bkk = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return bkk.toISOString().slice(0, 10);
  });
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [publicAppUrlInput, setPublicAppUrlInput] = useState('');
  const [publicAppUrlSaving, setPublicAppUrlSaving] = useState(false);

  // Drafts & filters
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [vipNoteDrafts, setVipNoteDrafts] = useState<Record<string, string>>({});
  const [memberNoteDrafts, setMemberNoteDrafts] = useState<Record<string, string>>({});
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [memberTierFilter, setMemberTierFilter] = useState<
    'all' | 'vip-paused' | MembershipTier['id']
  >('all');
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewModerationStatus>('all');

  // Payout modal state (individual payer default 0% WHT & month-end cutoff cycle)
  const [payoutTarget, setPayoutTarget] = useState<MemberProfile | null>(null);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutApplyWht, setPayoutApplyWht] = useState(false);
  const [payoutCutoffCycle, setPayoutCutoffCycle] = useState('');
  const [payoutRecipientBank, setPayoutRecipientBank] = useState('');
  const [payoutRecipientTaxId, setPayoutRecipientTaxId] = useState('');
  const [payoutRecipientTaxAddress, setPayoutRecipientTaxAddress] = useState('');
  const [payoutDate, setPayoutDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payoutNote, setPayoutNote] = useState('');
  const [payoutSlipDataUrl, setPayoutSlipDataUrl] = useState('');
  const [payoutBusy, setPayoutBusy] = useState(false);

  // Slip Lightbox preview
  const [previewSlip, setPreviewSlip] = useState<{ title: string; dataUrl: string } | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedBookingMsgRef, setCopiedBookingMsgRef] = useState<string | null>(null);

  const checkAdminStatus = useCallback(async () => {
    setAuthMode('loading');
    setAuthError('');
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json().catch(() => null)) as {
        configured?: boolean;
        source?: 'env' | 'claimed' | 'unconfigured';
      } | null;
      if (!res.ok || !data || typeof data.configured !== 'boolean') {
        setAuthMode('login');
        setAuthError('เซิร์ฟเวอร์ยังไม่พร้อมตอบกลับ กรุณารอสักครู่แล้วลองใหม่อีกครั้ง');
        return;
      }
      setAuthSource(data.source ?? 'unconfigured');
      setAuthMode(data.configured ? 'login' : 'setup');
    } catch {
      setAuthMode('login');
      setAuthError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์หลังบ้านได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');
    }
  }, []);

  const syncDraftsFromStats = useCallback((nextStats: AdminDashboardStats) => {
    setStats(nextStats);
    const nextVipNotes: Record<string, string> = {};
    for (const p of nextStats.membershipPayments) {
      nextVipNotes[p.paymentCode] = p.adminNote ?? '';
    }
    setVipNoteDrafts(nextVipNotes);

    const nextMemberNotes: Record<string, string> = {};
    for (const m of nextStats.members) {
      nextMemberNotes[m.memberId] = m.notes ?? '';
    }
    setMemberNoteDrafts(nextMemberNotes);
  }, []);

  const loadBackofficeData = useCallback(
    async (token: string) => {
      setLoadingData(true);
      setErrorMsg('');
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [statsRes, ordersRes, linksRes, bookingsRes, reviewsRes, scheduleRes, configRes] =
          await Promise.all([
            fetch('/api/admin/dashboard-stats', { headers }),
            fetch('/api/admin/orders', { headers }),
            fetch('/api/admin/ebook-links', { headers }),
            fetch('/api/admin/bookings', { headers }),
            fetch('/api/admin/reviews', { headers }),
            fetch('/api/admin/booking-schedule', { headers }),
            fetch('/api/admin/public-config', { headers }),
          ]);

        if (
          statsRes.status === 401 ||
          ordersRes.status === 401 ||
          linksRes.status === 401 ||
          bookingsRes.status === 401 ||
          reviewsRes.status === 401 ||
          scheduleRes.status === 401 ||
          configRes.status === 401
        ) {
          setAdminToken(null);
          setAuthError('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
          return;
        }

        const statsJson = (await statsRes.json()) as AdminDashboardStats;
        const ordersJson = (await ordersRes.json()) as { orders?: EbookOrderRecord[] };
        const linksJson = (await linksRes.json()) as { ebookLinks?: Record<string, string> };
        const bookingsJson = (await bookingsRes.json()) as { bookings?: PrivateBookingRecord[] };
        const reviewsJson = (await reviewsRes.json()) as { reviews?: ReviewItem[] };
        const scheduleJson = (await scheduleRes.json()) as {
          schedule?: BookingScheduleConfig;
          todayDateKey?: string;
        };
        const configJson = (await configRes.json()) as { publicAppUrl?: string };

        syncDraftsFromStats(statsJson);

        const fetchedOrders = ordersJson.orders ?? [];
        setOrders(fetchedOrders);
        setEbookLinks(linksJson.ebookLinks ?? {});
        setBookings(bookingsJson.bookings ?? []);
        setAdminReviews(reviewsJson.reviews ?? []);
        if (scheduleJson.schedule) setBookingSchedule(scheduleJson.schedule);
        if (scheduleJson.todayDateKey) setScheduleTodayKey(scheduleJson.todayDateKey);
        setPublicAppUrlInput(configJson.publicAppUrl ?? '');
        setConfiguredPublicAppUrl(configJson.publicAppUrl ?? '');

        const nextNotes: Record<string, string> = {};
        for (const ord of fetchedOrders) {
          nextNotes[ord.orderCode] = ord.adminNote ?? '';
        }
        setNoteDrafts(nextNotes);
      } catch {
        setErrorMsg('ไม่สามารถโหลดข้อมูลหลังบ้านได้ กรุณาลองใหม่อีกครั้ง');
      } finally {
        setLoadingData(false);
      }
    },
    [syncDraftsFromStats],
  );

  const lastNotifCountRef = useRef<number | null>(null);

  useEffect(() => {
    onAdminSessionChange?.(Boolean(adminToken));
  }, [adminToken, onAdminSessionChange]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTab) {
      setActiveTab(initialTab);
    }
    if (initialScheduleSubView) {
      setScheduleSubViewTarget(initialScheduleSubView);
      setScheduleSubViewSeq((s) => s + 1);
    }
    if (adminToken) {
      loadBackofficeData(adminToken);
    } else {
      checkAdminStatus();
    }
  }, [isOpen, adminToken, initialTab, initialScheduleSubView, checkAdminStatus, loadBackofficeData]);

  // Live 30-second background polling while Backoffice is open so new slips, Ebook orders, and bookings alert automatically
  useEffect(() => {
    if (!isOpen || !adminToken) return;
    const poll = async () => {
      try {
        const res = await fetch('/api/admin/notifications-summary', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!res.ok) return;
        const summary = (await res.json()) as { totalPending?: number };
        const nextTotal = summary.totalPending ?? 0;
        if (lastNotifCountRef.current !== null && nextTotal !== lastNotifCountRef.current) {
          void loadBackofficeData(adminToken);
        }
        lastNotifCountRef.current = nextTotal;
      } catch {
        // Non-blocking background poll
      }
    };
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void poll();
      }
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, [isOpen, adminToken, loadBackofficeData]);

  if (!isOpen) return null;

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const trimmed = passwordInput.trim();
    const trimmedConfirm = confirmPasswordInput.trim();
    if (trimmed.length < 8) {
      setAuthError('กรุณาตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (trimmed !== trimmedConfirm) {
      setAuthError('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: trimmed }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'ไม่สามารถตั้งค่ารหัสผ่านได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setShowPassword(false);
      setAdminToken(data.token);
      setAuthSource('claimed');
      setStatusMsg('ตั้งค่ารหัสผ่านหลังบ้านและเข้าสู่ระบบเรียบร้อยแล้ว');
    } catch {
      setAuthError('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passwordInput.trim()) {
      setAuthError('กรุณากรอกรหัสผ่านอาจารย์');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(
          data.error ||
            'รหัสผ่านไม่ถูกต้อง กรุณากดปุ่มรูปตาเพื่อตรวจสอบตัวอักษร หรือตั้งค่า ADMIN_PASSCODE ใน Settings → Secrets',
        );
        return;
      }
      setPasswordInput('');
      setShowPassword(false);
      setAdminToken(data.token);
      setStatusMsg('');
    } catch {
      setAuthError('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => undefined);
    }
    setAdminToken(null);
    setPasswordInput('');
    setConfirmPasswordInput('');
    setShowPassword(false);
    setStatusMsg('');
    setErrorMsg('');
    onClose();
  };

  const downloadCsvWithAuth = async (endpoint: string, fallbackFilename: string) => {
    if (!adminToken) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        setErrorMsg('ไม่สามารถส่งออกไฟล์ CSV ได้ กรุณาลองใหม่');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatusMsg(`ดาวน์โหลดไฟล์ ${fallbackFilename} เรียบร้อยแล้ว (เปิดใน Excel ได้ทันที)`);
    } catch {
      setErrorMsg('ไม่สามารถส่งออกไฟล์ CSV ได้');
    }
  };

  const handleUpdateMembershipPaymentStatus = async (paymentCode: string, status: OrderStatus) => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch(
        `/api/admin/membership-payments/${encodeURIComponent(paymentCode)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            status,
            adminNote: vipNoteDrafts[paymentCode] ?? '',
          }),
        },
      );
      const data = (await res.json()) as {
        stats?: AdminDashboardStats;
        error?: string;
      };
      if (!res.ok || !data.stats) {
        setErrorMsg(data.error || 'ไม่สามารถอัปเดตสถานะการสมัครสมาชิกได้');
        return;
      }
      syncDraftsFromStats(data.stats);
      onPendingDataChanged?.();
      if (status === 'approved') {
        setStatusMsg(
          `อนุมัติรายการ ${paymentCode} เรียบร้อยแล้ว — เปิดสิทธิ์สมาชิก ปลดล็อกคลังความรู้ 2027 ครบทั้ง 11 บท และเพิ่มโบนัสแต้มให้อัตโนมัติทันที`,
        );
      } else if (status === 'rejected') {
        setStatusMsg(`ปฏิเสธรายการสมัครสมาชิก ${paymentCode} และปรับสิทธิ์กลับเป็นสมาชิกฟรีแล้ว`);
      } else {
        setStatusMsg(`ปรับรายการ ${paymentCode} กลับเป็นสถานะรออนุมัติแล้ว`);
      }
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดในการอัปเดตสถานะสมาชิก');
    }
  };

  const handleUpdateOrderStatus = async (orderCode: string, status: OrderStatus) => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderCode)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          status,
          adminNote: noteDrafts[orderCode] ?? '',
        }),
      });
      const data = (await res.json()) as { order?: EbookOrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'ไม่สามารถอัปเดตสถานะได้');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.orderCode === orderCode ? data.order! : o)));
      // Refresh dashboard stats so accounting ledger & referral 10% update immediately
      await loadBackofficeData(adminToken);
      onPendingDataChanged?.();
      if (status === 'approved') {
        setStatusMsg(`อนุมัติคำสั่งซื้อ ${orderCode} และบันทึกลงบัญชีรายรับเรียบร้อยแล้ว`);
      } else if (status === 'rejected') {
        setStatusMsg(`ปฏิเสธคำสั่งซื้อ ${orderCode} แล้ว`);
      } else {
        setStatusMsg(`ปรับคำสั่งซื้อ ${orderCode} กลับเป็นสถานะรออนุมัติแล้ว`);
      }
    } catch {
      setErrorMsg('ไม่สามารถบันทึกสถานะคำสั่งซื้อได้');
    }
  };

  const handleSaveMemberNote = async (memberId: string) => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/members/${encodeURIComponent(memberId)}/notes`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ notes: memberNoteDrafts[memberId] ?? '' }),
      });
      const data = (await res.json()) as { member?: MemberProfile; error?: string };
      if (!res.ok || !data.member) {
        setErrorMsg(data.error || 'ไม่สามารถบันทึกข้อมูล CRM ได้');
        return;
      }
      setStats((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.map((m) => (m.memberId === memberId ? data.member! : m)),
            }
          : prev,
      );
      setStatusMsg(`บันทึกประวัติ CRM ของ ${data.member.name} เรียบร้อยแล้ว`);
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดในการบันทึกข้อมูล CRM');
    }
  };

  const handleResetMemberPin = async (memberId: string) => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/members/${encodeURIComponent(memberId)}/reset-pin`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = (await res.json()) as { member?: MemberProfile; error?: string };
      if (!res.ok || !data.member) {
        setErrorMsg(data.error || 'ไม่สามารถรีเซ็ต PIN ของสมาชิกได้');
        return;
      }
      setStats((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.map((m) => (m.memberId === memberId ? data.member! : m)),
            }
          : prev,
      );
      setConfirmResetPinMemberId(null);
      onPendingDataChanged?.();
      setStatusMsg(
        `รีเซ็ตรหัส PIN ของ ${data.member.name} เรียบร้อยแล้ว — สมาชิกสามารถตั้งรหัส PIN 6 หลักใหม่ได้ทันทีเมื่อเข้าสู่ระบบค่ะ`,
      );
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดในการรีเซ็ต PIN สมาชิก');
    }
  };

  const openPayoutModal = (member: MemberProfile) => {
    const cycleMonth =
      stats?.payoutSchedule.closedCycleMonth || new Date().toISOString().slice(0, 7);
    const defaultGross =
      member.closedCycleUnpaid > 0 ? member.closedCycleUnpaid : member.unpaidCommission;
    setPayoutTarget(member);
    setPayoutAmount(defaultGross.toFixed(2));
    setPayoutApplyWht(false);
    setPayoutCutoffCycle(cycleMonth);
    const defaultBank = [
      member.payoutBankName,
      member.payoutAccountNumber,
      member.payoutAccountName,
    ]
      .filter(Boolean)
      .join(' · ');
    setPayoutRecipientBank(defaultBank);
    setPayoutRecipientTaxId(member.taxId || '');
    setPayoutRecipientTaxAddress(member.taxAddress || '');
    setPayoutDate(new Date().toISOString().slice(0, 10));
    setPayoutNote(
      `โอนค่าแนะนำ 10% รอบสิ้นเดือน ${stats?.payoutSchedule.closedCycleLabel || cycleMonth} (กำหนดจ่ายวันที่ 10)`,
    );
    setPayoutSlipDataUrl('');
    setErrorMsg('');
  };

  const handlePayoutSlipChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setErrorMsg('กรุณาเลือกไฟล์ภาพสลิปแบบ JPG, PNG หรือ WEBP เท่านั้น');
      return;
    }
    if (file.size > 2.4 * 1024 * 1024) {
      setErrorMsg('ไฟล์ภาพสลิปต้องมีขนาดไม่เกิน 2.4 MB');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPayoutSlipDataUrl(dataUrl);
      setErrorMsg('');
    } catch {
      setErrorMsg('ไม่สามารถอ่านไฟล์ภาพสลิปได้');
    }
  };

  const payoutGrossNum = Math.max(0, Math.round((Number(payoutAmount) || 0) * 100) / 100);
  const payoutWhtNum = payoutApplyWht ? Math.round(payoutGrossNum * 3) / 100 : 0;
  const payoutNetNum = Math.round((payoutGrossNum - payoutWhtNum) * 100) / 100;

  const handleSubmitPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !payoutTarget) return;
    const numericAmount = payoutGrossNum;
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg('กรุณากรอกยอดค่าแนะนำก่อนหักให้ถูกต้อง');
      return;
    }
    if (!payoutRecipientBank.trim()) {
      setErrorMsg('กรุณาระบุชื่อธนาคารและเลขบัญชีของผู้รับเงิน');
      return;
    }
    if (!payoutSlipDataUrl) {
      setErrorMsg('กรุณาแนบภาพสลิปการโอนจากธนาคารไทยพาณิชย์ เพื่อเก็บเป็นหลักฐานภาษี');
      return;
    }

    setPayoutBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/payouts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          referrerMemberId: payoutTarget.memberId,
          grossAmount: numericAmount,
          applyWithholdingTax: payoutApplyWht,
          cutoffCycle: payoutCutoffCycle,
          recipientBankInfo: payoutRecipientBank.trim(),
          recipientTaxId: payoutRecipientTaxId.trim(),
          recipientTaxAddress: payoutRecipientTaxAddress.trim(),
          transferDate: payoutDate,
          note: payoutNote.trim(),
          slipImageDataUrl: payoutSlipDataUrl,
        }),
      });
      const data = (await res.json()) as {
        stats?: AdminDashboardStats;
        error?: string;
      };
      if (!res.ok || !data.stats) {
        setErrorMsg(data.error || 'ไม่สามารถบันทึกการโอนค่าแนะนำได้');
        return;
      }
      syncDraftsFromStats(data.stats);
      setStatusMsg(
        `บันทึกการโอนให้ ${payoutTarget.name} สำเร็จ — ยอดก่อนหัก ฿${numericAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })} · หัก ณ ที่จ่าย ฿${payoutWhtNum.toLocaleString('th-TH', { minimumFractionDigits: 2 })} · โอนสุทธิ ฿${payoutNetNum.toLocaleString('th-TH', { minimumFractionDigits: 2 })}`,
      );
      setPayoutTarget(null);
      setPayoutSlipDataUrl('');
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดระหว่างบันทึกการโอนค่าแนะนำ');
    } finally {
      setPayoutBusy(false);
    }
  };

  const handleSaveEbookLinks = async () => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/ebook-links', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ ebookLinks }),
      });
      const data = (await res.json()) as { ebookLinks?: Record<string, string>; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'ไม่สามารถบันทึกลิงก์ Ebook ได้');
        return;
      }
      if (data.ebookLinks) setEbookLinks(data.ebookLinks);
      setStatusMsg('บันทึกลิงก์ดาวน์โหลด Ebook ทั้งหมดเรียบร้อยแล้ว');
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดระหว่างบันทึกลิงก์ Ebook');
    }
  };

  const handleUpdateBookingStatus = async (
    bookingRef: string,
    status: PrivateBookingRecord['status'],
  ) => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingRef)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { booking?: PrivateBookingRecord; error?: string };
      if (!res.ok || !data.booking) {
        setErrorMsg(data.error || 'ไม่สามารถอัปเดตสถานะการจองได้');
        return;
      }
      setBookings((prev) => prev.map((b) => (b.bookingRef === bookingRef ? data.booking! : b)));
      await loadBackofficeData(adminToken);
      onPendingDataChanged?.();
      setStatusMsg(
        status === 'confirmed'
          ? `✓ ยืนยันคิว ${bookingRef} เรียบร้อยแล้ว! ระบบหยุดแจ้งเตือนกระพริบและส่งลิงก์ไลน์ส่วนตัวให้ลูกค้าทันทีแล้วค่ะ`
          : status === 'completed'
            ? `✓ ปิดคิว ${bookingRef} เสร็จสมบูรณ์ และส่งข้อความขอบคุณให้ลูกค้าแล้วค่ะ`
            : status === 'cancelled'
              ? `ยกเลิกคิว ${bookingRef} และคืนช่วงเวลาว่างบนปฏิทินแล้วค่ะ`
              : `อัปเดตสถานะการจอง ${bookingRef} เรียบร้อยแล้ว`,
      );
    } catch {
      setErrorMsg('ไม่สามารถอัปเดตสถานะการจองได้');
    }
  };

  const handleSaveBookingSchedule = async (nextSchedule: BookingScheduleConfig) => {
    if (!adminToken) return;
    setScheduleSaving(true);
    setStatusMsg('');
    setErrorMsg('');
    // Optimistically update UI so mobile taps feel instantaneous
    setBookingSchedule(nextSchedule);
    try {
      const res = await fetch('/api/admin/booking-schedule', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ schedule: nextSchedule }),
      });
      const data = (await res.json()) as {
        schedule?: BookingScheduleConfig;
        todayDateKey?: string;
        error?: string;
      };
      if (!res.ok || !data.schedule) {
        setErrorMsg(data.error || 'ไม่สามารถบันทึกตารางเวลาได้');
        return;
      }
      setBookingSchedule(data.schedule);
      if (data.todayDateKey) setScheduleTodayKey(data.todayDateKey);
      setStatusMsg('บันทึกตารางวัน-เวลาเรียบร้อยแล้ว! หน้าจองคิวของลูกค้าอัปเดตทันทีค่ะ');
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเพื่อบันทึกตารางเวลาได้');
    } finally {
      setScheduleSaving(false);
    }
  };

  const handleSavePublicAppUrl = async () => {
    if (!adminToken) return;
    setPublicAppUrlSaving(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/public-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ publicAppUrl: publicAppUrlInput.trim() }),
      });
      const data = (await res.json()) as { publicAppUrl?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'ไม่สามารถบันทึกลิงก์แอปสาธารณะได้');
        return;
      }
      const saved = data.publicAppUrl ?? '';
      setPublicAppUrlInput(saved);
      setConfiguredPublicAppUrl(saved);
      setStatusMsg(
        saved
          ? 'บันทึกลิงก์แอปสาธารณะเรียบร้อยแล้ว! ปุ่มแชร์ข้อคิดและชวนเพื่อนจะใช้ลิงก์นี้ทันทีค่ะ'
          : 'ล้างลิงก์กำหนดเองแล้ว ระบบจะใช้ลิงก์อัตโนมัติของแอปค่ะ',
      );
    } catch {
      setErrorMsg('ไม่สามารถบันทึกลิงก์แอปสาธารณะได้');
    } finally {
      setPublicAppUrlSaving(false);
    }
  };

  const handleUpdateReviewStatus = async (reviewId: string, status: ReviewModerationStatus) => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as {
        review?: ReviewItem;
        newlyRewardedPoints?: number;
        error?: string;
      };
      if (!res.ok || !data.review) {
        setErrorMsg(data.error || 'ไม่สามารถอัปเดตสถานะรีวิวได้');
        return;
      }
      setAdminReviews((prev) => prev.map((r) => (r.id === reviewId ? data.review! : r)));
      onPendingDataChanged?.();
      if (status === 'approved') {
        const bonusNote =
          data.newlyRewardedPoints && data.newlyRewardedPoints > 0
            ? ` และเพิ่ม +${data.newlyRewardedPoints} แต้มให้ผู้เขียนแล้ว`
            : '';
        setStatusMsg(`อนุมัติเปิดรีวิวขึ้นกระดานสาธารณะเรียบร้อยแล้ว${bonusNote}`);
      } else if (status === 'hidden') {
        setStatusMsg('ปิดซ่อนรีวิวจากหน้าสาธารณะเรียบร้อยแล้ว');
      } else {
        setStatusMsg('ย้ายรีวิวกลับเป็นสถานะรออนุมัติเรียบร้อยแล้ว');
      }
    } catch {
      setErrorMsg('ไม่สามารถอัปเดตสถานะรีวิวได้');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!adminToken) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        setErrorMsg('ไม่สามารถลบรีวิวได้');
        return;
      }
      setAdminReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setStatusMsg('ลบรีวิวออกจากระบบเรียบร้อยแล้ว');
    } catch {
      setErrorMsg('ไม่สามารถลบรีวิวได้');
    }
  };

  const pendingVipCount =
    stats?.membershipPayments.filter((p) => p.status === 'pending').length ?? 0;
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const pendingReviewsCount = adminReviews.filter((r) => r.status === 'pending').length;
  const eligibleAlertsCount = stats?.eligiblePayoutAlerts.length ?? 0;

  const pausedVipMembers = (stats?.members ?? []).filter(
    (m) => m.vipRenewalStatus === 'paused',
  );
  const pinAlertMembers = (stats?.members ?? []).filter((m) =>
    Boolean(m.pinLocked || m.pinResetRequestedAt),
  );
  const totalLivePendingAlerts =
    pendingVipCount +
    pendingOrdersCount +
    pendingBookingsCount +
    pendingReviewsCount +
    pinAlertMembers.length +
    eligibleAlertsCount;

  const filteredOrders = (
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter)
  )
    .slice()
    .sort((a, b) => {
      const rank = (s: OrderStatus) => (s === 'pending' ? 0 : s === 'approved' ? 1 : 2);
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : b.createdAt.localeCompare(a.createdAt);
    });
  const sortedMembershipPayments = (stats?.membershipPayments ?? [])
    .slice()
    .sort((a, b) => {
      const rank = (s: OrderStatus) => (s === 'pending' ? 0 : s === 'approved' ? 1 : 2);
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : b.createdAt.localeCompare(a.createdAt);
    });
  const filteredMembers =
    !stats
      ? []
      : memberTierFilter === 'all'
        ? stats.members
        : memberTierFilter === 'vip-paused'
          ? pausedVipMembers
          : stats.members.filter((m) => m.tierId === memberTierFilter);
  const filteredReviews =
    reviewFilter === 'all'
      ? adminReviews
      : adminReviews.filter((r) => (r.status ?? 'approved') === reviewFilter);

  const activeReferrers = (stats?.members ?? []).filter(
    (m) => m.referralCode || m.totalEarnedCommission > 0 || m.referredCount > 0,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ระบบหลังบ้านอาจารย์ จิตเดิมแท้"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0D30]/70 p-2 sm:p-4 backdrop-blur-xs"
    >
      {!adminToken ? (
        /* ================= AUTH GATE (SETUP OR LOGIN) ================= */
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#DFD2F7] bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#EAE2F8] bg-[#3B1F6B] px-6 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <Lock className="h-5 w-5 text-[#F8DC88]" />
              <div>
                <h2 className="font-display text-base font-bold">พื้นที่หลังบ้านอาจารย์</h2>
                <p className="text-[11px] text-[#E3D4FA]">สำหรับผู้ดูแลระบบจิตเดิมแท้เท่านั้น</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="ปิดหน้าต่าง"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6">
            {authMode === 'loading' ? (
              <p className="py-6 text-center text-sm text-[#59487A]">กำลังตรวจสอบสถานะระบบ...</p>
            ) : authMode === 'setup' ? (
              <form onSubmit={handleFirstRunSetup} className="space-y-4">
                <div className="rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] p-3.5 text-xs leading-relaxed text-[#473866]">
                  <p className="font-semibold text-[#3B1F6B]">
                    ตั้งรหัสผ่านหลังบ้านครั้งแรก (ทำเพียงครั้งเดียว)
                  </p>
                  <p className="mt-1">
                    กรอกรหัสผ่านที่อาจารย์ต้องการใช้งาน ระบบจะเข้ารหัสเก็บไว้อย่างปลอดภัยบนเซิร์ฟเวอร์และล็อกหน้าตั้งค่านี้ทันที
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    รหัสผ่านที่ต้องการตั้ง (อย่างน้อย 8 ตัวอักษร)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoFocus
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      autoComplete="new-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="กรอกรหัสผ่านของอาจารย์"
                      className="h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] pl-3.5 pr-11 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#6A578F] hover:bg-[#EFE7FC] hover:text-[#3B1F6B]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    ยืนยันรหัสผ่านอีกครั้ง
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      autoComplete="new-password"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="กรอกรหัสผ่านเดิมซ้ำอีกครั้ง"
                      className="h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] pl-3.5 pr-11 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#6A578F] hover:bg-[#EFE7FC] hover:text-[#3B1F6B]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4C1D95] text-sm font-semibold text-white hover:bg-[#3B1578] disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>{authBusy ? 'กำลังบันทึก...' : 'ตั้งรหัสผ่านและเข้าสู่หลังบ้าน'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    กรอกรหัสผ่านอาจารย์เพื่อเข้าสู่หลังบ้าน
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoFocus
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      autoComplete="current-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="กรอกรหัสผ่านอาจารย์"
                      className="h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] pl-3.5 pr-11 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#6A578F] hover:bg-[#EFE7FC] hover:text-[#3B1F6B]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#6B5A8E]">
                    แตะไอคอนรูปตาด้านขวาเพื่อตรวจสอบภาษาและตัวพิมพ์ใหญ่-เล็กบนมือถือ
                  </p>
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-medium leading-relaxed text-[#B91C1C]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4C1D95] text-sm font-semibold text-white hover:bg-[#3B1578] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{authBusy ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบหลังบ้าน'}</span>
                </button>

                <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3 text-[11px] leading-relaxed text-[#59487A]">
                  {authSource === 'env' ? (
                    <p>
                      ระบบกำลังใช้รหัสผ่านถาวรจาก{' '}
                      <strong className="font-semibold text-[#3B1F6B]">ADMIN_PASSCODE</strong>{' '}
                      (Settings → Secrets) สามารถใช้เข้าสู่ระบบได้ทั้งคอมพิวเตอร์และมือถือค่ะ
                    </p>
                  ) : (
                    <p>
                      <strong className="font-semibold text-[#3B1F6B]">
                        เคล็ดลับสำหรับเว็บที่เผยแพร่แล้ว:
                      </strong>{' '}
                      หากเข้าไม่ได้หรือจำรหัสเดิมไม่ได้ ให้ตั้งค่า{' '}
                      <strong className="font-semibold text-[#3B1F6B]">ADMIN_PASSCODE</strong> ใน AI
                      Studio → <strong>Settings → Secrets</strong> แล้วกดอัปเดตเผยแพร่เว็บอีกครั้ง
                      ระบบจะใช้รหัสผ่านนั้นอย่างถาวรทั้งบนคอมพิวเตอร์และมือถือค่ะ
                    </p>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        /* ================= AUTHENTICATED TEACHER BACK-OFFICE ================= */
        <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#DFD2F7] bg-white shadow-2xl">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE2F8] bg-[#3B1F6B] px-5 py-4 text-white sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-[#F8DC88]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold">
                  ระบบหลังบ้านอาจารย์ — จิตเดิมแท้ (JITDERMTAE)
                </h2>
                <p className="text-xs text-[#E3D4FA]">
                  สถิติสมาชิก CRM · บัญชีรายรับ-ภาษี · ค่าแนะนำ 10% (แจ้งเตือน ≥500 บ.) · อนุมัติคำสั่งซื้อ
                  {authSource === 'env' ? ' · Secrets' : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenKnowledgeGuide && (
                <button
                  type="button"
                  onClick={onOpenKnowledgeGuide}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#FCE8A6]/60 bg-white/15 px-3 text-xs font-semibold text-[#FCE8A6] hover:bg-white/25"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>อ่านคู่มือ 11 บท (สิทธิ์อาจารย์)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => loadBackofficeData(adminToken)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/12 px-3 text-xs font-semibold text-white hover:bg-white/20"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span>รีเฟรช</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>

          {/* Unified Real-Time Backoffice Notification Center Strip — Blinking Red when Pending, Calm Green when All Done */}
          {totalLivePendingAlerts > 0 ? (
            <div className="flex flex-wrap items-center gap-2 border-b-2 border-[#FCA5A5] bg-gradient-to-r from-[#FEF2F2] via-[#FFFBEB] to-[#FEF2F2] px-5 py-3 text-xs sm:px-6">
              <span className="inline-flex items-center gap-2 font-extrabold text-[#991B1B]">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444]" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-[#DC2626]" />
                </span>
                <span>รายการรออาจารย์อนุมัติ ({totalLivePendingAlerts} รายการ · กดแล้วจะหยุดกระพริบ):</span>
              </span>

              {pendingBookingsCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('schedule');
                    setScheduleSubViewTarget('bookings');
                    setScheduleSubViewSeq((s) => s + 1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-1.5 font-extrabold text-white shadow-sm hover:bg-[#B91C1C] animate-pulse cursor-pointer"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>● กดอนุมัติคิวดูดวง ({pendingBookingsCount})</span>
                </button>
              )}
              {pendingOrdersCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderFilter('pending');
                    setActiveTab('orders');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3 py-1.5 font-extrabold text-white shadow-sm hover:bg-[#B45309] animate-pulse cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>● อนุมัติคำสั่งซื้อ ({pendingOrdersCount})</span>
                </button>
              )}
              {pendingVipCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-3 py-1.5 font-extrabold text-white shadow-sm hover:bg-[#5B21B6] animate-pulse cursor-pointer"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>● อนุมัติสมัครสมาชิก ({pendingVipCount})</span>
                </button>
              )}
              {pendingReviewsCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewFilter('pending');
                    setActiveTab('reviews');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#BE185D] px-3 py-1.5 font-extrabold text-white shadow-sm hover:bg-[#9D174D] animate-pulse cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>● อนุมัติรีวิว ({pendingReviewsCount})</span>
                </button>
              )}
              {pinAlertMembers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('members')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-1.5 font-extrabold text-white shadow-sm hover:bg-[#B91C1C] animate-pulse cursor-pointer"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>● ปลดล็อก PIN ({pinAlertMembers.length})</span>
                </button>
              )}
              {eligibleAlertsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('referrals')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E6B3C] px-3 py-1.5 font-extrabold text-white shadow-sm hover:bg-[#16532E] cursor-pointer"
                >
                  <Gift className="h-3.5 w-3.5" />
                  <span>ค่าแนะนำครบ 500 บ. ({eligibleAlertsCount})</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A7F3D0] bg-[#ECFDF5] px-5 py-2.5 text-xs text-[#065F46] sm:px-6">
              <span className="inline-flex items-center gap-2 font-extrabold">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                <span>✓ อนุมัติและจัดการรายการค้างครบทั้งหมดแล้วค่ะ (ไม่มีคิวหรือคำสั่งซื้อค้าง)</span>
              </span>
            </div>
          )}

          {/* Pending Paid Membership Notification Banner (Basic 99 THB & VIP) */}
          {pendingVipCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8C5F5] bg-[#F5EEFF] px-5 py-3 text-xs text-[#3B1F6B] sm:px-6">
              <div className="flex items-center gap-2.5">
                <Crown className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                <div>
                  <span className="font-bold">
                    แจ้งเตือนรายการสมัครสมาชิกใหม่ {pendingVipCount} รายการ รอตรวจสอบสลิปและกดอนุมัติ:
                  </span>{' '}
                  เมื่ออาจารย์กดอนุมัติ ระบบจะปลดล็อกคู่มือหาเงิน 2027 ครบทั้ง 11 บท (ปลดรูปกุญแจทั้งหมด) ให้สมาชิกทันที
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="rounded-lg bg-[#5B21B6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4C1D95]"
              >
                ไปตรวจสอบ &amp; กดอนุมัติ
              </button>
            </div>
          )}

          {/* ≥ 500 THB Payout Alert Banner (Month-End Cutoff -> Pay on 10th · Individual Payer 100%) */}
          {stats && stats.eligiblePayoutAlerts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3D999] bg-[#FFFBEB] px-5 py-3 text-xs text-[#78350F] sm:px-6">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                <div>
                  <span className="font-bold">
                    แจ้งเตือนค่าแนะนำครบ 500 บ. (ตัดยอดสิ้นเดือน {stats.payoutSchedule.closedCycleLabel} · จ่ายวันที่ 10 · โอนเต็มจำนวน 100%):
                  </span>{' '}
                  {stats.eligiblePayoutAlerts
                    .map((a) =>
                      a.eligibleForCyclePayout
                        ? `${a.name} พร้อมจ่ายรอบนี้ ฿${a.closedCycleUnpaid.toLocaleString('th-TH', { minimumFractionDigits: 2 })} (โอนเต็มจำนวน 100% = ฿${a.estimatedNetTransfer.toLocaleString('th-TH', { minimumFractionDigits: 2 })})`
                        : `${a.name} สะสมรวม ฿${a.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })} (รอตัดรอบสิ้นเดือน ${stats.payoutSchedule.currentMonthLabel})`,
                    )
                    .join(' · ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('referrals')}
                className="rounded-lg bg-[#D97706] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B45309]"
              >
                ไปหน้าคำนวณจ่าย &amp; แนบสลิป
              </button>
            </div>
          )}

          {/* Paused Members Alert Banner (Immediate Pause + Saved Balance & Original Code) */}
          {pausedVipMembers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3D999] bg-[#FFF8E6] px-5 py-3 text-xs text-[#78350F] sm:px-6">
              <div className="flex items-center gap-2.5">
                <PauseCircle className="h-4 w-4 shrink-0 text-[#D97706]" />
                <div>
                  <span className="font-bold">
                    สมาชิกพักสิทธิ์ชั่วคราว {pausedVipMembers.length} ท่าน (ครบรอบอายุสมาชิกแล้ว):
                  </span>{' '}
                  ระบบพักสิทธิ์ค่าแนะนำ 10% และปรับเป็นฟรีชั่วคราวแล้ว โดยเก็บยอดสะสมเดิม (รวม ฿
                  {pausedVipMembers
                    .reduce((sum, m) => sum + m.unpaidCommission, 0)
                    .toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  ) และรหัสแนะนำเดิมไว้ครบพร้อมเปิดใช้ต่อเมื่อต่ออายุสมาชิก (99 / 999 / 6,999 บ.)
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMemberTierFilter('vip-paused');
                  setActiveTab('members');
                }}
                className="rounded-lg border border-[#E6C57B] bg-white px-3 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
              >
                ดูรายชื่อที่พักสิทธิ์ ({pausedVipMembers.length})
              </button>
            </div>
          )}

          {/* Main Tabs with Blinking Red Pending Task Icons */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-[#EAE2F8] bg-[#FAF8FF] px-5 py-2.5 sm:px-6">
            {(
              [
                {
                  id: 'schedule',
                  label:
                    pendingBookingsCount > 0
                      ? `อนุมัติคิวดูดวง`
                      : `คิวดูดวง & เวลา (${bookings.length})`,
                  icon: Calendar,
                  pendingCount: pendingBookingsCount,
                  tracksApproval: true,
                },
                {
                  id: 'orders',
                  label: 'คำสั่งซื้อ Ebook/ไพ่',
                  icon: BookOpen,
                  pendingCount: pendingOrdersCount,
                  tracksApproval: true,
                },
                {
                  id: 'overview',
                  label: 'ภาพรวม & อนุมัติสมาชิก',
                  icon: Crown,
                  pendingCount: pendingVipCount,
                  tracksApproval: true,
                },
                {
                  id: 'reviews',
                  label: `รีวิวชุมชน`,
                  icon: MessageSquare,
                  pendingCount: pendingReviewsCount,
                  tracksApproval: true,
                },
                {
                  id: 'members',
                  label: `สมาชิก & CRM (${stats?.memberCounts.total ?? 0})`,
                  icon: Users,
                  pendingCount: pinAlertMembers.length,
                  tracksApproval: false,
                },
                {
                  id: 'referrals',
                  label: `ค่าแนะนำ 10%`,
                  icon: Gift,
                  pendingCount: eligibleAlertsCount,
                  tracksApproval: false,
                },
                {
                  id: 'announcements',
                  label: 'เรื่องเด่น & ข้อความสมาชิก',
                  icon: Megaphone,
                  pendingCount: 0,
                  tracksApproval: false,
                },
                {
                  id: 'mind-programming',
                  label: 'วงแสงลมหายใจ (99 ชุด)',
                  icon: Sparkles,
                  pendingCount: 0,
                  tracksApproval: false,
                },
                {
                  id: 'accounting',
                  label: 'บัญชีรายรับ-จ่าย & ภาษี',
                  icon: Receipt,
                  pendingCount: 0,
                  tracksApproval: false,
                },
                {
                  id: 'tools',
                  label: `ลิงก์ Ebook · แก้ไขเว็บ`,
                  icon: SlidersHorizontal,
                  pendingCount: 0,
                  tracksApproval: false,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const hasTask = tab.pendingCount > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === 'schedule' && pendingBookingsCount > 0) {
                      setScheduleSubViewTarget('bookings');
                      setScheduleSubViewSeq((s) => s + 1);
                    }
                    setStatusMsg('');
                    setErrorMsg('');
                  }}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    hasTask
                      ? isActive
                        ? 'border-2 border-[#FEF08A] bg-[#DC2626] text-white shadow-sm'
                        : 'border-2 border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] shadow-xs hover:bg-[#FEE2E2]'
                      : isActive
                        ? 'bg-[#4C1D95] text-white shadow-xs'
                        : 'border border-[#E5DDF5] bg-white text-[#473866] hover:bg-[#F3EEFC]'
                  }`}
                >
                  <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                    {hasTask && (
                      <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444]" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#DC2626] border border-white" />
                      </span>
                    )}
                    <Icon className={`h-3.5 w-3.5 ${hasTask ? 'animate-pulse' : ''}`} />
                  </span>
                  <span>{tab.label}</span>
                  {hasTask ? (
                    <span
                      className={`inline-flex min-w-[20px] h-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold tabular-nums animate-pulse ${
                        isActive
                          ? 'bg-[#FEF08A] text-[#991B1B]'
                          : 'bg-[#DC2626] text-white'
                      }`}
                    >
                      {tab.pendingCount}
                    </span>
                  ) : tab.tracksApproval ? (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-[#6EE7B7]' : 'text-[#10B981]'
                      }`}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Main Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {statusMsg && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#CBE7D5] bg-[#F1FBF4] px-4 py-3 text-xs font-medium text-[#1E6B3C]">
                <Check className="h-4 w-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#F3C4C4] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
              >
                {errorMsg}
              </div>
            )}

            {/* Urgent Teacher Alert Banner: Members Locked / Requesting 24h PIN Reset */}
            {pinAlertMembers.length > 0 && (
              <div className="mb-5 rounded-2xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#FFF7ED] via-[#FEF2F2] to-[#FFFBEB] p-4 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#991B1B]">
                        แจ้งเตือนอาจารย์: มีสมาชิกถูกล็อก / ขอรีเซ็ต PIN {pinAlertMembers.length} ท่าน (ต้องดำเนินการภายใน 24 ชม.)
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[#7F1D1D]">
                        กดปุ่ม “ปลดล็อก & รีเซ็ต PIN ทันที” เพื่อให้สมาชิกสามารถเข้าสู่ระบบและตั้งรหัส PIN 6 หลักใหม่ได้ทันทีค่ะ
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {pinAlertMembers.map((alertMember) => (
                    <div
                      key={alertMember.memberId}
                      className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#FECACA] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-[#241442]">
                          {alertMember.name}{' '}
                          <span className="font-semibold text-[#5B21B6]">
                            ({TIER_LABELS[alertMember.tierId]})
                          </span>{' '}
                          · ติดต่อ: <strong>{alertMember.contactChannel || alertMember.email}</strong>
                        </p>
                        <p className="text-[11px] font-medium text-[#991B1B]">
                          สาเหตุ: {alertMember.pinLockReason || 'ถูกล็อก / ขอรีเซ็ต PIN'}
                          {(alertMember.pinResetRequestedAt || alertMember.pinLockedAt) &&
                            ` · เวลาแจ้ง: ${new Date(
                              alertMember.pinResetRequestedAt || alertMember.pinLockedAt!,
                            ).toLocaleString('th-TH')}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleResetMemberPin(alertMember.memberId)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#B91C1C] whitespace-nowrap"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>ปลดล็อก &amp; รีเซ็ต PIN ทันที</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== TAB 1: OVERVIEW & VIP APPROVALS ==================== */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Summary Metric Cards */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] p-4">
                    <p className="text-xs font-medium text-[#645382]">สมาชิกทั้งหมดในระบบ</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#241442]">
                      {(stats?.memberCounts.total ?? 0).toLocaleString('th-TH')} คน
                    </p>
                    <p className="mt-1 text-[11px] text-[#59487A]">
                      ฟรี {stats?.memberCounts.free ?? 0} · พื้นฐาน {stats?.memberCounts.basic ?? 0} · VIP รายเดือน{' '}
                      {stats?.memberCounts.vipMonthly ?? 0} · VIP รายปี {stats?.memberCounts.vipYearly ?? 0}
                      {(stats?.memberCounts.vipLifetime ?? 0) > 0
                        ? ` · ตลอดชีพ (เดิม) ${stats?.memberCounts.vipLifetime}`
                        : ''}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] p-4">
                    <p className="text-xs font-medium text-[#645382]">รายรับรวมสะสม (อนุมัติแล้ว)</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#1E6B3C]">
                      ฿{(stats?.revenue.grossIncome ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="mt-1 text-[11px] text-[#59487A]">
                      Ebook/ไพ่ ฿{(stats?.revenue.ordersTotal ?? 0).toLocaleString('th-TH')} · VIP ฿
                      {(stats?.revenue.membershipsTotal ?? 0).toLocaleString('th-TH')}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] p-4">
                    <p className="text-xs font-medium text-[#645382]">รายจ่ายค่าแนะนำ (โอนแล้ว)</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#B45309]">
                      ฿{(stats?.revenue.payoutExpenses ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="mt-1 text-[11px] text-[#59487A]">
                      บันทึกสลิปโอนออกแล้ว {stats?.payouts.length ?? 0} รายการ
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#DFD2F7] bg-[#3B1F6B] p-4 text-white">
                    <p className="text-xs font-medium text-[#E3D4FA]">รายรับสุทธิหลังหักค่าแนะนำ</p>
                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#F8DC88]">
                      ฿{(stats?.revenue.netIncome ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="mt-1 text-[11px] text-white/80">
                      พร้อมส่งออกตารางภาษี CSV
                    </p>
                  </div>
                </div>

                {/* Pending / Recent Paid Membership Payments (Basic 99 THB & VIP) */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#241442]">
                        รายการแจ้งโอนสมัครสมาชิก ฿99/เดือน และ VIP (กดอนุมัติเพื่อปลดล็อกครบ 11 บททันที)
                      </h3>
                      <p className="text-xs text-[#645382]">
                        เมื่ออาจารย์ตรวจสอบสลิปและกดอนุมัติ ระบบจะปรับระดับสมาชิก ปลดรูปกุญแจคู่มือ 2027 ครบทั้ง 11 บท เติมโบนัสแต้มแรกเข้า และคำนวณค่าแนะนำ 10% อัตโนมัติค่ะ
                      </p>
                    </div>
                  </div>

                  {!stats || stats.membershipPayments.length === 0 ? (
                    <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-8 text-center text-sm text-[#645382]">
                      ยังไม่มีรายการแจ้งโอนสมัครสมาชิก ฿99/เดือน หรือ VIP
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sortedMembershipPayments.map((pay) => (
                        <div
                          key={pay.paymentCode}
                          className={`rounded-2xl border-2 p-4 sm:p-5 transition-all ${
                            pay.status === 'pending'
                              ? 'border-[#DC2626] bg-[#FFF8F6] shadow-sm'
                              : pay.status === 'approved'
                                ? 'border-[#10B981] bg-[#ECFDF5]'
                                : 'border-[#E5DDF5] bg-[#FAF8FF]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAE2F8] pb-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-sm font-bold tabular-nums text-[#241442]">
                                  {pay.paymentCode}
                                </span>
                                <span className="rounded-md bg-[#F3EEFC] px-2 py-0.5 text-[11px] font-semibold text-[#4C1D95]">
                                  {pay.tierName}
                                </span>
                                {pay.status === 'pending' && (
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#FEF08A]" />
                                    <span>รออาจารย์กดอนุมัติ</span>
                                  </span>
                                )}
                                {pay.status === 'approved' && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                                    <CheckCircle2 className="h-3 w-3" />{' '}
                                    {pay.tierId === 'basic'
                                      ? 'อนุมัติแล้ว · ปลดล็อก 11 บท ✓'
                                      : 'อนุมัติ VIP แล้ว · ปลดล็อก 11 บท ✓'}
                                  </span>
                                )}
                                {pay.status === 'rejected' && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                                    <XCircle className="h-3 w-3" /> ปฏิเสธ
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-[#3B2A5A]">
                                ผู้สมัคร: <strong>{pay.memberName}</strong> · อีเมล: {pay.memberEmail} · ติดต่อ:{' '}
                                {pay.memberContact}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                                {pay.referredByCode && (
                                  <span className="font-semibold text-[#6D28D9]">
                                    สมัครผ่านรหัสแนะนำ: {pay.referredByCode} (ค่าแนะนำ 10% = ฿
                                    {(Math.round(pay.amount * 10) / 100).toLocaleString('th-TH', {
                                      minimumFractionDigits: 2,
                                    })}
                                    )
                                  </span>
                                )}
                                {pay.paymentNote && (
                                  <span className="text-[#59487A]">หมายเหตุ: {pay.paymentNote}</span>
                                )}
                              </div>
                            </div>

                            <div className="text-right">
                              <p className="font-display text-xl font-bold tabular-nums text-[#4C1D95]">
                                ฿{pay.amount.toLocaleString('th-TH')}
                              </p>
                              <p className="text-[11px] text-[#645382]">
                                {new Date(pay.createdAt).toLocaleString('th-TH')}
                              </p>
                              {isSafeImageDataUrl(pay.slipImageDataUrl) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewSlip({
                                      title: `สลิปสมัครสมาชิก ${pay.paymentCode} — ${pay.memberName}`,
                                      dataUrl: pay.slipImageDataUrl!,
                                    })
                                  }
                                  className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-[#D4C3F2] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                                >
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  <span>ดูภาพสลิป</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              type="text"
                              value={vipNoteDrafts[pay.paymentCode] ?? ''}
                              onChange={(e) =>
                                setVipNoteDrafts((prev) => ({
                                  ...prev,
                                  [pay.paymentCode]: e.target.value,
                                }))
                              }
                              placeholder="หมายเหตุอาจารย์ (เช่น ตรวจสอบยอด SCB แล้ว)"
                              className="h-9 flex-1 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateMembershipPaymentStatus(pay.paymentCode, 'approved')
                                }
                                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white ${
                                  pay.status === 'approved'
                                    ? 'bg-[#166534]/85 hover:bg-[#16552F]'
                                    : 'bg-[#1E6B3C] hover:bg-[#16552F]'
                                }`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>
                                  {pay.status === 'approved'
                                    ? 'อนุมัติเรียบร้อยแล้ว ✓'
                                    : pay.tierId === 'basic'
                                      ? 'อนุมัติสมาชิก ฿99 & ปลดล็อก 11 บท'
                                      : 'อนุมัติ VIP & ออกรหัสแชร์'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateMembershipPaymentStatus(pay.paymentCode, 'rejected')
                                }
                                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#F3C4C4] bg-white px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>ปฏิเสธ</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 2: ORDERS & EBOOK APPROVAL ==================== */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#241442]">
                      รายการคำสั่งซื้อและอนุมัติสิทธิ์ดาวน์โหลด Ebook / ชุดไพ่
                    </h3>
                    <p className="text-xs text-[#645382]">
                      เมื่ออนุมัติคำสั่งซื้อ ระบบจะเปิดสิทธิ์โหลด Ebook ลงบัญชีรายรับภาษี และคิดค่าแนะนำ 10% (หากสั่งผ่านรหัสเพื่อน)
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {(
                      [
                        ['all', 'ทั้งหมด'],
                        ['pending', 'รออนุมัติ'],
                        ['approved', 'อนุมัติแล้ว'],
                        ['rejected', 'ปฏิเสธ'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setOrderFilter(val)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          orderFilter === val
                            ? 'bg-[#4C1D95] text-white'
                            : 'border border-[#DDD2F4] bg-[#FAF8FF] text-[#473866]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-10 text-center text-sm text-[#645382]">
                    ยังไม่มีคำสั่งซื้อในหมวดนี้
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredOrders.map((ord) => (
                      <div
                        key={ord.orderCode}
                        className={`rounded-2xl border-2 p-5 transition-all ${
                          ord.status === 'pending'
                            ? 'border-[#DC2626] bg-[#FFF8F6] shadow-sm'
                            : ord.status === 'approved'
                              ? 'border-[#10B981] bg-[#ECFDF5]'
                              : 'border-[#E5DDF5] bg-[#FAF8FF]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAE2F8] pb-3.5">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-base font-bold tabular-nums text-[#241442]">
                                {ord.orderCode}
                              </span>
                              {ord.status === 'pending' && (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#FEF08A]" />
                                  <span>รออาจารย์กดอนุมัติ</span>
                                </span>
                              )}
                              {ord.status === 'approved' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                                  <CheckCircle2 className="h-3 w-3" /> อนุมัติแล้ว ✓
                                </span>
                              )}
                              {ord.status === 'rejected' && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                                  <XCircle className="h-3 w-3" /> ปฏิเสธ
                                </span>
                              )}
                              {ord.referredByCode && (
                                <span className="rounded-md bg-[#F3EEFC] px-2 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                                  รหัสแนะนำ: {ord.referredByCode}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#473866]">
                              ผู้สั่งซื้อ: <strong>{ord.customerName}</strong> · ติดต่อ:{' '}
                              <strong>{ord.customerContact}</strong>
                              {ord.customerEmail ? ` · ${ord.customerEmail}` : ''}
                            </p>
                            {ord.paymentNote && (
                              <p className="mt-0.5 text-xs text-[#6D28D9]">
                                หมายเหตุการโอน: {ord.paymentNote}
                              </p>
                            )}
                          </div>

                          <div className="text-right">
                            <p className="font-display text-xl font-bold tabular-nums text-[#4C1D95]">
                              ฿{ord.finalTotal.toLocaleString('th-TH')}
                            </p>
                            <p className="text-[11px] text-[#645382]">
                              {new Date(ord.createdAt).toLocaleString('th-TH')}
                            </p>
                            {isSafeImageDataUrl(ord.slipImageDataUrl) && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewSlip({
                                    title: `สลิปคำสั่งซื้อ ${ord.orderCode} — ${ord.customerName}`,
                                    dataUrl: ord.slipImageDataUrl!,
                                  })
                                }
                                className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-[#D4C3F2] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                              >
                                <ImageIcon className="h-3.5 w-3.5" />
                                <span>ดูสลิปลูกค้า</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <ul className="mt-3 space-y-1 text-xs text-[#3B2A5A]">
                          {ord.items.map((item, idx) => (
                            <li key={`${ord.orderCode}-${idx}`} className="flex justify-between">
                              <span>
                                • {item.title} × {item.quantity}{' '}
                                {item.category === 'ebook' ? '(Ebook)' : '(ชุดไพ่จัดส่ง)'}
                              </span>
                              <span className="tabular-nums">
                                ฿{(item.price * item.quantity).toLocaleString('th-TH')}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {(ord.vipDiscount > 0 || ord.pointsUsed > 0) && (
                          <p className="mt-2 text-[11px] text-[#59487A]">
                            {ord.vipDiscount > 0 && `ส่วนลด VIP -฿${ord.vipDiscount.toLocaleString('th-TH')} `}
                            {ord.pointsUsed > 0 &&
                              `· ใช้แต้ม ${ord.pointsUsed.toLocaleString('th-TH')} แต้ม (-฿${ord.pointsDiscount.toLocaleString('th-TH')})`}
                          </p>
                        )}

                        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={noteDrafts[ord.orderCode] ?? ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [ord.orderCode]: e.target.value,
                              }))
                            }
                            placeholder="ข้อความถึงลูกค้า (เช่น ยืนยันยอดโอนแล้ว โหลดได้เลยค่ะ)"
                            className="h-9 flex-1 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(ord.orderCode, 'approved')}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1E6B3C] px-3.5 text-xs font-semibold text-white hover:bg-[#16552F]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>อนุมัติ &amp; เปิดสิทธิ์โหลด</span>
                            </button>
                            {ord.status !== 'pending' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(ord.orderCode, 'pending')}
                                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs font-medium text-[#473866] hover:bg-[#F3EEFC]"
                              >
                                <span>ระงับสิทธิ์</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(ord.orderCode, 'rejected')}
                              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#F3C4C4] bg-white px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>ปฏิเสธ</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 3: MEMBERS & CRM ==================== */}
            {activeTab === 'members' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#241442]">
                      ฐานข้อมูลสมาชิก &amp; CRM สำหรับนำเสนอสินค้าใหม่ในอนาคต
                    </h3>
                    <p className="text-xs text-[#645382]">
                      เก็บประวัติวันที่สมัคร อีเมล ช่องทางติดต่อ ระดับสมาชิก และบันทึกความสนใจของลูกค้าแต่ละท่าน
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvWithAuth(
                        '/api/admin/members/export.csv',
                        `jitdermtae-members-crm-${new Date().toISOString().slice(0, 10)}.csv`,
                      )
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4C1D95] px-3.5 text-xs font-semibold text-white hover:bg-[#3B1578]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>ส่งออกรายชื่อสมาชิก (.CSV)</span>
                  </button>
                </div>

                {/* Tier Filter Buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', `ทั้งหมด (${stats?.memberCounts.total ?? 0})`],
                      ['free', `สมาชิกฟรี (${stats?.memberCounts.free ?? 0})`],
                      ['basic', `สมาชิกพื้นฐาน 99 บ. (${stats?.memberCounts.basic ?? 0})`],
                      ['vip-monthly', `VIP รายเดือน 999 บ. (${stats?.memberCounts.vipMonthly ?? 0})`],
                      ['vip-yearly', `VIP รายปี 6,999 บ. (${stats?.memberCounts.vipYearly ?? 0})`],
                      ...((stats?.memberCounts.vipLifetime ?? 0) > 0
                        ? ([['vip-lifetime', `VIP ตลอดชีพเดิม (${stats?.memberCounts.vipLifetime ?? 0})`]] as const)
                        : []),
                      ['vip-paused', `สมาชิกพักสิทธิ์ชั่วคราว (${pausedVipMembers.length})`],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setMemberTierFilter(val)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        memberTierFilter === val
                          ? val === 'vip-paused'
                            ? 'bg-[#D97706] text-white'
                            : 'bg-[#4C1D95] text-white'
                          : val === 'vip-paused' && pausedVipMembers.length > 0
                            ? 'border border-[#F3D999] bg-[#FFFBEB] text-[#92400E]'
                            : 'border border-[#DDD2F4] bg-[#FAF8FF] text-[#473866]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {filteredMembers.length === 0 ? (
                  <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-10 text-center text-sm text-[#645382]">
                    ยังไม่มีรายชื่อสมาชิกในกลุ่มนี้
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredMembers.map((m) => (
                      <div
                        key={m.memberId}
                        className={`rounded-2xl border p-4 sm:p-5 ${
                          m.vipRenewalStatus === 'paused'
                            ? 'border-[#F3D999] bg-[#FFFBEB]'
                            : 'border-[#E5DDF5] bg-[#FAF8FF]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-bold text-[#241442]">
                                {m.name}
                              </span>
                              <span className="rounded-md bg-[#F3EEFC] px-2 py-0.5 text-[11px] font-semibold text-[#4C1D95]">
                                {TIER_LABELS[m.tierId]}
                              </span>
                              {m.vipRenewalStatus === 'paused' ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E] border border-[#F3D999]">
                                  <PauseCircle className="h-3 w-3 text-[#D97706]" />
                                  พักสิทธิ์ชั่วคราว (เลยรอบ {m.vipOverdueDays ?? 1} วัน · ลดเป็นฟรีชั่วคราว)
                                </span>
                              ) : m.vipRenewalStatus === 'active' ? (
                                <span className="rounded-md bg-[#E9F9EF] px-2 py-0.5 text-[11px] font-semibold text-[#1E6B3C]">
                                  VIP ปกติ (เหลือ {m.vipDaysRemaining ?? 0} วัน)
                                </span>
                              ) : m.vipRenewalStatus === 'lifetime' ? (
                                <span className="rounded-md bg-[#EDE9FE] px-2 py-0.5 text-[11px] font-semibold text-[#5B21B6]">
                                  VIP ตลอดชีพ
                                </span>
                              ) : null}
                              <span className="text-[11px] tabular-nums text-[#645382]">
                                {m.memberId}
                              </span>
                              {(m.pinLocked || m.pinResetRequestedAt) ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-extrabold text-[#991B1B] border border-[#FCA5A5]">
                                  <AlertTriangle className="h-3 w-3 text-[#DC2626]" />
                                  ถูกล็อก / รอรีเซ็ต PIN (24 ชม.)
                                </span>
                              ) : m.hasPin ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#E9F9EF] px-2 py-0.5 text-[11px] font-semibold text-[#1E6B3C]">
                                  <ShieldCheck className="h-3 w-3" />
                                  ตั้ง PIN 6 หลักแล้ว
                                </span>
                              ) : m.tierId !== 'free' ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                                  <Lock className="h-3 w-3" />
                                  รอตั้ง PIN ครั้งแรก
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-xs text-[#3B2A5A]">
                              อีเมล: <strong>{m.email || '-'}</strong> · ติดต่อ: <strong>{m.contactChannel}</strong>
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#645382]">
                              วันที่สมัคร: {new Date(m.registeredAt).toLocaleString('th-TH')}
                              {m.referralCode && ` · รหัสแนะนำส่วนตัว: ${m.referralCode}`}
                              {m.referredByCode && ` · สมัครผ่านรหัส: ${m.referredByCode}`}
                            </p>
                            {m.vipRenewalStatus === 'paused' && (
                              <p className="mt-1 text-[11px] font-medium text-[#92400E]">
                                หยุดคำนวณค่าแนะนำ 10% ชั่วคราว · เก็บรหัสเดิม ({m.referralCode || '-'}) และยอดสะสมเดิม ฿
                                {m.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}{' '}
                                ไว้ครบจนกว่าจะกลับมาต่ออายุสมาชิก (99 / 999 / 6,999 บ.)
                              </p>
                            )}
                          </div>

                          <div className="text-right text-xs">
                            <p className="text-[#59487A]">
                              แนะนำเพื่อน: <strong className="tabular-nums">{m.referredCount} ครั้ง</strong>
                              {(m.referralBonusPoints ?? 0) > 0 && (
                                <span className="ml-1 text-[#1E6B3C] font-semibold">
                                  (+{(m.referralBonusPoints ?? 0).toLocaleString('th-TH')} แต้ม)
                                </span>
                              )}
                            </p>
                            <p className="font-semibold tabular-nums text-[#4C1D95]">
                              {m.vipRenewalStatus === 'paused' ? 'ยอดเดิมเก็บไว้ (พักสิทธิ์): ' : 'ค้างจ่ายค่าแนะนำ: '}
                              ฿{m.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-col gap-2 border-t border-[#EAE2F8] pt-3 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={memberNoteDrafts[m.memberId] ?? ''}
                            onChange={(e) =>
                              setMemberNoteDrafts((prev) => ({
                                ...prev,
                                [m.memberId]: e.target.value,
                              }))
                            }
                            placeholder="บันทึก CRM อาจารย์ (เช่น สนใจไพ่ชุดใหม่, ชอบดูเรื่องการงาน, เคยซื้อ Ebook เล่ม 1)"
                            className="h-9 flex-1 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveMemberNote(m.memberId)}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#4C1D95] px-3.5 text-xs font-semibold text-white hover:bg-[#3B1578] whitespace-nowrap"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>บันทึก CRM</span>
                          </button>

                          {(m.hasPin || m.pinLocked || m.pinResetRequestedAt) &&
                            (confirmResetPinMemberId === m.memberId ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleResetMemberPin(m.memberId)}
                                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#B91C1C] px-3 text-xs font-bold text-white hover:bg-[#991B1B] whitespace-nowrap"
                                >
                                  <KeyRound className="h-3.5 w-3.5" />
                                  <span>ยืนยันรีเซ็ต PIN</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmResetPinMemberId(null)}
                                  className="inline-flex h-9 items-center justify-center rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs font-semibold text-[#59487A] hover:bg-[#F3EEFC]"
                                >
                                  ยกเลิก
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmResetPinMemberId(m.memberId)}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E5C5C5] bg-white px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] whitespace-nowrap"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                <span>รีเซ็ต PIN</span>
                              </button>
                            ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 4: REFERRAL 10% · MONTH-END CUTOFF · PAY ON 10TH · INDIVIDUAL PAYER ==================== */}
            {activeTab === 'referrals' && (
              <div className="space-y-6">
                {/* Payout Schedule & Individual Payer Rules Card */}
                <div className="rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-4 sm:p-5 text-xs leading-relaxed text-[#473866]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-sm text-[#3B1F6B]">
                      รอบตัดยอดสิ้นเดือน · โอนจ่ายทุกวันที่ 10 · โอนเต็มจำนวน 100% ในนามบุคคลธรรมดา
                    </p>
                    {stats && (
                      <span className="rounded-lg bg-[#4C1D95] px-2.5 py-1 text-[11px] font-semibold text-[#F8DC88]">
                        รอบโอนถัดไป: {stats.payoutSchedule.nextPayoutDateLabel}
                      </span>
                    )}
                  </div>
                  {stats?.payerInfo && (
                    <div className="mt-2.5 rounded-xl border border-[#D8C7F5] bg-white px-3.5 py-2.5 text-xs text-[#241442]">
                      <span className="font-bold text-[#4C1D95]">ผู้จ่ายเงินในนามบุคคลธรรมดา:</span>{' '}
                      <strong>{stats.payerInfo.name}</strong> · เลขประจำตัวผู้เสียภาษี:{' '}
                      <strong className="tabular-nums">{stats.payerInfo.taxId}</strong> · โอนจ่ายเต็มจำนวน 100% (ไม่มีหักภาษี ณ ที่จ่าย · เฉพาะข้อมูลหลังบ้าน)
                    </div>
                  )}
                  <ul className="mt-2.5 space-y-1">
                    <li>
                      • <strong>ตัดยอดทุกวันสิ้นเดือน ({stats?.payoutSchedule.closedCycleLabel || '-'})</strong>: ยอดที่ปิดรอบสิ้นเดือนและรวมยอดยกมาครบ <strong>500 บาทขึ้นไป</strong> จะขึ้นสถานะพร้อมโอนวันที่ 10
                    </li>
                    <li>
                      • <strong>ยอดไม่ถึง 500 บ. หรือยอดระหว่างเดือน ({stats?.payoutSchedule.currentMonthLabel || '-'})</strong>: ระบบเก็บแยกและ <strong>ทบยอดไปรวมรอบสิ้นเดือนถัดไปโดยอัตโนมัติ</strong>
                    </li>
                    <li>
                      • <strong>สถานะผู้จ่ายเงินบุคคลธรรมดา (หัก ณ ที่จ่าย 0%)</strong>: โอนจ่ายเต็มจำนวน <strong>100%</strong> จากบัญชี {PAYMENT_ACCOUNT_INFO.bankName} {PAYMENT_ACCOUNT_INFO.accountNumber} โดยผู้รับค่าแนะนำยื่นรายได้ประจำปี (ภ.ง.ด.90) ด้วยตนเองตามกฎหมาย
                    </li>
                    <li>
                      • <strong>กติกาพักสิทธิ์ชั่วคราว (พื้นฐาน 99 / VIP 999 / VIP 6,999)</strong>: หากครบกำหนดรอบสมาชิกแล้วไม่ต่ออายุ ระบบจะ <strong>พักสิทธิ์รับค่าแนะนำ 10% และลดสิทธิ์ใช้งานเป็นฟรีชั่วคราวทันที</strong> โดยยังคง <strong>เก็บยอดสะสมเดิมและรหัสแนะนำเดิมไว้ครบตลอด</strong> เมื่อกลับมาต่ออายุด้วยบัญชีเดิมจะเปิดใช้งานต่อพร้อมยอดเดิมทันทีค่ะ
                    </li>
                  </ul>
                </div>

                {/* Active Referrers Balances */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#241442]">
                      ยอดสะสมผู้แนะนำแยกตามรอบตัดยอด ({activeReferrers.length} ท่าน)
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvWithAuth(
                          '/api/admin/wht/export.csv',
                          `jitdermtae-referral-payouts-${new Date().toISOString().slice(0, 10)}.csv`,
                        )
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4C3F2] bg-white px-3 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>ส่งออกรายงานการจ่ายค่าแนะนำ 10% (.CSV)</span>
                    </button>
                  </div>

                  {activeReferrers.length === 0 ? (
                    <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-8 text-center text-sm text-[#645382]">
                      ยังไม่มีสมาชิกที่มีรหัสแนะนำส่วนตัวในระบบ
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeReferrers.map((ref) => {
                        const cycleNet = Math.round(ref.closedCycleUnpaid * 100) / 100;
                        return (
                          <div
                            key={ref.memberId}
                            className={`rounded-2xl border p-4 sm:p-5 ${
                              ref.eligibleForCyclePayout
                                ? 'border-[#F3D999] bg-[#FFFBEB]'
                                : 'border-[#E5DDF5] bg-[#FAF8FF]'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-sm font-bold text-[#241442]">
                                    {ref.name}
                                  </span>
                                  {ref.referralCode && (
                                    <span className="rounded-md bg-[#4C1D95] px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#F8DC88]">
                                      {ref.referralCode}
                                    </span>
                                  )}
                                  {ref.vipRenewalStatus === 'paused' ? (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-[#F3D999] bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                                      <PauseCircle className="h-3 w-3 text-[#D97706]" /> พักสิทธิ์ 10% ชั่วคราว (เลยรอบ {ref.vipOverdueDays ?? 1} วัน · เก็บยอดเดิมไว้ครบ)
                                    </span>
                                  ) : ref.vipRenewalStatus === 'active' ? (
                                    <span className="rounded-md bg-[#E9F9EF] px-2 py-0.5 text-[11px] font-semibold text-[#1E6B3C]">
                                      VIP ปกติ (เหลือ {ref.vipDaysRemaining ?? 0} วัน)
                                    </span>
                                  ) : null}
                                  {ref.eligibleForCyclePayout ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-[#D97706] px-2 py-0.5 text-[11px] font-semibold text-white">
                                      <AlertTriangle className="h-3 w-3" /> ครบ 500 บ. พร้อมจ่ายรอบวันที่ 10!
                                    </span>
                                  ) : ref.unpaidCommission >= 500 ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-[#EDE9FE] px-2 py-0.5 text-[11px] font-semibold text-[#5B21B6]">
                                      <Clock className="h-3 w-3" /> ครบ 500 บ. ในเดือนนี้ (รอตัดรอบสิ้นเดือน)
                                    </span>
                                  ) : ref.unpaidCommission > 0 ? (
                                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#645382] border border-[#E5DDF5]">
                                      ยังไม่ถึง 500 บ. (ทบยอดรอบถัดไปอัตโนมัติ)
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-1 text-xs text-[#473866]">
                                  ติดต่อ: {ref.contactChannel} · อีเมล: {ref.email}
                                </p>
                                <p className="mt-0.5 text-xs text-[#59487A]">
                                  บัญชีรับเงิน:{' '}
                                  {ref.payoutBankName || ref.payoutAccountNumber ? (
                                    <strong>
                                      {ref.payoutBankName} · {ref.payoutAccountNumber} ({ref.payoutAccountName})
                                    </strong>
                                  ) : (
                                    <span className="text-[#92400E]">สมาชิกยังไม่ระบุเลขบัญชี</span>
                                  )}
                                </p>
                                {ref.taxId && (
                                  <p className="mt-0.5 text-[11px] text-[#645382]">
                                    เลขผู้เสียภาษี/บัตร ปชช.: <strong>{ref.taxId}</strong>
                                    {ref.taxAddress ? ` · ที่อยู่: ${ref.taxAddress}` : ''}
                                  </p>
                                )}
                              </div>

                              <div className="text-right">
                                <p className="text-[11px] text-[#645382]">
                                  ยอดปิดรอบสิ้นเดือน ({stats?.payoutSchedule.closedCycleLabel})
                                </p>
                                <p className="font-display text-xl font-bold tabular-nums text-[#4C1D95]">
                                  ฿{ref.closedCycleUnpaid.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                </p>
                                {ref.closedCycleUnpaid > 0 && (
                                  <p className="text-[11px] font-semibold tabular-nums text-[#1E6B3C]">
                                    โอนเต็มจำนวน 100% (บุคคลธรรมดา 0% WHT) = ฿
                                    {cycleNet.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </p>
                                )}
                                <p className="mt-1 text-[11px] text-[#59487A]">
                                  ยอดเดือนนี้ ({stats?.payoutSchedule.currentMonthLabel}) ทบรอบหน้า:{' '}
                                  <strong className="tabular-nums text-[#241442]">
                                    ฿{ref.currentMonthAccruing.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                  </strong>
                                </p>
                                <p className="text-[11px] text-[#645382]">
                                  สะสมรวม ฿{ref.totalEarnedCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })} · จ่ายแล้ว ฿
                                  {ref.totalPaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                                </p>
                                {ref.unpaidCommission > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => openPayoutModal(ref)}
                                    className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4C1D95] px-3.5 text-xs font-semibold text-white hover:bg-[#3B1578]"
                                  >
                                    <Upload className="h-3.5 w-3.5" />
                                    <span>คำนวณโอนจ่าย (100%) &amp; แนบสลิป</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Completed Payouts History (with SCB Transfer Slips) */}
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-[#241442]">
                    ประวัติการโอนจ่ายค่าแนะนำ 10% &amp; คลังสลิป ({stats?.payouts.length ?? 0} รายการ)
                  </h3>
                  {!stats || stats.payouts.length === 0 ? (
                    <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-6 text-center text-xs text-[#645382]">
                      ยังไม่มีประวัติการโอนจ่ายค่าแนะนำ
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {stats.payouts.map((p) => (
                        <div
                          key={p.payoutId}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DDF5] bg-white p-4"
                        >
                          <div>
                            <p className="text-xs font-bold text-[#241442]">
                              {p.payoutId} · โอนให้ {p.referrerName} ({p.referrerCode}) · รอบตัดยอด {p.cutoffCycle}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#59487A]">
                              โอนจาก: {p.bankFrom} → ปลายทาง: {p.recipientBankInfo}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#645382]">
                              วันที่โอน: {p.transferDate}
                              {p.recipientTaxId ? ` · เลขผู้เสียภาษี: ${p.recipientTaxId}` : ''}
                              {p.note ? ` · ${p.note}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right text-xs tabular-nums">
                              <p className="font-display text-sm font-bold text-[#1E6B3C]">
                                โอนสุทธิ ฿{p.netTransferAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                              </p>
                              <p className="text-[11px] text-[#B45309]">
                                ก่อนหัก ฿{p.grossAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })} · หัก ณ ที่จ่าย{' '}
                                {Math.round(p.withholdingTaxRate * 100)}% = ฿
                                {p.withholdingTaxAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            {isSafeImageDataUrl(p.slipImageDataUrl) && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewSlip({
                                    title: `สลิปโอนค่าแนะนำ ${p.payoutId} — ${p.referrerName}`,
                                    dataUrl: p.slipImageDataUrl,
                                  })
                                }
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D4C3F2] bg-[#FAF8FF] px-2.5 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                              >
                                <ImageIcon className="h-3.5 w-3.5" />
                                <span>ดูสลิป</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 5: ACCOUNTING & TAX LEDGER ==================== */}
            {activeTab === 'accounting' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#241442]">
                      สมุดบัญชีรายรับ-รายจ่าย และรายงานการจ่ายค่าแนะนำ 10% (ในนามบุคคลธรรมดา)
                    </h3>
                    <p className="text-xs text-[#645382]">
                      สรุปรายรับจริงทุกช่องทาง รายจ่ายค่าแนะนำ 10% (โอนเต็มจำนวน 100%) และรายการหัก ณ ที่จ่าย (ถ้ามี) พร้อมส่งออกไฟล์ CSV สำหรับยื่นภาษีประจำปี
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvWithAuth(
                          '/api/admin/wht/export.csv',
                          `jitdermtae-referral-payouts-${new Date().toISOString().slice(0, 10)}.csv`,
                        )
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4C3F2] bg-white px-3.5 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                    >
                      <Download className="h-4 w-4" />
                      <span>ส่งออกรายงานจ่ายค่าแนะนำ (.CSV)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvWithAuth(
                          '/api/admin/accounting/export.csv',
                          `jitdermtae-tax-accounting-${new Date().toISOString().slice(0, 10)}.csv`,
                        )
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 text-xs font-semibold text-white hover:bg-[#3B1578]"
                    >
                      <Download className="h-4 w-4" />
                      <span>ส่งออกบัญชีรายรับ-รายจ่าย (.CSV)</span>
                    </button>
                  </div>
                </div>

                {/* Channel & Tax Breakdown */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3.5">
                    <p className="text-[11px] text-[#645382]">รายรับ Ebook &amp; ไพ่</p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#241442]">
                      ฿{(stats?.revenue.ordersTotal ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3.5">
                    <p className="text-[11px] text-[#645382]">รายรับสมาชิก</p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#241442]">
                      ฿{(stats?.revenue.membershipsTotal ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3.5">
                    <p className="text-[11px] text-[#645382]">รายรับดูดวงส่วนตัว</p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#241442]">
                      ฿{(stats?.revenue.bookingsTotal ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#F3D999] bg-[#FFFBEB] p-3.5">
                    <p className="text-[11px] text-[#92400E]">รายจ่ายค่าแนะนำ (100%)</p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#B45309]">
                      -฿{(stats?.revenue.payoutExpenses ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#DFD2F7] bg-[#F3EEFC] p-3.5">
                    <p className="text-[11px] text-[#4C1D95]">หัก ณ ที่จ่าย (ถ้ามี)</p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#4C1D95]">
                      ฿{(stats?.revenue.totalWhtWithheld ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#CBE7D5] bg-[#F1FBF4] p-3.5">
                    <p className="text-[11px] text-[#1E6B3C]">รายได้สุทธิ (ยื่นภาษี)</p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#1E6B3C]">
                      ฿{(stats?.revenue.netIncome ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                {/* Monthly Summary Table */}
                <div>
                  <h4 className="mb-2 text-sm font-bold text-[#241442]">
                    สรุปรายรับ-รายจ่าย และรายการจ่ายค่าแนะนำรายเดือน
                  </h4>
                  {!stats || stats.revenue.monthlyBreakdown.length === 0 ? (
                    <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-6 text-center text-xs text-[#645382]">
                      ยังไม่มีรายการบัญชีที่อนุมัติแล้ว
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#E5DDF5]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAF8FF] text-[#473866]">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">เดือน (ปี-เดือน)</th>
                            <th className="px-4 py-2.5 text-right font-semibold">รายการ</th>
                            <th className="px-4 py-2.5 text-right font-semibold">รายรับรวม</th>
                            <th className="px-4 py-2.5 text-right font-semibold">รายจ่ายค่าแนะนำ</th>
                            <th className="px-4 py-2.5 text-right font-semibold">หัก ณ ที่จ่าย (ถ้ามี)</th>
                            <th className="px-4 py-2.5 text-right font-semibold">สุทธิ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFEAF9] bg-white">
                          {stats.revenue.monthlyBreakdown.map((row) => (
                            <tr key={row.month}>
                              <td className="px-4 py-2.5 font-semibold tabular-nums text-[#241442]">
                                {row.month}
                              </td>
                              <td className="px-4 py-2.5 text-right tabular-nums text-[#59487A]">
                                {row.transactions}
                              </td>
                              <td className="px-4 py-2.5 text-right font-medium tabular-nums text-[#1E6B3C]">
                                ฿{row.income.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-4 py-2.5 text-right font-medium tabular-nums text-[#B45309]">
                                ฿{row.expenses.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-[#6D28D9]">
                                ฿{(row.whtWithheld ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#4C1D95]">
                                ฿{row.net.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Detailed Chronological Ledger */}
                <div>
                  <h4 className="mb-2 text-sm font-bold text-[#241442]">
                    รายการเดินบัญชีละเอียด ({stats?.accountingLedger.length ?? 0} รายการ)
                  </h4>
                  {!stats || stats.accountingLedger.length === 0 ? (
                    <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-6 text-center text-xs text-[#645382]">
                      ยังไม่มีรายการเดินบัญชี
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#E5DDF5]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAF8FF] text-[#473866]">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">วันที่</th>
                            <th className="px-3 py-2.5 font-semibold">รหัสอ้างอิง</th>
                            <th className="px-3 py-2.5 font-semibold">หมวดหมู่</th>
                            <th className="px-3 py-2.5 font-semibold">คู่ค้า/ลูกค้า</th>
                            <th className="px-3 py-2.5 text-right font-semibold">ยอดก่อนหัก</th>
                            <th className="px-3 py-2.5 text-right font-semibold">หัก 3%</th>
                            <th className="px-3 py-2.5 text-center font-semibold">สลิป</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFEAF9] bg-white">
                          {stats.accountingLedger.map((entry, idx) => (
                            <tr key={`${entry.refCode}-${idx}`}>
                              <td className="whitespace-nowrap px-3 py-2 tabular-nums text-[#59487A]">
                                {entry.date.slice(0, 10)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 font-semibold tabular-nums text-[#241442]">
                                {entry.refCode}
                              </td>
                              <td className="px-3 py-2 text-[#473866]">{entry.category}</td>
                              <td className="px-3 py-2 text-[#241442]">
                                {entry.counterparty}
                                {entry.contact && entry.contact !== '-' && (
                                  <span className="block text-[10px] text-[#645382]">
                                    {entry.contact}
                                  </span>
                                )}
                              </td>
                              <td
                                className={`whitespace-nowrap px-3 py-2 text-right font-bold tabular-nums ${
                                  entry.type === 'income' ? 'text-[#1E6B3C]' : 'text-[#B45309]'
                                }`}
                              >
                                {entry.type === 'income' ? '+' : '-'}฿
                                {entry.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-[#6D28D9]">
                                {entry.whtAmount && entry.whtAmount > 0
                                  ? `฿${entry.whtAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
                                  : '-'}
                              </td>
                              <td className="px-3 py-2 text-center text-[11px]">
                                {entry.hasSlip ? 'มีสลิป' : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 6: EBOOK LINKS, BOOKINGS & SITE EDITOR ==================== */}
            {activeTab === 'tools' && (
              <div className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['ebook-links', 'ลิงก์ไฟล์ Ebook (PDF)', Link2],
                      ['bookings', `คิวดูดวงส่วนตัว (${bookings.length})`, Calendar],
                      ['site-editor', 'แก้ไขเนื้อหาเว็บ / ไพ่ 99 ใบ', SlidersHorizontal],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setToolsSubTab(id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                        toolsSubTab === id
                          ? 'bg-[#3B1F6B] text-white'
                          : 'border border-[#DDD2F4] bg-[#FAF8FF] text-[#473866]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {toolsSubTab === 'ebook-links' && (
                  <div className="space-y-5">
                    {/* Public Share URL Setting */}
                    <div className="rounded-2xl border border-[#BCE5CB] bg-[#F2FCF5] p-4 space-y-2.5">
                      <div>
                        <h3 className="text-sm font-bold text-[#14532D]">
                          ลิงก์แอปสาธารณะ (สำหรับปุ่มแชร์ข้อคิด &amp; ชวนเพื่อน)
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#166534]">
                          หากอาจารย์เผยแพร่แอปแล้ว (กด Share / Deploy) หรือมีโดเมนของตัวเอง สามารถนำลิงก์ที่เปิดใช้งานได้จริงมาวางไว้ที่นี่ เพื่อให้ลิงก์แชร์ข้อคิดและลิงก์แนะนำเพื่อนเปิดได้ 100% บนมือถือทุกเครื่อง (ถ้าเว้นว่างระบบจะใช้ลิงก์อัตโนมัติค่ะ)
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="url"
                          value={publicAppUrlInput}
                          onChange={(e) => setPublicAppUrlInput(e.target.value)}
                          placeholder="เช่น https://jitdermtae.com"
                          className="h-10 min-w-[220px] flex-1 rounded-xl border border-[#A7DFBA] bg-white px-3 text-xs text-[#14532D]"
                        />
                        <button
                          type="button"
                          disabled={publicAppUrlSaving}
                          onClick={handleSavePublicAppUrl}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#166534] px-4 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{publicAppUrlSaving ? 'กำลังบันทึก...' : 'บันทึกลิงก์แชร์'}</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#241442]">
                        ตั้งค่าลิงก์ไฟล์อ่าน / ดาวน์โหลด Ebook ทั้งหมด (Flipbook / Google Drive / PDF)
                      </h3>
                      <p className="mt-1 text-xs text-[#645382]">
                        ลิงก์จะถูกซ่อนไว้บนเซิร์ฟเวอร์และแสดงให้เฉพาะคำสั่งซื้อที่อาจารย์กดอนุมัติแล้วเท่านั้น (รวมถึง Ebook คู่มือที่แถมพร้อมชุดไพ่ยิปซี 78 ใบ และชุดไพ่จิตเดิมแท้ 99 ใบ)
                      </p>
                    </div>
                    {[
                      {
                        groupTitle: '1. Ebook 24 วิธีแก้ปมปัญหาในใจ (4 เล่ม + ชุดรวมเล่ม)',
                        items: EBOOK_PRODUCTS.map((book) => ({ id: book.id, title: book.title })),
                      },
                      {
                        groupTitle: '2. Ebook ความหมายไพ่ยิปซี (3 เล่ม — ส่งพร้อมชุดไพ่ยิปซี 78 ใบ)',
                        items: [
                          { id: 'ebook-gypsy-1', title: 'เล่ม 1 ไพ่ยิปซี ชุดหลัก (Major Arcana)' },
                          { id: 'ebook-gypsy-2', title: 'เล่ม 2 ไพ่ยิปซี ชุดรอง (Minor Arcana)' },
                          { id: 'ebook-gypsy-3', title: 'เล่ม 3 ไพ่บุคคล (Court Cards)' },
                        ],
                      },
                      {
                        groupTitle: '3. Ebook ความหมายไพ่จิตเดิมแท้ (3 เล่ม — ส่งพร้อมชุดไพ่จิตเดิมแท้ 99 ใบ)',
                        items: [
                          { id: 'ebook-jitdermtae-1', title: '1. Ebook ไพ่จิตเดิมแท้ “ชุดพื้นฐานเริ่มต้น”' },
                          { id: 'ebook-jitdermtae-2', title: '2. Ebook ไพ่จิตเดิมแท้ “ชุดเสริม 56 ใบ”' },
                          { id: 'ebook-jitdermtae-3', title: '3. Ebook ไพ่จิตเดิมแท้ รวม 99 ใบ' },
                        ],
                      },
                    ].map((group) => (
                      <div key={group.groupTitle} className="space-y-3">
                        <h4 className="text-xs font-bold text-[#4C1D95]">{group.groupTitle}</h4>
                        {group.items.map((book) => (
                          <div
                            key={book.id}
                            className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4"
                          >
                            <label className="block text-xs font-bold text-[#241442]">
                              {book.title}
                            </label>
                            <div className="mt-2 flex items-center gap-2">
                              <input
                                type="url"
                                value={ebookLinks[book.id] ?? ''}
                                onChange={(e) =>
                                  setEbookLinks((prev) => ({ ...prev, [book.id]: e.target.value }))
                                }
                                placeholder="https://heyzine.com/... หรือ https://anyflip.com/..."
                                className="h-10 flex-1 rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                              />
                              {/^https?:\/\//i.test((ebookLinks[book.id] ?? '').trim()) && (
                                <a
                                  href={(ebookLinks[book.id] ?? '').trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs font-medium text-[#4C1D95] hover:bg-[#F3EEFC]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>ทดสอบ</span>
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveEbookLinks}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4C1D95] px-6 text-sm font-semibold text-white hover:bg-[#3B1578]"
                      >
                        <Save className="h-4 w-4" />
                        <span>บันทึกลิงก์ไฟล์ Ebook ทั้งหมด</span>
                      </button>
                    </div>
                  </div>
                )}

                {toolsSubTab === 'bookings' && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-[#241442]">
                      รายการจองคิวดูดวงส่วนตัวกับอาจารย์ ({bookings.length} รายการ)
                    </h3>
                    {bookings.length === 0 ? (
                      <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-10 text-center text-sm text-[#645382]">
                        ยังไม่มีรายการจองคิวดูดวงส่วนตัว
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {bookings.map((bk) => (
                          <div
                            key={bk.bookingRef}
                            className="rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-5"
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
                                  วันนัด: <strong>{bk.preferredDate}</strong> · ช่วงเวลา{' '}
                                  <strong>{bk.preferredSlot}</strong> ({bk.duration})
                                </p>
                                {bk.topic && (
                                  <p className="mt-1 text-xs text-[#473866]">หัวข้อ: {bk.topic}</p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="font-display text-lg font-bold tabular-nums text-[#241442]">
                                  {bk.usedFreeQuota ? 'ฟรี (สิทธิ์ VIP)' : `฿${bk.finalPrice.toLocaleString('th-TH')}`}
                                </p>
                                {bk.usedFreeQuota ? (
                                  <p className="text-[11px] font-semibold text-[#166534]">
                                    ใช้สิทธิ์ดูดวงส่วนตัวฟรี VIP · ราคาปกติ ฿{bk.originalPrice.toLocaleString('th-TH')}
                                  </p>
                                ) : (
                                  (bk.vipDiscount > 0 || bk.pointsUsed > 0) && (
                                    <p className="text-[11px] text-[#59487A]">
                                      จากราคาปกติ ฿{bk.originalPrice.toLocaleString('th-TH')}
                                    </p>
                                  )
                                )}
                              </div>
                            </div>

                            {bk.status === 'confirmed' && bk.privateContactMessage && (
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5">
                                <p className="text-xs font-semibold text-emerald-800">
                                  ปลดล็อกลิงก์ไลน์ส่วนตัวในแอปให้ลูกดวงอัตโนมัติแล้ว ✓
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard
                                      ?.writeText(bk.privateContactMessage!)
                                      .catch(() => {});
                                    setCopiedBookingMsgRef(bk.bookingRef);
                                    window.setTimeout(() => {
                                      setCopiedBookingMsgRef((prev) =>
                                        prev === bk.bookingRef ? null : prev,
                                      );
                                    }, 2500);
                                  }}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#06C755] px-3 text-xs font-bold text-white hover:bg-[#05B34C]"
                                >
                                  <Link2 className="h-3.5 w-3.5" />
                                  <span>
                                    {copiedBookingMsgRef === bk.bookingRef
                                      ? 'คัดลอกข้อความแล้ว ✓'
                                      : 'คัดลอกข้อความ + ลิงก์ไลน์ส่วนตัว'}
                                  </span>
                                </button>
                              </div>
                            )}

                            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EAE2F8] pt-3">
                              <span className="text-xs text-[#645382]">สถานะคิว (ยืนยันแล้วนับเข้าบัญชีรายรับ):</span>
                              {(
                                [
                                  ['pending', 'รอยืนยัน'],
                                  ['confirmed', 'ยืนยันคิวแล้ว'],
                                  ['completed', 'ดูดวงเสร็จแล้ว'],
                                  ['cancelled', 'ยกเลิก'],
                                ] as const
                              ).map(([st, label]) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleUpdateBookingStatus(bk.bookingRef, st)}
                                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                    bk.status === st
                                      ? 'bg-[#4C1D95] text-white'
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

                {toolsSubTab === 'site-editor' && (
                  <div className="rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-6">
                    <h3 className="text-base font-bold text-[#241442]">
                      ศูนย์แก้ไขเนื้อหาเว็บ · ไพ่ 99 ใบ · เลขศาสตร์ 0–99,00 · รูปภาพ &amp; ลิงก์
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#59487A]">
                      เปิดเครื่องมือแก้ไขชื่อไพ่ คำทำนาย อัปโหลดรูปหน้าไพ่ 99 ใบ เปลี่ยนรูปหลัก และจัดการลิงก์เชื่อมโยงได้จากที่นี่โดยเฉพาะ
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSiteEditor();
                      }}
                      className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-sm font-semibold text-white hover:bg-[#3B1578]"
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      <span>เปิดเครื่องมือแก้ไขเนื้อหาเว็บ</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ================= TAB: MIND PROGRAMMING 99 CARDS ================= */}
            {activeTab === 'mind-programming' && adminToken && (
              <AdminMindProgrammingTab
                adminToken={adminToken}
                onNotifySuccess={(msg) => {
                  setErrorMsg('');
                  setStatusMsg(msg);
                }}
                onNotifyError={(msg) => {
                  setStatusMsg('');
                  setErrorMsg(msg);
                }}
              />
            )}

            {/* ================= TAB: BOOKING SCHEDULE & LIVE QUEUE ================= */}
            {activeTab === 'schedule' && (
              <AdminBookingScheduleTab
                schedule={bookingSchedule}
                todayDateKey={scheduleTodayKey}
                bookings={bookings}
                saving={scheduleSaving}
                initialSubView={scheduleSubViewTarget}
                subViewRequestSeq={scheduleSubViewSeq}
                onSaveSchedule={handleSaveBookingSchedule}
                onUpdateBookingStatus={handleUpdateBookingStatus}
                onPreviewSlip={(title, dataUrl) => setPreviewSlip({ title, dataUrl })}
              />
            )}

            {/* ================= TAB: TEACHER ANNOUNCEMENTS & HIGHLIGHTS ================= */}
            {activeTab === 'announcements' && adminToken && (
              <AdminAnnouncementsTab
                adminToken={adminToken}
                onSessionExpired={() => {
                  setAdminToken(null);
                  setAuthError('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
                }}
              />
            )}

            {/* ================= TAB: COMMUNITY REVIEWS MODERATION ================= */}
            {activeTab === 'reviews' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#241442]">
                      จัดการรีวิวจากผู้ใช้งานจริง (เปิด / ปิดสาธารณะ)
                    </h3>
                    <p className="mt-0.5 text-xs text-[#645382]">
                      เมื่ออาจารย์กด <strong>“อนุมัติเปิดสาธารณะ”</strong> รีวิวจะแสดงบนหน้าแอปทันที และระบบจะเพิ่ม <strong>+30 แต้ม (VIP +60 แต้ม)</strong> ให้ผู้เขียนอัตโนมัติค่ะ
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['all', `ทั้งหมด (${adminReviews.length})`],
                        ['pending', `รออนุมัติ (${pendingReviewsCount})`],
                        [
                          'approved',
                          `เปิดสาธารณะ (${adminReviews.filter((r) => (r.status ?? 'approved') === 'approved').length})`,
                        ],
                        [
                          'hidden',
                          `ปิดซ่อน (${adminReviews.filter((r) => r.status === 'hidden').length})`,
                        ],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setReviewFilter(key)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          reviewFilter === key
                            ? 'bg-[#4C1D95] text-white'
                            : 'border border-[#DDD2F4] bg-white text-[#473866] hover:bg-[#F3EEFC]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredReviews.length === 0 ? (
                  <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-10 text-center text-sm text-[#645382]">
                    ไม่มีรายการรีวิวในหมวดนี้
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredReviews.map((rev) => {
                      const status = rev.status ?? 'approved';
                      return (
                        <div
                          key={rev.id}
                          className={`rounded-2xl border p-5 ${
                            status === 'pending'
                              ? 'border-[#F3D999] bg-[#FFFDF5]'
                              : status === 'hidden'
                                ? 'border-[#E5DDF5] bg-[#F7F5FB] opacity-85'
                                : 'border-[#CBE7D5] bg-[#F6FCF8]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-display text-sm font-bold text-[#241442]">
                                  {rev.authorName}
                                </h4>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                    status === 'approved'
                                      ? 'bg-[#DCFCE7] text-[#166534]'
                                      : status === 'pending'
                                        ? 'bg-[#FEF3C7] text-[#92400E]'
                                        : 'bg-[#E5E7EB] text-[#374151]'
                                  }`}
                                >
                                  {status === 'approved'
                                    ? 'เปิดสาธารณะแล้ว'
                                    : status === 'pending'
                                      ? 'รออาจารย์อนุมัติ'
                                      : 'ปิดซ่อนอยู่'}
                                </span>
                                {rev.pointsRewarded && (
                                  <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B21B6]">
                                    ให้รางวัลแล้ว +{rev.rewardPoints ?? 30} แต้ม
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[#645382]">
                                {rev.roleOrContext} · {rev.readingType} · {rev.dateLabel}
                                {rev.memberEmail ? ` · ${rev.memberEmail}` : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((idx) => (
                                <Star
                                  key={idx}
                                  className={`h-4 w-4 ${
                                    idx <= rev.rating
                                      ? 'fill-[#F5C542] text-[#D99B00]'
                                      : 'text-[#DED5F2]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <p className="mt-3 rounded-xl border border-[#EAE2F8] bg-white p-3.5 text-sm leading-relaxed text-[#241442]">
                            “{rev.comment}”
                          </p>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE2F8] pt-3">
                            <div className="flex flex-wrap gap-2">
                              {status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateReviewStatus(rev.id, 'approved')}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#166534] px-3.5 text-xs font-semibold text-white hover:bg-[#14532D]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>
                                    {rev.pointsRewarded
                                      ? 'เปิดแสดงสาธารณะอีกครั้ง'
                                      : 'อนุมัติเปิดสาธารณะ (+30 แต้ม)'}
                                  </span>
                                </button>
                              )}
                              {status !== 'hidden' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateReviewStatus(rev.id, 'hidden')}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D4C8F3] bg-white px-3.5 text-xs font-semibold text-[#473866] hover:bg-[#F3EEFC]"
                                >
                                  <EyeOff className="h-3.5 w-3.5" />
                                  <span>ปิดซ่อนรีวิว</span>
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rev.id)}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>ลบรีวิว</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= RECORD PAYOUT MODAL (INDIVIDUAL PAYER DEFAULT 0% WHT) ================= */}
      {payoutTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1A0D30]/75 p-4"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DFD2F7] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#EFEAF9] pb-3">
              <div>
                <p className="text-xs font-semibold text-[#6D28D9]">
                  บันทึกโอนจ่ายค่าแนะนำ 10% · โอนเต็มจำนวน 100% ในนามบุคคลธรรมดา
                </p>
                <h4 className="mt-0.5 font-display text-base font-bold text-[#241442]">
                  โอนให้ {payoutTarget.name} ({payoutTarget.referralCode})
                </h4>
                <p className="text-[11px] text-[#645382]">
                  โอนออกจาก: {PAYMENT_ACCOUNT_INFO.bankName} {PAYMENT_ACCOUNT_INFO.accountNumber} ({PAYMENT_ACCOUNT_INFO.accountName})
                </p>
              </div>
              <button
                type="button"
                aria-label="ปิด"
                onClick={() => setPayoutTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#59487A] hover:bg-[#F3EEFC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayout} className="mt-4 space-y-3.5">
              {/* Cycle Balance Quick Reference */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3 text-xs">
                <div>
                  <p className="text-[10px] text-[#645382]">
                    ยอดปิดรอบสิ้นเดือน ({stats?.payoutSchedule.closedCycleLabel})
                  </p>
                  <p className="font-display text-sm font-bold tabular-nums text-[#4C1D95]">
                    ฿{payoutTarget.closedCycleUnpaid.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#645382]">
                    ยอดระหว่างเดือน (ทบไปรอบหน้า)
                  </p>
                  <p className="font-display text-sm font-bold tabular-nums text-[#59487A]">
                    ฿{payoutTarget.currentMonthAccruing.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    ยอดค่าแนะนำก่อนหัก 100% (บาท) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={payoutTarget.unpaidCommission}
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm font-bold tabular-nums text-[#241442]"
                  />
                  <p className="mt-0.5 text-[10px] text-[#645382]">
                    สูงสุดไม่เกินยอดค้างจ่ายทั้งหมด ฿
                    {payoutTarget.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    รอบตัดยอด (ปี-เดือน)
                  </label>
                  <input
                    type="month"
                    value={payoutCutoffCycle}
                    onChange={(e) => setPayoutCutoffCycle(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                  />
                </div>
              </div>

              {/* Individual Payer / Optional WHT Breakdown Box */}
              <div className="rounded-xl border border-[#DFD2F7] bg-[#F8F5FF] p-4 space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#3B1F6B]">
                  <input
                    type="checkbox"
                    checked={payoutApplyWht}
                    onChange={(e) => setPayoutApplyWht(e.target.checked)}
                    className="h-4 w-4 accent-[#4C1D95]"
                  />
                  <span>หักภาษี ณ ที่จ่าย 3% (กรณีนิติบุคคลเท่านั้น · บุคคลธรรมดาไม่ต้องติ๊ก โอนเต็ม 100%)</span>
                </label>

                <div className="space-y-1 border-t border-[#E5DDF5] pt-2 text-xs tabular-nums">
                  <div className="flex justify-between text-[#473866]">
                    <span>ยอดค่าแนะนำก่อนหัก (100%)</span>
                    <span>฿{payoutGrossNum.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-[#B45309]">
                    <span>หักภาษี ณ ที่จ่าย {payoutApplyWht ? '3%' : '0% (บุคคลธรรมดา)'}</span>
                    <span>-฿{payoutWhtNum.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#DFD2F7] pt-1.5 text-sm font-bold text-[#1E6B3C]">
                    <span>ยอดโอนจริงจาก SCB เข้าบัญชีผู้แนะนำ</span>
                    <span>฿{payoutNetNum.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B1F6B]">
                  บัญชีปลายทางของผู้รับเงิน *
                </label>
                <input
                  type="text"
                  value={payoutRecipientBank}
                  onChange={(e) => setPayoutRecipientBank(e.target.value)}
                  placeholder="เช่น กสิกรไทย · 123-4-56789-0 · ชื่อ-นามสกุล"
                  className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    เลขบัตร ปชช./ผู้เสียภาษีผู้รับเงิน (บันทึกหลังบ้าน)
                  </label>
                  <input
                    type="text"
                    value={payoutRecipientTaxId}
                    onChange={(e) => setPayoutRecipientTaxId(e.target.value)}
                    placeholder="1-xxxx-xxxxx-xx-x (ไม่บังคับ)"
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">วันที่โอนเงิน</label>
                  <input
                    type="date"
                    value={payoutDate}
                    onChange={(e) => setPayoutDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B1F6B]">
                  ที่อยู่ผู้รับเงิน (บันทึกหลักฐานหลังบ้าน)
                </label>
                <input
                  type="text"
                  value={payoutRecipientTaxAddress}
                  onChange={(e) => setPayoutRecipientTaxAddress(e.target.value)}
                  placeholder="ระบุที่อยู่ผู้รับเงิน (ไม่บังคับ)"
                  className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B1F6B]">
                  แนบภาพสลิปโอนเงินยอด ฿{payoutNetNum.toLocaleString('th-TH', { minimumFractionDigits: 2 })} จาก SCB *
                </label>
                <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#B79CE8] bg-[#FAF8FF] px-3 py-3 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]">
                  <Upload className="h-4 w-4" />
                  <span>{payoutSlipDataUrl ? 'เปลี่ยนภาพสลิปโอนเงิน' : 'อัปโหลดภาพสลิป SCB'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePayoutSlipChange}
                    className="hidden"
                  />
                </label>
                {isSafeImageDataUrl(payoutSlipDataUrl) && (
                  <img
                    src={payoutSlipDataUrl}
                    alt="ตัวอย่างสลิปการโอน"
                    className="mt-2 max-h-40 w-full rounded-xl border border-[#E5DDF5] object-contain bg-[#FAF8FF]"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B1F6B]">หมายเหตุประกอบบัญชี</label>
                <input
                  type="text"
                  value={payoutNote}
                  onChange={(e) => setPayoutNote(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutTarget(null)}
                  className="h-10 rounded-xl border border-[#DDD2F4] px-4 text-xs font-medium text-[#59487A]"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={payoutBusy}
                  className="h-10 rounded-xl bg-[#4C1D95] px-5 text-xs font-semibold text-white hover:bg-[#3B1578] disabled:opacity-60"
                >
                  {payoutBusy ? 'กำลังบันทึก...' : 'ยืนยันการโอน & บันทึกภาษี 3%'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= SLIP IMAGE LIGHTBOX ================= */}
      {previewSlip && isSafeImageDataUrl(previewSlip.dataUrl) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1A0D30]/80 p-4"
          onClick={() => setPreviewSlip(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE2F8] bg-[#3B1F6B] px-4 py-3 text-white">
              <p className="text-xs font-semibold">{previewSlip.title}</p>
              <button
                type="button"
                aria-label="ปิดภาพสลิป"
                onClick={() => setPreviewSlip(null)}
                className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[78vh] overflow-y-auto bg-[#FAF8FF] p-4">
              <img
                src={previewSlip.dataUrl}
                alt={previewSlip.title}
                className="mx-auto max-h-[70vh] w-auto rounded-xl border border-[#E5DDF5] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
