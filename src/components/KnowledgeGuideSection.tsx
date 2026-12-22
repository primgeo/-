import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Lock,
  MessageCircle,
  RefreshCw,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import {
  GUIDE_CHAPTERS_2027,
  GUIDE_FAQS_2027,
  PLATFORM_COMPARISON_2027,
} from '../data/platformIncomeGuide2027';
import { ChapterVisualDiagram, IncomeVisualBreakdown } from './GuideVisualDiagram';
import { SacredChantsLibrary } from './SacredChantsLibrary';
import {
  buildFacebookShareHref,
  buildLineShareHref,
  buildReferralShareUrl,
  copyTextReliably,
} from '../services/shareLink';
import { MembershipTier } from '../types/jitdermtae';

interface KnowledgeGuideSectionProps {
  logoUrl?: string;
  referralCode?: string | null;
  membershipTierId?: MembershipTier['id'];
  isAdminUnlocked?: boolean;
  memberEmail?: string | null;
  onUpgradeClick?: () => void;
  onOpenAuth?: (reason?: string) => void;
  onRefreshMembershipStatus?: () => Promise<void> | void;
  onShareSuccess?: (msg: string) => void;
}

const CHECKLIST_STORAGE_KEY = 'jitdermtae_income_guide_2027_checks_v1';
const FREE_CHAPTER_LIMIT_INDEX = 1; // Free users read index 0 (บทนำ) + index 1 (บทที่ 1 TikTok)

function loadSavedChecks(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export const KnowledgeGuideSection: React.FC<KnowledgeGuideSectionProps> = ({
  logoUrl,
  referralCode,
  membershipTierId = 'free',
  isAdminUnlocked = false,
  memberEmail = null,
  onUpgradeClick,
  onOpenAuth,
  onRefreshMembershipStatus,
  onShareSuccess,
}) => {
  const [viewMode, setViewMode] = useState<'chants' | 'overview' | 'reader'>('chants');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => loadSavedChecks());
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  // Basic (99 THB/month launch promo), ALL VIP tiers, and Teacher Admin Session unlock all 14 chants + all 11 chapters automatically
  const hasFullAccess = membershipTierId !== 'free' || Boolean(isAdminUnlocked);
  const isRegisteredMember = Boolean(memberEmail) || hasFullAccess;
  // Guests read index 0 (บทนำ) immediately; index 1 (บทที่ 1 TikTok) unlocks free immediately upon 10-sec free registration; index 2-10 require ฿99/mo+
  const isChapterUnlocked = (idx: number) =>
    hasFullAccess || idx === 0 || (idx <= FREE_CHAPTER_LIMIT_INDEX && isRegisteredMember);
  const needsFreeRegistrationForChapter = (idx: number) =>
    !hasFullAccess && idx > 0 && idx <= FREE_CHAPTER_LIMIT_INDEX && !isRegisteredMember;

  const handleCheckStatusClick = async () => {
    if (!onRefreshMembershipStatus) return;
    setCheckingStatus(true);
    try {
      await onRefreshMembershipStatus();
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage errors
    }
  }, [checkedMap]);

  const activeChapter = GUIDE_CHAPTERS_2027[chapterIndex] ?? GUIDE_CHAPTERS_2027[0];
  const activeUnlocked = isChapterUnlocked(chapterIndex);
  const activeNeedsFreeRegistration = needsFreeRegistrationForChapter(chapterIndex);
  const shareUrl = `${buildReferralShareUrl(referralCode)}#knowledge-guide`;

  const buildShareText = (mode: 'guide' | 'chapter') => {
    if (mode === 'chapter') {
      return `📚 คลังความรู้อ่านฟรีจาก จิตเดิมแท้ · อาจารย์วนีย์ณัท\n\n✨ ${activeChapter.badge}: ${activeChapter.title}\n(${activeChapter.subtitle})\n\n${activeChapter.introParagraphs[0]}\n\n✅ ดูตารางเปรียบเทียบ 9 รูปแบบหาเงิน ปี 2027 และอ่านตัวอย่างฟรีได้ที่:\n🔗 ${shareUrl}\n💬 LINE: @jitdermtae\n\n#จิตเดิมแท้ #อาจารย์วนีย์ณัท #หาเงินออนไลน์2027 #คลังความรู้ฟรี`;
    }
    return `📚 แนะนำคู่มือ “วิธีการหาเงินกับแพลตฟอร์มสมัยใหม่ ฉบับ 2027” โดย อาจารย์วนีย์ณัท จิตเดิมแท้ ✨\n\n✅ อ่านฟรี! ตารางเปรียบเทียบ 9 แพลตฟอร์ม (ทุน / เวลา / ความเร็ว / เหมาะกับใคร) + บทนำ + บทที่ 1 TikTok\n✅ สมาชิก ฿99/เดือน ปลดล็อกครบทั้ง 11 บท + เช็กลิสต์ลงมือทำ + แผนเริ่มต้น 30 วัน\n\n🔗 เข้าไปอ่านฟรีได้ที่: ${shareUrl}\n💬 LINE: @jitdermtae\n\n#จิตเดิมแท้ #อาจารย์วนีย์ณัท #หาเงินออนไลน์2027 #คลังความรู้ฟรี`;
  };

  const handleCopyShare = async (mode: 'guide' | 'chapter') => {
    const ok = await copyTextReliably(buildShareText(mode));
    if (ok) {
      const key = mode === 'chapter' ? activeChapter.id : 'guide';
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2800);
      onShareSuccess?.(
        mode === 'chapter'
          ? `คัดลอกลิงก์แชร์ ${activeChapter.badge} เรียบร้อยแล้วค่ะ นำไปวางใน LINE หรือ Facebook ได้เลย`
          : 'คัดลอกข้อความแชร์คู่มือ 9 รูปแบบหาเงิน ปี 2027 เรียบร้อยแล้วค่ะ',
      );
    }
  };

  const openChapterByIndex = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(GUIDE_CHAPTERS_2027.length - 1, idx));
    setChapterIndex(safeIdx);
    setViewMode('reader');
    const el = document.getElementById('knowledge-guide');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openChapterById = (chapterId: string) => {
    const idx = GUIDE_CHAPTERS_2027.findIndex((c) => c.id === chapterId);
    openChapterByIndex(idx >= 0 ? idx : 0);
  };

  const toggleChecklistItem = (chapterId: string, itemIdx: number) => {
    const key = `${chapterId}:${itemIdx}`;
    setCheckedMap((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const chapterCompletedCount = activeChapter.checklist.filter(
    (_, idx) => checkedMap[`${activeChapter.id}:${idx}`],
  ).length;

  const lineGuideHref = buildLineShareHref(
    buildShareText(viewMode === 'reader' ? 'chapter' : 'guide'),
  );
  const fbGuideHref = buildFacebookShareHref(
    shareUrl,
    `วิธีการหาเงินกับแพลตฟอร์มสมัยใหม่ ฉบับ 2027 · อ่านฟรีตาราง 9 รูปแบบ + บทนำ + บทที่ 1 TikTok โดย อาจารย์วนีย์ณัท จิตเดิมแท้`,
  );

  return (
    <section
      id="knowledge-guide"
      className="theme-knowledge scroll-mt-28 border-b-2 border-[#80CFCF] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Hero Banner Card */}
        <div className="prism-dark-surface overflow-hidden rounded-3xl border border-[#5B45A8]/60 p-6 text-white shadow-lg sm:p-8 lg:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#F5C542] bg-white shadow-sm">
                  <img
                    src={logoUrl || BRAND_ASSETS.logoEmblem}
                    alt="จิตเดิมแท้"
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover object-center ${
                      logoUrl ? '' : 'scale-[1.92]'
                    }`}
                  />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wide text-[#FCE8A6]">
                    คลังความรู้สมาชิกจิตเดิมแท้ · อ่านบนมือถือได้ทันที
                  </p>
                  <p className="text-xs text-white/80">
                    ผู้เขียน: อาจารย์วนีย์ณัท จิตเดิมแท้
                  </p>
                </div>
              </div>

              <h2 className="mt-4 font-display text-2xl font-bold leading-tight text-white sm:text-4xl">
                คลังความรู้จิตเดิมแท้:{' '}
                <span className="text-[#F5C542]">บทสวดมนต์เสริมดวง 7 ด้าน &amp; คู่มือ 2027</span>
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                รวมบทสวดมนต์เสริมดวงเด่นครบทั้ง 7 ด้าน (การงาน การเงิน-โชคลาภ ความรัก สุขภาพ ปกป้องคุ้มครอง การเดินทาง และบทสวดประจำวัน) พร้อมคำอธิบายว่าเสริมด้านไหนและปุ่มเปิด–ปิดเสียงสวดมนต์ ควบคู่คู่มือหาเงินแพลตฟอร์มสมัยใหม่ ฉบับ 2027 ครบ 11 บท
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewMode('chants')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C542] px-5 text-sm font-bold text-[#241442] shadow-sm transition-transform hover:scale-[1.01] hover:bg-[#EAB62B] whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>บทสวดมนต์เสริมดวง (14 บท)</span>
                </button>

                <button
                  type="button"
                  onClick={() => openChapterByIndex(0)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/12 px-4 text-xs font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap sm:text-sm cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{hasFullAccess ? 'คู่มือ 2027 (ครบ 11 บท)' : 'คู่มือ 2027 (อ่านฟรีบทนำ+บทที่ 1)'}</span>
                </button>

                {!hasFullAccess && onUpgradeClick && (
                  <button
                    type="button"
                    onClick={onUpgradeClick}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#FCE8A6] bg-[#B45309]/40 px-4 text-xs font-bold text-[#FCE8A6] transition-colors hover:bg-[#B45309]/60 whitespace-nowrap sm:text-sm cursor-pointer"
                  >
                    <Crown className="h-4 w-4" />
                    <span>โปรเปิดตัว ฿99/เดือน (ปกติ ฿199)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyShare(viewMode === 'reader' ? 'chapter' : 'guide')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#7AE8E0]/50 bg-[#1B6E7D]/55 px-4 text-xs font-bold text-[#E6FFFD] transition-colors hover:bg-[#1B6E7D]/80 whitespace-nowrap sm:text-sm cursor-pointer"
                >
                  {copiedKey ? (
                    <Check className="h-4 w-4 text-[#86EFAC]" />
                  ) : (
                    <Share2 className="h-4 w-4 text-[#7AE8E0]" />
                  )}
                  <span>{copiedKey ? 'คัดลอกลิงก์แชร์แล้ว ✓' : 'แชร์ความรู้ให้เพื่อน'}</span>
                </button>
              </div>
            </div>

            {/* Right Membership Benefit Comparison Card */}
            <div className="rounded-2xl border border-white/18 bg-white/96 p-5 text-[#1F1947] shadow-md lg:col-span-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#5846B4]">
                  สิทธิ์คลังความรู้ &amp; บทสวดมนต์ตามระดับสมาชิก
                </p>
                {isAdminUnlocked && membershipTierId === 'free' ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#7A5000]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>โหมดอาจารย์ · เปิดครบทั้งหมด ✓</span>
                  </span>
                ) : hasFullAccess ? (
                  <span className="rounded-md bg-[#E9F9EF] px-2.5 py-0.5 text-[11px] font-bold text-[#166534]">
                    ปลดล็อกครบทุกบทแล้ว ✓
                  </span>
                ) : (
                  <span className="rounded-md bg-[#F3EEFC] px-2.5 py-0.5 text-[11px] font-bold text-[#4C1D95]">
                    สถานะ: สมาชิกฟรี
                  </span>
                )}
              </div>

              <div className="mt-3.5 space-y-3 text-xs sm:text-sm">
                <div className="rounded-xl border border-[#D4EBF0] bg-[#F2FAFB] p-3">
                  <p className="font-bold text-[#155E6B]">ระดับสมาชิกฟรี (฿0)</p>
                  <p className="mt-1 leading-relaxed text-[#2C545E]">
                    ทดลองสวด <strong>2 บทพื้นฐานประจำวันพร้อมเสียงสวด</strong> + อ่านฟรี <strong>ตาราง 9 รูปแบบ</strong> + <strong>บทนำ &amp; บทที่ 1 (TikTok)</strong>
                  </p>
                </div>

                <div className="rounded-xl border border-[#F0D990] bg-[#FFFBEB] p-3">
                  <p className="font-bold text-[#7A5000]">
                    สมาชิกพื้นฐาน โปรเปิดตัว ฿99/เดือน{' '}
                    <span className="font-semibold text-[#9C7D46] line-through">฿199</span>{' '}
                    <span className="text-[11px] font-semibold text-[#8A5A00]">
                      (ช่วง 3 เดือนแรก · ครบ 3 เดือนปรับเป็น ฿199)
                    </span>
                  </p>
                  <p className="mt-1 leading-relaxed text-[#5C410C]">
                    <strong>ปลดล็อกบทสวดเสริมดวงครบทั้ง 7 ด้าน 14 บท (พร้อมเสียงนำสวดเปิด–ปิดได้)</strong> + <strong>คู่มือ 2027 ครบทั้ง 11 บท</strong> + แผน 30 วัน + อัปเดตความรู้ใหม่ทุกเดือน (และ VIP ทุกระดับรับสิทธิ์ครบทั้งหมด)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Switcher Bar + Quick Share Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCD6F3] bg-white p-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('chants')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-all whitespace-nowrap sm:text-sm cursor-pointer ${
                viewMode === 'chants'
                  ? 'bg-gradient-to-r from-[#8C3F23] via-[#6D28D9] to-[#3B1D5E] text-white shadow-xs'
                  : 'bg-[#FFF6EB] text-[#7A3415] hover:bg-[#FCEBD6]'
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>บทสวดมนต์เสริมดวง 7 ด้าน (14 บท)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-all whitespace-nowrap sm:text-sm cursor-pointer ${
                viewMode === 'overview'
                  ? 'prism-gradient-btn text-white shadow-xs'
                  : 'bg-[#F5F2FD] text-[#3B2F70] hover:bg-[#EBE5FB]'
              }`}
            >
              <span>คู่มือ 2027 · ตาราง 9 รูปแบบ</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('reader')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-all whitespace-nowrap sm:text-sm cursor-pointer ${
                viewMode === 'reader'
                  ? 'prism-gradient-btn text-white shadow-xs'
                  : 'bg-[#F5F2FD] text-[#3B2F70] hover:bg-[#EBE5FB]'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>อ่านคู่มือทีละบท ({chapterIndex + 1}/11)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={lineGuideHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#06C755] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#05B14B] whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>ส่งต่อทาง LINE</span>
            </a>
            <a
              href={fbGuideHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1877F2] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#1465D1] whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>แชร์ลง Facebook</span>
            </a>
          </div>
        </div>

        {/* VIEW 0: SACRED CHANTS & AUSPICIOUS LUCK-BOOSTING LIBRARY (7 CATEGORIES · 14 CHANTS) */}
        {viewMode === 'chants' && (
          <div className="mt-7">
            <SacredChantsLibrary
              hasFullAccess={hasFullAccess}
              onUpgradeClick={onUpgradeClick}
              onShareSuccess={onShareSuccess}
            />
          </div>
        )}

        {/* VIEW 1: OVERVIEW + 9-PLATFORM COMPARISON TABLE (FREE) + 11-CHAPTER TOC + FAQ */}
        {viewMode === 'overview' && (
          <div className="mt-7 space-y-8">
            {/* 9-Platform Comparison Table (Always Free) */}
            <div className="rounded-2xl border border-[#D8D3F0] bg-white p-5 shadow-2xs sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#248999]">
                    อ่านฟรีสำหรับทุกคน · กดแชร์ให้เพื่อนได้ทันที
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[#1F1947] sm:text-2xl">
                    ตารางเปรียบเทียบ 9 รูปแบบหาเงิน ปี 2027
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openChapterByIndex(0)}
                  className="inline-flex h-9 items-center gap-1 text-xs font-bold text-[#4C1D95] hover:underline whitespace-nowrap"
                >
                  <span>อ่านบทนำฟรี</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2DDF5]">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#31226B] text-white">
                      <th className="px-4 py-3 font-bold">รูปแบบ</th>
                      <th className="px-4 py-3 font-bold">ใช้ทุน</th>
                      <th className="px-4 py-3 font-bold">ใช้เวลา</th>
                      <th className="px-4 py-3 font-bold">ได้เงิน</th>
                      <th className="px-4 py-3 font-bold">เหมาะกับใคร</th>
                      <th className="px-4 py-3 text-right font-bold">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE8F9]">
                    {PLATFORM_COMPARISON_2027.map((row, idx) => {
                      const chIdx = GUIDE_CHAPTERS_2027.findIndex((c) => c.id === row.chapterId);
                      const unlocked = isChapterUnlocked(chIdx);
                      return (
                        <tr
                          key={row.platform}
                          onClick={() => openChapterById(row.chapterId)}
                          className={`cursor-pointer transition-colors hover:bg-[#F3EEFD] ${
                            idx % 2 === 1 ? 'bg-[#FAF8FF]' : 'bg-white'
                          }`}
                        >
                          <td className="px-4 py-3.5 font-bold text-[#1F1947]">{row.platform}</td>
                          <td className="px-4 py-3.5 tabular-nums text-[#3F376A]">{row.capital}</td>
                          <td className="px-4 py-3.5 tabular-nums text-[#3F376A]">{row.dailyTime}</td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold ${
                                row.speed.includes('เร็ว')
                                  ? 'bg-[#E9F9EF] text-[#166534]'
                                  : row.speed === 'ปานกลาง'
                                    ? 'bg-[#EEF2FF] text-[#3730A3]'
                                    : 'bg-[#FFF8E1] text-[#854D0E]'
                              }`}
                            >
                              {row.speed}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[#3F376A]">{row.bestFor}</td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            {unlocked ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#166534]">
                                <span>{hasFullAccess ? 'เปิดอ่าน' : 'อ่านฟรี'}</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7A5000]">
                                <Lock className="h-3 w-3" />
                                <span>฿99/เดือน</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-[#64598A]">
                * ตารางนี้ช่วยเลือกจุดเริ่มต้น ไม่ใช่คำสัญญารายได้ รายได้จริงขึ้นกับเวลา ความสม่ำเสมอ และกลุ่มลูกค้า — กดที่แถวใดก็ได้เพื่อเข้าดูรายละเอียดบทนั้นค่ะ
              </p>
            </div>

            {/* Interactive 11-Chapter Table of Contents Grid */}
            <div className="rounded-2xl border border-[#D8D3F0] bg-white p-5 shadow-2xs sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-[#1F1947]">
                    สารบัญครบ 11 บท · {hasFullAccess ? 'ปลดล็อกครบทุกบทแล้ว' : 'อ่านฟรี 2 บทแรก · ปลดล็อกครบในระดับ ฿99/เดือน'}
                  </h3>
                  <p className="mt-1 text-xs text-[#594E82]">
                    แต่ละบทอธิบายละเอียดสำหรับมือใหม่ ครบทั้งคืออะไร·ทำไมสำคัญ ภาพประกอบ ตัวอย่างเปรียบเทียบ ขั้นตอน 1–5 สูตรคำนวณรายได้จริง และเช็กลิสต์ลงมือทำ
                  </p>
                </div>
                {!hasFullAccess && onUpgradeClick && (
                  <button
                    type="button"
                    onClick={onUpgradeClick}
                    className="prism-gradient-btn inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white whitespace-nowrap shrink-0"
                  >
                    <Crown className="h-3.5 w-3.5 text-[#FCE8A6]" />
                    <span>ปลดล็อกครบ 11 บท ฿99/เดือน</span>
                  </button>
                )}
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {GUIDE_CHAPTERS_2027.map((ch, idx) => {
                  const unlocked = isChapterUnlocked(idx);
                  const doneInCh = ch.checklist.filter(
                    (_, cIdx) => checkedMap[`${ch.id}:${cIdx}`],
                  ).length;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => openChapterByIndex(idx)}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm ${
                        unlocked
                          ? 'border-[#D8D2F2] bg-[#FAF9FE] hover:border-[#6A45BA] hover:bg-white'
                          : 'border-[#EAE2F5] bg-[#FCFBFE] hover:border-[#D9B45A] hover:bg-[#FFFDF6]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#5846B4]">{ch.badge}</span>
                          {unlocked ? (
                            <span className="text-[11px] font-bold text-[#166534]">
                              {doneInCh > 0
                                ? `ทำแล้ว ${doneInCh}/${ch.checklist.length}`
                                : hasFullAccess
                                  ? 'ปลดล็อกแล้ว'
                                  : 'อ่านฟรี'}
                            </span>
                          ) : needsFreeRegistrationForChapter(idx) ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#155E6B]">
                              <span>ลงทะเบียนฟรีเพื่ออ่าน</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8A5A00]">
                              <Lock className="h-3 w-3" />
                              <span>สมาชิก ฿99</span>
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-bold leading-snug text-[#1F1947] group-hover:text-[#4C1D95]">
                          {ch.title}
                        </p>
                        <p className="mt-1 text-xs text-[#64598A]">{ch.subtitle}</p>
                      </div>
                      <span
                        className={`mt-3 inline-flex items-center gap-1 text-xs font-bold ${
                          unlocked ? 'text-[#248999]' : 'text-[#8A5A00]'
                        }`}
                      >
                        <span>{unlocked ? 'เปิดอ่านบทนี้' : 'ดูพรีวิว / ปลดล็อก'}</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="rounded-2xl border border-[#D8D3F0] bg-white p-5 shadow-2xs sm:p-7">
              <h3 className="text-lg font-bold text-[#1F1947] sm:text-xl">คำถามที่พบบ่อย</h3>
              <div className="mt-4 space-y-2.5">
                {GUIDE_FAQS_2027.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={faq.question}
                      className="overflow-hidden rounded-xl border border-[#E4DFF5] bg-[#FAF9FE]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-bold text-[#1F1947] hover:bg-[#F3EEFD]"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#5846B4] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#EAE5F9] bg-white px-4 py-3 text-sm leading-relaxed text-[#453B70]">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: FULL INTERACTIVE 11-CHAPTER READER (WITH FREE vs 99 THB GATING) */}
        {viewMode === 'reader' && (
          <div className="mx-auto mt-7 max-w-3xl space-y-6">
            <article className="overflow-hidden rounded-3xl border border-[#D8D2F2] bg-white shadow-sm">
              {/* Top Progress & Chapter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE8F8] bg-[#FAF8FF] px-5 py-3.5 sm:px-7">
                <button
                  type="button"
                  onClick={() => setViewMode('overview')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#4C1D95] hover:underline"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>กลับหน้าตาราง 9 รูปแบบ</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyShare('chapter')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4C5F5] bg-white px-3 text-xs font-bold text-[#3B1F6B] hover:bg-[#F1EBFB] whitespace-nowrap"
                  >
                    {copiedKey === activeChapter.id ? (
                      <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#5846B4]" />
                    )}
                    <span>
                      {copiedKey === activeChapter.id ? 'คัดลอกแล้ว ✓' : 'แชร์บทนี้'}
                    </span>
                  </button>
                  <span className="rounded-lg bg-[#EFEAFC] px-2.5 py-1 text-xs font-bold tabular-nums text-[#31226B]">
                    {chapterIndex + 1} / {GUIDE_CHAPTERS_2027.length}
                  </span>
                </div>
              </div>

              {/* Thin Progress Bar */}
              <div className="h-1 w-full bg-[#EFEBF9]">
                <div
                  className="prism-accent-bar h-full transition-all duration-300"
                  style={{
                    width: `${((chapterIndex + 1) / GUIDE_CHAPTERS_2027.length) * 100}%`,
                  }}
                />
              </div>

              <div className="space-y-6 p-5 sm:p-8">
                {/* Chapter Header (Always visible so users see what's inside) */}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#5846B4]">{activeChapter.badge}</span>
                    {!activeUnlocked && activeNeedsFreeRegistration && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#E8F8FA] px-2 py-0.5 text-[11px] font-bold text-[#155E6B]">
                        <Sparkles className="h-3 w-3" />
                        <span>อ่านฟรีเมื่อลงทะเบียนสมาชิกฟรี (฿0)</span>
                      </span>
                    )}
                    {!activeUnlocked && !activeNeedsFreeRegistration && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF7DB] px-2 py-0.5 text-[11px] font-bold text-[#8A5A00]">
                        <Lock className="h-3 w-3" />
                        <span>สำหรับสมาชิก ฿99/เดือน ขึ้นไป</span>
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 font-display text-2xl font-bold leading-snug text-[#1F1947] sm:text-3xl">
                    {activeChapter.title}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[#248999]">
                    {activeChapter.subtitle}
                  </p>

                  <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#342B5E] sm:text-base">
                    <p>{activeChapter.introParagraphs[0]}</p>
                    {activeUnlocked &&
                      activeChapter.introParagraphs
                        .slice(1)
                        .map((para, pIdx) => <p key={pIdx}>{para}</p>)}
                  </div>
                </div>

                {activeUnlocked ? (
                  <>
                    {/* 1. Beginner Foundation: What Is It + Why Important in 2027 */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-[#D8CCF5] bg-[#F7F3FF] p-4 sm:p-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#3B1F6B]">
                          <HelpCircle className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                          <h4>คืออะไร? (อธิบายเข้าใจง่ายสำหรับมือใหม่)</h4>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#2F2559]">
                          {activeChapter.whatIsIt}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#C2E5EC] bg-[#EEF9FB] p-4 sm:p-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#145863]">
                          <Lightbulb className="h-4 w-4 shrink-0 text-[#1E7C8B]" />
                          <h4>ทำไมถึงสำคัญในปี 2027?</h4>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#1E4F59]">
                          {activeChapter.whyImportant}
                        </p>
                      </div>
                    </div>

                    {/* 2. Side-by-Side Comparison Example (Before vs After) */}
                    <div className="rounded-2xl border border-[#DCD4F2] bg-[#FCFAFF] p-4 sm:p-5">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#1F1947]">
                        <Scale className="h-4 w-4 shrink-0 text-[#5846B4]" />
                        <h4>{activeChapter.comparisonExample.title}</h4>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-[#F3D0D6] bg-[#FFF5F7] p-3.5">
                          <p className="text-xs font-bold text-[#9F1239]">
                            {activeChapter.comparisonExample.beforeLabel}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#6B2138] sm:text-sm">
                            {activeChapter.comparisonExample.beforeText}
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#BEE8CE] bg-[#F0FBF4] p-3.5">
                          <p className="text-xs font-bold text-[#166534]">
                            {activeChapter.comparisonExample.afterLabel}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#14532D] sm:text-sm">
                            {activeChapter.comparisonExample.afterText}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 3. Suitable For + Detailed Requirements */}
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-[#E4DCF7] bg-[#F7F4FE] p-4 sm:p-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#2A205C]">
                          <Users className="h-4 w-4 text-[#5846B4]" />
                          <h4>เหมาะกับใคร</h4>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#3F356E]">
                          {activeChapter.suitableFor}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#F0DF9B] bg-[#FFFBEB] p-4 sm:p-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#594000]">
                          <Sparkles className="h-4 w-4 text-[#C58B16]" />
                          <h4>ต้องเตรียมอะไรบ้าง (พร้อมคำอธิบายวิธีเตรียมทีละข้อ)</h4>
                        </div>
                        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          {activeChapter.requirements.map((req) => (
                            <li
                              key={req.item}
                              className="flex items-start gap-2.5 rounded-xl border border-[#F3E5B0] bg-white/85 p-3 text-sm text-[#4D3B08]"
                            >
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B47B09]" />
                              <div>
                                <p className="font-bold text-[#3D2C00]">{req.item}</p>
                                <p className="mt-0.5 text-xs leading-relaxed text-[#6B5314]">
                                  {req.detail}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* 4. Visual Illustration / Diagram for This Chapter */}
                    <ChapterVisualDiagram
                      chapterId={activeChapter.id}
                      title={activeChapter.visualGuideTitle}
                      caption={activeChapter.visualGuideCaption}
                    />

                    {/* 5. Detailed Steps 1-5 with Plain-Thai Explanations + Concrete Examples */}
                    <div>
                      <div className="flex items-center gap-2 text-base font-bold text-[#1F1947]">
                        <ListChecks className="h-5 w-5 text-[#5846B4]" />
                        <h4>ขั้นตอนละเอียดแบบจับมือทำ (ทำตามทีละข้อ 1–{activeChapter.steps.length})</h4>
                      </div>
                      <ol className="mt-3.5 space-y-3.5">
                        {activeChapter.steps.map((step, sIdx) => (
                          <li
                            key={step.title}
                            className="rounded-2xl border border-[#DFD8F5] bg-[#FCFBFF] p-4 shadow-2xs sm:p-5"
                          >
                            <div className="flex items-start gap-3">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#31226B] text-sm font-bold tabular-nums text-white shadow-2xs">
                                {sIdx + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <h5 className="text-sm font-bold leading-snug text-[#1F1947] sm:text-base">
                                  {step.title}
                                </h5>
                                <p className="mt-1.5 text-sm leading-relaxed text-[#382F63]">
                                  {step.explanation}
                                </p>
                                <div className="mt-3 rounded-xl border border-[#D4EBF0] bg-[#F2FAFB] px-3.5 py-2.5">
                                  <p className="text-[11px] font-bold text-[#155E6B]">
                                    ตัวอย่างจริงที่ใช้เป็นแนวทางได้ทันที:
                                  </p>
                                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#1F4A54] sm:text-sm">
                                    {step.concreteExample}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* 6. Visual Income Breakdown + Formula Scenarios */}
                    <IncomeVisualBreakdown
                      label={activeChapter.incomeLabel || 'ตัวอย่างรายได้'}
                      summary={activeChapter.incomeExample}
                      scenarios={activeChapter.incomeScenarios}
                    />

                    {/* 7. Caution Box */}
                    <div className="rounded-2xl border border-[#F2DCAA] bg-[#FFFBF0] p-4 sm:p-5">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#7A4F00]">
                        <AlertCircle className="h-4 w-4 text-[#C58B16]" />
                        <h4>ข้อควรระวังสำคัญสำหรับมือใหม่</h4>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#5C410C]">
                        {activeChapter.caution}
                      </p>
                    </div>

                    {/* 8. Interactive Action Checklist */}
                    <div className="prism-dark-surface rounded-2xl p-5 text-white sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-[#FCE8A6]" />
                          <h4 className="text-base font-bold text-[#FCE8A6]">
                            เช็กลิสต์ลงมือทำ (กดติ๊กบันทึกความคืบหน้าได้)
                          </h4>
                        </div>
                        <span className="text-xs font-bold tabular-nums text-[#B8F3EC]">
                          สำเร็จ {chapterCompletedCount} / {activeChapter.checklist.length}
                        </span>
                      </div>

                      <div className="mt-3.5 space-y-2">
                        {activeChapter.checklist.map((item, cIdx) => {
                          const isDone = Boolean(checkedMap[`${activeChapter.id}:${cIdx}`]);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleChecklistItem(activeChapter.id, cIdx)}
                              className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                                isDone
                                  ? 'border-[#7AE8E0]/60 bg-white/18 text-white'
                                  : 'border-white/15 bg-white/8 text-white/90 hover:bg-white/14'
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                  isDone
                                    ? 'border-[#F5C542] bg-[#F5C542] text-[#241442]'
                                    : 'border-white/50 bg-transparent'
                                }`}
                              >
                                {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                              </span>
                              <span className={isDone ? 'line-through opacity-85' : ''}>{item}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {activeChapter.closingMessage && (
                      <div className="rounded-2xl border border-[#DFD2F7] bg-gradient-to-r from-[#FAF4FE] via-white to-[#EEF9FA] p-5 text-center">
                        <p className="font-display text-base font-bold text-[#241442]">
                          ✨ {activeChapter.closingMessage} ✨
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  /* Member 99 THB Unlock Paywall Card (with Teaser of What It Is + Suitable For) */
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-[#D8CCF5] bg-[#F7F3FF] p-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#3B1F6B]">
                          <HelpCircle className="h-4 w-4 text-[#6D28D9]" />
                          <h4>บทนี้คืออะไร?</h4>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#2F2559]">
                          {activeChapter.whatIsIt}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#E4DCF7] bg-[#F7F4FE] p-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#2A205C]">
                          <Users className="h-4 w-4 text-[#5846B4]" />
                          <h4>เหมาะกับใคร</h4>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#3F356E]">
                          {activeChapter.suitableFor}
                        </p>
                      </div>
                    </div>

                    {activeNeedsFreeRegistration ? (
                      /* Gentle 10-Second Free Registration Card for Chapter 1 (TikTok) */
                      <div className="rounded-2xl border border-[#7AE8E0]/70 bg-gradient-to-br from-[#164E63] via-[#26205E] to-[#3B1F6B] p-6 text-center text-white sm:p-7">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7AE8E0]/20 text-[#99F6E4]">
                          <BookOpen className="h-6 w-6" />
                        </div>
                        <h4 className="mt-3 font-display text-xl font-bold text-[#FCE8A6]">
                          ลงทะเบียนฟรี 10 วินาที · เปิดอ่าน “บทที่ 1: TikTok” ฟรีเต็มบท
                        </h4>
                        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-white/90">
                          ไม่ต้องรอ OTP ไม่ต้องใช้อีเมล และไม่ต้องจำรหัสผ่าน กรอกเพียงชื่อเล่นกับเบอร์โทรหรือ LINE ID ครั้งเดียว เพื่ออ่านบทที่ 1 ครบทุกขั้นตอน พร้อมเก็บแต้มสะสม 300 แต้มและสิทธิ์ใช้งานฟรีครบ 7 วันค่ะ
                        </p>

                        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                          {onOpenAuth && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenAuth(
                                  'ลงทะเบียนสมาชิกฟรี 10 วินาที เพื่อเปิดอ่าน “บทที่ 1: TikTok” ฟรีครบทุกขั้นตอน พร้อมเก็บแต้ม 300 แต้มและสิทธิ์เปิดไพ่ฟรีครบ 7 วันค่ะ',
                                )
                              }
                              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C542] px-6 text-sm font-bold text-[#241442] shadow-sm transition-transform hover:scale-[1.01] hover:bg-[#EAB62B]"
                            >
                              <Sparkles className="h-4 w-4" />
                              <span>ลงทะเบียนฟรี 10 วินาที · อ่านบทที่ 1 ทันที</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="prism-dark-surface rounded-2xl border border-[#F5C542]/45 p-6 text-center text-white sm:p-7">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5C542]/20 text-[#FCE8A6]">
                          <Lock className="h-6 w-6" />
                        </div>
                        <h4 className="mt-3 font-display text-xl font-bold text-[#FCE8A6]">
                          ปลดล็อกครบทั้ง 11 บท เพียง ฿99 / เดือน
                        </h4>
                        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-white/90">
                          สมัครสมาชิกพื้นฐาน (฿99/เดือน) หรือ VIP ทุกระดับ เพื่ออ่านขั้นตอนละเอียด 1–5 ตัวอย่างรายได้ ข้อควรระวัง เช็กลิสต์ลงมือทำ และแผน 30 วันครบทุกบททันที
                        </p>

                        <ul className="mx-auto mt-4 max-w-md space-y-1.5 text-left text-xs text-white/90">
                          <li className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7AE8E0]" />
                            <span>อ่านครบทุกแพลตฟอร์ม บทที่ 2–9 + แผนลงมือทำ 30 วัน</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7AE8E0]" />
                            <span>รับโบนัส 1,000 แต้ม + เขย่าเซียมซีไม่จำกัด + ไพ่ 1 ใบทุกวัน</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7AE8E0]" />
                            <span>รับคลังความรู้และคู่มือสั้นอัปเดตใหม่ทุกเดือน</span>
                          </li>
                        </ul>

                        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                          {onUpgradeClick && (
                            <button
                              type="button"
                              onClick={onUpgradeClick}
                              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C542] px-6 text-sm font-bold text-[#241442] shadow-sm transition-transform hover:scale-[1.01] hover:bg-[#EAB62B]"
                            >
                              <Crown className="h-4 w-4" />
                              <span>ปลดล็อกครบ 11 บท เพียง ฿99/เดือน</span>
                            </button>
                          )}
                          {memberEmail && onRefreshMembershipStatus ? (
                            <button
                              type="button"
                              disabled={checkingStatus}
                              onClick={() => void handleCheckStatusClick()}
                              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#7AE8E0]/60 bg-[#1B6E7D]/60 px-4 text-xs font-bold text-[#E6FFFD] hover:bg-[#1B6E7D]/85 disabled:opacity-60"
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 ${checkingStatus ? 'animate-spin' : ''}`}
                              />
                              <span>
                                {checkingStatus
                                  ? 'กำลังตรวจสอบสิทธิ์...'
                                  : 'โอนแล้ว? กดรีเฟรชตรวจสอบสิทธิ์ทันที'}
                              </span>
                            </button>
                          ) : (
                            onOpenAuth && (
                              <button
                                type="button"
                                onClick={() => onOpenAuth()}
                                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
                              >
                                <span>เป็นสมาชิกอยู่แล้ว? เข้าสู่ระบบ</span>
                              </button>
                            )
                          )}
                        </div>

                        <div className="mt-4 border-t border-white/15 pt-4 text-xs text-white/85">
                          <p>
                            โอนเงินและแนบสลิปแล้ว แต่กดรีเฟรชแล้วยังไม่ปลดล็อก?
                          </p>
                          <a
                            href="https://line.me/R/ti/p/@jitdermtae"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#06C755] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#05B14B]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>แจ้งอาจารย์ช่วยเปิดสิทธิ์ทาง LINE @jitdermtae</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Prev / Next Chapter Navigation */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    disabled={chapterIndex === 0}
                    onClick={() => openChapterByIndex(chapterIndex - 1)}
                    className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#D4CCF0] bg-white px-4 text-sm font-bold text-[#31226B] transition-colors hover:bg-[#F5F2FD] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>ก่อนหน้า</span>
                  </button>

                  {chapterIndex < GUIDE_CHAPTERS_2027.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => openChapterByIndex(chapterIndex + 1)}
                      className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-[#F5C542] px-4 text-sm font-bold text-[#241442] shadow-xs transition-colors hover:bg-[#EAB62B]"
                    >
                      <span>หน้าถัดไป</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleCopyShare('guide')}
                      className="prism-gradient-btn inline-flex h-12 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white shadow-xs"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>แชร์คู่มือนี้ให้เพื่อน</span>
                    </button>
                  )}
                </div>
              </div>
            </article>

            {/* Bottom Compact Table of Contents Jump Chips */}
            <div className="rounded-2xl border border-[#DCD6F3] bg-white p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1F1947]">
                <BookOpen className="h-4 w-4 text-[#5846B4]" />
                <span>สารบัญครบ 11 บท (กดเลือกบทได้ทันที)</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {GUIDE_CHAPTERS_2027.map((ch, idx) => {
                  const isCurrent = idx === chapterIndex;
                  const unlocked = isChapterUnlocked(idx);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => openChapterByIndex(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        isCurrent
                          ? 'border-[#31226B] bg-[#31226B] text-white'
                          : 'border-[#E2DCF5] bg-[#FAF9FE] text-[#352C68] hover:border-[#6A45BA] hover:bg-[#F3EEFD]'
                      }`}
                    >
                      {!unlocked && <Lock className="h-3 w-3 shrink-0 opacity-75" />}
                      <span>{ch.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
