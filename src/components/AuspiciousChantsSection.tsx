import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  Lock,
  LogIn,
  RotateCcw,
  Search,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import {
  ALL_AUSPICIOUS_CHANTS,
  AUSPICIOUS_CHANT_CATEGORIES,
  ChantCategoryId,
  ChantCategoryTheme,
  ChantItem,
  NAMO_TASSA_LINES,
} from '../data/auspiciousChantsPart2';
import { copyTextReliably } from '../services/shareLink';
import { MembershipTier } from '../types/jitdermtae';

const FAVORITE_CHANTS_STORAGE_KEY = 'jitdermtae_favorite_chants_v1';

const QUICK_NEED_FILTERS: Array<{ label: string; query: string }> = [
  { label: 'ภาพรวมประจำปี', query: 'ประจำปี' },
  { label: 'หัวหน้า & เพื่อนร่วมงาน', query: 'หัวหน้า' },
  { label: 'ปัดเป่าศัตรู', query: 'ศัตรู' },
  { label: 'ปลดหนี้ & ลูกหนี้', query: 'หนี้' },
  { label: 'รักรีเทิร์น', query: 'รีเทิร์น' },
  { label: 'คนโสด & เนื้อคู่', query: 'คนโสด' },
  { label: 'สุขภาพหายป่วย', query: 'สุขภาพ' },
  { label: 'เดินทางปลอดภัย', query: 'เดินทาง' },
  { label: 'ผู้ใหญ่รักเมตตา', query: 'ผู้ใหญ่' },
  { label: 'อุทิศบุญพ่อแม่', query: 'พ่อแม่' },
  { label: 'เทวดาประจำตัว', query: 'เทวดาประจำตัว' },
  { label: 'ขออนุญาตเจ้าที่', query: 'ขออนุญาตเจ้าที่' },
  { label: 'ขอขมากรรม', query: 'ขอขมากรรม' },
];

function loadFavoriteChants(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITE_CHANTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export interface AuspiciousChantsSectionProps {
  membershipTierId: MembershipTier['id'];
  isUnlocked: boolean;
  requiresGuestRegistration: boolean;
  freeTrialDaysUsed: number;
  isFreeTrialExpired: boolean;
  onPromptRegister: (reason?: string) => void;
  onNavigateSection: (sectionId: string) => void;
  onNotify?: (msg: string) => void;
}

export const AuspiciousChantsSection: React.FC<AuspiciousChantsSectionProps> = ({
  membershipTierId,
  isUnlocked,
  requiresGuestRegistration,
  freeTrialDaysUsed,
  isFreeTrialExpired,
  onPromptRegister,
  onNavigateSection,
  onNotify,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'favorites' | ChantCategoryId>(
    'all',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedChantId, setExpandedChantId] = useState<string | null>(
    ALL_AUSPICIOUS_CHANTS[0]?.id ?? null,
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteChants());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [chantCounts, setChantCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITE_CHANTS_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [favoriteIds]);

  const categoryMap = useMemo(() => {
    const map = new Map<ChantCategoryId, ChantCategoryTheme>();
    for (const cat of AUSPICIOUS_CHANT_CATEGORIES) {
      map.set(cat.id, cat);
    }
    return map;
  }, []);

  const isGatedLocked = !isUnlocked && (requiresGuestRegistration || isFreeTrialExpired);
  const clampedTrialDay = Math.min(7, Math.max(1, freeTrialDaysUsed));
  const remainingTrialDays = Math.max(0, 7 - clampedTrialDay);

  const categoryCount = AUSPICIOUS_CHANT_CATEGORIES.length;

  const accessSummaryText = isUnlocked
    ? membershipTierId === 'vip-yearly'
      ? `สิทธิ์ VIP รายปี · ปลดล็อกคลังบทสวดมนต์เสริมดวงครบทั้ง ${categoryCount} หมวด ใช้งานได้ทุกวันตลอดปี`
      : membershipTierId === 'vip-monthly'
        ? `สิทธิ์ VIP รายเดือน · ปลดล็อกคลังบทสวดมนต์เสริมดวงครบทั้ง ${categoryCount} หมวด ใช้งานได้ทุกวันไม่จำกัด`
        : `สิทธิ์สมาชิกพื้นฐาน 99 บ./เดือน ขึ้นไป · ปลดล็อกคลังบทสวดมนต์เสริมดวงครบทั้ง ${categoryCount} หมวด ใช้งานได้ทุกวัน`
    : requiresGuestRegistration
      ? 'สมาชิกฟรีล็อกอินด้วยเบอร์โทรศัพท์ ใช้งานได้ฟรี 7 วัน · จากนั้นอัปเกรดตั้งแต่สมาชิกพื้นฐาน 99 บ./เดือน เพื่อใช้ได้ทุกวัน'
      : isFreeTrialExpired
        ? 'ครบกำหนดสิทธิ์สมาชิกฟรี 7 วันแล้ว · อัปเกรดตั้งแต่สมาชิกพื้นฐาน 99 บ./เดือน เพื่อปลดล็อกใช้งานต่อทุกวัน'
        : `สิทธิ์สมาชิกฟรี วันที่ ${clampedTrialDay} / 7 (เหลืออีก ${remainingTrialDays} วัน) · ครบ 7 วันระบบจะแจ้งเตือนให้อัปเกรดเพื่อใช้งานต่อเนื่อง`;

  const filteredChants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_AUSPICIOUS_CHANTS.filter((item) => {
      if (selectedCategory === 'favorites' && !favoriteIds.includes(item.id)) {
        return false;
      }
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        item.categoryId !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      const cat = categoryMap.get(item.categoryId);
      const haystack = [
        item.title,
        item.shortSubtitle,
        item.origin,
        item.meaningSummary,
        ...item.benefits,
        ...item.keywords,
        cat?.title ?? '',
        cat?.shortLabel ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedCategory, searchQuery, favoriteIds, categoryMap]);

  const activeCategoryTheme =
    selectedCategory !== 'all' && selectedCategory !== 'favorites'
      ? categoryMap.get(selectedCategory) ?? null
      : null;

  const toggleFavorite = (chant: ChantItem) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(chant.id);
      const next = exists ? prev.filter((id) => id !== chant.id) : [chant.id, ...prev];
      onNotify?.(
        exists
          ? `นำ “${chant.title}” ออกจากรายการบทสวดโปรดแล้วค่ะ`
          : `บันทึก “${chant.title}” ไว้ในบทสวดโปรดเรียบร้อยแล้วค่ะ`,
      );
      return next;
    });
  };

  const handleCopyChant = async (chant: ChantItem) => {
    const namoBlock = chant.requiresNamo
      ? `${NAMO_TASSA_LINES[0]} (3 จบ)\n\n`
      : '';
    const fullText = `${chant.title}\nที่มา: ${chant.origin}\n\n${namoBlock}${chant.chantLines.join('\n')}\n\nวิธีสวด: ${chant.recommendedCountLabel}\nคลังความรู้บทสวดมนต์เสริมดวง · จิตเดิมแท้ (JITDERMTAE)`;
    const ok = await copyTextReliably(fullText);
    if (ok) {
      setCopiedId(chant.id);
      onNotify?.(`คัดลอกบทสวด “${chant.title}” เรียบร้อยแล้วค่ะ`);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === chant.id ? null : curr));
      }, 2400);
    }
  };

  const handleIncrementChantCount = (chant: ChantItem) => {
    setChantCounts((prev) => {
      const nextVal = (prev[chant.id] ?? 0) + 1;
      if (nextVal === chant.defaultTargetCount) {
        onNotify?.(`สวดครบ ${chant.defaultTargetCount} จบสำหรับ “${chant.title}” แล้วค่ะ สาธุอนุโมทนาบุญค่ะ`);
      }
      return { ...prev, [chant.id]: nextVal };
    });
  };

  const handleResetChantCount = (chantId: string) => {
    setChantCounts((prev) => ({ ...prev, [chantId]: 0 }));
  };

  const chantTextSizeClass =
    fontSize === 'lg'
      ? 'text-lg sm:text-xl leading-loose'
      : fontSize === 'sm'
        ? 'text-sm sm:text-base leading-relaxed'
        : 'text-base sm:text-lg leading-loose';

  const renderCategoryPreviewGrid = () => (
    <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {AUSPICIOUS_CHANT_CATEGORIES.map((cat) => {
        const count = ALL_AUSPICIOUS_CHANTS.filter((c) => c.categoryId === cat.id).length;
        return (
          <div
            key={cat.id}
            className={`rounded-2xl border ${cat.cardBorder} ${cat.surfaceBg} p-4 text-left`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.softTintBg} text-xl`}
                aria-hidden="true"
              >
                {cat.emoji}
              </span>
              <div className="min-w-0">
                <p className={`text-xs font-bold ${cat.accentText}`}>
                  {cat.orderLabel} · {count} บทสวดเด่น
                </p>
                <p className="mt-0.5 font-display text-sm font-extrabold leading-snug text-[#1F1947]">
                  {cat.shortLabel}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#514678]">{cat.tagline}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderAccessGate = () => {
    if (requiresGuestRegistration) {
      return (
        <div className="mt-6 rounded-3xl border-2 border-[#D7C8F5] bg-white p-6 shadow-sm sm:p-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2ECFF] text-[#5B21B6]">
              <LogIn className="h-7 w-7" />
            </span>
            <p className="mt-4 text-xs font-extrabold text-[#6D28D9]">
              สิทธิ์สมาชิกฟรี 7 วัน · เปิดอ่านครบทั้ง {categoryCount} หมวด ({ALL_AUSPICIOUS_CHANTS.length} บทสวดเด่น)
            </p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-[#1F1947] sm:text-2xl text-balance">
              เข้าสู่ระบบด้วยเบอร์โทรศัพท์ เพื่อเปิดคลังความรู้บทสวดมนต์เสริมดวงฟรี 7 วัน
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#514678]">
              ลงทะเบียนสมาชิกฟรีง่ายๆ ด้วยเบอร์โทรศัพท์ ใช้งานคลังบทสวดมนต์เสริมดวงครบทั้ง {categoryCount} หมวด
              (ภาพรวม การงาน การเงิน ปลดหนี้ ปัดเป่าศัตรู ความรักคนมีคู่–คนโสด สุขภาพ เดินทาง สติปัญญา อุทิศบุญ แผ่เมตตา ขอขมากรรม และขออนุญาตเจ้าที่เจ้าทาง)
              พร้อมบอกที่มา วิธีสวด และตัวนับจบสวดมนต์ได้ฟรีนาน 7 วัน และรับแต้มต้อนรับ 300 แต้มทันทีค่ะ
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() =>
                  onPromptRegister(
                    `เข้าสู่ระบบฟรีด้วยเบอร์โทรศัพท์ เพื่อเปิดสิทธิ์สมาชิกฟรี 7 วัน สำหรับคลังความรู้บทสวดมนต์เสริมดวงทั้ง ${categoryCount} หมวดค่ะ`,
                  )
                }
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B21B6] to-[#3730A3] px-6 text-sm font-extrabold text-white shadow-xs transition-opacity hover:opacity-95 whitespace-nowrap"
              >
                <LogIn className="h-4 w-4" />
                <span>เข้าสู่ระบบฟรีด้วยเบอร์โทร (ใช้ฟรี 7 วัน)</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('membership')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-[#D4C3F5] bg-[#FAF7FF] px-5 text-sm font-bold text-[#4C1D95] transition-colors hover:bg-[#F1E8FF] whitespace-nowrap"
              >
                <Crown className="h-4 w-4" />
                <span>ดูสิทธิ์สมาชิกทุกแพ็กเกจ</span>
              </button>
            </div>
          </div>
          {renderCategoryPreviewGrid()}
        </div>
      );
    }

    return (
      <div className="mt-6 rounded-3xl border-2 border-[#E6C56A] bg-gradient-to-b from-[#FFFDF4] to-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#B45309]">
            <Lock className="h-7 w-7" />
          </span>
          <p className="mt-4 text-xs font-extrabold text-[#B45309]">
            แจ้งเตือนครบกำหนดสิทธิ์สมาชิกฟรี 7 วันแล้วค่ะ
          </p>
          <h3 className="mt-1 font-display text-xl font-extrabold text-[#1F1947] sm:text-2xl text-balance">
            อัปเกรดสมาชิกเพื่อเปิดใช้คลังบทสวดมนต์เสริมดวงครบทั้ง {categoryCount} หมวดได้ทุกวันไม่จำกัด
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5C4924]">
            สิทธิ์ทดลองใช้งานฟรี 7 วันของคุณครบกำหนดแล้วค่ะ อัปเกรดตั้งแต่{' '}
            <strong className="text-[#78350F]">
              สมาชิกพื้นฐาน ฿99/เดือน (โปร 3 เดือนแรก จากปกติ ฿299/เดือน)
            </strong>{' '}
            หรือ <strong className="text-[#4C1D95]">VIP รายเดือน ฿999</strong> /{' '}
            <strong className="text-[#92400E]">VIP รายปี ฿6,999 (จากปกติ ฿11,988)</strong>{' '}
            เพื่อปลดล็อกคลังบทสวดมนต์ทั้ง {ALL_AUSPICIOUS_CHANTS.length} บท พร้อมพลังมงคลวันนี้ ปฏิทิน 100 ปี และคู่มือ 2027 ครบทุกบทค่ะ
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigateSection('membership')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#92400E] px-6 text-sm font-extrabold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
            >
              <Crown className="h-4 w-4" />
              <span>อัปเกรดสมาชิกเริ่มต้น 99 บ./เดือน</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('points-rules')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-[#E6C56A] bg-white px-5 text-sm font-bold text-[#78350F] transition-colors hover:bg-[#FEF8E2] whitespace-nowrap"
            >
              <span>เปรียบเทียบสิทธิ์สมาชิกทั้ง 4 ระดับ</span>
            </button>
          </div>
        </div>
        {renderCategoryPreviewGrid()}
      </div>
    );
  };

  return (
    <section
      id="chant-library"
      className="theme-knowledge scroll-mt-28 border-b-2 border-[#D4C3F5] bg-gradient-to-b from-[#FAF8FF] via-[#FDFBFF] to-[#F5F9FC] py-10 sm:py-14"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Hero Header */}
        <div
          className={`overflow-hidden rounded-3xl border border-white/25 bg-gradient-to-r ${
            activeCategoryTheme
              ? activeCategoryTheme.headerGradient
              : 'from-[#3B1578] via-[#5B21B6] to-[#0F766E]'
          } p-6 text-white shadow-md transition-colors duration-200 sm:p-8`}
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#FFE89E]">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>คลังความรู้จิตเดิมแท้</span>
                <span aria-hidden="true">·</span>
                <span>{categoryCount} หมวดเสริมดวง อุทิศบุญ &amp; ขอขมากรรม</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{ALL_AUSPICIOUS_CHANTS.length} บทสวดเด่นยอดนิยม</span>
              </div>

              <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl text-balance">
                {activeCategoryTheme
                  ? `${activeCategoryTheme.emoji} ${activeCategoryTheme.title}`
                  : `🪷 คลังความรู้บทสวดมนต์เสริมดวง ${categoryCount} หมวดครบทุกเรื่องในชีวิต`}
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-white/90 sm:text-base">
                {activeCategoryTheme
                  ? activeCategoryTheme.tagline
                  : 'รวมบทสวดมนต์ยอดนิยมที่คัดสรรมาอย่างชัดเจน แยกหมวดสีสันอ่านสบายตา บอกครบทุกบทว่า “เสริมเรื่องอะไร · ของใคร/ที่มา · บทสวดเต็ม · วิธีสวดและเคล็ดลับทำอย่างไร” พร้อมตัวนับจบสวดมนต์ในตัว'}
              </p>

              <p className="mt-3 text-xs font-semibold text-[#FEF08A]">{accessSummaryText}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isUnlocked && !requiresGuestRegistration && !isFreeTrialExpired && (
                <button
                  type="button"
                  onClick={() => onNavigateSection('membership')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#FFE89E] px-4 text-xs font-extrabold text-[#2B1557] shadow-xs transition-colors hover:bg-[#FDE084] whitespace-nowrap"
                >
                  <Crown className="h-4 w-4" />
                  <span>อัปเกรดใช้ได้ทุกวันไม่จำกัด</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigateSection('daily-auspicious')}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-4 text-xs font-bold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-[#FFE89E]" />
                <span>ไปดูพลังมงคลวันนี้</span>
              </button>
            </div>
          </div>
        </div>

        {/* Access Gate when Guest or Free 7-day Trial Expired */}
        {isGatedLocked ? (
          renderAccessGate()
        ) : (
          <>
            {/* Free Trial Reminder Banner on Days 1–7 */}
            {!isUnlocked && !requiresGuestRegistration && !isFreeTrialExpired && (
              <div
                className={`mt-5 flex flex-col gap-3 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                  clampedTrialDay >= 6
                    ? 'border-[#E6B84C] bg-[#FFF8E1] text-[#78350F]'
                    : 'border-[#D5C6F5] bg-[#F6F1FF] text-[#3B1578]'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-extrabold tabular-nums">
                    {clampedTrialDay >= 6
                      ? `ใกล้ครบสิทธิ์สมาชิกฟรี 7 วันแล้วค่ะ (วันที่ ${clampedTrialDay} / 7 · เหลืออีก ${remainingTrialDays} วัน)`
                      : `กำลังใช้งานสิทธิ์สมาชิกฟรี 7 วัน (วันที่ ${clampedTrialDay} / 7 · เปิดอ่านได้ครบทุกหมวด)`}
                  </p>
                  <p className="text-xs leading-relaxed opacity-90">
                    เมื่อครบ 7 วัน ระบบจะแจ้งเตือนให้อัปเกรดตั้งแต่สมาชิกพื้นฐาน ฿99/เดือน เพื่อปลดล็อกใช้งานคลังบทสวดมนต์เสริมดวงได้ทุกวันตลอดไปค่ะ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('membership')}
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#5B21B6] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#4C1D95] whitespace-nowrap"
                >
                  <Crown className="h-3.5 w-3.5 text-[#FFE89E]" />
                  <span>ดูแพ็กเกจอัปเกรด</span>
                </button>
              </div>
            )}

            {/* Search, Quick Life-Need Filters & Font Size Controls */}
            <div className="mt-6 rounded-3xl border border-[#DDD4F5] bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D5CA8]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาบทสวด เรื่องที่อยากเสริม หรือชื่อครูบาอาจารย์ เช่น เงินล้าน, ลูกหนี้, รีเทิร์น, หลวงปู่ทวด..."
                    className="h-11 w-full rounded-xl border border-[#D4C8F2] bg-[#FAF8FF] pl-10 pr-10 text-sm text-[#1F1947] placeholder:text-[#7E71A8] focus:border-[#6D28D9] focus:bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="ล้างคำค้นหา"
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#6D5CA8] hover:bg-[#EFE8FF]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Font Size Switcher */}
                <div className="flex items-center gap-1.5 self-start rounded-xl border border-[#DDD4F5] bg-[#FAF8FF] p-1 md:self-auto">
                  <span className="flex items-center gap-1 px-2 text-xs font-bold text-[#5A4B8C] whitespace-nowrap">
                    <Type className="h-3.5 w-3.5" />
                    ขนาดตัวอักษร:
                  </span>
                  {(
                    [
                      { id: 'sm', label: 'ปกติ' },
                      { id: 'md', label: 'ใหญ่' },
                      { id: 'lg', label: 'ใหญ่มาก' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFontSize(opt.id)}
                      className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                        fontSize === opt.id
                          ? 'bg-[#5B21B6] text-white shadow-2xs'
                          : 'text-[#4B3F78] hover:bg-[#EFE8FF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Need Shortcuts */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-bold text-[#5E518A]">ค้นหาด่วน:</span>
                {QUICK_NEED_FILTERS.map((qf) => {
                  const isActive = searchQuery.trim() === qf.query;
                  return (
                    <button
                      key={qf.label}
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSearchQuery(isActive ? '' : qf.query);
                      }}
                      className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-[#5B21B6] bg-[#5B21B6] text-white'
                          : 'border-[#E2D9F7] bg-[#FAF8FF] text-[#433478] hover:border-[#B9A4EB] hover:bg-[#F2ECFF]'
                      }`}
                    >
                      {qf.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 9 Color-Coded Category Filter Buttons */}
            <div className="mt-5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-extrabold transition-all whitespace-nowrap ${
                    selectedCategory === 'all'
                      ? 'border-[#4C1D95] bg-gradient-to-r from-[#4C1D95] to-[#6D28D9] text-white shadow-sm'
                      : 'border-[#D9CEFA] bg-white text-[#2E235C] hover:bg-[#F5F0FF]'
                  }`}
                >
                  <span>✨ ทุกหมวด ({ALL_AUSPICIOUS_CHANTS.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedCategory('favorites')}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-extrabold transition-all whitespace-nowrap ${
                    selectedCategory === 'favorites'
                      ? 'border-[#B45309] bg-gradient-to-r from-[#B45309] to-[#D97706] text-white shadow-sm'
                      : 'border-[#E8CE86] bg-[#FFFDF4] text-[#78350F] hover:bg-[#FEF5D4]'
                  }`}
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  <span className="tabular-nums">บทสวดโปรด ({favoriteIds.length})</span>
                </button>

                {AUSPICIOUS_CHANT_CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  const count = ALL_AUSPICIOUS_CHANTS.filter((c) => c.categoryId === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setSearchQuery('');
                      }}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-extrabold transition-all whitespace-nowrap ${
                        isActive
                          ? cat.activeTabClass
                          : `${cat.cardBorder} ${cat.surfaceBg} ${cat.accentText} hover:brightness-97`
                      }`}
                    >
                      <span aria-hidden="true">{cat.emoji}</span>
                      <span>
                        {cat.orderLabel}: {cat.shortLabel}
                      </span>
                      <span className="opacity-80 tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Result Counter */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#574A82]">
              <p className="tabular-nums">
                แสดง {filteredChants.length} บทสวดมนต์
                {activeCategoryTheme ? ` ใน${activeCategoryTheme.orderLabel} (${activeCategoryTheme.shortLabel})` : ''}
                {searchQuery.trim() ? ` · คำค้น “${searchQuery.trim()}”` : ''}
              </p>
              <p>แตะที่การ์ดบทสวดเพื่อเปิดอ่านบทสวดเต็ม วิธีสวด และตัวนับจบค่ะ</p>
            </div>

            {/* Chant List */}
            {filteredChants.length === 0 ? (
              <div className="mt-4 rounded-3xl border border-[#DDD4F5] bg-white p-10 text-center">
                <p className="font-display text-lg font-extrabold text-[#2B1557]">
                  {selectedCategory === 'favorites'
                    ? 'ยังไม่มีบทสวดที่บันทึกไว้ในรายการโปรดค่ะ'
                    : 'ไม่พบบทสวดที่ตรงกับคำค้นหานี้ค่ะ'}
                </p>
                <p className="mt-1.5 text-sm text-[#594D82]">
                  {selectedCategory === 'favorites'
                    ? 'กดปุ่ม “บันทึกบทโปรด” ที่บทสวดที่คุณสวดเป็นประจำ เพื่อกลับมาเปิดอ่านได้ทันทีค่ะ'
                    : `ลองล้างคำค้นหาหรือเลือกดูจาก ${categoryCount} หมวดเสริมดวงด้านบนได้เลยค่ะ`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#5B21B6] px-5 text-xs font-extrabold text-white hover:bg-[#4C1D95]"
                >
                  ดูบทสวดทั้งหมด {ALL_AUSPICIOUS_CHANTS.length} บท
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                {filteredChants.map((chant) => {
                  const cat = categoryMap.get(chant.categoryId) ?? AUSPICIOUS_CHANT_CATEGORIES[0];
                  const isExpanded = expandedChantId === chant.id;
                  const isFav = favoriteIds.includes(chant.id);
                  const currentCount = chantCounts[chant.id] ?? 0;
                  const targetCount = chant.defaultTargetCount;
                  const progressPct = Math.min(100, Math.round((currentCount / targetCount) * 100));

                  return (
                    <article
                      key={chant.id}
                      className={`overflow-hidden rounded-3xl border-2 ${cat.cardBorder} bg-white shadow-xs transition-shadow hover:shadow-md`}
                    >
                      {/* Card Header (Always Visible, Click to Expand/Collapse) */}
                      <div className={`${cat.surfaceBg} p-5 sm:p-6`}>
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            {/* Clean unboxed inline metadata with typographic separators */}
                            <div
                              className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold ${cat.accentText}`}
                            >
                              <span aria-hidden="true">{cat.emoji}</span>
                              <span>
                                {cat.orderLabel}: {cat.shortLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#4E4474]">
                                ของใคร / ที่มา: {chant.origin}
                              </span>
                            </div>

                            <h3 className="mt-1.5 font-display text-lg font-extrabold leading-snug text-[#1F1947] sm:text-xl">
                              {chant.title}
                            </h3>
                            <p className="mt-1 text-sm leading-relaxed text-[#4B416F]">
                              {chant.shortSubtitle}
                            </p>

                            {/* Quick Highlights: What it boosts */}
                            <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#2C244D] sm:text-sm">
                              {chant.benefits.map((benefit, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className={`mt-0.5 font-extrabold ${cat.accentText}`}>•</span>
                                  <span>{benefit}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Card Action Controls */}
                          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedChantId((curr) => (curr === chant.id ? null : chant.id))
                              }
                              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl ${cat.buttonBg} ${cat.buttonHoverBg} px-4 text-xs font-extrabold text-white shadow-2xs transition-colors whitespace-nowrap`}
                            >
                              <span>{isExpanded ? 'ซ่อนบทสวดเต็ม' : 'เปิดบทสวด & วิธีสวด'}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleFavorite(chant)}
                              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
                                isFav
                                  ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                                  : 'border-[#DDD4F5] bg-white text-[#4A3F73] hover:bg-[#FAF8FF]'
                              }`}
                            >
                              {isFav ? (
                                <BookmarkCheck className="h-4 w-4" />
                              ) : (
                                <Bookmark className="h-4 w-4" />
                              )}
                              <span>{isFav ? 'บันทึกแล้ว' : 'บันทึกบทโปรด'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Compact Timing Summary Strip */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-black/6 pt-3 text-xs text-[#4C4170]">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <Clock className={`h-3.5 w-3.5 ${cat.accentText}`} />
                            <span>ช่วงเวลาแนะนำ: {chant.bestTime}</span>
                          </span>
                          <span aria-hidden="true" className="hidden sm:inline">
                            ·
                          </span>
                          <span className="font-semibold">
                            จำนวนจบ: {chant.recommendedCountLabel}
                          </span>
                        </div>
                      </div>

                      {/* Expanded Full Chant Reader & Practice Guide */}
                      {isExpanded && (
                        <div className="border-t border-[#EAE4F8] bg-white p-5 sm:p-7">
                          <div className="grid gap-6 lg:grid-cols-12">
                            {/* Left Column: Full Chant Text + Interactive Counter */}
                            <div className="lg:col-span-7 space-y-4">
                              <div
                                className={`rounded-2xl border ${cat.chantBoxBorder} ${cat.chantBoxBg} p-5 sm:p-6`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 pb-3">
                                  <p className={`font-display text-sm font-extrabold ${cat.accentText}`}>
                                    บทสวดมนต์เต็ม (อ่านออกเสียงหรือสวดในใจ)
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyChant(chant)}
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 text-xs font-bold text-[#2B1E58] transition-colors hover:bg-[#FAF8FF] whitespace-nowrap"
                                  >
                                    {copiedId === chant.id ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-[#047857]" />
                                        <span className="text-[#047857]">คัดลอกบทสวดแล้ว</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5" />
                                        <span>คัดลอกบทสวด</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {chant.requiresNamo && (
                                  <div className="mt-4 rounded-xl bg-white/80 px-4 py-3 text-center border border-black/6">
                                    <p className="text-xs font-bold text-[#6E5D9A]">
                                      {NAMO_TASSA_LINES[1]}
                                    </p>
                                    <p className="mt-1 font-display text-base font-extrabold text-[#2B1557] sm:text-lg">
                                      {NAMO_TASSA_LINES[0]}
                                    </p>
                                  </div>
                                )}

                                <div
                                  className={`mt-4 space-y-1.5 font-display font-bold text-[#1F1947] ${chantTextSizeClass}`}
                                >
                                  {chant.chantLines.map((line, i) =>
                                    line === '' ? (
                                      <div key={i} className="h-2" />
                                    ) : line.startsWith('(') ? (
                                      <p
                                        key={i}
                                        className={`pt-1 text-xs font-extrabold sm:text-sm ${cat.accentText}`}
                                      >
                                        {line}
                                      </p>
                                    ) : (
                                      <p key={i}>{line}</p>
                                    ),
                                  )}
                                </div>

                                {/* Meaning Summary */}
                                <div className="mt-5 border-t border-black/8 pt-4">
                                  <p className={`text-xs font-extrabold ${cat.accentText}`}>
                                    ความหมายและพุทธคุณของบทนี้
                                  </p>
                                  <p className="mt-1 text-sm leading-relaxed text-[#3D3362]">
                                    {chant.meaningSummary}
                                  </p>
                                </div>
                              </div>

                              {/* Interactive Chant Repetition Counter */}
                              <div className="rounded-2xl border border-[#E5DDF7] bg-[#FAF9FF] p-4 sm:p-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <p className="text-xs font-bold text-[#5E4F94]">
                                      ตัวช่วยนับจบสวดมนต์ (กดแตะทุกครั้งที่สวดจบ 1 รอบ)
                                    </p>
                                    <p className="mt-0.5 font-display text-lg font-extrabold text-[#1F1947] tabular-nums">
                                      สวดไปแล้ว {currentCount} / เป้าหมายแนะนำ {targetCount} จบ
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleIncrementChantCount(chant)}
                                      className={`inline-flex min-h-[44px] items-center justify-center rounded-xl ${cat.buttonBg} ${cat.buttonHoverBg} px-5 text-sm font-extrabold text-white shadow-xs transition-transform active:scale-95 whitespace-nowrap`}
                                    >
                                      + นับเพิ่ม 1 จบ
                                    </button>
                                    {currentCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => handleResetChantCount(chant.id)}
                                        aria-label="เริ่มนับใหม่"
                                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#D8CEF2] bg-white px-3 text-xs font-bold text-[#544782] hover:bg-[#F2ECFF] whitespace-nowrap"
                                      >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        <span>เริ่มใหม่</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E8E1FA]">
                                  <div
                                    className={`h-full rounded-full ${cat.buttonBg} transition-all duration-200`}
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Right Column: How To Practice + Origin + Merit Tip */}
                            <div className="lg:col-span-5 space-y-4">
                              <div className="rounded-2xl border border-[#E5DDF7] bg-[#FCFBFF] p-5">
                                <p className={`font-display text-sm font-extrabold ${cat.accentText}`}>
                                  ทำอย่างไร · ขั้นตอนการสวดให้เห็นผลดี
                                </p>
                                <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#2D2550]">
                                  {chant.howToSteps.map((step, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5">
                                      <span
                                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${cat.softTintBg} text-xs font-extrabold ${cat.accentText} tabular-nums`}
                                      >
                                        {idx + 1}
                                      </span>
                                      <span>{step}</span>
                                    </li>
                                  ))}
                                </ol>
                              </div>

                              <div
                                className={`rounded-2xl border ${cat.cardBorder} ${cat.surfaceBg} p-5`}
                              >
                                <p className={`text-xs font-extrabold ${cat.accentText}`}>
                                  ที่มา / ของใคร
                                </p>
                                <p className="mt-1 text-sm font-bold text-[#1F1947]">
                                  {chant.origin}
                                </p>

                                <div className="mt-4 border-t border-black/8 pt-3.5">
                                  <p className={`text-xs font-extrabold ${cat.accentText}`}>
                                    เคล็ดลับเสริมพลังบุญ
                                  </p>
                                  <p className="mt-1 text-sm leading-relaxed text-[#3E3463]">
                                    {chant.meritTip}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
