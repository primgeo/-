import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Crown,
  Disc3,
  HeartHandshake,
  Layers,
  LayoutGrid,
  MessageSquareHeart,
  Minimize2,
  ScrollText,
  Share2,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { MembershipTier, MissionItem } from '../types/jitdermtae';

interface SmartGuideOverlayProps {
  brandThai: string;
  logoUrl?: string;
  activeSection: string;
  isAnyModalOpen: boolean;
  points: number;
  membershipTierId: MembershipTier['id'];
  isVip: boolean;
  checkedInToday: boolean;
  shareMissionCompleted: boolean;
  reviewMissionCompleted: boolean;
  hasCompletedReading: boolean;
  completedReadingCount: number;
  visibleSections: {
    wheel: boolean;
    singleCard: boolean;
    threeCards?: boolean;
    privateReading: boolean;
    missions: boolean;
    ebooks: boolean;
    membership: boolean;
    reviews: boolean;
  };
  onNavigate: (sectionId: string) => void;
  onCompleteMission: (missionId: MissionItem['id']) => void;
  onOpenShareQuote: () => void;
}

type GuideNudgeId =
  | 'wheel-free'
  | 'checkin'
  | 'private-reading'
  | 'share-quote'
  | 'membership'
  | 'ebooks'
  | 'review';

interface GentleNudgeItem {
  id: GuideNudgeId;
  title: string;
  subtitle: string;
  ctaLabel: string;
  renderIcon: () => React.ReactNode;
  onAction: () => void;
}

const WELCOME_SEEN_SESSION_KEY = 'jitdermtae_welcome_guide_seen_v2';
const POST_READING_SEEN_SESSION_KEY = 'jitdermtae_post_reading_coaching_seen_v1';
const FOCUS_SECTIONS = new Set(['wheel', 'single-card', 'three-cards', 'mind-programming']);
const WELCOME_SHOW_DELAY_MS = 900;
const WELCOME_AUTO_SHRINK_MS = 9000;
const POST_READING_DELAY_MS = 22000;
const POST_READING_ACTIVE_READ_DEFER_MS = 8000;
const POST_READING_RECENT_ACTIVITY_WINDOW_MS = 5000;
const IDLE_TRIGGER_MS = 14000;
const NUDGE_COOLDOWN_MS = 45000;
const NUDGE_AUTO_HIDE_MS = 14000;
const MAX_NUDGES_PER_SESSION = 6;

interface SideNavRailItem {
  id: string;
  label: string;
  shortLabel?: string;
  group: 'free-reading' | 'main';
  gradientClass: string;
  ringClass: string;
  icon: React.ReactNode;
}

function isTypingInFormField(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    (el as HTMLElement).isContentEditable
  );
}

/** Unmistakable Fortune Wheel SVG Emblem (segmented wheel + top gold pointer + center medallion) */
function FortuneWheelEmblem({ className = 'h-12 w-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <circle cx="32" cy="34" r="25" fill="#2A1B66" stroke="#FCE8A6" strokeWidth="3" />
      <path d="M32 34 L32 10 A24 24 0 0 1 52.8 22 Z" fill="#A83BB6" />
      <path d="M32 34 L52.8 22 A24 24 0 0 1 52.8 46 Z" fill="#3948B3" />
      <path d="M32 34 L52.8 46 A24 24 0 0 1 32 58 Z" fill="#248999" />
      <path d="M32 34 L32 58 A24 24 0 0 1 11.2 46 Z" fill="#6B3FA8" />
      <path d="M32 34 L11.2 46 A24 24 0 0 1 11.2 22 Z" fill="#3948B3" />
      <path d="M32 34 L11.2 22 A24 24 0 0 1 32 10 Z" fill="#248999" />
      <circle cx="32" cy="34" r="24" stroke="#FCE8A6" strokeWidth="2.5" />
      <circle cx="32" cy="34" r="10.5" fill="#1F154D" stroke="#FCE8A6" strokeWidth="2.5" />
      <text
        x="32"
        y="38"
        textAnchor="middle"
        fill="#FCE8A6"
        fontSize="11"
        fontWeight="700"
        fontFamily="Prompt, sans-serif"
      >
        99
      </text>
      <polygon points="32,14 25,3 39,3" fill="#F8C94C" stroke="#5C2D91" strokeWidth="1.5" />
    </svg>
  );
}

/** Unmistakable Oracle Card Fan SVG Emblem (3 fanned tarot/oracle cards with gold star) */
function OracleCardsEmblem({ className = 'h-11 w-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <g transform="rotate(-14 32 38)">
        <rect
          x="16"
          y="12"
          width="24"
          height="36"
          rx="4.5"
          fill="#6B3FA8"
          stroke="#FCE8A6"
          strokeWidth="2"
        />
      </g>
      <g transform="rotate(14 32 38)">
        <rect
          x="24"
          y="12"
          width="24"
          height="36"
          rx="4.5"
          fill="#248999"
          stroke="#FCE8A6"
          strokeWidth="2"
        />
      </g>
      <rect
        x="20"
        y="10"
        width="24"
        height="38"
        rx="5"
        fill="#3B1F6B"
        stroke="#FCE8A6"
        strokeWidth="2.4"
      />
      <rect
        x="23.5"
        y="13.5"
        width="17"
        height="31"
        rx="2.5"
        stroke="#FCE8A6"
        strokeOpacity="0.65"
        strokeWidth="1.2"
      />
      <path
        d="M32 21 L34.2 26.8 L40 29 L34.2 31.2 L32 37 L29.8 31.2 L24 29 L29.8 26.8 Z"
        fill="#FCE8A6"
      />
    </svg>
  );
}

/** Unmistakable Private Reading Calendar + Moon Emblem */
function BookingCalendarEmblem({ className = 'h-11 w-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <rect
        x="10"
        y="14"
        width="44"
        height="40"
        rx="8"
        fill="#EEF9FA"
        stroke="#186A76"
        strokeWidth="2.5"
      />
      <path d="M10 22 C10 17.6 13.6 14 18 14 H46 C50.4 14 54 17.6 54 22 V26 H10 V22 Z" fill="#186A76" />
      <rect x="20" y="9" width="4.5" height="10" rx="2.2" fill="#FCE8A6" stroke="#186A76" strokeWidth="1.5" />
      <rect x="39.5" y="9" width="4.5" height="10" rx="2.2" fill="#FCE8A6" stroke="#186A76" strokeWidth="1.5" />
      <circle cx="32" cy="40" r="9" fill="#3948B3" />
      <path
        d="M28 40 L31 43 L37 36.5"
        stroke="#FCE8A6"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Unmistakable Golden Gift & Points Emblem */
function GiftPointsEmblem({ className = 'h-11 w-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <rect
        x="12"
        y="26"
        width="40"
        height="27"
        rx="6"
        fill="#FFF4D1"
        stroke="#B4690E"
        strokeWidth="2.4"
      />
      <rect
        x="9"
        y="20"
        width="46"
        height="9"
        rx="4"
        fill="#F8C94C"
        stroke="#B4690E"
        strokeWidth="2.2"
      />
      <rect x="29" y="20" width="6" height="33" fill="#B041BD" />
      <path
        d="M32 20 C26 19 20 15 21 11 C22 8 28 9 32 18 C36 9 42 8 43 11 C44 15 38 19 32 20 Z"
        fill="#B041BD"
      />
    </svg>
  );
}

export const SmartGuideOverlay: React.FC<SmartGuideOverlayProps> = ({
  brandThai,
  logoUrl,
  activeSection,
  isAnyModalOpen,
  points,
  membershipTierId,
  isVip,
  checkedInToday,
  shareMissionCompleted,
  reviewMissionCompleted,
  hasCompletedReading,
  completedReadingCount,
  visibleSections,
  onNavigate,
  onCompleteMission,
  onOpenShareQuote,
}) => {
  // 'hidden' (initial delay) -> 'welcome' (free-hook center spotlight) -> 'shrinking' -> 'docked' (vivid vertical side rail)
  const [stage, setStage] = useState<'hidden' | 'welcome' | 'shrinking' | 'docked'>('hidden');
  const [activeNudgeId, setActiveNudgeId] = useState<GuideNudgeId | null>(null);
  const [dismissedNudges, setDismissedNudges] = useState<GuideNudgeId[]>([]);
  const [nudgeCount, setNudgeCount] = useState(0);
  const [isPostReadingOpen, setIsPostReadingOpen] = useState(false);
  const [isRailExpanded, setIsRailExpanded] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 1180;
  });

  const lastActivityRef = useRef<number>(Date.now());
  const lastNudgeClosedAtRef = useRef<number>(0);
  const welcomeShrinkTimerRef = useRef<number | null>(null);
  const nudgeAutoHideTimerRef = useRef<number | null>(null);
  const postReadingTimerRef = useRef<number | null>(null);
  const prevReadingCountRef = useRef<number>(completedReadingCount);
  const isAnyModalOpenRef = useRef<boolean>(isAnyModalOpen);
  isAnyModalOpenRef.current = isAnyModalOpen;

  const resolvedLogo = logoUrl || BRAND_ASSETS.logoEmblem;

  const markWelcomeSeen = () => {
    try {
      sessionStorage.setItem(WELCOME_SEEN_SESSION_KEY, '1');
    } catch {
      // Ignore storage access errors
    }
  };

  const clearWelcomeTimer = () => {
    if (welcomeShrinkTimerRef.current !== null) {
      window.clearTimeout(welcomeShrinkTimerRef.current);
      welcomeShrinkTimerRef.current = null;
    }
  };

  const shrinkWelcomeToCorner = useCallback(() => {
    clearWelcomeTimer();
    markWelcomeSeen();
    setStage((prev) => (prev === 'welcome' ? 'shrinking' : 'docked'));
    window.setTimeout(() => {
      setStage('docked');
    }, 240);
  }, []);

  // 1) Initial Welcome Spotlight — leads with the irresistible FREE Wheel Lucky Number offer, then shrinks neatly
  useEffect(() => {
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(WELCOME_SEEN_SESSION_KEY) === '1';
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen) {
      setStage('docked');
      return;
    }

    const openTimer = window.setTimeout(() => {
      if (isAnyModalOpen || FOCUS_SECTIONS.has(activeSection)) {
        setStage('docked');
        return;
      }
      setStage('welcome');
    }, WELCOME_SHOW_DELAY_MS);

    return () => window.clearTimeout(openTimer);
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-shrink welcome popup after 9s so visitors never feel trapped
  useEffect(() => {
    clearWelcomeTimer();
    if (stage !== 'welcome') return;

    welcomeShrinkTimerRef.current = window.setTimeout(() => {
      shrinkWelcomeToCorner();
    }, WELCOME_AUTO_SHRINK_MS);

    return () => clearWelcomeTimer();
  }, [stage, shrinkWelcomeToCorner]);

  // Close welcome or post-reading popup on Escape key
  useEffect(() => {
    if (stage !== 'welcome' && !isPostReadingOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPostReadingOpen) {
          setIsPostReadingOpen(false);
        } else if (stage === 'welcome') {
          shrinkWelcomeToCorner();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, isPostReadingOpen, shrinkWelcomeToCorner]);

  // Trigger Post-Free-Reading Popup (Private Reading + Coaching / Unlocking Blocks) once per session after a reading completes
  useEffect(() => {
    if (completedReadingCount <= prevReadingCountRef.current) {
      prevReadingCountRef.current = completedReadingCount;
      return;
    }
    prevReadingCountRef.current = completedReadingCount;

    let alreadyShown = false;
    try {
      alreadyShown = sessionStorage.getItem(POST_READING_SEEN_SESSION_KEY) === '1';
    } catch {
      alreadyShown = false;
    }
    if (alreadyShown) return;

    if (postReadingTimerRef.current !== null) {
      window.clearTimeout(postReadingTimerRef.current);
    }

    const schedulePostReadingOpen = (delayMs: number, deferCount = 0) => {
      postReadingTimerRef.current = window.setTimeout(() => {
        if (isAnyModalOpenRef.current) {
          if (deferCount < 3) {
            schedulePostReadingOpen(POST_READING_ACTIVE_READ_DEFER_MS, deferCount + 1);
          }
          return;
        }

        // If the user is still actively scrolling/tapping while reading the prediction, wait a bit longer
        const msSinceLastActivity = Date.now() - lastActivityRef.current;
        if (msSinceLastActivity < POST_READING_RECENT_ACTIVITY_WINDOW_MS && deferCount < 2) {
          schedulePostReadingOpen(POST_READING_ACTIVE_READ_DEFER_MS, deferCount + 1);
          return;
        }

        try {
          sessionStorage.setItem(POST_READING_SEEN_SESSION_KEY, '1');
        } catch {
          // Ignore storage errors
        }
        setActiveNudgeId(null);
        setIsPostReadingOpen(true);
      }, delayMs);
    };

    schedulePostReadingOpen(POST_READING_DELAY_MS);
  }, [completedReadingCount]);

  useEffect(() => {
    return () => {
      if (postReadingTimerRef.current !== null) {
        window.clearTimeout(postReadingTimerRef.current);
      }
    };
  }, []);

  // Immediately clear any gentle nudge if user enters a focus section or opens a modal
  useEffect(() => {
    if (
      isAnyModalOpen ||
      isPostReadingOpen ||
      FOCUS_SECTIONS.has(activeSection) ||
      stage === 'welcome'
    ) {
      if (activeNudgeId !== null) {
        setActiveNudgeId(null);
      }
    }
  }, [isAnyModalOpen, isPostReadingOpen, activeSection, stage, activeNudgeId]);

  // Track user interactions to detect quiet decision pauses accurately
  useEffect(() => {
    const bumpActivity = () => {
      lastActivityRef.current = Date.now();
    };
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, bumpActivity, { passive: true }));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, bumpActivity));
    };
  }, []);

  // Build context-aware nudge candidates (only genuinely relevant, incomplete items)
  const availableNudges = useMemo<GentleNudgeItem[]>(() => {
    const items: GentleNudgeItem[] = [];
    const dailyReward = isVip ? 40 : 20;

    if (visibleSections.wheel && !hasCompletedReading) {
      items.push({
        id: 'wheel-free',
        title: 'ดูดวงฟรี! รับเลขมงคลประจำวัน',
        subtitle: 'ลองหมุนวงล้อ 0–99,00 ฟรีวันละ 3 ครั้งได้เลยค่ะ',
        ctaLabel: 'หมุนวงล้อฟรี',
        renderIcon: () => <FortuneWheelEmblem className="h-11 w-11 shrink-0" />,
        onAction: () => onNavigate('wheel'),
      });
    }

    if (visibleSections.missions && !checkedInToday) {
      items.push({
        id: 'checkin',
        title: `เช็คอินวันนี้รับ +${dailyReward} แต้มฟรี`,
        subtitle: 'สะสมแต้มไว้เปิดไพ่เพิ่มหรือลดราคาดูดวงได้เลยค่ะ',
        ctaLabel: 'เช็คอินเลย',
        renderIcon: () => <GiftPointsEmblem className="h-11 w-11 shrink-0" />,
        onAction: () => {
          onCompleteMission('checkin');
        },
      });
    }

    if (visibleSections.privateReading && activeSection !== 'private-reading') {
      items.push({
        id: 'private-reading',
        title: 'ดูดวงส่วนตัว 1 ต่อ 1 กับอาจารย์',
        subtitle: 'เช็คตารางคิวว่างวันนี้และเลือกเวลาที่สะดวกได้เลยค่ะ',
        ctaLabel: 'ดูคิวว่าง',
        renderIcon: () => <BookingCalendarEmblem className="h-11 w-11 shrink-0" />,
        onAction: () => onNavigate('private-reading'),
      });
    }

    if (visibleSections.missions && !shareMissionCompleted) {
      items.push({
        id: 'share-quote',
        title: `แชร์ข้อคิดพลังบวกรับ +${dailyReward} แต้ม`,
        subtitle: 'ส่งภาพการ์ดไพ่จิตเดิมแท้สวยๆ ให้เพื่อนใน Facebook / LINE',
        ctaLabel: 'เปิดการ์ดแชร์',
        renderIcon: () => (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBF0FE] text-[#9E35AB]">
            <Share2 className="h-5 w-5" />
          </span>
        ),
        onAction: () => onOpenShareQuote(),
      });
    }

    if (
      visibleSections.membership &&
      membershipTierId === 'free' &&
      activeSection !== 'membership'
    ) {
      items.push({
        id: 'membership',
        title: 'หมุนวงล้อ-เปิดไพ่ไม่จำกัด 99 บ./เดือน',
        subtitle: 'หรือสมัคร VIP รับสิทธิ์ดูดวงส่วนตัวฟรีและค่าแนะนำ 10%',
        ctaLabel: 'ดูสิทธิ์สมาชิก',
        renderIcon: () => (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF8E6] text-[#9A5B06]">
            <Crown className="h-5 w-5" />
          </span>
        ),
        onAction: () => onNavigate('membership'),
      });
    }

    if (
      visibleSections.reviews &&
      !reviewMissionCompleted &&
      hasCompletedReading &&
      activeSection !== 'reviews'
    ) {
      items.push({
        id: 'review',
        title: 'คำทำนายตรงใจไหมคะ? รีวิวรับ +30 แต้ม',
        subtitle: 'แบ่งปันประสบการณ์สั้นๆ ในชุมชนจิตเดิมแท้ได้เลยค่ะ',
        ctaLabel: 'เขียนรีวิว',
        renderIcon: () => (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBF0FE] text-[#9E35AB]">
            <MessageSquareHeart className="h-5 w-5" />
          </span>
        ),
        onAction: () => onNavigate('reviews'),
      });
    }

    if (visibleSections.ebooks && points >= 300 && activeSection !== 'ebooks') {
      items.push({
        id: 'ebooks',
        title: `คุณมี ${points.toLocaleString('th-TH')} แต้มพร้อมใช้เป็นส่วนลด`,
        subtitle: 'แลกลดราคา Ebook 24 วิธีแก้ปมในใจ หรือดูดวงส่วนตัวได้เลยค่ะ',
        ctaLabel: 'ดู Ebook',
        renderIcon: () => (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FE] text-[#3948B3]">
            <BookOpen className="h-5 w-5" />
          </span>
        ),
        onAction: () => onNavigate('ebooks'),
      });
    }

    return items.filter((item) => !dismissedNudges.includes(item.id));
  }, [
    visibleSections,
    checkedInToday,
    shareMissionCompleted,
    reviewMissionCompleted,
    hasCompletedReading,
    membershipTierId,
    isVip,
    points,
    activeSection,
    dismissedNudges,
    onCompleteMission,
    onNavigate,
    onOpenShareQuote,
  ]);

  // 2) Calm Idle-Pause Checker — shows at most 1 quiet nudge after 16s pause, never during concentration
  useEffect(() => {
    if (stage !== 'docked' || activeNudgeId !== null || nudgeCount >= MAX_NUDGES_PER_SESSION) {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (
        isAnyModalOpen ||
        isPostReadingOpen ||
        FOCUS_SECTIONS.has(activeSection) ||
        isTypingInFormField() ||
        availableNudges.length === 0
      ) {
        return;
      }

      const now = Date.now();
      const idleDuration = now - lastActivityRef.current;
      const sinceLastNudge = now - lastNudgeClosedAtRef.current;

      if (idleDuration >= IDLE_TRIGGER_MS && sinceLastNudge >= NUDGE_COOLDOWN_MS) {
        const nextItem = availableNudges[0];
        if (nextItem) {
          setActiveNudgeId(nextItem.id);
          setNudgeCount((c) => c + 1);
          lastActivityRef.current = now;
        }
      }
    }, 2500);

    return () => window.clearInterval(intervalId);
  }, [
    stage,
    activeNudgeId,
    nudgeCount,
    isAnyModalOpen,
    isPostReadingOpen,
    activeSection,
    availableNudges,
  ]);

  // Auto-hide gentle nudge after 14s if user doesn't interact
  useEffect(() => {
    if (nudgeAutoHideTimerRef.current !== null) {
      window.clearTimeout(nudgeAutoHideTimerRef.current);
      nudgeAutoHideTimerRef.current = null;
    }
    if (!activeNudgeId) return;

    nudgeAutoHideTimerRef.current = window.setTimeout(() => {
      setDismissedNudges((prev) =>
        prev.includes(activeNudgeId) ? prev : [...prev, activeNudgeId],
      );
      setActiveNudgeId(null);
      lastNudgeClosedAtRef.current = Date.now();
    }, NUDGE_AUTO_HIDE_MS);

    return () => {
      if (nudgeAutoHideTimerRef.current !== null) {
        window.clearTimeout(nudgeAutoHideTimerRef.current);
      }
    };
  }, [activeNudgeId]);

  const activeNudge = activeNudgeId
    ? availableNudges.find((item) => item.id === activeNudgeId) ?? null
    : null;

  const dismissActiveNudge = (id: GuideNudgeId) => {
    setDismissedNudges((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveNudgeId(null);
    lastNudgeClosedAtRef.current = Date.now();
  };

  const handleShortcutClick = (sectionId: string) => {
    shrinkWelcomeToCorner();
    onNavigate(sectionId);
  };

  const handlePostReadingNavigate = (sectionId: string) => {
    setIsPostReadingOpen(false);
    onNavigate(sectionId);
  };

  const sideRailItems = useMemo<SideNavRailItem[]>(() => {
    const items: SideNavRailItem[] = [];

    if (visibleSections.wheel) {
      items.push({
        id: 'wheel',
        label: 'วงล้อฟรี',
        group: 'free-reading',
        gradientClass: 'from-[#6D28D9] to-[#4C1D95]',
        ringClass: 'ring-[#DDD6FE]',
        icon: <Disc3 className="h-4 w-4 shrink-0" />,
      });
    }
    if (visibleSections.singleCard) {
      items.push({
        id: 'single-card',
        label: 'ไพ่ 1 ใบ',
        group: 'free-reading',
        gradientClass: 'from-[#C026D3] to-[#86198F]',
        ringClass: 'ring-[#F5D0FE]',
        icon: <Layers className="h-4 w-4 shrink-0" />,
      });
    }
    if (visibleSections.threeCards !== false) {
      items.push({
        id: 'three-cards',
        label: 'ไพ่ 3 ใบ',
        group: 'free-reading',
        gradientClass: 'from-[#2563EB] to-[#1E3A8A]',
        ringClass: 'ring-[#BFDBFE]',
        icon: <LayoutGrid className="h-4 w-4 shrink-0" />,
      });
    }
    if (visibleSections.missions) {
      items.push({
        id: 'points-rules',
        label: 'กติกา',
        group: 'main',
        gradientClass: 'from-[#D97706] to-[#9A3412]',
        ringClass: 'ring-[#FDE68A]',
        icon: <ScrollText className="h-4 w-4 shrink-0" />,
      });
    }
    items.push({
      id: 'knowledge-guide',
      label: 'คลังความรู้ 2027',
      group: 'main',
      gradientClass: 'from-[#0D9488] to-[#115E59]',
      ringClass: 'ring-[#99F6E4]',
      icon: <BookOpen className="h-4 w-4 shrink-0" />,
    });
    items.push({
      id: 'mind-programming',
      label: 'เซียมซีจิตเดิมแท้',
      group: 'main',
      gradientClass: 'from-[#E11D48] to-[#9F1239]',
      ringClass: 'ring-[#FECDD3]',
      icon: <Wand2 className="h-4 w-4 shrink-0" />,
    });
    if (visibleSections.membership) {
      items.push({
        id: 'membership',
        label: 'สมาชิก',
        group: 'main',
        gradientClass: 'from-[#7C3AED] to-[#4338CA]',
        ringClass: 'ring-[#DDD6FE]',
        icon: <Crown className="h-4 w-4 shrink-0" />,
      });
    }
    items.push({
      id: 'coaching-courses',
      label: 'คอร์สโค้ชชิ่ง',
      group: 'main',
      gradientClass: 'from-[#A21CAF] to-[#6B21A8]',
      ringClass: 'ring-[#F5D0FE]',
      icon: <HeartHandshake className="h-4 w-4 shrink-0" />,
    });
    if (visibleSections.privateReading) {
      items.push({
        id: 'private-reading',
        label: 'ดูดวงส่วนตัว',
        group: 'main',
        gradientClass: 'from-[#0284C7] to-[#0E7490]',
        ringClass: 'ring-[#BAE6FD]',
        icon: <CalendarHeart className="h-4 w-4 shrink-0" />,
      });
    }

    return items;
  }, [visibleSections]);

  const freeReadingRailItems = sideRailItems.filter((item) => item.group === 'free-reading');
  const mainRailItems = sideRailItems.filter((item) => item.group === 'main');

  const secondaryShortcuts = [
    visibleSections.singleCard && {
      id: 'single-card',
      title: 'ไพ่จิตเดิมแท้',
      subtitle: 'เปิดฟรี 1 ใบ',
      renderIcon: () => <OracleCardsEmblem className="h-11 w-11" />,
    },
    visibleSections.privateReading && {
      id: 'private-reading',
      title: 'ดูดวงส่วนตัว',
      subtitle: 'เช็คคิวว่าง',
      renderIcon: () => <BookingCalendarEmblem className="h-11 w-11" />,
    },
    (visibleSections.missions || visibleSections.membership) && {
      id: visibleSections.missions ? 'missions' : 'membership',
      title: 'รับแต้มฟรี',
      subtitle: 'ภารกิจ · VIP',
      renderIcon: () => <GiftPointsEmblem className="h-11 w-11" />,
    },
  ].filter(Boolean) as Array<{
    id: string;
    title: string;
    subtitle: string;
    renderIcon: () => React.ReactNode;
  }>;

  if (stage === 'hidden') return null;

  return (
    <>
      {/* Stage 1: Free-Hook Hero Welcome Popup (Bold & Unmistakable -> Auto-Shrinks to Corner) */}
      {(stage === 'welcome' || stage === 'shrinking') && !isAnyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ดูดวงฟรี รับเลขมงคลประจำวัน จิตเดิมแท้"
          onClick={(e) => {
            if (e.target === e.currentTarget) shrinkWelcomeToCorner();
          }}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-200 ${
            stage === 'shrinking'
              ? 'bg-[#18103D]/0 opacity-0 pointer-events-none'
              : 'bg-[#18103D]/45 backdrop-blur-[2px] opacity-100'
          }`}
        >
          <div
            className={`w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#D8D4F0] bg-white shadow-2xl transition-all duration-200 ${
              stage === 'shrinking'
                ? 'translate-x-10 translate-y-16 scale-75 opacity-0'
                : 'animate-welcome-expand scale-100 opacity-100'
            }`}
          >
            {/* Prominent Free-Hook Spotlight Hero */}
            <div className="prism-dark-surface relative px-5 pt-5 pb-6 text-white sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src={resolvedLogo}
                    alt={brandThai}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 shrink-0 rounded-full border border-[#FCE8A6]/70 object-cover"
                  />
                  <span className="font-display text-xs font-semibold tracking-wide text-[#FCE8A6]">
                    {brandThai} · สิทธิ์ทดลองฟรีสำหรับคุณ
                  </span>
                </div>
                <button
                  type="button"
                  onClick={shrinkWelcomeToCorner}
                  aria-label="ปิดหน้าต่างต้อนรับ"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCE8A6]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Bold Unmistakable Free Wheel Offer */}
              <div className="mt-4 flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-[#FCE8A6]/45">
                  <FortuneWheelEmblem className="h-16 w-16" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-bold leading-snug text-white sm:text-2xl">
                    ดูดวงฟรี!
                    <span className="block text-[#FCE8A6]">รับเลขมงคลประจำวัน</span>
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#E9E2FA] sm:text-sm">
                    เพียงหมุนวงล้อ 0–99,00 ฟรีวันละ 3 ครั้ง
                  </p>
                </div>
              </div>

              {/* Unmistakable Primary Action Button */}
              {visibleSections.wheel && (
                <button
                  type="button"
                  onClick={() => handleShortcutClick('wheel')}
                  className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FCE8A6] px-5 font-display text-base font-bold text-[#241442] shadow-md transition-transform duration-150 hover:scale-[1.01] hover:bg-[#FDE084] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>กดหมุนวงล้อรับเลขมงคลฟรีเลย</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              )}
            </div>

            {/* Secondary Clear-Icon Services Row */}
            <div className="p-5">
              <p className="text-xs font-semibold text-[#5C5388]">
                หรือเลือกดูดวงและสิทธิพิเศษอื่นๆ ได้ทันที
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {secondaryShortcuts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleShortcutClick(item.id)}
                    className="group flex flex-col items-center rounded-xl border border-[#E5E0F6] bg-[#FAF9FE] px-2 py-3 text-center transition-all duration-150 hover:border-[#6B48C4] hover:bg-white hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5846B4]"
                  >
                    <div className="transition-transform duration-150 group-hover:scale-105">
                      {item.renderIcon()}
                    </div>
                    <span className="mt-2 font-display text-xs font-bold leading-tight text-[#1F1947] group-hover:text-[#4C1D95] sm:text-[13px]">
                      {item.title}
                    </span>
                    <span className="mt-0.5 text-[11px] leading-tight text-[#5C5388]">
                      {item.subtitle}
                    </span>
                  </button>
                ))}
              </div>

              {/* Quiet Footer Info + Shrink Button */}
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EEEAF9] pt-3 text-xs text-[#5C5388]">
                <span className="truncate tabular-nums">
                  แต้มต้อนรับของคุณ {points.toLocaleString('th-TH')} แต้ม
                </span>
                <button
                  type="button"
                  onClick={shrinkWelcomeToCorner}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC] whitespace-nowrap"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>ย่อไว้มุมจอ</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stage 1.5: Post-Free-Reading Transformation Popup (Private Reading + Coaching / Unlocking Blocks) */}
      {isPostReadingOpen && !isAnyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="แนะนำขั้นตอนถัดไปหลังดูดวงฟรี ดูดวงส่วนตัว หรือ ปลดล็อกปมปัญหา"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPostReadingOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18103D]/55 p-4 backdrop-blur-[2px]"
        >
          <div className="animate-welcome-expand w-full max-w-[540px] overflow-hidden rounded-2xl border-2 border-[#D4C7F4] bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-[#241457] via-[#6B1E9C] to-[#0E6A78] px-5 pt-5 pb-5 text-white sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FFE89E]">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-extrabold tracking-wide text-[#FFE89E] sm:text-xs">
                      ก้าวต่อไปหลังดูดวงฟรี · {brandThai}
                    </p>
                    <h2 className="mt-0.5 font-display text-lg font-extrabold leading-snug text-white sm:text-xl">
                      อยากเจาะลึกดวงส่วนตัว หรือปลดล็อกปมในใจไหมคะ?
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPostReadingOpen(false)}
                  aria-label="ปิดหน้าต่างแนะนำบริการ"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-2.5 text-xs font-medium leading-relaxed text-[#EBDEF9] sm:text-sm">
                หากคำทำนายเมื่อครู่สะท้อนเรื่องที่ค้างคาในใจ คุณสามารถเลือกพูดคุยเจาะลึกแบบส่วนตัว หรือเข้ากระบวนการโค้ชปลดล็อกปมชีวิตกับอาจารย์วนีย์ณัทได้ทันทีค่ะ
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <div className="grid gap-3.5 sm:grid-cols-2">
                {/* Option 1: ดูดวงส่วนตัว */}
                {visibleSections.privateReading && (
                  <button
                    type="button"
                    onClick={() => handlePostReadingNavigate('private-reading')}
                    className="group flex flex-col justify-between rounded-2xl border-2 border-[#7ED0D8] bg-gradient-to-b from-[#EDF9FA] to-white p-4 text-left transition-all hover:border-[#0E6A78] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <BookingCalendarEmblem className="h-11 w-11 shrink-0" />
                        <span className="font-display text-base font-extrabold leading-tight text-[#0D4F59]">
                          ดูดวงส่วนตัว
                          <span className="block text-xs font-bold text-[#0F6E7A]">
                            1 ต่อ 1 กับอาจารย์
                          </span>
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs font-medium leading-relaxed text-[#1A4D56]">
                        เช็คดวงชะตาเฉพาะบุคคล การงาน การเงิน ความรัก วางแผนทางออกชัดเจน พร้อมเช็คคิวว่างได้ทันที
                      </p>
                    </div>
                    <span className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F6E7A] px-3 text-xs font-extrabold text-white shadow-xs transition-transform group-hover:scale-[1.01]">
                      <span>เลือกดูดวงส่วนตัว</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                )}

                {/* Option 2: ปลดล็อกปมปัญหา / คอร์สโค้ชชิ่ง */}
                <button
                  type="button"
                  onClick={() => handlePostReadingNavigate('coaching-courses')}
                  className="group flex flex-col justify-between rounded-2xl border-2 border-[#D49FE3] bg-gradient-to-b from-[#FDF4FF] to-white p-4 text-left transition-all hover:border-[#7A1FA2] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7A1FA2] to-[#C026D3] text-[#FFE89E] shadow-xs">
                        <HeartHandshake className="h-6 w-6" />
                      </span>
                      <span className="font-display text-base font-extrabold leading-tight text-[#4D126E]">
                        ปลดล็อกปมปัญหา
                        <span className="block text-xs font-bold text-[#7A1FA2]">
                          โค้ชชิ่งปรับเปลี่ยนชีวิต
                        </span>
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs font-medium leading-relaxed text-[#472566]">
                      เคลียร์ปมในอดีต หยุดวงจรวนลูป เพิ่มพลังรักตัวเอง ด้วยคอร์สรักตัวเอง หลักสูตร 3 Day และ Private Coach 1:1
                    </p>
                  </div>
                  <span className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7A1FA2] to-[#B028A8] px-3 text-xs font-extrabold text-white shadow-xs transition-transform group-hover:scale-[1.01]">
                    <span>ดูคอร์สปลดล็อกปม</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>

              {/* Direct Course Jump Shortcuts */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-[#EEE8FA] pt-3.5">
                <button
                  type="button"
                  onClick={() => handlePostReadingNavigate('course-self-love')}
                  className="rounded-lg border border-[#D49FE3] bg-[#FDF6FF] px-3 py-1.5 text-[11px] font-bold text-[#6E188F] hover:bg-[#F4E1FA]"
                >
                  01 คอร์สรักตัวเอง
                </button>
                <button
                  type="button"
                  onClick={() => handlePostReadingNavigate('course-three-day')}
                  className="rounded-lg border border-[#B9A7EA] bg-[#F5F1FF] px-3 py-1.5 text-[11px] font-bold text-[#3B1578] hover:bg-[#E9E0FF]"
                >
                  02 หลักสูตร 3 Day
                </button>
                <button
                  type="button"
                  onClick={() => handlePostReadingNavigate('course-private-coach')}
                  className="rounded-lg border border-[#8AD3DC] bg-[#EDF9FA] px-3 py-1.5 text-[11px] font-bold text-[#0F5963] hover:bg-[#DAF3F6]"
                >
                  03 Private Coach 1:1
                </button>
              </div>

              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={() => setIsPostReadingOpen(false)}
                  className="inline-flex h-8 items-center px-3 text-xs font-semibold text-[#685E94] hover:text-[#1F1947]"
                >
                  อ่านผลคำทำนายต่อก่อน
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stage 2: Gentle Context-Aware Idle Reminder Card (Shifted left of vertical side rail) */}
      {stage === 'docked' && activeNudge && !isAnyModalOpen && !isPostReadingOpen && (
        <aside
          role="status"
          aria-live="polite"
          className={`animate-nudge-rise fixed bottom-5 z-40 w-[calc(100vw-5rem)] max-w-[350px] rounded-2xl border border-[#D8D4F0] bg-white/96 p-3.5 shadow-xl backdrop-blur-md transition-all ${
            isRailExpanded ? 'right-4 sm:right-[184px]' : 'right-[64px] sm:right-[74px]'
          }`}
        >
          <div className="flex items-start gap-3">
            {activeNudge.renderIcon()}

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-sm font-bold leading-snug text-[#1F1947]">
                  {activeNudge.title}
                </p>
                <button
                  type="button"
                  onClick={() => dismissActiveNudge(activeNudge.id)}
                  aria-label="ปิดข้อความแนะนำ"
                  className="-mt-1 -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#746A9E] hover:bg-[#F3EEFC] hover:text-[#1F1947]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#554D80]">
                {activeNudge.subtitle}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const action = activeNudge.onAction;
                    dismissActiveNudge(activeNudge.id);
                    action();
                  }}
                  className="prism-gradient-btn inline-flex h-9 items-center justify-center rounded-xl px-4 text-xs font-bold text-white transition-transform hover:scale-[1.01] whitespace-nowrap shrink-0"
                >
                  {activeNudge.ctaLabel}
                </button>
                <button
                  type="button"
                  onClick={() => dismissActiveNudge(activeNudge.id)}
                  className="inline-flex h-9 items-center px-2.5 text-xs font-medium text-[#6B6194] hover:text-[#1F1947] whitespace-nowrap shrink-0"
                >
                  ไว้ก่อน
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Stage 3: Vivid Vertical Side Quick-Nav Dock Rail (Right Edge, Color-Coded with Clear Icons & Labels) */}
      {stage === 'docked' && !isAnyModalOpen && !isPostReadingOpen && (
        <nav
          aria-label="แถบทางลัดเมนูหลักจิตเดิมแท้"
          className={`fixed right-1.5 top-1/2 z-40 -translate-y-1/2 transition-all duration-200 sm:right-2.5 ${
            isRailExpanded ? 'w-[154px] sm:w-[164px]' : 'w-[48px]'
          }`}
        >
          <div className="flex max-h-[86vh] flex-col overflow-y-auto rounded-2xl border-2 border-[#D2C6F2] bg-white/95 p-1.5 shadow-[0_12px_32px_rgba(31,20,78,0.20)] backdrop-blur-md">
            {/* Rail Header & Expand/Collapse Toggle */}
            <button
              type="button"
              onClick={() => setIsRailExpanded((prev) => !prev)}
              aria-label={isRailExpanded ? 'ย่อแถบทางลัดเป็นไอคอน' : 'ขยายแถบทางลัดแสดงชื่อเมนู'}
              title={isRailExpanded ? 'ย่อเป็นแถบไอคอน' : 'ขยายดูชื่อเมนูทั้งหมด'}
              className={`mb-1.5 flex items-center rounded-xl bg-gradient-to-r from-[#241457] via-[#4C1D95] to-[#0F6E7A] text-white transition-colors hover:opacity-95 ${
                isRailExpanded
                  ? 'justify-between px-2.5 py-1.5'
                  : 'h-8 w-full justify-center'
              }`}
            >
              {isRailExpanded ? (
                <>
                  <span className="text-[11px] font-extrabold tracking-wide text-[#FFE89E] whitespace-nowrap">
                    ทางลัดเมนู
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#FFE89E]" />
                </>
              ) : (
                <ChevronLeft className="h-4 w-4 text-[#FFE89E]" />
              )}
            </button>

            {/* Group 1: ดูดวงฟรี (วงล้อ / ไพ่ 1 ใบ / ไพ่ 3 ใบ) */}
            {freeReadingRailItems.length > 0 && (
              <div className="mb-1.5 rounded-xl border border-[#DFD4F8] bg-[#F7F3FF] p-1">
                {isRailExpanded && (
                  <p className="px-1.5 pb-1 text-[10px] font-extrabold tracking-wide text-[#5B21B6]">
                    ดูดวงฟรี
                  </p>
                )}
                <div className="flex flex-col gap-1">
                  {freeReadingRailItems.map((item) => {
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate(item.id)}
                        title={item.label}
                        aria-label={`ไปที่ ${item.label}`}
                        className={`group flex items-center rounded-lg bg-gradient-to-r ${item.gradientClass} text-white shadow-xs transition-all duration-150 hover:scale-[1.02] hover:brightness-110 ${
                          isRailExpanded
                            ? 'h-8 w-full gap-2 px-2 text-left'
                            : 'h-8 w-full justify-center'
                        } ${isActive ? `ring-2 ${item.ringClass} ring-offset-1` : ''}`}
                      >
                        <span className="flex shrink-0 items-center justify-center text-[#FFE89E]">
                          {item.icon}
                        </span>
                        {isRailExpanded && (
                          <span className="truncate font-display text-[11px] font-extrabold tracking-tight text-white">
                            {item.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Group 2: กติกา · คลังความรู้ 2027 · เซียมซี · สมาชิก · คอร์สโค้ชชิ่ง · ดูดวงส่วนตัว */}
            <div className="flex flex-col gap-1">
              {mainRailItems.map((item) => {
                const isActive =
                  activeSection === item.id ||
                  (item.id === 'points-rules' && activeSection === 'missions');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    title={item.label}
                    aria-label={`ไปที่ ${item.label}`}
                    className={`group flex items-center rounded-xl bg-gradient-to-r ${item.gradientClass} text-white shadow-xs transition-all duration-150 hover:scale-[1.02] hover:brightness-110 ${
                      isRailExpanded
                        ? 'h-9 w-full gap-2 px-2.5 text-left'
                        : 'h-9 w-full justify-center'
                    } ${isActive ? `ring-2 ${item.ringClass} ring-offset-1` : ''}`}
                  >
                    <span className="flex shrink-0 items-center justify-center text-[#FFF3C4]">
                      {item.icon}
                    </span>
                    {isRailExpanded && (
                      <span className="truncate font-display text-[11.5px] font-extrabold tracking-tight text-white">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      )}
    </>
  );
};
