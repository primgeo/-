/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, Suspense, lazy, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Copy, Crown, Link2, Lock, MessageCircle, Share2 } from 'lucide-react';
import type { AdminTab } from './components/AdminBackofficeModal';
import { AmbientTwinkleStars } from './components/AmbientTwinkleStars';
import { AppLaunchSplash } from './components/AppLaunchSplash';
import {
  AppSubTabId,
  AppZoneId,
  HomeZoneSelectorHub,
  resolveSectionTarget,
  ZoneSubNavHeader,
} from './components/AppZoneHub';
import { CoachingCoursesSection } from './components/CoachingCoursesSection';
import { ContactFooter } from './components/ContactFooter';
import { HeroPhilosophy } from './components/HeroPhilosophy';
import { LiveUsageStatsStrip, PublicSiteStats } from './components/LiveUsageStatsStrip';
import { MemberInboxModal, MemberInboxPopupBanner } from './components/MemberInboxModal';
import { MembershipAndReviewsSection } from './components/MembershipAndReviewsSection';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/PWAInstallButton';
import type { ReadingSharePayload } from './components/ShareReadingResultModal';
import { SmartGuideOverlay } from './components/SmartGuideOverlay';
import { SupportChatWidget } from './components/SupportChatWidget';
import { TeacherProfileSection } from './components/TeacherProfileSection';
import {
  EMPTY_TEACHER_PENDING_ALERTS,
  TeacherBackofficeTargetTab,
  TeacherFloatingAlertPopup,
  TeacherInboxModal,
  TeacherOwnerInboxBox,
  TeacherPendingAlertsData,
  TeacherStickyRedAlertBar,
} from './components/TeacherOwnerInboxBox';

const DAILY_POPUP_SEEN_STORAGE_KEY = 'jitdermtae_daily_popup_seen_v1';

const AdminBackofficeModal = lazy(() =>
  import('./components/AdminBackofficeModal').then((m) => ({ default: m.AdminBackofficeModal })),
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal })),
);
const AuspiciousChantsSection = lazy(() =>
  import('./components/AuspiciousChantsSection').then((m) => ({
    default: m.AuspiciousChantsSection,
  })),
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer })),
);
const DailyAuspiciousPopupModal = lazy(() =>
  import('./components/DailyAuspiciousPopupModal').then((m) => ({
    default: m.DailyAuspiciousPopupModal,
  })),
);
const DailyAuspiciousSection = lazy(() =>
  import('./components/DailyAuspiciousSection').then((m) => ({ default: m.DailyAuspiciousSection })),
);
const DestinyEncyclopediaSection = lazy(() =>
  import('./components/DestinyEncyclopediaSection').then((m) => ({
    default: m.DestinyEncyclopediaSection,
  })),
);
const KnowledgeGuideSection = lazy(() =>
  import('./components/KnowledgeGuideSection').then((m) => ({ default: m.KnowledgeGuideSection })),
);
const LegalTermsModal = lazy(() =>
  import('./components/LegalTermsModal').then((m) => ({ default: m.LegalTermsModal })),
);
const MindProgrammingSection = lazy(() =>
  import('./components/MindProgrammingSection').then((m) => ({ default: m.MindProgrammingSection })),
);
const NumerologyWheelSection = lazy(() =>
  import('./components/NumerologyWheelSection').then((m) => ({ default: m.NumerologyWheelSection })),
);
const PointsHistoryModal = lazy(() =>
  import('./components/PointsHistoryModal').then((m) => ({ default: m.PointsHistoryModal })),
);
const PointsMissionsSection = lazy(() =>
  import('./components/PointsMissionsSection').then((m) => ({ default: m.PointsMissionsSection })),
);
const PrivateBookingSection = lazy(() =>
  import('./components/PrivateBookingSection').then((m) => ({ default: m.PrivateBookingSection })),
);
const ShareQuoteModal = lazy(() =>
  import('./components/ShareQuoteModal').then((m) => ({ default: m.ShareQuoteModal })),
);
const ShareReadingResultModal = lazy(() =>
  import('./components/ShareReadingResultModal').then((m) => ({
    default: m.ShareReadingResultModal,
  })),
);
const ShareReferralModal = lazy(() =>
  import('./components/ShareReferralModal').then((m) => ({ default: m.ShareReferralModal })),
);
const ShopAndEbooksSection = lazy(() =>
  import('./components/ShopAndEbooksSection').then((m) => ({ default: m.ShopAndEbooksSection })),
);
const SingleCardSection = lazy(() =>
  import('./components/SingleCardSection').then((m) => ({ default: m.SingleCardSection })),
);
const SiteEditorModal = lazy(() =>
  import('./components/SiteEditorModal').then((m) => ({ default: m.SiteEditorModal })),
);
const SoulAssessmentSection = lazy(() =>
  import('./components/SoulAssessmentSection').then((m) => ({ default: m.SoulAssessmentSection })),
);
const ThreeCardSection = lazy(() =>
  import('./components/ThreeCardSection').then((m) => ({ default: m.ThreeCardSection })),
);

class ZoneErrorBoundary extends Component<
  { resetKey: string; onGoHome: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-lg rounded-2xl border border-[#DDD6F5] bg-white p-6 text-center shadow-sm">
          <h3 className="font-display text-lg font-bold text-[#241457]">
            กำลังโหลดข้อมูลส่วนนี้ใหม่อีกครั้งค่ะ
          </h3>
          <p className="mt-2 text-sm text-[#574E82]">
            หากหน้าเว็บมีการอัปเดตเวอร์ชันใหม่ แตะปุ่มด้านล่างเพื่อโหลดเนื้อหาล่าสุดได้ทันทีค่ะ
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="prism-gradient-btn inline-flex h-10 items-center justify-center rounded-xl px-5 text-sm font-bold text-white"
            >
              โหลดหน้าล่าสุด
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onGoHome();
              }}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#D4C7F4] bg-[#FAF8FF] px-4 text-sm font-semibold text-[#3B1578]"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
import {
  buildReferralShareUrl,
  copyTextReliably,
  normalizeReferralCodeInput,
  setConfiguredPublicAppUrl,
} from './services/shareLink';
import {
  INITIAL_MISSIONS,
  INITIAL_REVIEWS,
  MEMBERSHIP_TIERS,
} from './data/catalogData';
import { getBangkokTodayDateKey } from './data/dailyAuspiciousEngine';
import { DEFAULT_NUMEROLOGY_DATABASE } from './data/numerologyDatabase';
import { DEFAULT_ORACLE_CARDS } from './data/oracleCardsDatabase';
import {
  fetchNumerologyDatabase,
  fetchOracleCardsDatabase,
  loadDataSourceConfig,
  saveDataSourceConfig,
} from './services/dataConnector';
import {
  clearAllCardImages,
  deleteCardImage,
  deleteSiteImage,
  loadAllStoredImages,
  saveCardImage,
  saveSiteImage,
} from './services/imageStore';
import {
  DEFAULT_SITE_CUSTOMIZATION,
  loadNumerologyOverrides,
  loadOracleOverrides,
  loadSiteCustomization,
  mergeNumerologyWithOverrides,
  mergeOracleWithOverrides,
  saveNumerologyOverrides,
  saveOracleOverrides,
  saveSiteCustomization,
} from './services/siteCustomizationStore';
import {
  CartItem,
  DataSourceConfig,
  MemberInboxMessage,
  MemberProfile,
  MembershipTier,
  MissionItem,
  NumerologyEntry,
  OracleCard,
  PointsTransaction,
  PrivatePackage,
  ProductItem,
  ReviewItem,
  SiteCustomization,
  SiteImageSlot,
  TeacherAnnouncement,
} from './types/jitdermtae';

const SECTION_LABELS: Record<string, string> = {
  home: 'หน้าหลัก',
  'zone-divination': 'โซนดูดวง',
  'zone-coaching': 'โซนโค้ชชิ่ง',
  'zone-membership': 'โซนสมาชิก & กติกา',
  'zone-knowledge': 'โซนความรู้ & ร้านค้า',
  'daily-auspicious': 'พลังมงคล & ปฏิทิน 100 ปี',
  'destiny-encyclopedia': 'คลังดวง 7 วันเกิด & 12 ราศี',
  wheel: 'เขย่าเซียมซี',
  'single-card': 'ไพ่จิตเดิมแท้ 1 ใบ',
  'three-cards': 'ไพ่จิตเดิมแท้ 3 ใบ',
  'mind-programming': 'วงแสงลมหายใจ 99 ชุด',
  'soul-assessment': 'เช็กใจ 30 วัน · คลัง 1,000 คำถาม',
  'points-rules': 'กติกาแต้มสะสม',
  missions: 'ภารกิจสะสมแต้ม',
  'knowledge-guide': 'คลังความรู้ 2027',
  'chant-library': 'คลังบทสวดมนต์เสริมดวง 10 หมวด',
  'referral-program': 'แชร์รับค่าแนะนำ',
  ebooks: 'Ebook',
  'card-shop': 'ร้านค้า',
  'about-teacher': 'ประวัติอาจารย์',
  'coaching-courses': 'คอร์ส & โค้ชชิ่ง',
  'private-reading': 'ดูดวงส่วนตัว',
  membership: 'สมาชิก',
  reviews: 'รีวิว',
  contact: 'ติดต่ออาจารย์',
};

const POINTS_STORAGE_KEY = 'jitdermtae_points_ledger_v2';
const RECENT_ORDERS_KEY = 'jitdermtae_recent_orders_v1';
const MEMBER_EMAIL_KEY = 'jitdermtae_member_email_v1';
const REF_CODE_KEY = 'jitdermtae_ref_code_v1';
const CHECKIN_DATES_KEY = 'jitdermtae_checkin_dates_v1';
const DAILY_QUOTA_KEY = 'jitdermtae_daily_quota_v1';
const FREE_TRIAL_START_KEY = 'jitdermtae_free_trial_start_v1';
const BASIC_3CARD_TRIAL_START_KEY = 'jitdermtae_basic_3card_trial_start_v1';
const SYNCED_REF_POINTS_KEY = 'jitdermtae_synced_ref_points_v1';
const SYNCED_TIER_BONUS_KEY = 'jitdermtae_synced_tier_bonus_v1';
const SYNCED_REVIEW_REWARDS_KEY = 'jitdermtae_synced_review_rewards_v1';
const CLIENT_TOKEN_KEY = 'jitdermtae_client_token_v1';
const VISIT_COUNTED_SESSION_KEY = 'jitdermtae_visit_counted_v1';

function getMemberIdentifier(m: MemberProfile | null | undefined): string {
  if (!m) return '';
  if (m.email && m.email.trim()) return m.email.trim().toLowerCase();
  if (m.contactChannel && m.contactChannel.trim() && m.contactChannel.trim() !== '-') {
    return m.contactChannel.trim();
  }
  return m.memberId || '';
}

function getThailandDateKey(date = new Date()): string {
  const bkkMs = date.getTime() + 7 * 60 * 60 * 1000;
  return new Date(bkkMs).toISOString().slice(0, 10);
}

function daysBetweenDateKeys(startKey: string, endKey: string): number {
  const start = Date.parse(`${startKey}T00:00:00Z`);
  const end = Date.parse(`${endKey}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.max(0, Math.floor((end - start) / (24 * 60 * 60 * 1000)));
}

function loadCheckedInDates(): string[] {
  try {
    const raw = localStorage.getItem(CHECKIN_DATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      : [];
  } catch {
    return [];
  }
}

function loadDailyQuota(todayKey: string): {
  spinsUsed: number;
  cardsUsed: number;
  threeCardsUsed: number;
} {
  try {
    const raw = localStorage.getItem(DAILY_QUOTA_KEY);
    if (!raw) return { spinsUsed: 0, cardsUsed: 0, threeCardsUsed: 0 };
    const parsed = JSON.parse(raw) as {
      dateKey?: string;
      spinsUsed?: number;
      cardsUsed?: number;
      threeCardsUsed?: number;
    };
    if (parsed.dateKey !== todayKey) return { spinsUsed: 0, cardsUsed: 0, threeCardsUsed: 0 };
    return {
      spinsUsed: Math.max(0, Math.floor(Number(parsed.spinsUsed) || 0)),
      cardsUsed: Math.max(0, Math.floor(Number(parsed.cardsUsed) || 0)),
      threeCardsUsed: Math.max(0, Math.floor(Number(parsed.threeCardsUsed) || 0)),
    };
  } catch {
    return { spinsUsed: 0, cardsUsed: 0, threeCardsUsed: 0 };
  }
}

function loadOrInitTrialStart(storageKey: string, todayKey: string): string {
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && /^\d{4}-\d{2}-\d{2}$/.test(existing)) return existing;
    localStorage.setItem(storageKey, todayKey);
    return todayKey;
  } catch {
    return todayKey;
  }
}

function loadSyncedNumberMap(storageKey: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, number>;
    }
  } catch {
    // Ignore
  }
  return {};
}

function loadSyncedStringList(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadOrCreateClientToken(): string {
  try {
    const existing = localStorage.getItem(CLIENT_TOKEN_KEY);
    if (existing && existing.length >= 12) return existing;
    const fresh = `cli-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_TOKEN_KEY, fresh);
    return fresh;
  } catch {
    return `cli-${Date.now().toString(36)}`;
  }
}

const INITIAL_POINTS_TRANSACTIONS: PointsTransaction[] = [
  {
    id: 'tx-init-1',
    type: 'earn',
    amount: 300,
    balanceAfter: 300,
    title: 'โบนัสโหลดติดตั้งครั้งแรก — สมาชิกฟรี 300 แต้ม',
    detail: 'แต้มสะสมตั้งต้นสำหรับใช้แลกส่วนลดดูดวงส่วนตัว ซื้อสินค้า หรือเปิดไพ่เพิ่ม (100 แต้ม = 1 บาท)',
    timestampLabel: 'ติดตั้งครั้งแรก',
  },
];

function loadInitialPointsState(): { points: number; history: PointsTransaction[] } {
  try {
    const raw = localStorage.getItem(POINTS_STORAGE_KEY);
    if (!raw) return { points: 300, history: INITIAL_POINTS_TRANSACTIONS };
    const parsed = JSON.parse(raw) as { points?: number; history?: PointsTransaction[] };
    if (typeof parsed.points === 'number' && Array.isArray(parsed.history)) {
      return { points: Math.max(0, Math.floor(parsed.points)), history: parsed.history };
    }
  } catch {
    // Fallback safely
  }
  return { points: 300, history: INITIAL_POINTS_TRANSACTIONS };
}

function loadRecentOrderCodes(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 10)
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  // Strictly isolated base databases + local user edit overrides
  const [baseNumerology, setBaseNumerology] = useState<NumerologyEntry[]>(
    DEFAULT_NUMEROLOGY_DATABASE,
  );
  const [baseOracleCards, setBaseOracleCards] = useState<OracleCard[]>(DEFAULT_ORACLE_CARDS);
  const [numerologyOverrides, setNumerologyOverrides] = useState<
    Record<string, Partial<NumerologyEntry>>
  >(() => loadNumerologyOverrides());
  const [oracleOverrides, setOracleOverrides] = useState<Record<number, Partial<OracleCard>>>(
    () => loadOracleOverrides(),
  );

  // Editable site text, links, visibility & icons
  const [siteConfig, setSiteConfig] = useState<SiteCustomization>(() => loadSiteCustomization());

  // Custom images persisted in IndexedDB (99 card faces + 5 site image slots)
  const [customImages, setCustomImages] = useState<Record<number, string>>({});
  const [siteImages, setSiteImages] = useState<Partial<Record<SiteImageSlot, string>>>({});
  const [dataConfig, setDataConfig] = useState<DataSourceConfig>(() => loadDataSourceConfig());

  // Derived strictly isolated live datasets
  const numerologyEntries = useMemo(
    () => mergeNumerologyWithOverrides(baseNumerology, numerologyOverrides),
    [baseNumerology, numerologyOverrides],
  );
  const oracleCards = useMemo(
    () => mergeOracleWithOverrides(baseOracleCards, oracleOverrides),
    [baseOracleCards, oracleOverrides],
  );

  // User, Points Ledger (100 points = 1 baht), Membership & Missions
  const [pointsState, setPointsState] = useState<{
    points: number;
    history: PointsTransaction[];
  }>(() => loadInitialPointsState());
  const points = pointsState.points;
  const pointsHistory = pointsState.history;

  const MEMBER_SESSION_TOKEN_KEY = 'jitdermtae_member_session_v1';
  const MEMBER_PROFILE_CACHE_KEY = 'jitdermtae_member_cache_v1';
  const [memberToken, setMemberToken] = useState<string | null>(() => {
    try {
      return (
        localStorage.getItem(MEMBER_SESSION_TOKEN_KEY) ||
        sessionStorage.getItem(MEMBER_SESSION_TOKEN_KEY)
      );
    } catch {
      return null;
    }
  });
  const [member, setMember] = useState<MemberProfile | null>(() => {
    try {
      const hasToken = Boolean(
        localStorage.getItem(MEMBER_SESSION_TOKEN_KEY) ||
          sessionStorage.getItem(MEMBER_SESSION_TOKEN_KEY),
      );
      if (!hasToken) return null;
      const raw = localStorage.getItem(MEMBER_PROFILE_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as MemberProfile;
      return parsed && typeof parsed.memberId === 'string' ? parsed : null;
    } catch {
      return null;
    }
  });
  const memberTokenRef = useRef<string | null>(memberToken);
  useEffect(() => {
    memberTokenRef.current = memberToken;
  }, [memberToken]);

  // Member Inbox & Auto-Popup Notifications (Confirmed bookings, order approvals, admin messages)
  const [inboxMessages, setInboxMessages] = useState<MemberInboxMessage[]>([]);
  const [inboxUnreadCount, setInboxUnreadCount] = useState<number>(0);
  const [inboxLoading, setInboxLoading] = useState<boolean>(false);
  const [isInboxOpen, setIsInboxOpen] = useState<boolean>(false);
  const [dismissedPopupIds, setDismissedPopupIds] = useState<string[]>([]);

  const fetchMemberInbox = useCallback(async () => {
    const token = memberTokenRef.current;
    if (!token) {
      setInboxMessages([]);
      setInboxUnreadCount(0);
      return;
    }
    setInboxLoading(true);
    try {
      const res = await fetch('/api/member/inbox', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        messages?: MemberInboxMessage[];
        unreadCount?: number;
      };
      const list = Array.isArray(data.messages) ? data.messages : [];
      setInboxMessages(list);
      setInboxUnreadCount(
        typeof data.unreadCount === 'number'
          ? data.unreadCount
          : list.filter((m) => !m.isRead).length,
      );
    } catch {
      // Ignore transient network errors
    } finally {
      setInboxLoading(false);
    }
  }, []);

  const handleMarkInboxRead = useCallback(async (messageId: string) => {
    const token = memberTokenRef.current;
    if (!token) return;
    setInboxMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m)),
    );
    setInboxUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      const res = await fetch('/api/member/inbox/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messageIds: [messageId] }),
      });
      if (res.ok) {
        const data = (await res.json()) as { unreadCount?: number };
        if (typeof data.unreadCount === 'number') {
          setInboxUnreadCount(data.unreadCount);
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  const handleMarkAllInboxRead = useCallback(async () => {
    const token = memberTokenRef.current;
    if (!token) return;
    setInboxMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
    setInboxUnreadCount(0);
    try {
      await fetch('/api/member/inbox/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ markAll: true }),
      });
    } catch {
      // Ignore
    }
  }, []);

  // Teacher-Only Live Pending Approvals State (strictly returned only for 0858363555)
  const [teacherPendingAlerts, setTeacherPendingAlerts] = useState<TeacherPendingAlertsData>(
    EMPTY_TEACHER_PENDING_ALERTS,
  );
  const [adminLaunchTarget, setAdminLaunchTarget] = useState<{
    tab?: AdminTab;
    scheduleSubView?: 'schedule' | 'bookings';
  }>({});

  const openAdminBackofficeAt = useCallback(
    (tab?: TeacherBackofficeTargetTab, scheduleSubView?: 'schedule' | 'bookings') => {
      setAdminLaunchTarget({ tab, scheduleSubView });
      setIsAdminOpen(true);
    },
    [],
  );

  const fetchTeacherPendingAlerts = useCallback(async () => {
    const token = memberTokenRef.current;
    if (!token) {
      setTeacherPendingAlerts(EMPTY_TEACHER_PENDING_ALERTS);
      return;
    }
    try {
      const res = await fetch('/api/teacher/pending-alerts', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as Partial<TeacherPendingAlertsData>;
      setTeacherPendingAlerts({
        isTeacher: Boolean(data.isTeacher),
        pendingBookingsCount: Number(data.pendingBookingsCount) || 0,
        pendingOrdersCount: Number(data.pendingOrdersCount) || 0,
        pendingMembershipsCount: Number(data.pendingMembershipsCount) || 0,
        pendingReviewsCount: Number(data.pendingReviewsCount) || 0,
        pinAlertCount: Number(data.pinAlertCount) || 0,
        totalPendingCount: Number(data.totalPendingCount) || 0,
        latestPendingBooking: data.latestPendingBooking ?? null,
        pendingBookings: Array.isArray(data.pendingBookings) ? data.pendingBookings : [],
        pendingOrders: Array.isArray(data.pendingOrders) ? data.pendingOrders : [],
        pendingMemberships: Array.isArray(data.pendingMemberships) ? data.pendingMemberships : [],
        pendingReviews: Array.isArray(data.pendingReviews) ? data.pendingReviews : [],
        pinAlertMembers: Array.isArray(data.pinAlertMembers) ? data.pinAlertMembers : [],
      });
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const isTeacherAccountMember = Boolean(
    member &&
      (member.memberId === 'MEM-TEACHER-0858363555' ||
        member.contactChannel.replace(/\D/g, '') === '0858363555'),
  );
  const lastInboxVisibilitySyncRef = useRef<number>(0);

  useEffect(() => {
    if (!memberToken) {
      setInboxMessages([]);
      setInboxUnreadCount(0);
      setTeacherPendingAlerts(EMPTY_TEACHER_PENDING_ALERTS);
      return;
    }
    void fetchMemberInbox();
    if (isTeacherAccountMember) {
      void fetchTeacherPendingAlerts();
    } else {
      setTeacherPendingAlerts(EMPTY_TEACHER_PENDING_ALERTS);
    }
    const isPreviewHost =
      typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-');
    const pollIntervalMs = isPreviewHost ? 90_000 : 45_000;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchMemberInbox();
        if (isTeacherAccountMember) {
          void fetchTeacherPendingAlerts();
        }
      }
    }, pollIntervalMs);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastInboxVisibilitySyncRef.current < 20_000) return;
      lastInboxVisibilitySyncRef.current = now;
      void fetchMemberInbox();
      if (isTeacherAccountMember) {
        void fetchTeacherPendingAlerts();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [memberToken, isTeacherAccountMember, fetchMemberInbox, fetchTeacherPendingAlerts]);

  const handleInboxNavigate = useCallback(
    (target: string) => {
      if (target === 'open-admin-backoffice') {
        openAdminBackofficeAt('schedule', 'bookings');
        return;
      }
      scrollToSection(target);
    },
    [openAdminBackofficeAt],
  );

  const [isTeacherInboxOpen, setIsTeacherInboxOpen] = useState(false);
  const [teacherPopupDismissedSig, setTeacherPopupDismissedSig] = useState<string | null>(null);

  const teacherAlertSignature = useMemo(() => {
    if (!teacherPendingAlerts.isTeacher || teacherPendingAlerts.totalPendingCount <= 0) return '';
    return [
      teacherPendingAlerts.totalPendingCount,
      teacherPendingAlerts.pendingBookings[0]?.bookingRef ?? '',
      teacherPendingAlerts.pendingOrders[0]?.orderCode ?? '',
      teacherPendingAlerts.pendingMemberships[0]?.paymentCode ?? '',
      teacherPendingAlerts.pendingReviews[0]?.id ?? '',
      teacherPendingAlerts.pinAlertMembers[0]?.memberId ?? '',
    ].join('|');
  }, [teacherPendingAlerts]);

  const activePopupNotification = useMemo(() => {
    // Teacher (0858363555) uses her own distinct Crimson-Gold TeacherFloatingAlertPopup
    if (teacherPendingAlerts.isTeacher || isInboxOpen || (!memberToken && inboxMessages.length === 0)) {
      return null;
    }
    return (
      inboxMessages.find(
        (m) =>
          !m.isRead &&
          (m.category === 'booking' ||
            m.category === 'general' ||
            m.highlight ||
            Boolean(m.actionUrl)) &&
          !dismissedPopupIds.includes(m.id),
      ) ?? null
    );
  }, [teacherPendingAlerts.isTeacher, inboxMessages, dismissedPopupIds, isInboxOpen, memberToken]);

  const [pendingPinPrompt, setPendingPinPrompt] = useState<{
    identifier: string;
    stage: 'verify' | 'setup';
    maskedName?: string;
    pinLocked?: boolean;
  } | null>(null);
  const [capturedRefCode] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = normalizeReferralCodeInput(params.get('ref'));
      if (fromUrl) {
        localStorage.setItem(REF_CODE_KEY, fromUrl);
        return fromUrl;
      }
      return normalizeReferralCodeInput(localStorage.getItem(REF_CODE_KEY));
    } catch {
      return '';
    }
  });
  const todayDateKey = getThailandDateKey();
  const [membershipTierId, setMembershipTierId] = useState<MembershipTier['id']>(
    () => member?.effectiveTierId ?? member?.tierId ?? 'free',
  );
  const [dailyQuota, setDailyQuota] = useState<{
    spinsUsed: number;
    cardsUsed: number;
    threeCardsUsed: number;
  }>(() => loadDailyQuota(todayDateKey));
  const [freeTrialStartKey] = useState<string>(() =>
    loadOrInitTrialStart(FREE_TRIAL_START_KEY, todayDateKey),
  );
  const [basicThreeCardTrialStartKey] = useState<string>(() =>
    loadOrInitTrialStart(BASIC_3CARD_TRIAL_START_KEY, todayDateKey),
  );
  const [checkedInDates, setCheckedInDates] = useState<string[]>(() => loadCheckedInDates());
  const [lastCheckinBanner, setLastCheckinBanner] = useState<string | null>(null);
  const [missions, setMissions] = useState<MissionItem[]>(() => {
    const initialDates = loadCheckedInDates();
    const doneToday = initialDates.includes(todayDateKey);
    return INITIAL_MISSIONS.map((m) =>
      m.id === 'checkin' && doneToday ? { ...m, completed: true } : m,
    );
  });

  // Free (phone login, valid 7 days after registration):
  // Commerce, Orders, Reviews & UI State
  const [clientToken] = useState<string>(() => loadOrCreateClientToken());
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [recentOrderCodes, setRecentOrderCodes] = useState<string[]>(() => loadRecentOrderCodes());
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [myReviews, setMyReviews] = useState<ReviewItem[]>([]);
  const [preselectedReadingType, setPreselectedReadingType] = useState<string | undefined>(
    undefined,
  );
  const [activeZone, setActiveZone] = useState<AppZoneId>('home');
  const [activeSubTab, setActiveSubTab] = useState<AppSubTabId>('wheel');
  const [activeSection, setActiveSection] = useState<string>('home');
  const [navHistory, setNavHistory] = useState<string[]>(['home']);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLegalTermsOpen, setIsLegalTermsOpen] = useState(false);
  const [authPromptNotice, setAuthPromptNotice] = useState<string | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isShareQuoteOpen, setIsShareQuoteOpen] = useState(false);
  const [readingShareState, setReadingShareState] = useState<{
    isOpen: boolean;
    payload: ReadingSharePayload | null;
    allowTemplateSwitcher: boolean;
  }>({
    isOpen: false,
    payload: null,
    allowTemplateSwitcher: false,
  });
  const [isPointsHistoryOpen, setIsPointsHistoryOpen] = useState(false);
  const [isSupportChatOpen, setIsSupportChatOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [bookingRefreshKey, setBookingRefreshKey] = useState(0);
  const [copiedBannerType, setCopiedBannerType] = useState<'code' | 'link' | null>(null);
  const [completedReadingCount, setCompletedReadingCount] = useState(0);
  const [publicStats, setPublicStats] = useState<PublicSiteStats | null>(null);
  const [announcements, setAnnouncements] = useState<TeacherAnnouncement[]>([]);
  const [welcomePopupPhase, setWelcomePopupPhase] = useState<
    'waiting-daily' | 'ready-zones' | 'skipped-zones'
  >(() => {
    try {
      const seenDate = localStorage.getItem(DAILY_POPUP_SEEN_STORAGE_KEY);
      return seenDate !== getBangkokTodayDateKey() ? 'waiting-daily' : 'ready-zones';
    } catch {
      return 'ready-zones';
    }
  });
  const [isSplashDone, setIsSplashDone] = useState(false);
  const handleSplashComplete = useCallback(() => {
    setIsSplashDone(true);
  }, []);
  const [isDailyPopupOpen, setIsDailyPopupOpen] = useState(false);
  const [isDailyPopupSequence, setIsDailyPopupSequence] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Free membership (phone login): valid for 7 days after registration
  //   - Siem Si 0-99,00: 3x/day (7 days)
  //   - Single Card: 1x/day (7 days)
  //   - Breath Light: 3 trials (within 7 days)
  // Basic (99 THB/mo): unlimited Siem Si, 1 single-card/day every day, 3 three-card spreads/day for 7 days
  const freeSpinsLeft = Math.max(0, 3 - dailyQuota.spinsUsed);
  const freeCardsLeft = Math.max(0, 1 - dailyQuota.cardsUsed);
  const basicThreeCardsLeft = Math.max(0, 3 - dailyQuota.threeCardsUsed);
  const effectiveFreeTrialStartKey = (() => {
    if (member?.registeredAt) {
      const parsed = new Date(member.registeredAt);
      if (!Number.isNaN(parsed.getTime())) {
        return getThailandDateKey(parsed);
      }
    }
    return freeTrialStartKey;
  })();
  const freeTrialDaysUsed = Math.max(
    1,
    daysBetweenDateKeys(effectiveFreeTrialStartKey, todayDateKey) + 1,
  );
  const isFreeTrialExpired =
    Boolean(member) && !isAdminAuthenticated && membershipTierId === 'free' && freeTrialDaysUsed > 7;
  const basicThreeCardTrialDaysUsed =
    daysBetweenDateKeys(basicThreeCardTrialStartKey, todayDateKey) + 1;
  const isBasicThreeCardTrialExpired =
    membershipTierId === 'basic' && basicThreeCardTrialDaysUsed > 7;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const recordPointsChange = (
    type: 'earn' | 'spend',
    amount: number,
    title: string,
    detail: string,
  ) => {
    const cleanAmount = Math.max(0, Math.floor(amount));
    if (cleanAmount === 0) return;

    setPointsState((prev) => {
      const nextBalance =
        type === 'earn' ? prev.points + cleanAmount : Math.max(0, prev.points - cleanAmount);
      const tx: PointsTransaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        amount: cleanAmount,
        balanceAfter: nextBalance,
        title,
        detail,
        timestampLabel: new Date().toLocaleString('th-TH', {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
      };
      const nextState = {
        points: nextBalance,
        history: [tx, ...prev.history].slice(0, 100),
      };
      try {
        localStorage.setItem(POINTS_STORAGE_KEY, JSON.stringify(nextState));
      } catch {
        // Ignore storage quota errors
      }
      return nextState;
    });
  };

  const syncServerMemberBonuses = (profile: MemberProfile) => {
    const key = getMemberIdentifier(profile).toLowerCase() || profile.memberId;

    // 1) Sync +100 referral invite bonuses
    const serverRefTotal = Math.max(0, Math.floor(Number(profile.referralBonusPoints) || 0));
    if (serverRefTotal > 0) {
      const syncedMap = loadSyncedNumberMap(SYNCED_REF_POINTS_KEY);
      const prevSynced = Math.max(0, Math.floor(Number(syncedMap[key]) || 0));
      const delta = serverRefTotal - prevSynced;
      if (delta > 0) {
        syncedMap[key] = serverRefTotal;
        try {
          localStorage.setItem(SYNCED_REF_POINTS_KEY, JSON.stringify(syncedMap));
        } catch {
          // Ignore storage errors
        }
        recordPointsChange(
          'earn',
          delta,
          'โบนัสชวนเพื่อนติดตั้งแอป & ลงทะเบียน',
          `เพื่อนลงทะเบียนผ่านรหัสของคุณ (${profile.referralPointRewardsCount ?? Math.round(serverRefTotal / 100)} คน) · รับเพิ่ม +${delta.toLocaleString('th-TH')} แต้ม`,
        );
        showToast(`เพื่อนลงทะเบียนผ่านลิงก์คุณ! รับโบนัส +${delta.toLocaleString('th-TH')} แต้มแล้ว`);
      }
    }

    // 2) Sync one-time tier welcome bonus points (Basic +1,000 / VIP Monthly +2,000 / VIP Yearly +5,000)
    const serverTierTotal = Math.max(0, Math.floor(Number(profile.tierWelcomeBonusPoints) || 0));
    if (serverTierTotal > 0) {
      const syncedTierMap = loadSyncedNumberMap(SYNCED_TIER_BONUS_KEY);
      const prevTierSynced = Math.max(0, Math.floor(Number(syncedTierMap[key]) || 0));
      const tierDelta = serverTierTotal - prevTierSynced;
      if (tierDelta > 0) {
        syncedTierMap[key] = serverTierTotal;
        try {
          localStorage.setItem(SYNCED_TIER_BONUS_KEY, JSON.stringify(syncedTierMap));
        } catch {
          // Ignore storage errors
        }
        const tierObj = MEMBERSHIP_TIERS.find((t) => t.id === profile.tierId);
        recordPointsChange(
          'earn',
          tierDelta,
          `โบนัสต้อนรับการสมัคร${tierObj?.name ?? 'สมาชิก'}`,
          `อาจารย์อนุมัติสมาชิกแล้ว · รับแต้มสะสมแรกเข้า +${tierDelta.toLocaleString('th-TH')} แต้ม`,
        );
        showToast(
          `ยินดีด้วย! สิทธิ์${tierObj?.name ?? 'สมาชิก'}เปิดใช้งานแล้ว พร้อมรับโบนัส +${tierDelta.toLocaleString('th-TH')} แต้ม`,
        );
      }
    }
  };

  const fetchPublicAndMyReviews = async (emailOverride?: string) => {
    try {
      const params = new URLSearchParams();
      if (clientToken) params.set('clientToken', clientToken);
      const emailToUse = emailOverride ?? member?.email;
      if (emailToUse) params.set('email', emailToUse);

      const res = await fetch(`/api/reviews?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        reviews?: ReviewItem[];
        myReviews?: ReviewItem[];
      };
      if (Array.isArray(data.reviews) && data.reviews.length > 0) {
        setReviews(data.reviews);
      } else if (Array.isArray(data.reviews)) {
        setReviews([]);
      }
      if (Array.isArray(data.myReviews)) {
        setMyReviews(data.myReviews);

        // Credit approved review mission rewards idempotently once teacher publishes them
        const syncedIds = new Set(loadSyncedStringList(SYNCED_REVIEW_REWARDS_KEY));
        let newlyCreditedPoints = 0;
        for (const rev of data.myReviews) {
          if (rev.status === 'approved' && rev.pointsRewarded && !syncedIds.has(rev.id)) {
            const rewardPts = Math.max(1, Math.floor(Number(rev.rewardPoints) || 30));
            syncedIds.add(rev.id);
            newlyCreditedPoints += rewardPts;
            recordPointsChange(
              'earn',
              rewardPts,
              'ภารกิจ: เขียนรีวิวชุมชนจิตเดิมแท้',
              `ขอบคุณสำหรับรีวิว “${rev.readingType}” ของคุณ · รับเพิ่ม +${rewardPts} แต้ม`,
            );
          }
        }
        if (newlyCreditedPoints > 0) {
          try {
            localStorage.setItem(SYNCED_REVIEW_REWARDS_KEY, JSON.stringify(Array.from(syncedIds)));
          } catch {
            // Ignore storage errors
          }
          setMissions((prev) =>
            prev.map((m) => (m.id === 'review' ? { ...m, completed: true } : m)),
          );
          showToast(
            `ขอบคุณสำหรับรีวิวค่ะ! ระบบเพิ่ม +${newlyCreditedPoints} แต้มสะสมเข้าบัญชีให้แล้วค่ะ`,
          );
        } else if (data.myReviews.some((r) => r.status === 'approved' && r.pointsRewarded)) {
          setMissions((prev) =>
            prev.map((m) => (m.id === 'review' ? { ...m, completed: true } : m)),
          );
        }
      }
    } catch {
      // Keep current reviews gracefully
    }
  };

  const trackPublicStatEvent = (type: 'visit' | 'wheel' | 'card' | 'guide') => {
    fetch('/api/public-stats/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicSiteStats | null) => {
        if (data && typeof data.totalVisits === 'number') {
          setPublicStats(data);
        }
      })
      .catch(() => undefined);
  };

  const fetchPublicStats = () => {
    fetch('/api/public-stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicSiteStats | null) => {
        if (data && typeof data.totalVisits === 'number') {
          setPublicStats(data);
        }
      })
      .catch(() => undefined);
  };

  const fetchAnnouncements = () => {
    fetch('/api/announcements')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { announcements?: TeacherAnnouncement[] } | null) => {
        if (Array.isArray(data?.announcements)) {
          setAnnouncements(data.announcements);
        }
      })
      .catch(() => undefined);
  };

  const dismissDailyPopupForToday = () => {
    try {
      localStorage.setItem(DAILY_POPUP_SEEN_STORAGE_KEY, getBangkokTodayDateKey());
    } catch {
      // Ignore storage errors
    }
    setIsDailyPopupOpen(false);
    setIsDailyPopupSequence(false);
    setWelcomePopupPhase((prev) => (prev === 'waiting-daily' ? 'ready-zones' : prev));
  };

  const openFullDailyGuideFromPopup = () => {
    try {
      localStorage.setItem(DAILY_POPUP_SEEN_STORAGE_KEY, getBangkokTodayDateKey());
    } catch {
      // Ignore storage errors
    }
    setIsDailyPopupOpen(false);
    setIsDailyPopupSequence(false);
    setWelcomePopupPhase('skipped-zones');
    scrollToSection('daily-auspicious');
  };

  const openMembershipFromDailyPopup = () => {
    try {
      localStorage.setItem(DAILY_POPUP_SEEN_STORAGE_KEY, getBangkokTodayDateKey());
    } catch {
      // Ignore storage errors
    }
    setIsDailyPopupOpen(false);
    setIsDailyPopupSequence(false);
    setWelcomePopupPhase('skipped-zones');
    scrollToSection('membership');
  };

  const fetchAndSyncMemberProfile = async (
    identifier: string,
    options?: { openModalOnPinChallenge?: boolean },
  ): Promise<MemberProfile | null> => {
    try {
      const cleanId = identifier.trim();
      if (!cleanId) return null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (memberTokenRef.current) {
        headers.Authorization = `Bearer ${memberTokenRef.current}`;
      }
      const res = await fetch('/api/members/profile', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          identifier: cleanId,
          email: cleanId.includes('@') ? cleanId.toLowerCase() : undefined,
        }),
      });
      if (!res.ok && res.status !== 423) return null;
      const data = (await res.json()) as {
        member?: MemberProfile;
        memberToken?: string;
        requiresPin?: boolean;
        requiresPinSetup?: boolean;
        pinLocked?: boolean;
        maskedName?: string;
      };
      if (data.requiresPin || data.requiresPinSetup) {
        try {
          localStorage.removeItem(MEMBER_PROFILE_CACHE_KEY);
        } catch {
          // Ignore
        }
        setPendingPinPrompt({
          identifier: cleanId,
          stage: data.requiresPinSetup ? 'setup' : 'verify',
          maskedName: data.maskedName,
          pinLocked: Boolean(data.pinLocked),
        });
        if (options?.openModalOnPinChallenge) {
          setIsAuthOpen(true);
        }
        return null;
      }
      if (data.member) {
        if (data.memberToken) {
          memberTokenRef.current = data.memberToken;
          setMemberToken(data.memberToken);
          try {
            localStorage.setItem(MEMBER_SESSION_TOKEN_KEY, data.memberToken);
            sessionStorage.setItem(MEMBER_SESSION_TOKEN_KEY, data.memberToken);
          } catch {
            // Ignore
          }
        }
        try {
          localStorage.setItem(MEMBER_PROFILE_CACHE_KEY, JSON.stringify(data.member));
        } catch {
          // Ignore
        }
        setPendingPinPrompt(null);
        setMember(data.member);
        setMembershipTierId(data.member.effectiveTierId ?? data.member.tierId);
        syncServerMemberBonuses(data.member);
        return data.member;
      }
      return null;
    } catch {
      return null;
    }
  };

  const refreshMemberProfile = async (identifier: string): Promise<void> => {
    await fetchAndSyncMemberProfile(identifier);
  };

  const handleManualRefreshMembershipStatus = async () => {
    const idToCheck =
      getMemberIdentifier(member) ||
      (() => {
        try {
          return localStorage.getItem(MEMBER_EMAIL_KEY) || '';
        } catch {
          return '';
        }
      })();
    if (!idToCheck) {
      openAuthModal('กรุณาเข้าสู่ระบบด้วยเบอร์โทรหรือ LINE ID ที่ใช้สมัคร เพื่อตรวจสอบสิทธิ์ค่ะ');
      return;
    }
    const updated = await fetchAndSyncMemberProfile(idToCheck, {
      openModalOnPinChallenge: true,
    });
    if (!updated) return;
    if (updated && updated.vipRenewalStatus === 'paused') {
      showToast(
        `สมาชิกของคุณครบรอบแล้ว กำลังพักสิทธิ์ชั่วคราว (ยอดสะสมเดิม ฿${updated.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })} และรหัส ${updated.referralCode ?? ''} ยังเก็บไว้ครบ ต่ออายุสมาชิก 99 / 999 / 6,999 บ. เพื่อเปิดใช้ต่อได้ทันทีค่ะ)`,
      );
    } else if (updated && (updated.effectiveTierId ?? updated.tierId) !== 'free') {
      const effectiveId = updated.effectiveTierId ?? updated.tierId;
      const tierObj = MEMBERSHIP_TIERS.find((t) => t.id === effectiveId);
      showToast(
        `ยินดีด้วยค่ะ! สิทธิ์ ${tierObj?.name ?? 'สมาชิก'} เปิดใช้งานแล้ว · ปลดล็อกคู่มือ 2027 ครบทั้ง 11 บทเรียบร้อยค่ะ`,
      );
    } else {
      showToast(
        'ขณะนี้อยู่ระหว่างรออาจารย์ตรวจสอบสลิปค่ะ หากโอนแล้วแต่ยังไม่ได้รับสิทธิ์ แจ้งอาจารย์ทาง LINE @jitdermtae ได้เลยนะคะ',
      );
    }
  };

  // Restore saved member profile and load public bootstrap data (stats, reviews, announcements, config) in 1 request
  useEffect(() => {
    let savedIdentifier: string | null = null;
    try {
      savedIdentifier = localStorage.getItem(MEMBER_EMAIL_KEY);
      if (savedIdentifier) {
        void refreshMemberProfile(savedIdentifier);
      }
    } catch {
      // Ignore storage access errors
    }

    let shouldRecordVisit = false;
    try {
      const alreadyCounted = sessionStorage.getItem(VISIT_COUNTED_SESSION_KEY);
      if (!alreadyCounted) {
        sessionStorage.setItem(VISIT_COUNTED_SESSION_KEY, '1');
        shouldRecordVisit = true;
      }
    } catch {
      // Ignore storage errors
    }

    const params = new URLSearchParams();
    if (clientToken) params.set('clientToken', clientToken);
    if (savedIdentifier && savedIdentifier.includes('@')) {
      params.set('email', savedIdentifier.toLowerCase());
    }
    if (shouldRecordVisit) {
      params.set('recordVisit', '1');
    }

    fetch(`/api/bootstrap?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            publicAppUrl?: string;
            stats?: PublicSiteStats;
            announcements?: TeacherAnnouncement[];
            reviews?: ReviewItem[];
            myReviews?: ReviewItem[];
          } | null,
        ) => {
          if (!data) return;
          if (data.publicAppUrl) {
            setConfiguredPublicAppUrl(data.publicAppUrl);
          }
          if (data.stats && typeof data.stats.totalVisits === 'number') {
            setPublicStats(data.stats);
          }
          if (Array.isArray(data.announcements)) {
            setAnnouncements(data.announcements);
          }
          if (Array.isArray(data.reviews)) {
            setReviews(data.reviews);
          }
          if (Array.isArray(data.myReviews)) {
            setMyReviews(data.myReviews);
          }
        },
      )
      .catch(() => undefined);

    // Morning auspicious popup is triggered cleanly once the 1.2s brand splash finishes
  }, []);

  // Trigger Daily Auspicious Popup #1 cleanly right after the launch splash finishes
  useEffect(() => {
    if (!isSplashDone) return;
    let dailyPopupTimer: number | null = null;
    try {
      const seenDate = localStorage.getItem(DAILY_POPUP_SEEN_STORAGE_KEY);
      if (seenDate !== getBangkokTodayDateKey()) {
        dailyPopupTimer = window.setTimeout(() => {
          setIsDailyPopupSequence(true);
          setIsDailyPopupOpen(true);
        }, 280);
      }
    } catch {
      // Ignore storage errors
    }

    return () => {
      if (dailyPopupTimer !== null) {
        window.clearTimeout(dailyPopupTimer);
      }
    };
  }, [isSplashDone]);

  // Poll member profile & refresh with a 30s focus cooldown so switching windows never spams API requests
  const memberIdKeyForPoll = getMemberIdentifier(member);
  const memberEmailForPoll = member?.email || undefined;
  const lastFocusSyncRef = useRef<number>(0);

  useEffect(() => {
    const isPreviewHost =
      typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-');
    const pollMs = isPreviewHost
      ? 180_000
      : memberIdKeyForPoll && membershipTierId === 'free'
        ? 60_000
        : 180_000;
    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (memberIdKeyForPoll) {
        void refreshMemberProfile(memberIdKeyForPoll);
      }
      void fetchPublicAndMyReviews(memberEmailForPoll);
      fetchPublicStats();
    }, pollMs);

    const handleFocus = () => {
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 30_000) return;
      lastFocusSyncRef.current = now;
      if (memberIdKeyForPoll) {
        void refreshMemberProfile(memberIdKeyForPoll);
      }
      fetchPublicStats();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [memberIdKeyForPoll, memberEmailForPoll, membershipTierId]);

  // Load persisted custom images from IndexedDB & external DB if configured
  useEffect(() => {
    loadAllStoredImages().then(({ cardImages, siteImages: storedSiteImgs }) => {
      if (Object.keys(cardImages).length > 0) setCustomImages(cardImages);
      if (Object.keys(storedSiteImgs).length > 0) setSiteImages(storedSiteImgs);
    });

    if (dataConfig.mode !== 'builtin') {
      Promise.all([
        fetchNumerologyDatabase(dataConfig),
        fetchOracleCardsDatabase(dataConfig),
      ])
        .then(([numData, cardData]) => {
          setBaseNumerology(numData);
          setBaseOracleCards(cardData);
        })
        .catch(() => {
          // Keep built-in complete datasets gracefully
        });
    }
  }, [dataConfig]);

  // Sync activeSection cleanly with current Zone / Sub-Tab
  useEffect(() => {
    setActiveSection(activeZone === 'home' ? 'home' : activeSubTab);
  }, [activeZone, activeSubTab]);

  const performScrollTo = (sectionId: string) => {
    // Contact footer is always visible at the bottom of every zone
    if (sectionId === 'contact') {
      const contactEl = document.getElementById('contact');
      if (contactEl) {
        contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    const target = resolveSectionTarget(sectionId);
    setActiveZone(target.zone);
    if (target.subTab) {
      setActiveSubTab(target.subTab);
      setActiveSection(target.subTab);
    } else {
      setActiveSection('home');
    }

    const deepAnchors = new Set([
      'points-rules',
      'course-self-love',
      'course-three-day',
      'course-private-coach',
      'coaching-video-reviews',
    ]);

    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        if (deepAnchors.has(target.anchorId)) {
          const el = document.getElementById(target.anchorId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
          }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
    });
  };

  const scrollToSection = (sectionId: string) => {
    setNavHistory((prev) => {
      const last = prev[prev.length - 1];
      if (last === sectionId) return prev;
      return [...prev.slice(-19), sectionId];
    });
    performScrollTo(sectionId);
  };

  const handleGoBackMenu = () => {
    if (navHistory.length > 1) {
      const nextHistory = navHistory.slice(0, -1);
      const targetId = nextHistory[nextHistory.length - 1] || 'home';
      setNavHistory(nextHistory);
      performScrollTo(targetId);
      return;
    }
    if (activeZone !== 'home') {
      performScrollTo('home');
    }
  };

  const canGoBack = navHistory.length > 1 || activeZone !== 'home';
  const previousSectionId =
    navHistory.length > 1 ? navHistory[navHistory.length - 2] : activeZone !== 'home' ? 'home' : null;
  const previousSectionLabel = previousSectionId ? (SECTION_LABELS[previousSectionId] ?? 'หน้าหลัก') : null;

  const handleShareReferralLink = async () => {
    const shareUrl = buildReferralShareUrl(member?.referralCode);
    setIsShareModalOpen(true);
    const copied = await copyTextReliably(shareUrl);
    if (copied) {
      showToast(
        member?.referralCode
          ? `คัดลอกลิงก์แชร์ (${member.referralCode}) แล้ว — พร้อมเปิดและส่งต่อให้เพื่อนได้เลยค่ะ`
          : 'คัดลอกลิงก์แชร์แอปแล้ว — พร้อมส่งต่อให้เพื่อนได้เลยค่ะ',
      );
    }
  };

  const currentTier =
    MEMBERSHIP_TIERS.find((t) => t.id === membershipTierId) ?? MEMBERSHIP_TIERS[0];
  const isVipPaused = member?.vipRenewalStatus === 'paused';
  const membershipDisplayLabel = isVipPaused
    ? 'สมาชิกฟรีชั่วคราว (VIP พักสิทธิ์)'
    : currentTier.name;
  const isVip =
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';
  const hasPaidPerks = membershipTierId !== 'free';
  const hasUnlimitedWheel = membershipTierId !== 'free';
  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const openAuthModal = (reason?: string) => {
    setAuthPromptNotice(reason ?? null);
    setIsAuthOpen(true);
  };

  const isUnregisteredGuest = !member && !isAdminAuthenticated;

  const persistDailyQuota = (next: {
    spinsUsed: number;
    cardsUsed: number;
    threeCardsUsed: number;
  }) => {
    setDailyQuota(next);
    try {
      localStorage.setItem(
        DAILY_QUOTA_KEY,
        JSON.stringify({ dateKey: todayDateKey, ...next }),
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSpendPointsForSpin = (): boolean => {
    if (points < 30) return false;
    recordPointsChange(
      'spend',
      30,
      'ใช้แต้มเขย่าเซียมซีเลขศาสตร์เพิ่ม',
      'ใช้ 30 แต้มเพื่อเขย่าเซียมซีเลขศาสตร์ 0–99,00 เพิ่ม 1 ครั้ง',
    );
    showToast('ใช้ 30 แต้มสำเร็จ — เขย่าเซียมซีเลขศาสตร์ได้เลยค่ะ');
    return true;
  };

  const handleSpendPointsForCard = (): boolean => {
    if (points < 50) return false;
    recordPointsChange(
      'spend',
      50,
      'ใช้แต้มเปิดไพ่จิตเดิมแท้ 1 ใบเพิ่ม',
      'ใช้ 50 แต้มเพื่อเปิดไพ่จิตเดิมแท้ 99 ใบเพิ่มอีก 1 ครั้ง',
    );
    showToast('ใช้ 50 แต้มสำเร็จ — เลือกหยิบไพ่เพิ่มได้อีก 1 ใบค่ะ');
    return true;
  };

  const handleSpendPointsForThreeCards = (): boolean => {
    if (points < 100) return false;
    recordPointsChange(
      'spend',
      100,
      'ใช้แต้มเปิดไพ่จิตเดิมแท้ 3 ใบเพิ่ม',
      'ใช้ 100 แต้มเพื่อเปิดไพ่จิตเดิมแท้ 3 ใบแบบเจาะลึกเพิ่ม 1 ครั้ง',
    );
    showToast('ใช้ 100 แต้มสำเร็จ — เปิดไพ่ 3 ใบในหัวข้อที่เลือกได้เลยค่ะ');
    return true;
  };

  // Mission completion logic
  const handleCompleteMission = (missionId: MissionItem['id']) => {
    const target = missions.find((m) => m.id === missionId);
    if (!target) return;

    if (missionId === 'review') {
      scrollToSection('reviews');
      showToast('กรอกรีวิวด้านล่างเพื่อรับ +30 แต้มอัตโนมัติ');
      return;
    }

    if (missionId === 'invite') {
      if (!member?.referralCode) {
        openAuthModal(
          'ลงทะเบียนสมาชิกฟรี 10 วินาทีเพื่อรับรหัสชวนเพื่อนส่วนตัว (+100 แต้มเมื่อเพื่อนลงทะเบียนผ่านลิงก์ของคุณ) ค่ะ',
        );
        return;
      }
      const shareUrl = buildReferralShareUrl(member.referralCode);
      setIsShareModalOpen(true);
      void copyTextReliably(shareUrl);
      showToast(
        `เปิดลิงก์ชวนเพื่อน (${member.referralCode}) แล้ว! เมื่อเพื่อนเปิดลิงก์และลงทะเบียน คุณจะได้รับ +100 แต้มภายใน 3–5 นาที`,
      );
      return;
    }

    if (missionId === 'checkin') {
      if (isUnregisteredGuest) {
        openAuthModal(
          'ลงทะเบียนสมาชิกฟรี 10 วินาที เพื่อเช็คอินสะสมแต้มบนปฏิทินและเก็บโบนัส 300 แต้มไว้ในชื่อของคุณไม่ให้หายค่ะ',
        );
        return;
      }
      if (checkedInDates.includes(todayDateKey)) {
        showToast('วันนี้คุณเช็คอินบนปฏิทินเรียบร้อยแล้วค่ะ');
        return;
      }
      const nextDates = Array.from(new Set([...checkedInDates, todayDateKey])).slice(-90);
      setCheckedInDates(nextDates);
      try {
        localStorage.setItem(CHECKIN_DATES_KEY, JSON.stringify(nextDates));
      } catch {
        // Ignore
      }
      const earned = hasPaidPerks ? target.points * 2 : target.points;
      recordPointsChange(
        'earn',
        earned,
        `เช็คอินประจำวัน (${todayDateKey})`,
        hasPaidPerks
          ? 'บันทึกสีบนปฏิทินเช็คอิน · รับแต้มสะสม x2 สำหรับสมาชิกพื้นฐาน 99 / VIP'
          : 'บันทึกสีบนปฏิทินเช็คอินประจำวันเรียบร้อยแล้ว',
      );
      setMissions((prev) =>
        prev.map((m) => (m.id === 'checkin' ? { ...m, completed: true } : m)),
      );
      const thaiDateNow = new Date().toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      setLastCheckinBanner(
        `อัปเดตเช็คอินวันที่ ${thaiDateNow} เรียบร้อยแล้ว! ระบบบันทึกสีบนปฏิทินและเพิ่ม +${earned} แต้มแล้วค่ะ`,
      );
      showToast(`เช็คอินสำเร็จ! บันทึกสีบนปฏิทินและรับเพิ่ม +${earned} แต้ม`);
      return;
    }

    if (missionId === 'share') {
      setIsShareQuoteOpen(true);
      return;
    }

    if (target.completed) return;

    const earned = hasPaidPerks ? target.points * 2 : target.points;
    recordPointsChange(
      'earn',
      earned,
      `ภารกิจ: ${target.title}`,
      hasPaidPerks ? 'รับแต้มสะสม x2 สำหรับสมาชิกพื้นฐาน 99 / VIP' : 'รับแต้มสะสมจากภารกิจรายวัน',
    );
    setMissions((prev) =>
      prev.map((m) => (m.id === missionId ? { ...m, completed: true } : m)),
    );
  };

  const handleShareQuoteRewarded = (channelLabel: string) => {
    const shareMission = missions.find((m) => m.id === 'share');
    if (!shareMission || shareMission.completed) {
      showToast(`ส่งต่อข้อคิดพลังบวกผ่าน ${channelLabel} เรียบร้อยแล้วค่ะ`);
      return;
    }
    const earned = hasPaidPerks ? shareMission.points * 2 : shareMission.points;
    recordPointsChange(
      'earn',
      earned,
      `ภารกิจ: แชร์ข้อคิดพลังบวก (${channelLabel})`,
      hasPaidPerks
        ? 'แชร์ข้อคิดจากจิตเดิมแท้ · รับแต้มสะสม x2 สำหรับสมาชิกพื้นฐาน 99 / VIP'
        : 'แชร์ข้อคิดพลังบวกจากแอปจิตเดิมแท้เรียบร้อยแล้ว',
    );
    setMissions((prev) =>
      prev.map((m) => (m.id === 'share' ? { ...m, completed: true } : m)),
    );
    showToast(`แชร์ข้อคิดผ่าน ${channelLabel} สำเร็จ! รับเพิ่ม +${earned} แต้มค่ะ`);
  };

  const handleRequestReview = (readingType: string) => {
    setPreselectedReadingType(readingType);
    scrollToSection('reviews');
  };

  // Cart handlers
  const handleAddToCart = (product: ProductItem) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`เพิ่ม “${product.title}” ลงในตะกร้าแล้ว`);
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleCheckout = (pointsUsed: number, finalAmount: number, orderCode: string) => {
    if (pointsUsed > 0) {
      const discountBaht = Math.floor(pointsUsed / 100);
      recordPointsChange(
        'spend',
        pointsUsed,
        'ใช้แต้มแลกส่วนลดสั่งซื้อสินค้า',
        `ส่วนลด ฿${discountBaht.toLocaleString('th-TH')} · คำสั่งซื้อ ${orderCode}`,
      );
    }
    setCartItems([]);
    setRecentOrderCodes((prev) => {
      const updated = [orderCode, ...prev.filter((c) => c !== orderCode)].slice(0, 10);
      try {
        localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });
    showToast(
      `ส่งคำสั่งซื้อ ${orderCode} ยอด ฿${finalAmount.toLocaleString('th-TH')} เรียบร้อยแล้ว`,
    );
  };

  const handleBookingConfirmed = (
    pkg: PrivatePackage,
    customerName: string,
    pointsUsed: number,
    finalPrice: number,
    bookingRef: string,
    createdMessage?: MemberInboxMessage,
  ) => {
    if (pointsUsed > 0) {
      const discountBaht = Math.floor(pointsUsed / 100);
      recordPointsChange(
        'spend',
        pointsUsed,
        'ใช้แต้มแลกส่วนลดดูดวงส่วนตัว',
        `ส่วนลด ฿${discountBaht.toLocaleString('th-TH')} · ${pkg.title} (${bookingRef})`,
      );
    }
    if (createdMessage) {
      setDismissedPopupIds((prev) => prev.filter((id) => id !== createdMessage.id));
      setInboxMessages((prev) => {
        const next = [createdMessage, ...prev.filter((m) => m.id !== createdMessage.id)];
        setInboxUnreadCount(next.filter((m) => !m.isRead).length);
        return next;
      });
    }
    showToast(
      `ยืนยันคำขอจอง “${pkg.title}” สำหรับคุณ${customerName} (฿${finalPrice.toLocaleString('th-TH')}) แล้ว`,
    );
    void fetchMemberInbox();
    window.setTimeout(() => {
      void fetchMemberInbox();
    }, 800);
  };

  const handleSelectMembership = (tier: MembershipTier) => {
    if (tier.id === 'free') {
      setMembershipTierId('free');
      showToast('ใช้งานแผนสมาชิกฟรีแล้ว');
    }
  };

  const handleMembershipPaymentSubmitted = (
    tier: MembershipTier,
    paymentCode: string,
    updatedMember: MemberProfile,
  ) => {
    setMember(updatedMember);
    setMembershipTierId(updatedMember.effectiveTierId ?? updatedMember.tierId);
    const savedId = getMemberIdentifier(updatedMember);
    if (savedId) {
      try {
        localStorage.setItem(MEMBER_EMAIL_KEY, savedId);
      } catch {
        // Ignore
      }
    }
    fetchPublicStats();
    showToast(
      tier.id === 'basic'
        ? `ส่งแจ้งโอนสมัคร ${tier.name} (${paymentCode}) แล้ว เมื่ออาจารย์กดอนุมัติ ให้กดรีเฟรชเพื่อปลดล็อกคู่มือ 11 บททันทีค่ะ`
        : `ส่งแจ้งโอนสมัคร ${tier.name} (${paymentCode}) แล้ว เมื่ออาจารย์กดอนุมัติ ให้กดรีเฟรชเพื่อเปิดสิทธิ์ VIP และคู่มือ 11 บททันทีค่ะ`,
    );
  };

  const handleSubmitReview = async (
    payload: Omit<ReviewItem, 'id' | 'dateLabel'>,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: payload.authorName,
          roleOrContext: payload.roleOrContext,
          rating: payload.rating,
          comment: payload.comment,
          readingType: payload.readingType,
          memberEmail: member?.email || undefined,
          clientToken,
        }),
      });
      const data = (await res.json()) as { review?: ReviewItem; error?: string };
      if (!res.ok || !data.review) {
        return { ok: false, error: data.error || 'ไม่สามารถส่งรีวิวได้ในขณะนี้' };
      }

      await fetchPublicAndMyReviews(member?.email || undefined);
      fetchPublicStats();
      showToast(
        'ขอบคุณสำหรับรีวิวค่ะ! ระบบได้รับรีวิวของคุณเรียบร้อยแล้วค่ะ',
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'ไม่สามารถเชื่อมต่อระบบเพื่อส่งรีวิวได้ กรุณาลองใหม่อีกครั้ง' };
    }
  };

  const handleMemberAuthenticated = (
    nextMember: MemberProfile,
    isNewLogin: boolean,
    nextMemberToken?: string,
  ) => {
    const isFirstLogin = member === null && isNewLogin;
    if (nextMemberToken) {
      memberTokenRef.current = nextMemberToken;
      setMemberToken(nextMemberToken);
      try {
        localStorage.setItem(MEMBER_SESSION_TOKEN_KEY, nextMemberToken);
        sessionStorage.setItem(MEMBER_SESSION_TOKEN_KEY, nextMemberToken);
      } catch {
        // Ignore
      }
    }
    setPendingPinPrompt(null);
    setMember(nextMember);
    setMembershipTierId(nextMember.effectiveTierId ?? nextMember.tierId);
    try {
      localStorage.setItem(MEMBER_PROFILE_CACHE_KEY, JSON.stringify(nextMember));
    } catch {
      // Ignore
    }
    syncServerMemberBonuses(nextMember);
    void fetchPublicAndMyReviews(nextMember.email || undefined);
    fetchPublicStats();
    const savedId = getMemberIdentifier(nextMember);
    if (savedId) {
      try {
        localStorage.setItem(MEMBER_EMAIL_KEY, savedId);
      } catch {
        // Ignore
      }
    }
    if (isFirstLogin) {
      showToast(
        `ยินดีต้อนรับคุณ${nextMember.name} เข้าสู่ชุมชนจิตเดิมแท้ค่ะ${nextMember.referralCode ? ` (รหัสแนะนำของคุณ: ${nextMember.referralCode})` : ''}`,
      );
    } else if (isNewLogin) {
      showToast(`เข้าสู่ระบบในชื่อ ${nextMember.name} เรียบร้อยแล้ว`);
    }
  };

  // --- In-App Site Editor Handlers ---
  const handleUpdateOracleCard = (cardId: number, updated: Partial<OracleCard>) => {
    setOracleOverrides((prev) => {
      const next = {
        ...prev,
        [cardId]: {
          ...(prev[cardId] ?? {}),
          ...updated,
          readings: {
            ...(prev[cardId]?.readings ?? {}),
            ...(updated.readings ?? {}),
          } as OracleCard['readings'],
        },
      };
      saveOracleOverrides(next);
      return next;
    });
  };

  const handleUpdateNumerologyEntry = (code: string, updated: Partial<NumerologyEntry>) => {
    setNumerologyOverrides((prev) => {
      const next = {
        ...prev,
        [code]: { ...(prev[code] ?? {}), ...updated },
      };
      saveNumerologyOverrides(next);
      return next;
    });
  };

  const handleUpdateSiteConfig = (next: SiteCustomization) => {
    setSiteConfig(next);
    saveSiteCustomization(next);
  };

  const handleUploadSiteImage = async (slot: SiteImageSlot, dataUrl: string) => {
    await saveSiteImage(slot, dataUrl);
    setSiteImages((prev) => ({ ...prev, [slot]: dataUrl }));
  };

  const handleDeleteSiteImage = async (slot: SiteImageSlot) => {
    await deleteSiteImage(slot);
    setSiteImages((prev) => {
      const copy = { ...prev };
      delete copy[slot];
      return copy;
    });
  };

  const handleSaveAndSyncData = async (nextConfig: DataSourceConfig) => {
    const [numData, cardData] = await Promise.all([
      fetchNumerologyDatabase(nextConfig),
      fetchOracleCardsDatabase(nextConfig),
    ]);
    const stampedConfig = {
      ...nextConfig,
      lastSyncedAt: new Date().toISOString(),
    };
    setBaseNumerology(numData);
    setBaseOracleCards(cardData);
    setDataConfig(stampedConfig);
    saveDataSourceConfig(stampedConfig);
  };

  const handleUploadSingleCardImage = async (cardId: number, dataUrl: string) => {
    await saveCardImage(cardId, dataUrl);
    setCustomImages((prev) => ({ ...prev, [cardId]: dataUrl }));
  };

  const handleUploadBatchCardImages = async (
    entries: Array<{ cardId: number; dataUrl: string }>,
  ) => {
    const nextMap = { ...customImages };
    for (const item of entries) {
      await saveCardImage(item.cardId, item.dataUrl);
      nextMap[item.cardId] = item.dataUrl;
    }
    setCustomImages(nextMap);
  };

  const handleDeleteCardImage = async (cardId: number) => {
    await deleteCardImage(cardId);
    setCustomImages((prev) => {
      const copy = { ...prev };
      delete copy[cardId];
      return copy;
    });
  };

  const handleClearAllCardImages = async () => {
    await clearAllCardImages();
    setCustomImages({});
  };

  const handleImportFullBackup = (backup: {
    siteConfig?: SiteCustomization;
    oracleOverrides?: Record<number, Partial<OracleCard>>;
    numerologyOverrides?: Record<string, Partial<NumerologyEntry>>;
  }) => {
    if (backup.siteConfig) {
      const mergedSite = {
        ...DEFAULT_SITE_CUSTOMIZATION,
        ...backup.siteConfig,
        visibleSections: {
          ...DEFAULT_SITE_CUSTOMIZATION.visibleSections,
          ...(backup.siteConfig.visibleSections ?? {}),
        },
        uiIcons: {
          ...DEFAULT_SITE_CUSTOMIZATION.uiIcons,
          ...(backup.siteConfig.uiIcons ?? {}),
        },
      };
      setSiteConfig(mergedSite);
      saveSiteCustomization(mergedSite);
    }
    if (backup.oracleOverrides) {
      setOracleOverrides(backup.oracleOverrides);
      saveOracleOverrides(backup.oracleOverrides);
    }
    if (backup.numerologyOverrides) {
      setNumerologyOverrides(backup.numerologyOverrides);
      saveNumerologyOverrides(backup.numerologyOverrides);
    }
  };

  const handleResetAllCustomizations = () => {
    setSiteConfig(DEFAULT_SITE_CUSTOMIZATION);
    saveSiteCustomization(DEFAULT_SITE_CUSTOMIZATION);
    setOracleOverrides({});
    saveOracleOverrides({});
    setNumerologyOverrides({});
    saveNumerologyOverrides({});
  };

  return (
    <div className="relative min-h-screen bg-[#F5F3FC] text-[#1F1947]">
      <AmbientTwinkleStars />
      <div className="sticky top-0 z-40">
        {/* Absolute Top-of-App Red Blinking Alert Bar for Teacher (0858363555) */}
        <TeacherStickyRedAlertBar
          alerts={teacherPendingAlerts}
          unreadMessageCount={inboxUnreadCount}
          onOpenTeacherInbox={() => {
            setIsTeacherInboxOpen(true);
            void fetchTeacherPendingAlerts();
            void fetchMemberInbox();
          }}
          onOpenBackofficeTab={openAdminBackofficeAt}
        />

        {/* Absolute Top-of-App Red Blinking Alert Bar for Members (Bookings & Urgent Messages from Teacher) */}
        {!teacherPendingAlerts.isTeacher &&
          (memberToken || member || inboxMessages.length > 0) &&
          inboxUnreadCount > 0 &&
          inboxMessages[0] &&
          (() => {
            const latestUnread = inboxMessages.find((m) => !m.isRead) ?? inboxMessages[0];
            const latestLineUrl =
              latestUnread.actionUrl &&
              /^https?:\/\//i.test(latestUnread.actionUrl) &&
              (latestUnread.actionUrl.includes('line.me') ||
                latestUnread.actionUrl.includes('lin.ee'))
                ? latestUnread.actionUrl
                : null;
            return (
              <div
                role="alert"
                aria-live="assertive"
                className="animate-teacher-red-blink border-b-2 border-[#FDE047] bg-[#DC2626] px-3 py-2.5 text-white shadow-lg sm:px-6"
              >
                <div className="mx-auto flex max-w-[1280px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setIsInboxOpen(true);
                      void fetchMemberInbox();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                  >
                    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDE047] text-[#991B1B] shadow-xs">
                      <Bell className="h-4 w-4 animate-bounce" />
                      <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white" />
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-[#FEF08A] border border-[#991B1B]" />
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[#FEF08A]">
                        แจ้งเตือนด่วน! คุณมีข้อความใหม่ {inboxUnreadCount} ข้อความ · แตะเช็กสถานะคิว/ข้อความจากอาจารย์
                      </p>
                      <p className="truncate text-xs sm:text-sm font-extrabold text-white">
                        {latestUnread.title}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    {latestLineUrl && (
                      <a
                        href={latestLineUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-white/40 bg-[#06C755] hover:bg-[#05B14B] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" />
                        <span>ทักไลน์อาจารย์</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsInboxOpen(true);
                        void fetchMemberInbox();
                      }}
                      className="inline-flex min-h-[38px] flex-1 sm:flex-initial items-center justify-center shrink-0 rounded-xl bg-[#FDE047] hover:bg-[#FACC15] px-3.5 py-1.5 text-xs font-extrabold text-[#7F1D1D] shadow-xs cursor-pointer"
                    >
                      เปิดอ่านทันที
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        <Navbar
          siteConfig={siteConfig}
          logoUrl={siteImages.logo}
          points={points}
          cartCount={totalCartCount}
          userName={member?.name ?? null}
          membershipLabel={membershipDisplayLabel}
          paidReferralCode={
            hasPaidPerks && !isVipPaused && member?.referralCode ? member.referralCode : null
          }
          activeSection={activeSection}
          activeZone={activeZone}
          canGoBack={canGoBack}
          previousSectionLabel={previousSectionLabel}
          onGoBack={handleGoBackMenu}
          onNavigate={scrollToSection}
          onShareReferral={handleShareReferralLink}
          onQuickCopyReferralCode={async (code) => {
            const ok = await copyTextReliably(code);
            if (ok) {
              showToast(`คัดลอกรหัสแนะนำ ${code} เรียบร้อยแล้วค่ะ ส่งบอกเพื่อนได้เลย`);
            }
          }}
          inboxUnreadCount={inboxUnreadCount}
          isTeacherOwner={
            teacherPendingAlerts.isTeacher ||
            Boolean(
              member &&
                (member.memberId === 'MEM-TEACHER-0858363555' ||
                  member.contactChannel.replace(/\D/g, '') === '0858363555'),
            )
          }
          teacherPendingCount={
            teacherPendingAlerts.isTeacher
              ? teacherPendingAlerts.totalPendingCount > 0
                ? teacherPendingAlerts.totalPendingCount
                : inboxUnreadCount
              : 0
          }
          onOpenInbox={() => {
            setIsInboxOpen(true);
            if (memberTokenRef.current) {
              void fetchMemberInbox();
            }
          }}
          onOpenTeacherInbox={() => {
            if (!memberTokenRef.current) {
              openAuthModal('กรุณายืนยันรหัส PIN ของอาจารย์เพื่อเชื่อมกล่องแจ้งเตือนสดบนเครื่องนี้ค่ะ');
              return;
            }
            setIsTeacherInboxOpen(true);
            void fetchTeacherPendingAlerts();
            void fetchMemberInbox();
          }}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenPointsHistory={() => setIsPointsHistoryOpen(true)}
          onOpenAdminBackoffice={() => {
            if (teacherPendingAlerts.pendingBookingsCount > 0) {
              openAdminBackofficeAt('schedule', 'bookings');
            } else if (teacherPendingAlerts.pendingOrdersCount > 0) {
              openAdminBackofficeAt('orders');
            } else if (teacherPendingAlerts.pendingMembershipsCount > 0) {
              openAdminBackofficeAt('overview');
            } else if (teacherPendingAlerts.pendingReviewsCount > 0) {
              openAdminBackofficeAt('reviews');
            } else {
              openAdminBackofficeAt('schedule', 'bookings');
            }
          }}
        />
      </div>

      {/* Teacher-Only Executive Inbox & Pending Approvals Box (Strictly for 0858363555 — Hidden for all other members) */}
      <TeacherOwnerInboxBox
        alerts={teacherPendingAlerts}
        unreadMessageCount={inboxUnreadCount}
        onRefresh={() => {
          void fetchTeacherPendingAlerts();
          void fetchMemberInbox();
        }}
        onOpenTeacherInbox={() => {
          setIsTeacherInboxOpen(true);
          void fetchTeacherPendingAlerts();
          void fetchMemberInbox();
        }}
        onOpenBackofficeTab={openAdminBackofficeAt}
      />

      {/* Prominent Member Code & Blinking Red Message Box Bar (Phone, Tablet & Desktop — Teacher & All Members) */}
      {member && (() => {
        const isTeacherBox = isTeacherAccountMember || teacherPendingAlerts.isTeacher;
        const boxAlertCount = isTeacherBox
          ? teacherPendingAlerts.totalPendingCount > 0
            ? teacherPendingAlerts.totalPendingCount
            : inboxUnreadCount
          : inboxUnreadCount;
        const hasNewBoxAlert = boxAlertCount > 0;
        const handleOpenBox = () => {
          if (isTeacherBox) {
            if (!memberTokenRef.current) {
              openAuthModal('กรุณายืนยันรหัส PIN ของอาจารย์เพื่อเชื่อมกล่องแจ้งเตือนสดบนเครื่องนี้ค่ะ');
              return;
            }
            setIsTeacherInboxOpen(true);
            void fetchTeacherPendingAlerts();
            void fetchMemberInbox();
            return;
          }
          setIsInboxOpen(true);
          if (memberTokenRef.current) {
            void fetchMemberInbox();
          }
        };
        const displayCode = member.referralCode || member.contactChannel || member.memberId;

        return (
          <div className="border-b-2 border-[#E6C15A] bg-gradient-to-r from-[#20124F] via-[#3B1B7D] to-[#124B5C] px-3.5 py-2.5 text-white shadow-xs sm:px-6">
            <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2.5">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FFE89E]/50 bg-white/12 text-[#FFE89E]">
                  <Crown className="h-4 w-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2.5 sm:gap-y-1.5">
                  <span className="text-xs font-semibold text-[#E8DEFF] sm:text-sm">
                    {hasPaidPerks && !isVipPaused && member.referralCode
                      ? `รหัสแนะนำส่วนตัวของคุณ (${membershipDisplayLabel} · ค่าแนะนำ 10%):`
                      : `รหัสสมาชิกของคุณ (${membershipDisplayLabel}):`}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-10 items-center rounded-xl border border-[#FFE89E]/65 bg-white/15 px-3 font-display text-lg font-extrabold tracking-[0.16em] text-[#FFE89E] tabular-nums sm:text-xl">
                      {displayCode}
                    </span>

                    {/* Red Blinking Notification Message Box Positioned Directly Behind Member Code (Mobile, Tablet & Desktop) */}
                    <button
                      type="button"
                      onClick={handleOpenBox}
                      aria-label={
                        hasNewBoxAlert
                          ? `กล่องข้อความแจ้งเตือน: มีข้อความใหม่ ${boxAlertCount} รายการ`
                          : 'เปิดกล่องข้อความแจ้งเตือน'
                      }
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-xs sm:text-sm font-extrabold transition-transform active:scale-[0.98] cursor-pointer shadow-md ${
                        hasNewBoxAlert
                          ? 'animate-teacher-red-blink border-[#FDE047] bg-[#DC2626] text-white'
                          : 'border-[#FCA5A5] bg-[#B91C1C]/90 hover:bg-[#DC2626] text-white'
                      }`}
                    >
                      <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                        <Bell
                          className={`h-4 w-4 ${
                            hasNewBoxAlert ? 'text-[#FEF08A] animate-bounce' : 'text-[#FECACA]'
                          }`}
                        />
                        {hasNewBoxAlert && (
                          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FEF08A]" />
                          </span>
                        )}
                      </span>
                      <span className="whitespace-nowrap">
                        {isTeacherBox
                          ? hasNewBoxAlert
                            ? `ข้อความเข้าใหม่ (${boxAlertCount})`
                            : 'กล่องข้อความอาจารย์'
                          : hasNewBoxAlert
                            ? `ข้อความแจ้งเตือน (${boxAlertCount})`
                            : 'กล่องข้อความแจ้งเตือน'}
                      </span>
                      {hasNewBoxAlert && (
                        <span className="inline-flex min-w-[22px] h-[22px] items-center justify-center rounded-full bg-[#FEF08A] px-1.5 text-[11px] font-extrabold text-[#991B1B] tabular-nums">
                          {boxAlertCount > 99 ? '99+' : boxAlertCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {hasPaidPerks && !isVipPaused && member.referralCode && (
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextReliably(member.referralCode!);
                      if (ok) {
                        setCopiedBannerType('code');
                        showToast(`คัดลอกรหัสแนะนำ ${member.referralCode} เรียบร้อยแล้วค่ะ`);
                        window.setTimeout(() => setCopiedBannerType(null), 2200);
                      }
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#241457] shadow-2xs transition-colors hover:bg-[#F5F0FF] whitespace-nowrap"
                  >
                    {copiedBannerType === 'code' ? (
                      <Check className="h-3.5 w-3.5 text-[#1E6B3C]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#5B21B6]" />
                    )}
                    <span>{copiedBannerType === 'code' ? 'คัดลอกรหัสแล้ว ✓' : 'คัดลอกรหัส'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const shareUrl = buildReferralShareUrl(member.referralCode!);
                      const ok = await copyTextReliably(shareUrl);
                      if (ok) {
                        setCopiedBannerType('link');
                        showToast(
                          `คัดลอกลิงก์ชวนเพื่อนติดรหัส ${member.referralCode} แล้วค่ะ เมื่อเพื่อนเปิดลิงก์จะผูกติดรหัสอัตโนมัติ`,
                        );
                        window.setTimeout(() => setCopiedBannerType(null), 2200);
                      }
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F5C542] px-3 text-xs font-extrabold text-[#241442] shadow-2xs transition-colors hover:bg-[#EAB62B] whitespace-nowrap"
                  >
                    {copiedBannerType === 'link' ? (
                      <Check className="h-3.5 w-3.5 text-[#1E6B3C]" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedBannerType === 'link' ? 'คัดลอกลิงก์แล้ว ✓' : 'คัดลอกลิงก์ติดรหัส'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareReferralLink}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/30 bg-white/12 px-3 text-xs font-bold text-white transition-colors hover:bg-white/22 whitespace-nowrap"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[#FFE89E]" />
                    <span>แชร์ให้เพื่อน</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Locked Referral Link Welcome Indicator (only when guest arrived via a friend's share link) */}
      {!member && capturedRefCode && (
        <div className="border-b border-[#D7C7F5] bg-[#F5F0FF] px-4 py-2 text-xs text-[#3B1578] sm:px-6">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 font-semibold">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
              <span>
                คุณเข้าสู่แอปผ่านลิงก์แนะนำของรหัส{' '}
                <strong className="font-display tracking-wider text-[#4C1D95]">
                  {capturedRefCode}
                </strong>{' '}
                — ระบบผูกติดรหัสผู้แนะนำให้อัตโนมัติแล้วค่ะ
              </span>
            </p>
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="rounded-lg bg-[#5B21B6] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#4C1D95]"
            >
              ลงทะเบียนสมาชิกฟรี (รับ 300 แต้ม)
            </button>
          </div>
        </div>
      )}

      {isVipPaused && member && (
        <div className="border-b border-[#F3D999] bg-[#FFFBEB] px-4 py-3 text-xs text-[#78350F] sm:px-6">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 leading-relaxed">
              <p className="font-bold text-[#92400E]">
                สถานะ VIP พักสิทธิ์ชั่วคราว (เลยรอบแล้ว {member.vipOverdueDays ?? 1} วัน) — ปรับสิทธิ์ใช้งานเป็นสมาชิกฟรีชั่วคราวและพักการรับค่าแนะนำ 10%
              </p>
              <p className="text-[#78350F]">
                รหัสเดิม <strong className="text-[#4C1D95]">{member.referralCode || '-'}</strong> และยอดค่าแนะนำสะสมเดิม{' '}
                <strong className="tabular-nums text-[#92400E]">
                  ฿{member.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                </strong>{' '}
                ยังเก็บไว้ครบตลอดค่ะ · ต่ออายุสมาชิกพื้นฐาน 99 / VIP 999 / รายปี 6,999 ด้วยบัญชีเดิมเพื่อเปิดใช้งานต่อได้ทันที
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => scrollToSection('membership')}
                className="rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B45309]"
              >
                ต่ออายุสมาชิกเพื่อเปิดใช้ต่อ
              </button>
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                className="rounded-lg border border-[#E6C57B] bg-white px-3 py-2 text-xs font-semibold text-[#78350F] hover:bg-[#FEF3C7]"
              >
                ดูยอดเดิมในบัญชี
              </button>
            </div>
          </div>
        </div>
      )}

      <main>
        {/* === HOME HUB SCREEN: 4 Big Color-Coded Zones + Brand Philosophy + Stats + Social Proof === */}
        {activeZone === 'home' && (
          <>
            <HomeZoneSelectorHub
              visibleSections={{
                wheel: siteConfig.visibleSections.wheel,
                singleCard: siteConfig.visibleSections.singleCard,
                threeCards: siteConfig.visibleSections.threeCards,
                missions: siteConfig.visibleSections.missions,
                ebooks: siteConfig.visibleSections.ebooks,
                cardShop: siteConfig.visibleSections.cardShop,
                privateReading: siteConfig.visibleSections.privateReading,
                membership: siteConfig.visibleSections.membership,
                reviews: siteConfig.visibleSections.reviews,
              }}
              latestAnnouncement={announcements[0] ?? null}
              isDailyAuspiciousLocked={isFreeTrialExpired}
              dailyAuspiciousStatusLabel={
                membershipTierId !== 'free' || isAdminAuthenticated
                  ? 'พลังมงคลประจำวันนี้ (ปลดล็อกสิทธิ์ใช้งานได้ทุกวัน)'
                  : isFreeTrialExpired
                    ? 'พลังมงคลประจำวันนี้ (ครบสิทธิ์สมาชิกฟรี 7 วันแล้ว · อัปเกรด 99 บ./เดือน เพื่อใช้ต่อทุกวัน)'
                    : member
                      ? `พลังมงคลประจำวันนี้ (สิทธิ์สมาชิกฟรี วันที่ ${Math.min(7, freeTrialDaysUsed)} / 7 · พื้นฐาน 99+ ใช้ได้ทุกวัน)`
                      : 'พลังมงคลประจำวันนี้ (สมาชิกฟรี 7 วัน · พื้นฐาน 99+ ปลดล็อกใช้ได้ทุกวัน)'
              }
              onOpenDailyPopup={() => {
                setIsDailyPopupSequence(false);
                setIsDailyPopupOpen(true);
              }}
              onSelectTarget={scrollToSection}
            />

            <HeroPhilosophy
              siteConfig={siteConfig}
              heroImageUrl={siteImages.hero}
              hideShortcutCards
              onStartDivination={() =>
                scrollToSection(
                  siteConfig.visibleSections.wheel
                    ? 'wheel'
                    : siteConfig.visibleSections.singleCard
                      ? 'single-card'
                      : 'three-cards',
                )
              }
              onContactTeacher={() => scrollToSection('contact')}
              onJumpTo={scrollToSection}
            />

            <LiveUsageStatsStrip
              stats={publicStats}
              fallbackReviewCount={reviews.length}
              onJumpToWheel={() => scrollToSection('wheel')}
              onOpenAuth={() => openAuthModal()}
            />

            {siteConfig.visibleSections.reviews && (
              <MembershipAndReviewsSection
                currentTierId={membershipTierId}
                member={member}
                capturedRefCode={capturedRefCode}
                reviews={reviews}
                myPendingReviews={myReviews.filter((r) => r.status === 'pending')}
                preselectedReadingType={preselectedReadingType}
                showMembership={false}
                showReviews={true}
                onSelectMembership={handleSelectMembership}
                onMembershipPaymentSubmitted={handleMembershipPaymentSubmitted}
                onRefreshMembershipStatus={handleManualRefreshMembershipStatus}
                onSubmitReview={handleSubmitReview}
                onOpenShareSamples={() =>
                  setReadingShareState({
                    isOpen: true,
                    payload: numerologyEntries[0]
                      ? { mode: 'wheel', entry: numerologyEntries[19] ?? numerologyEntries[0] }
                      : null,
                    allowTemplateSwitcher: true,
                  })
                }
                onOpenLegalTerms={() => setIsLegalTermsOpen(true)}
              />
            )}
          </>
        )}

        {/* === FOCUSED ZONE SCREEN: Colored Zone Header + Sub-Menu Switcher + Active Tool === */}
        {activeZone !== 'home' && (
          <>
            <ZoneSubNavHeader
              zoneId={activeZone}
              activeSubTab={activeSubTab}
              visibleSections={{
                wheel: siteConfig.visibleSections.wheel,
                singleCard: siteConfig.visibleSections.singleCard,
                threeCards: siteConfig.visibleSections.threeCards,
                missions: siteConfig.visibleSections.missions,
                ebooks: siteConfig.visibleSections.ebooks,
                cardShop: siteConfig.visibleSections.cardShop,
                privateReading: siteConfig.visibleSections.privateReading,
                membership: siteConfig.visibleSections.membership,
                reviews: siteConfig.visibleSections.reviews,
              }}
              onGoHome={() => scrollToSection('home')}
              onSelectSubTab={(subId) => scrollToSection(subId)}
            />

            <ZoneErrorBoundary
              resetKey={`${activeZone}:${activeSubTab}`}
              onGoHome={() => scrollToSection('home')}
            >
            <Suspense
              fallback={
                <div className="py-16 text-center text-sm font-semibold text-[#5846B4]">
                  กำลังเปิดเนื้อหาส่วนนี้สักครู่ค่ะ...
                </div>
              }
            >
            {/* Zone 1: ดูดวง & พยากรณ์ */}
            {activeZone === 'divination' && activeSubTab === 'daily-auspicious' && (
              <DailyAuspiciousSection
                announcements={announcements}
                membershipTierId={membershipTierId}
                isUnlockedDaily={membershipTierId !== 'free' || isAdminAuthenticated}
                requiresGuestRegistration={isUnregisteredGuest}
                freeTrialDaysUsed={Math.min(7, freeTrialDaysUsed)}
                isFreeTrialExpired={isFreeTrialExpired}
                onPromptRegister={(reason) => openAuthModal(reason)}
                onNavigateSection={scrollToSection}
              />
            )}

            {activeZone === 'divination' && activeSubTab === 'destiny-encyclopedia' && (
              <DestinyEncyclopediaSection
                requiresGuestRegistration={isUnregisteredGuest}
                onPromptRegister={(reason) => openAuthModal(reason)}
                onNavigateSection={scrollToSection}
              />
            )}

            {activeZone === 'divination' && activeSubTab === 'wheel' && siteConfig.visibleSections.wheel && (
              <NumerologyWheelSection
                entries={numerologyEntries}
                showIcons={siteConfig.uiIcons.showCardSectionIcons}
                membershipTierId={membershipTierId}
                freeSpinsLeft={hasUnlimitedWheel ? 99 : isFreeTrialExpired ? 0 : freeSpinsLeft}
                freeTrialDaysUsed={Math.min(7, freeTrialDaysUsed)}
                isFreeTrialExpired={isFreeTrialExpired}
                points={points}
                requiresGuestRegistration={isUnregisteredGuest}
                onPromptRegister={(reason) => openAuthModal(reason)}
                onCompletedSpin={() => {
                  trackPublicStatEvent('wheel');
                  setCompletedReadingCount((c) => c + 1);
                  if (!hasUnlimitedWheel) {
                    persistDailyQuota({
                      ...dailyQuota,
                      spinsUsed: dailyQuota.spinsUsed + 1,
                    });
                  }
                }}
                onSpendPointsForSpin={handleSpendPointsForSpin}
                onUpgradeClick={() => scrollToSection('membership')}
                onRequestReview={handleRequestReview}
                onShareReading={(entry) =>
                  setReadingShareState({
                    isOpen: true,
                    payload: { mode: 'wheel', entry },
                    allowTemplateSwitcher: false,
                  })
                }
              />
            )}

            {activeZone === 'divination' && activeSubTab === 'single-card' && siteConfig.visibleSections.singleCard && (
              <SingleCardSection
                cards={oracleCards}
                customImages={customImages}
                customCardBackUrl={siteImages.cardBack}
                showIcons={siteConfig.uiIcons.showCardSectionIcons}
                membershipTierId={membershipTierId}
                freeCardsLeft={isVip ? 99 : freeCardsLeft}
                freeTrialDaysUsed={Math.min(7, freeTrialDaysUsed)}
                isFreeTrialExpired={isFreeTrialExpired}
                basicTrialDaysUsed={Math.min(7, basicThreeCardTrialDaysUsed)}
                isBasicTrialExpired={isBasicThreeCardTrialExpired}
                points={points}
                requiresGuestRegistration={isUnregisteredGuest}
                onPromptRegister={(reason) => openAuthModal(reason)}
                onCardDrawn={() => {
                  trackPublicStatEvent('card');
                  setCompletedReadingCount((c) => c + 1);
                  if (!isVip) {
                    persistDailyQuota({
                      ...dailyQuota,
                      cardsUsed: dailyQuota.cardsUsed + 1,
                    });
                  }
                }}
                onSpendPointsForCard={handleSpendPointsForCard}
                onUpgradeClick={() => scrollToSection('membership')}
                onGoToThreeCards={() => scrollToSection('three-cards')}
                onRequestReview={handleRequestReview}
                onShareReading={(payload) =>
                  setReadingShareState({
                    isOpen: true,
                    payload: { mode: 'single-card', ...payload },
                    allowTemplateSwitcher: false,
                  })
                }
              />
            )}

            {activeZone === 'divination' && activeSubTab === 'three-cards' && siteConfig.visibleSections.threeCards && (
              <ThreeCardSection
                cards={oracleCards}
                customImages={customImages}
                customCardBackUrl={siteImages.cardBack}
                showIcons={siteConfig.uiIcons.showCardSectionIcons}
                membershipTierId={membershipTierId}
                basicThreeCardsLeft={isVip ? 99 : basicThreeCardsLeft}
                basicThreeCardTrialDaysUsed={Math.min(7, basicThreeCardTrialDaysUsed)}
                isBasicThreeCardTrialExpired={isBasicThreeCardTrialExpired}
                points={points}
                onThreeCardsCompleted={() => {
                  trackPublicStatEvent('card');
                  setCompletedReadingCount((c) => c + 1);
                  if (membershipTierId === 'basic') {
                    persistDailyQuota({
                      ...dailyQuota,
                      threeCardsUsed: dailyQuota.threeCardsUsed + 1,
                    });
                  }
                }}
                onSpendPointsForThreeCards={handleSpendPointsForThreeCards}
                onUpgradeClick={() => scrollToSection('membership')}
                onRequestReview={handleRequestReview}
                onShareReading={(payload) =>
                  setReadingShareState({
                    isOpen: true,
                    payload: { mode: 'three-cards', ...payload },
                    allowTemplateSwitcher: false,
                  })
                }
              />
            )}

            {activeZone === 'divination' && activeSubTab === 'private-reading' && siteConfig.visibleSections.privateReading && (
              <PrivateBookingSection
                availablePoints={points}
                membershipTierId={membershipTierId}
                member={member}
                memberToken={memberToken}
                refreshTrigger={bookingRefreshKey}
                onRefreshMemberProfile={refreshMemberProfile}
                onBookingConfirmed={handleBookingConfirmed}
                onOpenLegalTerms={() => setIsLegalTermsOpen(true)}
              />
            )}

            {/* Zone 2: โค้ชชิ่ง & ปลดล็อกใจ */}
            {activeZone === 'coaching' && activeSubTab === 'mind-programming' && (
              <MindProgrammingSection
                membershipTierId={membershipTierId}
                isAdminUnlocked={isAdminAuthenticated}
                isFreeTrialExpired={isFreeTrialExpired}
                requiresGuestRegistration={isUnregisteredGuest}
                onPromptRegister={(reason) => openAuthModal(reason)}
                refreshTrigger={bookingRefreshKey}
                brandThai={siteConfig.brandThai}
                logoUrl={siteImages.logo}
                contactLineLabel={siteConfig.contactLineLabel}
                onUpgradeClick={() => scrollToSection('membership')}
                onNotify={(msg) => showToast(msg)}
              />
            )}

            {activeZone === 'coaching' && activeSubTab === 'soul-assessment' && (
              <SoulAssessmentSection
                membershipTierId={membershipTierId}
                isAdminUnlocked={isAdminAuthenticated}
                memberKey={getMemberIdentifier(member) || 'guest'}
                onUpgradeClick={() => scrollToSection('membership')}
                onNavigateSection={scrollToSection}
                onNotify={(msg) => showToast(msg)}
              />
            )}

            {activeZone === 'coaching' && activeSubTab === 'coaching-courses' && (
              <CoachingCoursesSection />
            )}

            {activeZone === 'coaching' && activeSubTab === 'about-teacher' && (
              <TeacherProfileSection onNavigateToSection={scrollToSection} />
            )}

            {/* Zone 3: สมาชิก กติกา & แต้มสะสม */}
            {activeZone === 'membership' && activeSubTab === 'missions' && siteConfig.visibleSections.missions && (
              <PointsMissionsSection
                points={points}
                membershipLabel={currentTier.name}
                freeSpinsLeft={hasUnlimitedWheel ? 99 : isFreeTrialExpired ? 0 : freeSpinsLeft}
                freeCardsLeft={isVip ? 99 : freeCardsLeft}
                isFreeTrialExpired={isFreeTrialExpired}
                freeTrialDaysUsed={Math.min(7, freeTrialDaysUsed)}
                checkedInDates={checkedInDates}
                todayDateKey={todayDateKey}
                lastCheckinBanner={lastCheckinBanner}
                referralPointRewardsCount={member?.referralPointRewardsCount ?? 0}
                missions={missions}
                onCompleteMission={handleCompleteMission}
                onOpenPointsHistory={() => setIsPointsHistoryOpen(true)}
              />
            )}

            {activeZone === 'membership' && activeSubTab === 'membership' && siteConfig.visibleSections.membership && (
              <MembershipAndReviewsSection
                currentTierId={membershipTierId}
                member={member}
                capturedRefCode={capturedRefCode}
                reviews={reviews}
                myPendingReviews={myReviews.filter((r) => r.status === 'pending')}
                preselectedReadingType={preselectedReadingType}
                showMembership={true}
                showReviews={false}
                onSelectMembership={handleSelectMembership}
                onMembershipPaymentSubmitted={handleMembershipPaymentSubmitted}
                onRefreshMembershipStatus={handleManualRefreshMembershipStatus}
                onSubmitReview={handleSubmitReview}
                onOpenShareSamples={() =>
                  setReadingShareState({
                    isOpen: true,
                    payload: numerologyEntries[0]
                      ? { mode: 'wheel', entry: numerologyEntries[19] ?? numerologyEntries[0] }
                      : null,
                    allowTemplateSwitcher: true,
                  })
                }
                onOpenLegalTerms={() => setIsLegalTermsOpen(true)}
              />
            )}

            {activeZone === 'membership' && activeSubTab === 'reviews' && siteConfig.visibleSections.reviews && (
              <MembershipAndReviewsSection
                currentTierId={membershipTierId}
                member={member}
                capturedRefCode={capturedRefCode}
                reviews={reviews}
                myPendingReviews={myReviews.filter((r) => r.status === 'pending')}
                preselectedReadingType={preselectedReadingType}
                showMembership={false}
                showReviews={true}
                onSelectMembership={handleSelectMembership}
                onMembershipPaymentSubmitted={handleMembershipPaymentSubmitted}
                onRefreshMembershipStatus={handleManualRefreshMembershipStatus}
                onSubmitReview={handleSubmitReview}
                onOpenShareSamples={() =>
                  setReadingShareState({
                    isOpen: true,
                    payload: numerologyEntries[0]
                      ? { mode: 'wheel', entry: numerologyEntries[19] ?? numerologyEntries[0] }
                      : null,
                    allowTemplateSwitcher: true,
                  })
                }
                onOpenLegalTerms={() => setIsLegalTermsOpen(true)}
              />
            )}

            {/* Zone 4: คลังความรู้ & ร้านค้า */}
            {activeZone === 'knowledge' && activeSubTab === 'chant-library' && (
              <AuspiciousChantsSection
                membershipTierId={membershipTierId}
                isUnlocked={membershipTierId !== 'free' || isAdminAuthenticated}
                requiresGuestRegistration={isUnregisteredGuest}
                freeTrialDaysUsed={Math.min(7, freeTrialDaysUsed)}
                isFreeTrialExpired={isFreeTrialExpired}
                onPromptRegister={(reason) => openAuthModal(reason)}
                onNavigateSection={scrollToSection}
                onNotify={(msg) => showToast(msg)}
              />
            )}

            {activeZone === 'knowledge' && activeSubTab === 'knowledge-guide' && (
              <KnowledgeGuideSection
                logoUrl={siteImages.logo}
                referralCode={member?.referralCode}
                membershipTierId={membershipTierId}
                isAdminUnlocked={isAdminAuthenticated}
                memberEmail={member ? getMemberIdentifier(member) : null}
                onUpgradeClick={() => scrollToSection('membership')}
                onOpenAuth={(reason) => openAuthModal(reason)}
                onRefreshMembershipStatus={handleManualRefreshMembershipStatus}
                onShareSuccess={(msg) => showToast(msg)}
              />
            )}

            {activeZone === 'knowledge' && activeSubTab === 'ebooks' && siteConfig.visibleSections.ebooks && (
              <ShopAndEbooksSection
                onAddToCart={handleAddToCart}
                ebookCoverUrl={siteImages.ebookCover}
                shopDeckUrl={siteImages.shopDeck}
                showEbooks={true}
                showCardShop={false}
                recentOrderCodes={recentOrderCodes}
                membershipTierId={membershipTierId}
                member={member}
                memberToken={memberToken}
                onOpenAuth={(reason) => openAuthModal(reason)}
              />
            )}

            {activeZone === 'knowledge' && activeSubTab === 'card-shop' && siteConfig.visibleSections.cardShop && (
              <ShopAndEbooksSection
                onAddToCart={handleAddToCart}
                ebookCoverUrl={siteImages.ebookCover}
                shopDeckUrl={siteImages.shopDeck}
                showEbooks={false}
                showCardShop={true}
                recentOrderCodes={recentOrderCodes}
                membershipTierId={membershipTierId}
                member={member}
                memberToken={memberToken}
                onOpenAuth={(reason) => openAuthModal(reason)}
              />
            )}
            </Suspense>
            </ZoneErrorBoundary>
            {/* Bottom Return-to-4-Zones Strip so users can switch zones without scrolling back up */}
            <div className="border-t border-[#D8CFF2] bg-gradient-to-r from-[#F6F0FF] via-[#F2F6FF] to-[#EEF9FA] py-6">
              <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
                <p className="text-sm font-semibold text-[#3C2F72]">
                  ต้องการสลับไปใช้งานโซนอื่นของแอปจิตเดิมแท้ไหมคะ?
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollToSection('home')}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#241457] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#3B1E8A]"
                  >
                    <span>← กลับหน้าหลัก 4 โซน</span>
                  </button>
                  {activeZone !== 'divination' && (
                    <button
                      type="button"
                      onClick={() => scrollToSection('zone-divination')}
                      className="inline-flex h-11 items-center rounded-xl border border-[#C6B6F0] bg-white px-4 text-sm font-bold text-[#4C1D95] hover:bg-[#F5F0FF]"
                    >
                      ไปโซนดูดวง
                    </button>
                  )}
                  {activeZone !== 'coaching' && (
                    <button
                      type="button"
                      onClick={() => scrollToSection('zone-coaching')}
                      className="inline-flex h-11 items-center rounded-xl border border-[#E5B3DE] bg-white px-4 text-sm font-bold text-[#86198F] hover:bg-[#FDF2FA]"
                    >
                      ไปโซนโค้ชชิ่ง
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <ContactFooter
        siteConfig={siteConfig}
        logoUrl={siteImages.logo}
        onNavigate={scrollToSection}
        onOpenLegalTerms={() => setIsLegalTermsOpen(true)}
      />

      <Suspense fallback={null}>
        {isCartOpen && (
          <CartDrawer
            isOpen={isCartOpen}
            items={cartItems}
            availablePoints={points}
            membershipTierId={membershipTierId}
            member={member}
            memberToken={memberToken}
            capturedRefCode={capturedRefCode}
            onClose={() => setIsCartOpen(false)}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onCheckout={handleCheckout}
            onOpenLegalTerms={() => setIsLegalTermsOpen(true)}
          />
        )}

        {isPointsHistoryOpen && (
          <PointsHistoryModal
            isOpen={isPointsHistoryOpen}
            points={points}
            membershipLabel={membershipDisplayLabel}
            transactions={pointsHistory}
            onClose={() => setIsPointsHistoryOpen(false)}
          />
        )}

        {isShareModalOpen && (
          <ShareReferralModal
            isOpen={isShareModalOpen}
            brandThai={siteConfig.brandThai}
            referralCode={member?.referralCode}
            isVip={hasPaidPerks}
            isVipPaused={isVipPaused}
            savedUnpaidCommission={member?.unpaidCommission ?? 0}
            onClose={() => setIsShareModalOpen(false)}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        )}

        {isShareQuoteOpen && (
          <ShareQuoteModal
            isOpen={isShareQuoteOpen}
            brandThai={siteConfig.brandThai}
            cards={oracleCards}
            customImages={customImages}
            referralCode={member?.referralCode}
            missionPoints={hasPaidPerks ? 40 : 20}
            alreadyRewarded={Boolean(missions.find((m) => m.id === 'share')?.completed)}
            onClose={() => setIsShareQuoteOpen(false)}
            onShareRewardTriggered={(channelLabel) => handleShareQuoteRewarded(channelLabel)}
          />
        )}

        {readingShareState.isOpen && (
          <ShareReadingResultModal
            isOpen={readingShareState.isOpen}
            initialPayload={readingShareState.payload}
            allowTemplateSwitcher={readingShareState.allowTemplateSwitcher}
            brandThai={siteConfig.brandThai}
            contactLineLabel={siteConfig.contactLineLabel}
            numerologyEntries={numerologyEntries}
            oracleCards={oracleCards}
            customImages={customImages}
            logoUrl={siteImages.logo}
            referralCode={member?.referralCode}
            defaultAuthorName={member?.name || ''}
            onClose={() =>
              setReadingShareState((prev) => ({
                ...prev,
                isOpen: false,
              }))
            }
            onShareCompleted={(channelLabel, modeLabel) => {
              showToast(`เตรียมแชร์การ์ด${modeLabel} (${channelLabel}) เรียบร้อยค่ะ`);
            }}
            onRequestReview={handleRequestReview}
          />
        )}

        {isAuthOpen && (
          <AuthModal
            isOpen={isAuthOpen}
            member={member}
            memberToken={memberToken}
            pendingPinPrompt={pendingPinPrompt}
            membershipLabel={membershipDisplayLabel}
            points={points}
            capturedRefCode={capturedRefCode}
            promptNotice={authPromptNotice}
            onClose={() => {
              setIsAuthOpen(false);
              setAuthPromptNotice(null);
            }}
            onRenewVip={() => {
              setIsAuthOpen(false);
              setAuthPromptNotice(null);
              scrollToSection('membership');
            }}
            onMemberAuthenticated={(nextMember, isNew, nextToken) => {
              setAuthPromptNotice(null);
              handleMemberAuthenticated(nextMember, isNew, nextToken);
            }}
            onRefreshMember={refreshMemberProfile}
            onLogout={() => {
              memberTokenRef.current = null;
              setMemberToken(null);
              setPendingPinPrompt(null);
              setMember(null);
              setMembershipTierId('free');
              try {
                localStorage.removeItem(MEMBER_EMAIL_KEY);
                localStorage.removeItem(MEMBER_PROFILE_CACHE_KEY);
                localStorage.removeItem(MEMBER_SESSION_TOKEN_KEY);
                sessionStorage.removeItem(MEMBER_SESSION_TOKEN_KEY);
              } catch {
                // Ignore
              }
              showToast('ออกจากระบบเรียบร้อยแล้ว');
            }}
            onOpenLegalTerms={() => setIsLegalTermsOpen(true)}
          />
        )}
      </Suspense>

      <AppLaunchSplash
        logoUrl={siteImages.logo}
        brandThai={siteConfig.brandThai}
        onComplete={handleSplashComplete}
      />

      <Suspense fallback={null}>
        {isSplashDone &&
          isDailyPopupOpen &&
          !isAuthOpen &&
          !isAdminOpen &&
          !isEditorOpen &&
          !isLegalTermsOpen &&
          !isCartOpen &&
          !isShareModalOpen &&
          !isShareQuoteOpen &&
          !readingShareState.isOpen &&
          !isPointsHistoryOpen && (
            <DailyAuspiciousPopupModal
              isOpen={true}
              latestAnnouncement={announcements[0] ?? null}
              autoAdvanceSeconds={isDailyPopupSequence ? 18 : 0}
              hasNextZonePopup={isDailyPopupSequence}
              isFreeTrialExpired={isFreeTrialExpired}
              isUnlockedDaily={membershipTierId !== 'free' || isAdminAuthenticated}
              freeTrialDaysUsed={member ? Math.min(7, freeTrialDaysUsed) : undefined}
              onDismissForToday={dismissDailyPopupForToday}
              onOpenFullGuide={openFullDailyGuideFromPopup}
              onOpenMembership={openMembershipFromDailyPopup}
            />
          )}

        {isLegalTermsOpen && (
          <LegalTermsModal
            isOpen={isLegalTermsOpen}
            onClose={() => setIsLegalTermsOpen(false)}
            brandThai={siteConfig.brandThai}
            contactLineLabel={siteConfig.contactLineLabel}
          />
        )}
      </Suspense>

      <TeacherFloatingAlertPopup
        alerts={teacherPendingAlerts}
        visible={Boolean(
          teacherPendingAlerts.isTeacher &&
            teacherPendingAlerts.totalPendingCount > 0 &&
            !isAdminOpen &&
            !isEditorOpen &&
            !isTeacherInboxOpen &&
            !isInboxOpen &&
            !isAuthOpen &&
            teacherAlertSignature &&
            teacherPopupDismissedSig !== teacherAlertSignature,
        )}
        onDismiss={() => setTeacherPopupDismissedSig(teacherAlertSignature)}
        onOpenTeacherInbox={() => {
          setIsTeacherInboxOpen(true);
          void fetchTeacherPendingAlerts();
        }}
        onOpenBackofficeTab={openAdminBackofficeAt}
      />

      <TeacherInboxModal
        isOpen={isTeacherInboxOpen}
        alerts={teacherPendingAlerts}
        onClose={() => setIsTeacherInboxOpen(false)}
        onRefresh={() => {
          void fetchTeacherPendingAlerts();
          void fetchMemberInbox();
        }}
        onOpenBackofficeTab={openAdminBackofficeAt}
        onOpenGeneralMemberInbox={() => {
          setIsInboxOpen(true);
          void fetchMemberInbox();
        }}
      />

      <MemberInboxPopupBanner
        message={activePopupNotification}
        onDismiss={(id) =>
          setDismissedPopupIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
        }
        onOpenInbox={() => {
          setIsInboxOpen(true);
          void fetchMemberInbox();
        }}
        onMarkRead={(id) => void handleMarkInboxRead(id)}
        onNavigate={handleInboxNavigate}
      />

      <MemberInboxModal
        isOpen={isInboxOpen}
        onClose={() => setIsInboxOpen(false)}
        isLoggedIn={Boolean(memberToken || member || inboxMessages.length > 0)}
        memberName={member?.name ?? null}
        messages={inboxMessages}
        unreadCount={inboxUnreadCount}
        loading={inboxLoading}
        onRefresh={() => {
          void fetchMemberInbox();
          void fetchTeacherPendingAlerts();
        }}
        onMarkRead={(id) => void handleMarkInboxRead(id)}
        onMarkAllRead={() => void handleMarkAllInboxRead()}
        onNavigate={handleInboxNavigate}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <Suspense fallback={null}>
        {isAdminOpen && (
          <AdminBackofficeModal
            isOpen={isAdminOpen}
            initialTab={adminLaunchTarget.tab}
            initialScheduleSubView={adminLaunchTarget.scheduleSubView}
            onPendingDataChanged={() => {
              void fetchTeacherPendingAlerts();
              void fetchMemberInbox();
            }}
            onClose={() => {
              setIsAdminOpen(false);
              setBookingRefreshKey((k) => k + 1);
              const mId = getMemberIdentifier(member);
              if (mId) {
                void refreshMemberProfile(mId);
              }
              void fetchMemberInbox();
              void fetchTeacherPendingAlerts();
              void fetchPublicAndMyReviews(member?.email || undefined);
              fetchAnnouncements();
              fetchPublicStats();
            }}
            onOpenSiteEditor={() => setIsEditorOpen(true)}
            onAdminSessionChange={setIsAdminAuthenticated}
            onOpenKnowledgeGuide={() => {
              setIsAdminOpen(false);
              scrollToSection('knowledge-guide');
              showToast('เปิดสิทธิ์โหมดอาจารย์แล้ว — สามารถอ่านคลังความรู้ 2027 ครบทั้ง 11 บทได้ทันทีค่ะ');
            }}
          />
        )}

        {isEditorOpen && (
          <SiteEditorModal
            isOpen={isEditorOpen}
            dataConfig={dataConfig}
            siteConfig={siteConfig}
            siteImages={siteImages}
            numerologyEntries={numerologyEntries}
            oracleCards={oracleCards}
            customCardImages={customImages}
            oracleOverrides={oracleOverrides}
            numerologyOverrides={numerologyOverrides}
            onClose={() => setIsEditorOpen(false)}
            onUpdateOracleCard={handleUpdateOracleCard}
            onUpdateNumerologyEntry={handleUpdateNumerologyEntry}
            onUpdateSiteConfig={handleUpdateSiteConfig}
            onUploadSiteImage={handleUploadSiteImage}
            onDeleteSiteImage={handleDeleteSiteImage}
            onUploadSingleCardImage={handleUploadSingleCardImage}
            onUploadBatchCardImages={handleUploadBatchCardImages}
            onDeleteCardImage={handleDeleteCardImage}
            onClearAllCardImages={handleClearAllCardImages}
            onSaveAndSyncExternalDb={handleSaveAndSyncData}
            onImportFullBackup={handleImportFullBackup}
            onResetAllCustomizations={handleResetAllCustomizations}
          />
        )}
      </Suspense>

      <SmartGuideOverlay
        brandThai={siteConfig.brandThai}
        logoUrl={siteImages.logo}
        activeZone={activeZone}
        activeSection={activeSection}
        deferWelcome={!isSplashDone || welcomePopupPhase === 'waiting-daily' || isDailyPopupOpen}
        skipWelcome={welcomePopupPhase === 'skipped-zones'}
        isAnyModalOpen={
          !isSplashDone ||
          isDailyPopupOpen ||
          isCartOpen ||
          isAuthOpen ||
          isLegalTermsOpen ||
          isPointsHistoryOpen ||
          isShareModalOpen ||
          isShareQuoteOpen ||
          readingShareState.isOpen ||
          isSupportChatOpen ||
          isAdminOpen ||
          isEditorOpen ||
          Boolean(toastMessage)
        }
        points={points}
        membershipTierId={membershipTierId}
        isVip={hasPaidPerks}
        checkedInToday={checkedInDates.includes(todayDateKey)}
        shareMissionCompleted={Boolean(missions.find((m) => m.id === 'share')?.completed)}
        reviewMissionCompleted={Boolean(missions.find((m) => m.id === 'review')?.completed)}
        hasCompletedReading={
          completedReadingCount > 0 ||
          dailyQuota.spinsUsed > 0 ||
          dailyQuota.cardsUsed > 0 ||
          dailyQuota.threeCardsUsed > 0
        }
        completedReadingCount={completedReadingCount}
        visibleSections={{
          wheel: siteConfig.visibleSections.wheel,
          singleCard: siteConfig.visibleSections.singleCard,
          threeCards: siteConfig.visibleSections.threeCards,
          privateReading: siteConfig.visibleSections.privateReading,
          missions: siteConfig.visibleSections.missions,
          ebooks: siteConfig.visibleSections.ebooks,
          membership: siteConfig.visibleSections.membership,
          reviews: siteConfig.visibleSections.reviews,
        }}
        onNavigate={scrollToSection}
        onCompleteMission={handleCompleteMission}
        onOpenShareQuote={() => setIsShareQuoteOpen(true)}
      />

      <SupportChatWidget
        isOpen={isSupportChatOpen}
        onOpenChange={setIsSupportChatOpen}
        brandThai={siteConfig.brandThai}
        logoUrl={siteImages.logo}
        contactLineUrl={siteConfig.contactLineUrl}
        contactLineLabel={siteConfig.contactLineLabel}
        memberTierLabel={
          member
            ? `${membershipDisplayLabel} (แต้มสะสม ${points.toLocaleString('th-TH')} แต้ม)`
            : 'ยังไม่ได้ล็อกอิน (ผู้เข้าชมใหม่)'
        }
        isHiddenByOtherModal={
          isDailyPopupOpen ||
          isCartOpen ||
          isAuthOpen ||
          isLegalTermsOpen ||
          isPointsHistoryOpen ||
          isShareModalOpen ||
          isShareQuoteOpen ||
          readingShareState.isOpen ||
          isAdminOpen ||
          isEditorOpen
        }
        onNavigateSection={scrollToSection}
        onOpenAuth={() => openAuthModal()}
      />

      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="prism-dark-surface fixed right-4 bottom-20 z-50 max-w-sm rounded-xl border border-[#8FD4DD]/50 px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

