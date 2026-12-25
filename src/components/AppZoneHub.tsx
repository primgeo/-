import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  BookMarked,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  ClipboardCheck,
  Clock,
  Compass,
  Crown,
  GraduationCap,
  HeartHandshake,
  Layers,
  LayoutGrid,
  Megaphone,
  MessageSquareHeart,
  Palette,
  ScrollText,
  Sparkles,
  Store,
  Sun,
  Wand2,
} from 'lucide-react';
import {
  getBangkokTodayDateKey,
  getDailyAuspiciousInfo,
  getUpcomingSacredAlerts,
} from '../data/dailyAuspiciousEngine';
import { TeacherAnnouncement } from '../types/jitdermtae';

export type AppZoneId = 'home' | 'divination' | 'coaching' | 'membership' | 'knowledge';

export type AppSubTabId =
  | 'daily-auspicious'
  | 'destiny-encyclopedia'
  | 'wheel'
  | 'single-card'
  | 'three-cards'
  | 'private-reading'
  | 'mind-programming'
  | 'soul-assessment'
  | 'coaching-courses'
  | 'about-teacher'
  | 'missions'
  | 'membership'
  | 'reviews'
  | 'knowledge-guide'
  | 'chant-library'
  | 'ebooks'
  | 'card-shop';

export interface ZoneSubItem {
  id: AppSubTabId;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}

export interface ZoneDefinition {
  id: Exclude<AppZoneId, 'home'>;
  numberLabel: string;
  title: string;
  shortTitle: string;
  tagline: string;
  defaultSubTab: AppSubTabId;
  headerGradient: string;
  cardBorder: string;
  cardSurface: string;
  subTileBg: string;
  subTileText: string;
  activeTabBg: string;
  icon: React.FC<{ className?: string }>;
  subItems: ZoneSubItem[];
}

export const APP_ZONES: ZoneDefinition[] = [
  {
    id: 'divination',
    numberLabel: 'โซนที่ 1',
    title: 'ดูดวง & พยากรณ์',
    shortTitle: 'ดูดวง',
    tagline: 'พลังมงคลประจำวัน คลังดวง 7 วันเกิด & 12 ราศี เซียมซีเลขศาสตร์ ไพ่จิตเดิมแท้ 1–3 ใบ และดูดวงส่วนตัว',
    defaultSubTab: 'wheel',
    headerGradient: 'from-[#4C1D95] via-[#6D28D9] to-[#3730A3]',
    cardBorder: 'border-[#B9A4EC]',
    cardSurface: 'bg-gradient-to-b from-[#FAF7FF] to-white',
    subTileBg: 'bg-[#F2ECFF] hover:bg-[#E7DCFF] border-[#D8C7FA]',
    subTileText: 'text-[#3B1578]',
    activeTabBg: 'bg-gradient-to-r from-[#5B21B6] to-[#3730A3] text-white border-[#4C1D95] shadow-sm',
    icon: Sparkles,
    subItems: [
      {
        id: 'daily-auspicious',
        label: 'พลังมงคลวันนี้ & ปฏิทิน 100 ปี',
        shortLabel: 'มงคลวันนี้',
        subtitle: 'สมาชิกฟรี 7 วัน · พื้นฐาน 99+ ใช้ได้ทุกวัน',
        icon: Sun,
      },
      {
        id: 'destiny-encyclopedia',
        label: 'คลังดวง 7 วันเกิด & 12 ราศี',
        shortLabel: 'ดวง 7 วัน & 12 ราศี',
        subtitle: 'สมาชิกฟรีอ่านครบ 12 ด้าน · งาน เงิน ลงทุน เนื้อคู่ บั้นปลาย',
        icon: BookOpen,
      },
      {
        id: 'wheel',
        label: 'เซียมซีเลขศาสตร์ 0–99,00',
        shortLabel: 'เขย่าเซียมซีฟรี',
        subtitle: 'เขย่าฟรีวันละ 3 ครั้ง (7 วัน) · เลือก 1 ใน 3 ไม้เซียมซี',
        icon: Sparkles,
      },
      {
        id: 'single-card',
        label: 'ไพ่จิตเดิมแท้ 1 ใบ',
        shortLabel: 'ไพ่ 1 ใบ',
        subtitle: 'ฟรีวันละ 1 ใบ (7 วัน) · สับไพ่ครบ 99 ใบ',
        icon: Layers,
      },
      {
        id: 'three-cards',
        label: 'ไพ่จิตเดิมแท้ 3 ใบ',
        shortLabel: 'ไพ่ 3 ใบ',
        subtitle: 'เจาะลึก อดีต · ปัจจุบัน · อนาคต',
        icon: LayoutGrid,
      },
      {
        id: 'private-reading',
        label: 'ดูดวงส่วนตัว 1 ต่อ 1',
        shortLabel: 'ดูดวงส่วนตัว',
        subtitle: 'เช็คคิวว่าง · 3 แพ็กเกจกับอาจารย์',
        icon: CalendarHeart,
      },
    ],
  },
  {
    id: 'coaching',
    numberLabel: 'โซนที่ 2',
    title: 'โค้ชชิ่ง & ปลดล็อกใจ',
    shortTitle: 'โค้ชชิ่ง',
    tagline: 'วงแสงลมหายใจ 99 ชุด · เช็กใจ 30 วัน คลัง 1,000 คำถาม · คอร์สรักตัวเอง & หลักสูตรโค้ชชิ่ง',
    defaultSubTab: 'mind-programming',
    headerGradient: 'from-[#86198F] via-[#B8329F] to-[#BE185D]',
    cardBorder: 'border-[#E1A3DC]',
    cardSurface: 'bg-gradient-to-b from-[#FFF6FC] to-white',
    subTileBg: 'bg-[#FDECF8] hover:bg-[#F9D8F0] border-[#F0BEE5]',
    subTileText: 'text-[#6E1878]',
    activeTabBg: 'bg-gradient-to-r from-[#9D174D] to-[#86198F] text-white border-[#86198F] shadow-sm',
    icon: HeartHandshake,
    subItems: [
      {
        id: 'mind-programming',
        label: 'วงแสงลมหายใจ 99 ชุด',
        shortLabel: 'วงแสงลมหายใจ',
        subtitle: 'ฝึกหายใจกรอบสี่เหลี่ยม 1–4 + เสียงอ่านโปรแกรมจิต',
        icon: Wand2,
      },
      {
        id: 'soul-assessment',
        label: 'เช็กใจ 30 วัน · คลัง 1,000 คำถาม',
        shortLabel: 'เช็กใจ 1,000 ข้อ',
        subtitle: 'วันละ 20 ข้อ สุ่มหมุนเวียนรอบใหม่ไม่ซ้ำ 10 หมวด + คำโปรแกรมจิตทันที',
        icon: ClipboardCheck,
      },
      {
        id: 'coaching-courses',
        label: 'คอร์สรักตัวเอง & หลักสูตรโค้ชชิ่ง',
        shortLabel: 'คอร์ส & 3 Day',
        subtitle: 'รักตัวเอง / หลักสูตร 3 Day / Private Coach',
        icon: GraduationCap,
      },
      {
        id: 'about-teacher',
        label: 'ประวัติอาจารย์ & วิดีโอรีวิว',
        shortLabel: 'ประวัติอาจารย์',
        subtitle: 'อาจารย์วนีย์ณัท เจริญพันธ์ (NLP Master Coach)',
        icon: Award,
      },
    ],
  },
  {
    id: 'membership',
    numberLabel: 'โซนที่ 3',
    title: 'สมาชิก กติกา & แต้มสะสม',
    shortTitle: 'สมาชิก & กติกา',
    tagline: 'กติกาสิทธิ์สมาชิกทั้ง 4 ระดับ เช็คอินสะสมแต้ม แชร์รับค่าแนะนำ 10% และรีวิว',
    defaultSubTab: 'missions',
    headerGradient: 'from-[#92400E] via-[#C27803] to-[#B45309]',
    cardBorder: 'border-[#E6C56A]',
    cardSurface: 'bg-gradient-to-b from-[#FFFDF2] to-white',
    subTileBg: 'bg-[#FEF6DC] hover:bg-[#FDECB8] border-[#F2D383]',
    subTileText: 'text-[#78350F]',
    activeTabBg: 'bg-gradient-to-r from-[#B45309] to-[#92400E] text-white border-[#92400E] shadow-sm',
    icon: Crown,
    subItems: [
      {
        id: 'missions',
        label: 'กติกา & ภารกิจสะสมแต้ม',
        shortLabel: 'กติกา & แต้ม',
        subtitle: 'เช็คอินรายวัน · เปรียบเทียบสิทธิ์ 4 ระดับ',
        icon: ScrollText,
      },
      {
        id: 'membership',
        label: 'สมัคร / อัปเกรดสมาชิก',
        shortLabel: 'สมัครสมาชิก',
        subtitle: 'ฟรี · 99 · 999 · 6,999 + ค่าแนะนำ 10%',
        icon: Crown,
      },
      {
        id: 'reviews',
        label: 'รีวิวชุมชนจิตเดิมแท้',
        shortLabel: 'รีวิวจริง',
        subtitle: 'เสียงจากลูกดวงจริง · เขียนรีวิวรับ +30 แต้ม',
        icon: MessageSquareHeart,
      },
    ],
  },
  {
    id: 'knowledge',
    numberLabel: 'โซนที่ 4',
    title: 'คลังความรู้ & ร้านค้า',
    shortTitle: 'ความรู้ & ร้านค้า',
    tagline: 'คลังบทสวดมนต์เสริมดวง 10 หมวด (ฟรี 7 วัน) คู่มือหาเงิน 2027 ครบ 11 บท Ebook 4 เล่ม และชุดไพ่ลิขสิทธิ์',
    defaultSubTab: 'knowledge-guide',
    headerGradient: 'from-[#0F766E] via-[#0E7490] to-[#1D4ED8]',
    cardBorder: 'border-[#8AD1D4]',
    cardSurface: 'bg-gradient-to-b from-[#F2FBFC] to-white',
    subTileBg: 'bg-[#E3F7F8] hover:bg-[#CBEFF2] border-[#9EDCE0]',
    subTileText: 'text-[#0E525C]',
    activeTabBg: 'bg-gradient-to-r from-[#0F766E] to-[#1D4ED8] text-white border-[#0F766E] shadow-sm',
    icon: BookOpen,
    subItems: [
      {
        id: 'chant-library',
        label: 'คลังบทสวดมนต์เสริมดวง 10 หมวด',
        shortLabel: 'บทสวดมนต์เสริมดวง',
        subtitle: 'สมาชิกฟรี 7 วัน · งาน เงิน รัก สุขภาพ อุทิศบุญ เจ้าที่ & ขอขมากรรม',
        icon: Sparkles,
      },
      {
        id: 'knowledge-guide',
        label: 'คลังความรู้ · คู่มือ 2027',
        shortLabel: 'คลังความรู้ 2027',
        subtitle: 'คู่มือหาเงินแพลตฟอร์มสมัยใหม่ 2027 ครบ 11 บท',
        icon: BookOpen,
      },
      {
        id: 'ebooks',
        label: 'Ebook 24 วิธีแก้ปมในใจ',
        shortLabel: 'Ebook 4 เล่ม',
        subtitle: 'ครบเล่ม 1–4 หรือชุดรวมเล่มสุดคุ้ม',
        icon: BookMarked,
      },
      {
        id: 'card-shop',
        label: 'ร้านค้าชุดไพ่ + เรียนส่วนตัว',
        shortLabel: 'ร้านค้าชุดไพ่',
        subtitle: 'ชุดไพ่ยิปซี 78 ใบ & ไพ่จิตเดิมแท้ 99 ใบ',
        icon: Store,
      },
    ],
  },
];

export function resolveSectionTarget(sectionId: string): {
  zone: AppZoneId;
  subTab: AppSubTabId | null;
  anchorId: string;
} {
  switch (sectionId) {
    case 'home':
      return { zone: 'home', subTab: null, anchorId: 'home' };
    case 'daily-auspicious':
      return { zone: 'divination', subTab: 'daily-auspicious', anchorId: 'daily-auspicious' };
    case 'destiny-encyclopedia':
      return {
        zone: 'divination',
        subTab: 'destiny-encyclopedia',
        anchorId: 'destiny-encyclopedia',
      };
    case 'zone-divination':
    case 'wheel':
      return { zone: 'divination', subTab: 'wheel', anchorId: 'wheel' };
    case 'single-card':
      return { zone: 'divination', subTab: 'single-card', anchorId: 'single-card' };
    case 'three-cards':
      return { zone: 'divination', subTab: 'three-cards', anchorId: 'three-cards' };
    case 'private-reading':
      return { zone: 'divination', subTab: 'private-reading', anchorId: 'private-reading' };
    case 'zone-coaching':
    case 'mind-programming':
      return { zone: 'coaching', subTab: 'mind-programming', anchorId: 'mind-programming' };
    case 'soul-assessment':
      return { zone: 'coaching', subTab: 'soul-assessment', anchorId: 'soul-assessment' };
    case 'coaching-courses':
    case 'course-self-love':
    case 'course-three-day':
    case 'course-private-coach':
    case 'coaching-video-reviews':
      return { zone: 'coaching', subTab: 'coaching-courses', anchorId: sectionId };
    case 'about-teacher':
      return { zone: 'coaching', subTab: 'about-teacher', anchorId: 'about-teacher' };
    case 'zone-membership':
    case 'missions':
    case 'points-rules':
      return { zone: 'membership', subTab: 'missions', anchorId: sectionId === 'points-rules' ? 'points-rules' : 'missions' };
    case 'membership':
    case 'referral-program':
      return { zone: 'membership', subTab: 'membership', anchorId: 'membership' };
    case 'reviews':
      return { zone: 'membership', subTab: 'reviews', anchorId: 'reviews' };
    case 'zone-knowledge':
    case 'knowledge-guide':
      return { zone: 'knowledge', subTab: 'knowledge-guide', anchorId: 'knowledge-guide' };
    case 'chant-library':
      return { zone: 'knowledge', subTab: 'chant-library', anchorId: 'chant-library' };
    case 'ebooks':
      return { zone: 'knowledge', subTab: 'ebooks', anchorId: 'ebooks' };
    case 'card-shop':
      return { zone: 'knowledge', subTab: 'card-shop', anchorId: 'card-shop' };
    case 'contact':
      return { zone: 'home', subTab: null, anchorId: 'contact' };
    default:
      return { zone: 'home', subTab: null, anchorId: sectionId };
  }
}

interface HomeZoneSelectorHubProps {
  visibleSections: {
    wheel: boolean;
    singleCard: boolean;
    threeCards: boolean;
    missions: boolean;
    ebooks: boolean;
    cardShop: boolean;
    privateReading: boolean;
    membership: boolean;
    reviews: boolean;
  };
  latestAnnouncement?: TeacherAnnouncement | null;
  isDailyAuspiciousLocked?: boolean;
  dailyAuspiciousStatusLabel?: string;
  onOpenDailyPopup?: () => void;
  onSelectTarget: (sectionId: string) => void;
}

export const HomeZoneSelectorHub: React.FC<HomeZoneSelectorHubProps> = ({
  visibleSections,
  latestAnnouncement = null,
  isDailyAuspiciousLocked = false,
  dailyAuspiciousStatusLabel,
  onOpenDailyPopup,
  onSelectTarget,
}) => {
  const todayKey = useMemo(() => getBangkokTodayDateKey(), []);
  const todayInfo = useMemo(() => getDailyAuspiciousInfo(todayKey), [todayKey]);
  const nearestSacredAlert = useMemo(() => {
    const list = getUpcomingSacredAlerts(todayKey, 7);
    return list[0] ?? null;
  }, [todayKey]);

  const isSubItemVisible = (id: AppSubTabId): boolean => {
    if (id === 'wheel') return visibleSections.wheel;
    if (id === 'single-card') return visibleSections.singleCard;
    if (id === 'three-cards') return visibleSections.threeCards;
    if (id === 'private-reading') return visibleSections.privateReading;
    if (id === 'missions') return visibleSections.missions;
    if (id === 'membership') return visibleSections.membership;
    if (id === 'reviews') return visibleSections.reviews;
    if (id === 'ebooks') return visibleSections.ebooks;
    if (id === 'card-shop') return visibleSections.cardShop;
    return true;
  };

  const spotlightSwatches = [
    ...todayInfo.colors.work.slice(0, 2),
    ...todayInfo.colors.wealth.slice(0, 1),
  ];

  return (
    <section
      id="app-zone-hub"
      className="theme-divination border-b-2 border-[#C4B2EF] py-10 sm:py-14"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Free Daily Auspicious Spotlight & Teacher's Highlight Strip */}
        <div className="mb-6 overflow-hidden rounded-3xl border-2 border-[#D4C3F5] bg-gradient-to-br from-[#2B1557] via-[#411E82] to-[#24134A] text-white shadow-md">
          <div className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFE89E]">
                  <Sun className="h-4 w-4" />
                  <span>
                    {dailyAuspiciousStatusLabel ||
                      'พลังมงคลประจำวันนี้ (สมาชิกฟรี 7 วัน · พื้นฐาน 99+ ปลดล็อกใช้ทุกวัน)'}
                  </span>
                </p>
                <h2 className="font-display text-lg font-extrabold leading-snug text-white sm:text-xl tabular-nums">
                  {todayInfo.fullThaiDate} · {todayInfo.lunar.label} ·{' '}
                  <span className="text-[#FFE89E]">{todayInfo.kalayokLabel}</span>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenDailyPopup && (
                  <button
                    type="button"
                    onClick={onOpenDailyPopup}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/12 px-4 text-xs font-bold text-white transition-colors hover:bg-white/20"
                  >
                    <span>สรุปเช้า 10 วินาที</span>
                  </button>
                )}
                {isDailyAuspiciousLocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectTarget('membership')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#FFE89E] px-4 text-sm font-extrabold text-[#2B1557] shadow-xs transition-colors hover:bg-[#FDE084]"
                  >
                    <Crown className="h-4 w-4" />
                    <span>อัปเกรด 99 บ./เดือน ปลดล็อกทุกวัน</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectTarget('daily-auspicious')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#FFE89E] px-4 text-sm font-extrabold text-[#2B1557] shadow-xs transition-colors hover:bg-[#FDE084]"
                  >
                    <CalendarDays className="h-4 w-4" />
                    <span>ดูครบ 6 หัวข้อ & ปฏิทิน 100 ปี</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {/* Lucky colors */}
              <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#FFE89E]">
                  <Palette className="h-3.5 w-3.5" />
                  <span>สีมงคลเด่น</span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {spotlightSwatches.map((sw) => (
                    <span key={sw.name} className="inline-flex items-center gap-1 text-xs font-semibold text-white">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/60"
                        style={{ backgroundColor: sw.hex }}
                      />
                      {sw.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Lucky direction */}
              <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#FFE89E]">
                  <Compass className="h-3.5 w-3.5" />
                  <span>ทิศมงคลวันนี้</span>
                </p>
                <p className="mt-1.5 text-sm font-extrabold text-white">
                  {todayInfo.direction.luckyDirection}
                </p>
                <p className="text-[11px] text-[#E6DCFF]">
                  เลี่ยง: {todayInfo.direction.avoidDirection}
                </p>
              </div>

              {/* Best Ubakong time */}
              <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#FFE89E]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>ฤกษ์ยามดีเด่น</span>
                </p>
                <p className="mt-1.5 text-xs font-extrabold leading-relaxed text-white tabular-nums">
                  {todayInfo.bestTimeSummary}
                </p>
              </div>

              {/* Upcoming sacred alert OR teacher highlight */}
              <button
                type="button"
                onClick={() => onSelectTarget('daily-auspicious')}
                className="rounded-2xl border border-[#FFE89E]/40 bg-[#FFE89E]/12 px-3.5 py-3 text-left transition-colors hover:bg-[#FFE89E]/20"
              >
                {nearestSacredAlert ? (
                  <>
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#FFE89E]">
                      <Bell className="h-3.5 w-3.5" />
                      <span>{nearestSacredAlert.countdownLabel} · {nearestSacredAlert.thaiDateShort}</span>
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-xs font-extrabold text-white">
                      {nearestSacredAlert.title}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#FFE89E]">
                      <CalendarDays className="h-3.5 w-3.5" />
                      <span>ปฏิทิน 100 ปี</span>
                    </p>
                    <p className="mt-1.5 text-xs font-extrabold text-white">
                      เช็กวันธงชัย วันพระ & วันขอเงินพระจันทร์
                    </p>
                  </>
                )}
              </button>
            </div>

            {latestAnnouncement && (
              <div className="mt-3 flex flex-col gap-2 border-t border-white/15 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 text-xs text-[#EFE7FF]">
                  <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FFE89E]" />
                  <span>
                    <strong className="font-extrabold text-[#FFE89E]">เรื่องเด่นจากอาจารย์: </strong>
                    {latestAnnouncement.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTarget('daily-auspicious')}
                  className="shrink-0 text-left text-xs font-extrabold text-[#FFE89E] underline-offset-2 hover:underline sm:text-right"
                >
                  อ่านประกาศเต็ม →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Compact 1-Line First-Time Free Trial & Rules Strip */}
        <div className="mb-8 flex flex-col gap-3 rounded-2xl border-2 border-[#E3BE5C] bg-gradient-to-r from-[#FFF9E6] via-[#FFF3CC] to-[#FFF8E8] px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#B45309] to-[#D97706] text-white shadow-xs">
              <ScrollText className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-base font-extrabold text-[#6E2E04]">
                สมาชิกฟรีล็อกอินด้วยเบอร์โทรศัพท์: พลังมงคลวันนี้ &amp; ปฏิทิน 100 ปี · คลังบทสวดมนต์เสริมดวง 10 หมวด · เซียมซีวันละ 3 ครั้ง · ไพ่ 1 ใบวันละ 1 ครั้ง (ฟรี 7 วัน)
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#7C4110]">
                รับแต้มต้อนรับ 300 แต้มทันที และอัปเกรดตั้งแต่สมาชิกพื้นฐาน 99 บ./เดือน เพื่อปลดล็อกคลังบทสวดมนต์ 10 หมวด และพลังมงคลวันนี้ใช้ได้ทุกวันค่ะ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTarget('points-rules')}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#92400E] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#78350F] whitespace-nowrap"
          >
            <span>อ่านกติกา &amp; สิทธิ์สมาชิก</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Section Heading */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#6D28D9]">
              เลือกหมวดที่ต้องการใช้งานได้ทันที — แยกโซนชัดเจน อ่านง่าย ไม่ต้องเลื่อนยาว
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#1F1947] sm:text-3xl">
              4 โซนบริการหลัก จิตเดิมแท้
            </h2>
          </div>
        </div>

        {/* 4 Vivid Color-Coded Zone Hub Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          {APP_ZONES.map((zone) => {
            const ZoneIcon = zone.icon;
            const visibleSubs = zone.subItems.filter((sub) => isSubItemVisible(sub.id));
            if (visibleSubs.length === 0) return null;

            return (
              <div
                key={zone.id}
                className={`flex flex-col overflow-hidden rounded-3xl border-2 ${zone.cardBorder} ${zone.cardSurface} shadow-md transition-shadow hover:shadow-lg`}
              >
                {/* Clickable Vibrant Zone Header */}
                <button
                  type="button"
                  onClick={() => onSelectTarget(`zone-${zone.id}`)}
                  className={`group flex items-center justify-between gap-4 bg-gradient-to-r ${zone.headerGradient} px-5 py-5 text-left text-white transition-opacity hover:opacity-95 sm:px-6`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-white/18 text-[#FFE89E] ring-1 ring-white/25">
                      <ZoneIcon className="h-7 w-7" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold tracking-wide text-[#FFE89E]">
                        {zone.numberLabel}
                      </p>
                      <h3 className="font-display text-xl font-extrabold leading-snug text-white sm:text-2xl">
                        {zone.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-white/90 sm:text-sm">
                        {zone.tagline}
                      </p>
                    </div>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/18 text-white transition-transform group-hover:translate-x-1">
                    <ArrowRight className="h-5 w-5" />
                  </span>
                </button>

                {/* Sub-Icon Grid Inside the Zone Card */}
                <div className="grid flex-1 gap-2.5 p-4 sm:grid-cols-2 sm:p-5">
                  {visibleSubs.map((sub) => {
                    const SubIcon = sub.icon;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => onSelectTarget(sub.id)}
                        className={`group flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 ${zone.subTileBg}`}
                      >
                        <span
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-2xs transition-transform group-hover:scale-105 ${zone.subTileText}`}
                        >
                          <SubIcon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={`font-display text-sm font-bold leading-snug ${zone.subTileText}`}>
                            {sub.label}
                          </p>
                          <p className="mt-0.5 text-xs leading-snug text-[#4E467A]">
                            {sub.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface ZoneSubNavHeaderProps {
  zoneId: Exclude<AppZoneId, 'home'>;
  activeSubTab: AppSubTabId;
  visibleSections: {
    wheel: boolean;
    singleCard: boolean;
    threeCards: boolean;
    missions: boolean;
    ebooks: boolean;
    cardShop: boolean;
    privateReading: boolean;
    membership: boolean;
    reviews: boolean;
  };
  onGoHome: () => void;
  onSelectSubTab: (subTab: AppSubTabId) => void;
}

export const ZoneSubNavHeader: React.FC<ZoneSubNavHeaderProps> = ({
  zoneId,
  activeSubTab,
  visibleSections,
  onGoHome,
  onSelectSubTab,
}) => {
  const zone = APP_ZONES.find((z) => z.id === zoneId);
  if (!zone) return null;

  const ZoneIcon = zone.icon;

  const visibleSubs = zone.subItems.filter((sub) => {
    if (sub.id === 'wheel') return visibleSections.wheel;
    if (sub.id === 'single-card') return visibleSections.singleCard;
    if (sub.id === 'three-cards') return visibleSections.threeCards;
    if (sub.id === 'private-reading') return visibleSections.privateReading;
    if (sub.id === 'missions') return visibleSections.missions;
    if (sub.id === 'membership') return visibleSections.membership;
    if (sub.id === 'reviews') return visibleSections.reviews;
    if (sub.id === 'ebooks') return visibleSections.ebooks;
    if (sub.id === 'card-shop') return visibleSections.cardShop;
    return true;
  });

  return (
    <div className="border-b-2 border-[#D4CBF0] bg-white/95 shadow-xs">
      {/* Colored Zone Title Strip */}
      <div className={`bg-gradient-to-r ${zone.headerGradient} text-white`}>
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white/18 px-3.5 text-sm font-bold text-white transition-colors hover:bg-white/28 whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>หน้าหลัก 4 โซน</span>
            </button>

            <div className="flex items-center gap-2.5">
              <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FFE89E] sm:flex">
                <ZoneIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#FFE89E]">{zone.numberLabel}</p>
                <h1 className="font-display text-lg font-extrabold leading-tight text-white sm:text-xl">
                  {zone.title}
                </h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Menu Icon Switcher Bar — Shows Full Title & Subtitle on Mobile & Desktop */}
      <div className="mx-auto max-w-[1280px] px-4 py-3.5 sm:px-6">
        <div
          className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${
            visibleSubs.length >= 6
              ? 'lg:grid-cols-3'
              : visibleSubs.length >= 5
                ? 'lg:grid-cols-5'
                : visibleSubs.length >= 4
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-3'
          }`}
        >
          {visibleSubs.map((sub) => {
            const SubIcon = sub.icon;
            const isActive = activeSubTab === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => onSelectSubTab(sub.id)}
                className={`flex min-h-[56px] items-start gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all ${
                  isActive
                    ? zone.activeTabBg
                    : `border-[#DDD6F5] bg-[#FAF8FF] text-[#281E56] hover:border-[#9E8CE0] hover:bg-[#F3EEFE]`
                }`}
              >
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    isActive ? 'bg-white/18 text-[#FFE89E]' : 'bg-white text-[#5B21B6] shadow-2xs'
                  }`}
                >
                  <SubIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-extrabold leading-snug">
                    {sub.label}
                  </p>
                  <p
                    className={`mt-0.5 text-xs font-medium leading-snug ${
                      isActive ? 'text-white/90' : 'text-[#594E86]'
                    }`}
                  >
                    {sub.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
