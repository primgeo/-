import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  GraduationCap,
  HeartHandshake,
  Lock,
  RotateCcw,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import { SOUL_ASSESSMENT_BANNER_URL } from '../data/soulAssessmentCategories';
import {
  COMMUNICATION_LEVELS,
  createEmptySoulProgress,
  evaluateSoulCommunication,
  getCompletedDaySummaries,
  getSoulQuestionsForDay,
  getSoulTierMaxAllowedDays,
  loadSoulAssessmentProgress,
  QUESTIONS_PER_SOUL_DAY,
  saveSoulAssessmentProgress,
  SoulAssessmentProgress,
  SoulDayResultSummary,
  TOTAL_SOUL_DAYS,
  TOTAL_SOUL_QUESTIONS,
} from '../data/soulAssessmentEngine';
import { MembershipTier } from '../types/jitdermtae';

interface SoulAssessmentSectionProps {
  membershipTierId: MembershipTier['id'];
  isAdminUnlocked: boolean;
  memberKey: string;
  onUpgradeClick: () => void;
  onNavigateSection: (sectionId: string) => void;
  onNotify?: (msg: string) => void;
}

type AssessmentTab = 'overview' | 'quiz' | 'report';

/** Reusable Unified Result & Prescription View (No 10-category clutter) */
function UnifiedSoulResultCard({
  result,
  headingLabel,
  dayNumber,
  maxAllowedDays,
  onNavigateSection,
  onOpenNextDay,
  onBackToCalendar,
  isFullVip,
  completedCount,
  onStartNewCycle,
}: {
  result: SoulDayResultSummary;
  headingLabel: string;
  dayNumber?: number;
  maxAllowedDays: number;
  onNavigateSection: (sectionId: string) => void;
  onOpenNextDay?: (day: number) => void;
  onBackToCalendar?: () => void;
  isFullVip?: boolean;
  completedCount?: number;
  onStartNewCycle?: () => void;
}) {
  const { level, scorePercent, recommendedMindCard, recommendedOracleCard } = result;
  const isCoachingTrack = level.nextStepTrack === 'coaching-and-action';

  return (
    <div className="space-y-6">
      {/* === 1. HERO SCORE & 4-LEVEL COMMUNICATION SPECTRUM === */}
      <div className="overflow-hidden rounded-3xl border-2 border-[#C4B5FD] bg-white shadow-xl">
        <div className={`bg-gradient-to-r ${level.headerGradient} px-5 py-6 text-white sm:px-8`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-[#FFE89E]">{headingLabel}</p>
              <h3 className="font-display text-2xl font-extrabold leading-snug text-white sm:text-3xl">
                {level.emoji} {level.title}
              </h3>
              <p className="text-sm font-medium leading-relaxed text-white/95 sm:text-base">
                {level.tagline}
              </p>
            </div>

            <div className="shrink-0 rounded-2xl border border-white/30 bg-white/15 px-5 py-3.5 text-center backdrop-blur-xs">
              <p className="text-xs font-extrabold text-[#FFE89E]">คะแนนภาพรวมของคุณ</p>
              <p className="font-display text-4xl font-extrabold text-white tabular-nums">
                {scorePercent}
                <span className="text-lg font-bold text-[#FFE89E]"> / 100</span>
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-8">
          {/* 4-Stage Visual Meter (0-25 | 26-50 | 51-75 | 76-100) */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-[#4C3D7A] sm:text-sm">
              <span>เกณฑ์สภาวะการสื่อสารภายใน 4 ระดับ</span>
              <span className="tabular-nums text-[#5B21B6]">ตำแหน่งของคุณ: {scorePercent} คะแนน</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {COMMUNICATION_LEVELS.map((lv) => {
                const isActive = lv.id === level.id;
                return (
                  <div
                    key={lv.id}
                    className={`rounded-2xl border-2 p-3 text-center transition-all ${
                      isActive
                        ? `${lv.borderColor} ${lv.softBg} ring-2 ring-[#6D28D9]/25 shadow-sm`
                        : 'border-[#ECE6FA] bg-[#FAF9FD] opacity-70'
                    }`}
                  >
                    <p className="text-xl" aria-hidden="true">
                      {lv.emoji}
                    </p>
                    <p
                      className={`mt-1 font-display text-sm font-extrabold ${
                        isActive ? lv.textDark : 'text-[#5B527A]'
                      }`}
                    >
                      {lv.shortTitle}
                    </p>
                    <p className="text-xs font-bold text-[#6E6396] tabular-nums">
                      {lv.minScore}–{lv.maxScore} คะแนน
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deep Relatable Explanation + Everyday Examples */}
          <div className={`rounded-2xl border-2 ${level.borderColor} ${level.softBg} p-5 sm:p-6`}>
            <h4 className={`font-display text-lg font-extrabold sm:text-xl ${level.textDark}`}>
              🔍 ภาพสะท้อนตัวตนและสภาวะใจของคุณในตอนนี้
            </h4>
            <p className="mt-2.5 text-base font-medium leading-relaxed text-[#1F1545]">
              {level.overviewParagraph}
            </p>

            {/* Common Inner Phrases */}
            <div className="mt-4">
              <p className={`text-sm font-extrabold ${level.textDark}`}>
                💬 คำพูดในใจที่มักเกิดขึ้นในระดับนี้:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {level.signaturePhrases.map((phrase) => (
                  <span
                    key={phrase}
                    className="rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-[#2E1065] shadow-2xs ring-1 ring-black/8"
                  >
                    {phrase}
                  </span>
                ))}
              </div>
            </div>

            {/* Relatable Examples */}
            <div className="mt-5 space-y-2">
              <p className={`text-sm font-extrabold ${level.textDark}`}>
                📌 ตัวอย่างสถานการณ์ที่มักพบในชีวิตประจำวัน:
              </p>
              <ul className="space-y-2 text-sm font-medium leading-relaxed text-[#2D2357] sm:text-base">
                {level.relatableExamples.map((ex, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-0.5 font-extrabold text-[#6D28D9]">•</span>
                    <span>{ex}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 rounded-xl bg-white/90 p-4 ring-1 ring-black/8">
              <p className="text-sm font-bold leading-relaxed text-[#2E1065] sm:text-base">
                💜 <strong className="font-extrabold">ข้อความถึงใจคุณ:</strong> {level.awarenessMessage}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* === 2. DIRECT MIND PROGRAMMING AFFIRMATION FROM วงแสงลมหายใจ (OPEN EVEN FOR FREE & BASIC 99!) === */}
      <div className="overflow-hidden rounded-3xl border-2 border-[#C084FC] bg-gradient-to-br from-[#230B4E] via-[#3A1678] to-[#1A245C] text-white shadow-xl">
        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#FFE89E] sm:text-sm">
                ✨ ชุดคำพูดโปรแกรมจิตที่เหมาะกับสภาวะใจคุณวันนี้ (จากวงแสงลมหายใจ · เปิดให้อ่านฟรีทุกคน)
              </p>
              <h4 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
                ชุดที่ #{recommendedMindCard.id} · “{recommendedMindCard.keyword}”
              </h4>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-extrabold text-[#FFE89E]">
              <Volume2 className="h-4 w-4" />
              <span>แนะนำให้อ่านออกเสียงช้าๆ 1 รอบตอนนี้เลยค่ะ</span>
            </span>
          </div>

          <p className="mt-4 text-sm font-medium leading-relaxed text-[#EDE5FF] sm:text-base">
            {recommendedMindCard.reflectionText}
          </p>

          {/* Featured Affirmation Box */}
          <div className="mt-4 rounded-2xl border-2 border-[#FFE89E]/75 bg-white/12 p-5 backdrop-blur-xs sm:p-6">
            <p className="text-xs font-extrabold text-[#FFE89E] sm:text-sm">
              🗣️ ประโยคสื่อสารกับจิตใต้สำนึก (อ่านออกเสียงให้ตัวเองฟังชัดเจน):
            </p>
            <p className="mt-2 font-display text-lg font-extrabold leading-relaxed text-white sm:text-xl">
              “{recommendedMindCard.affirmationText}”
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-4 border-t border-white/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold leading-relaxed text-[#F3ECFF]">
              <strong className="text-[#FFE89E]">🌱 ลงมือทำวันนี้:</strong>{' '}
              {recommendedMindCard.todayAction}
            </p>
            <button
              type="button"
              onClick={() => onNavigateSection('mind-programming')}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFE89E] px-5 text-sm font-extrabold text-[#230B4E] shadow-sm transition-colors hover:bg-[#FDE047]"
            >
              <Wand2 className="h-4 w-4" />
              <span>ฝึกต่อในวงแสงลมหายใจ 99 ชุด</span>
            </button>
          </div>
        </div>
      </div>

      {/* === 3. SIMPLE EMOTIONAL MANAGEMENT TIPS + ORACLE CARD WISDOM (ไพ่จิตเดิมแท้ 99 ใบ) === */}
      <div className="overflow-hidden rounded-3xl border-2 border-[#99F6E4] bg-white shadow-md">
        <div className="bg-gradient-to-r from-[#0F766E] via-[#0E7490] to-[#1D4ED8] px-5 py-4 text-white sm:px-7">
          <p className="text-xs font-extrabold text-[#FDE68A] sm:text-sm">
            🌿 เคล็ดลับจัดการอารมณ์แบบง่ายๆ ทำตามได้ทันที · ผสานสาส์นไพ่จิตเดิมแท้
          </p>
          <h4 className="mt-0.5 font-display text-xl font-extrabold sm:text-2xl">
            วิธีปรับคลื่นอารมณ์ให้เบาสบายตั้งแต่วันนี้
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:p-7 lg:grid-cols-12">
          {/* 3 Simple Steps */}
          <div className="space-y-3 lg:col-span-7">
            <p className="font-display text-base font-extrabold text-[#134E4A] sm:text-lg">
              3 ขั้นตอนง่ายๆ ในการดูแลอารมณ์ความรู้สึกตอนนี้:
            </p>
            {level.emotionalResetSteps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 rounded-2xl border border-[#CCFBF1] bg-[#F0FDFA] p-4"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] font-display text-sm font-extrabold text-white">
                  {idx + 1}
                </span>
                <p className="text-sm font-semibold leading-relaxed text-[#115E59] sm:text-base">
                  {step}
                </p>
              </div>
            ))}
          </div>

          {/* Matching Oracle Card Wisdom from ไพ่จิตเดิมแท้ 99 ใบ */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-[#DDD6FE] bg-gradient-to-b from-[#FAF7FF] to-[#EEF2FF] p-5 lg:col-span-5">
            <div>
              <p className="text-xs font-extrabold text-[#5B21B6]">
                🃏 คำแนะนำเสริมจากหน้าไพ่จิตเดิมแท้ (ใบที่ #{recommendedOracleCard.id})
              </p>
              <div className="mt-3 flex items-center gap-3.5">
                {recommendedOracleCard.imageUrl ? (
                  <img
                    src={recommendedOracleCard.imageUrl}
                    alt={recommendedOracleCard.thaiName}
                    referrerPolicy="no-referrer"
                    className="h-24 w-16 shrink-0 rounded-xl border-2 border-[#C4B5FD] object-cover shadow-sm"
                  />
                ) : (
                  <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl bg-[#4C1D95] text-2xl text-[#FFE89E]">
                    🪷
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-display text-lg font-extrabold text-[#2E1065]">
                    ไพ่ “{recommendedOracleCard.thaiName}”
                  </p>
                  <p className="text-xs font-bold text-[#6D28D9]">
                    {recommendedOracleCard.englishName}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs font-medium text-[#4C3D7A]">
                    {recommendedOracleCard.mood}
                  </p>
                </div>
              </div>
              <p className="mt-3.5 rounded-xl bg-white p-3.5 text-sm font-semibold leading-relaxed text-[#2D2357] ring-1 ring-[#E4DBFA]">
                “{recommendedOracleCard.readings.advice}”
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* === 4. TAILORED NEXT-STEP GUIDANCE (LEVEL 1-2 vs LEVEL 3-4) === */}
      <div
        className={`overflow-hidden rounded-3xl border-2 shadow-lg ${
          isCoachingTrack
            ? 'border-[#F0ABFC] bg-gradient-to-br from-[#FDF4FF] via-white to-[#FFF1F5]'
            : 'border-[#FCD34D] bg-gradient-to-br from-[#FFFBEB] via-white to-[#FAF5FF]'
        }`}
      >
        <div className="p-5 sm:p-7">
          <p
            className={`text-xs font-extrabold sm:text-sm ${
              isCoachingTrack ? 'text-[#9D174D]' : 'text-[#B45309]'
            }`}
          >
            {isCoachingTrack
              ? '🚀 คำแนะนำเฉพาะกลุ่มระดับตัดสินใจ & แปลงร่าง (51–100 คะแนน)'
              : '💛 คำแนะนำเฉพาะกลุ่มระดับยอมจำนน & รู้สึกผิด (0–50 คะแนน)'}
          </p>
          <h4 className="mt-1 font-display text-xl font-extrabold text-[#1F1047] sm:text-2xl">
            {level.nextStepTitle}
          </h4>
          <p className="mt-2 text-sm font-medium leading-relaxed text-[#42356B] sm:text-base">
            {level.nextStepSubtitle}
          </p>

          {!isCoachingTrack ? (
            /* Level 1 & 2 -> Mind Programming + Ebook + Private Reading 1:1 */
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onNavigateSection('mind-programming')}
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border-2 border-[#C4B5FD] bg-white p-4 text-left transition-all hover:border-[#6D28D9] hover:shadow-md"
              >
                <span className="flex items-center gap-2 font-display text-base font-extrabold text-[#4C1D95]">
                  <Wand2 className="h-5 w-5 text-[#7C3AED]" />
                  <span>ฝึกวงแสงลมหายใจ</span>
                </span>
                <span className="mt-1.5 text-xs font-semibold text-[#5B4F85]">
                  ปรับคลื่นจิตใต้สำนึกด้วย 99 ชุดคำพูดพลังใจทุกวัน →
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('ebooks')}
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border-2 border-[#93C5FD] bg-white p-4 text-left transition-all hover:border-[#2563EB] hover:shadow-md"
              >
                <span className="flex items-center gap-2 font-display text-base font-extrabold text-[#1E3A8A]">
                  <BookOpen className="h-5 w-5 text-[#2563EB]" />
                  <span>Ebook 24 วิธีแก้ปมในใจ</span>
                </span>
                <span className="mt-1.5 text-xs font-semibold text-[#3B4F82]">
                  {level.recommendedEbookTitle || 'คู่มือเยียวยาใจและปลดล็อกความคิดอ่านง่าย'} →
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('private-reading')}
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border-2 border-[#F59E0B] bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] p-4 text-left transition-all hover:shadow-md"
              >
                <span className="flex items-center gap-2 font-display text-base font-extrabold text-[#78350F]">
                  <CalendarHeart className="h-5 w-5 text-[#D97706]" />
                  <span>ดูดวงส่วนตัว 1 ต่อ 1</span>
                </span>
                <span className="mt-1.5 text-xs font-semibold text-[#92400E]">
                  พูดคุยรับคำแนะนำส่วนตัวกับอาจารย์ตรงตามสิ่งที่กำลังเผชิญอยู่ →
                </span>
              </button>
            </div>
          ) : (
            /* Level 3 & 4 -> Self-Love Course + 3-Day Course + Private Coach 1:1 */
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onNavigateSection('course-self-love')}
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border-2 border-[#F0ABFC] bg-white p-4 text-left transition-all hover:border-[#A21CAF] hover:shadow-md"
              >
                <span className="flex items-center gap-2 font-display text-base font-extrabold text-[#701A75]">
                  <HeartHandshake className="h-5 w-5 text-[#C026D3]" />
                  <span>คอร์สรักตัวเอง</span>
                </span>
                <span className="mt-1.5 text-xs font-semibold text-[#6B3B78]">
                  หยุดวงจรอารมณ์วนลูป เคลียร์แรงดึงรั้ง และสร้างฐานใจมั่นคง →
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('course-three-day')}
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border-2 border-[#C4B5FD] bg-white p-4 text-left transition-all hover:border-[#5B21B6] hover:shadow-md"
              >
                <span className="flex items-center gap-2 font-display text-base font-extrabold text-[#3B0764]">
                  <GraduationCap className="h-5 w-5 text-[#6D28D9]" />
                  <span>หลักสูตร 3 Day</span>
                </span>
                <span className="mt-1.5 text-xs font-semibold text-[#543F85]">
                  เจาะลึก 4 ระดับการสื่อสารและเทคนิคปรับเปลี่ยนชีวิตแบบเข้มข้น →
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('course-private-coach')}
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border-2 border-[#EC4899] bg-gradient-to-br from-[#FDF2F8] to-[#FCE7F3] p-4 text-left transition-all hover:shadow-md"
              >
                <span className="flex items-center gap-2 font-display text-base font-extrabold text-[#831843]">
                  <Crown className="h-5 w-5 text-[#DB2777]" />
                  <span>Private Coach 1:1</span>
                </span>
                <span className="mt-1.5 text-xs font-semibold text-[#9D174D]">
                  วางแผนปลดล็อกและยกระดับผลลัพธ์ชีวิตแบบตัวต่อตัวกับอาจารย์ →
                </span>
              </button>
            </div>
          )}

          {/* Action Footer */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/8 pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {typeof dayNumber === 'number' && dayNumber < TOTAL_SOUL_DAYS && onOpenNextDay && (
                <button
                  type="button"
                  onClick={() => onOpenNextDay(dayNumber + 1)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-5 text-sm font-extrabold text-white shadow-sm hover:opacity-95"
                >
                  {dayNumber + 1 > maxAllowedDays ? (
                    <>
                      <Lock className="h-4 w-4 text-[#FFE89E]" />
                      <span>ปลดล็อกวันที่ {dayNumber + 1}</span>
                    </>
                  ) : (
                    <>
                      <span>ไปต่อวันที่ {dayNumber + 1}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              )}

              {onBackToCalendar && (
                <button
                  type="button"
                  onClick={onBackToCalendar}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#D4C5F9] bg-white px-4 text-sm font-extrabold text-[#4C1D95] hover:bg-[#FAF7FF]"
                >
                  ดูตาราง 30 วัน
                </button>
              )}
            </div>

            {isFullVip && (completedCount ?? 0) >= 7 && onStartNewCycle && (
              <button
                type="button"
                onClick={onStartNewCycle}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#D97706] bg-[#FFFBEB] px-4 text-sm font-extrabold text-[#92400E] hover:bg-[#FEF3C7]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>เริ่มรอบใหม่เพื่อเทียบพัฒนาการ</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export const SoulAssessmentSection: React.FC<SoulAssessmentSectionProps> = ({
  membershipTierId,
  isAdminUnlocked,
  memberKey,
  onUpgradeClick,
  onNavigateSection,
  onNotify,
}) => {
  const [progress, setProgress] = useState<SoulAssessmentProgress>(() =>
    loadSoulAssessmentProgress(memberKey),
  );
  const [activeTab, setActiveTab] = useState<AssessmentTab>('overview');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [questionIdx, setQuestionIdx] = useState<number>(0);
  const [justFinishedDay, setJustFinishedDay] = useState<number | null>(null);
  const [lockedDayNotice, setLockedDayNotice] = useState<number | null>(null);

  useEffect(() => {
    setProgress(loadSoulAssessmentProgress(memberKey));
    setJustFinishedDay(null);
    setLockedDayNotice(null);
  }, [memberKey]);

  const maxAllowedDays = getSoulTierMaxAllowedDays(membershipTierId, isAdminUnlocked);
  const isFullVip = maxAllowedDays >= TOTAL_SOUL_DAYS;

  const updateProgress = (updater: (prev: SoulAssessmentProgress) => SoulAssessmentProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveSoulAssessmentProgress(memberKey, next);
      return next;
    });
  };

  const overallResult = useMemo(
    () => evaluateSoulCommunication(progress.answers),
    [progress.answers],
  );

  const dayQuestions = useMemo(() => getSoulQuestionsForDay(selectedDay), [selectedDay]);

  const dayResult = useMemo(
    () => evaluateSoulCommunication(progress.answers, selectedDay),
    [progress.answers, selectedDay],
  );

  const completedDaySummaries = useMemo(() => getCompletedDaySummaries(progress), [progress]);

  const recommendedNextDay = useMemo(() => {
    for (let d = 1; d <= maxAllowedDays; d++) {
      if (!progress.completedDays.includes(d)) return d;
    }
    return Math.min(maxAllowedDays, TOTAL_SOUL_DAYS);
  }, [maxAllowedDays, progress.completedDays]);

  const getDayAnsweredCount = (day: number): number => {
    const qs = getSoulQuestionsForDay(day);
    return qs.reduce((acc, q) => acc + (progress.answers[q.id] ? 1 : 0), 0);
  };

  const handleOpenDay = (day: number) => {
    if (day > maxAllowedDays) {
      setLockedDayNotice(day);
      return;
    }
    setLockedDayNotice(null);
    setJustFinishedDay(null);
    setSelectedDay(day);

    const qs = getSoulQuestionsForDay(day);
    const firstUnanswered = qs.findIndex((q) => !progress.answers[q.id]);
    setQuestionIdx(firstUnanswered >= 0 ? firstUnanswered : 0);
    setActiveTab('quiz');
  };

  const handleSelectChoice = (levelScore: 1 | 2 | 3 | 4) => {
    const currentQ = dayQuestions[questionIdx];
    if (!currentQ) return;

    const updatedAnswers: Record<string, 1 | 2 | 3 | 4> = {
      ...progress.answers,
      [currentQ.id]: levelScore,
    };

    const allDayAnswered = dayQuestions.every((q) => Boolean(updatedAnswers[q.id]));
    const wasAlreadyCompleted = progress.completedDays.includes(selectedDay);

    updateProgress((prev) => {
      const nextCompleted = allDayAnswered
        ? Array.from(new Set([...prev.completedDays, selectedDay])).sort((a, b) => a - b)
        : prev.completedDays;
      return {
        ...prev,
        answers: updatedAnswers,
        completedDays: nextCompleted,
        lastActivityAt: new Date().toISOString(),
      };
    });

    if (questionIdx < dayQuestions.length - 1) {
      window.setTimeout(() => {
        setQuestionIdx((curr) => Math.min(dayQuestions.length - 1, curr + 1));
      }, 180);
    } else if (allDayAnswered) {
      setJustFinishedDay(selectedDay);
      if (!wasAlreadyCompleted) {
        onNotify?.(
          `ประมวลผลวันที่ ${selectedDay} เสร็จเรียบร้อยแล้วค่ะ! ดูระดับสภาวะใจและชุดคำโปรแกรมจิตแนะนำด้านล่างได้เลย`,
        );
      }
    }
  };

  const handleStartNewCycle = () => {
    if (!isFullVip) {
      onUpgradeClick();
      return;
    }
    updateProgress((prev) => ({
      ...createEmptySoulProgress(),
      cycleNumber: prev.cycleNumber + 1,
      previousCycles: [
        {
          cycleNumber: prev.cycleNumber,
          completedAt: new Date().toISOString(),
          overallPercent: overallResult.scorePercent,
          levelId: overallResult.level.id,
        },
        ...prev.previousCycles,
      ].slice(0, 6),
    }));
    setJustFinishedDay(null);
    setSelectedDay(1);
    setQuestionIdx(0);
    setActiveTab('overview');
    onNotify?.('เริ่มรอบใหม่เรียบร้อยค่ะ! ระบบเก็บคะแนนรอบเดิมไว้เปรียบเทียบพัฒนาการให้แล้วนะคะ');
  };

  const currentQuestion = dayQuestions[questionIdx] ?? dayQuestions[0];
  const currentSelectedLevel = currentQuestion ? progress.answers[currentQuestion.id] : undefined;
  const currentDayAnsweredCount = dayQuestions.reduce(
    (sum, q) => sum + (progress.answers[q.id] ? 1 : 0),
    0,
  );
  const completedCount = progress.completedDays.length;

  const tierAccessLabel = isAdminUnlocked
    ? 'โหมดอาจารย์ · ปลดล็อกครบ 30 วัน (600 คำถาม)'
    : isFullVip
      ? 'สิทธิ์ VIP · ปลดล็อกครบ 30 วัน (600 คำถาม) + เทียบพัฒนาการก่อน–หลัง'
      : membershipTierId === 'basic'
        ? 'สมาชิกพื้นฐาน 99 บ./เดือน · ใช้งานฟรี 3 วัน (วันที่ 1–3) · VIP ปลดล็อกครบ 30 วัน'
        : 'สมาชิกฟรี · ทดลองใช้ฟรีวันที่ 1 (1 ครั้ง / 20 ข้อ พร้อมชุดคำโปรแกรมจิตทันที)';

  return (
    <section
      id="soul-assessment"
      className="theme-coaching border-b-2 border-[#D8B4F8] py-8 sm:py-12"
    >
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        {/* === RICH ILLUSTRATED HERO BANNER === */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-[#C4B5FD] bg-[#220E4A] text-white shadow-xl">
          <img
            src={SOUL_ASSESSMENT_BANNER_URL}
            alt="แบบประเมินเช็กใจ 30 วัน 600 คำถาม จิตเดิมแท้"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#1B093B]/92 via-[#33136E]/84 to-[#10294F]/88" />

          <div className="relative z-10 p-5 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-2.5">
                <p className="text-sm font-extrabold tracking-wide text-[#FFE89E]">
                  🪷 แบบประเมินตระหนักรู้ตัวตน · โซนโค้ชชิ่ง &amp; ปลดล็อกใจ
                </p>
                <h2 className="font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl lg:text-4xl">
                  เช็กใจ 30 วัน · 600 คำถาม จิตเดิมแท้
                </h2>
                <p className="text-base font-medium leading-relaxed text-[#F2ECFF] sm:text-lg">
                  จดจ่อทำสมาธิกับคำถามสะท้อนใจวันละ 20 ข้อ (คำตอบสลับลำดับทุกข้อ) เพื่อประมวลผลสภาวะการสื่อสารภายใน 4 ระดับ พร้อมรับชุดคำโปรแกรมจิตและวิธีดูแลอารมณ์ที่ตรงกับคุณทันที
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleOpenDay(recommendedNextDay)}
                className="inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] px-6 text-base font-extrabold text-[#2B0E54] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Sparkles className="h-5 w-5" />
                <span>
                  {completedCount === 0
                    ? 'เริ่มเช็กใจวันที่ 1 (ฟรี 20 ข้อ)'
                    : `ทำต่อวันที่ ${recommendedNextDay} (20 ข้อ)`}
                </span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            {/* Tier Access Clarity Strip */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-white/20 pt-5 sm:grid-cols-3">
              <div
                className={`rounded-2xl border px-4 py-3 ${
                  !isFullVip && membershipTierId === 'free'
                    ? 'border-[#FFE89E] bg-[#FFE89E]/18'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <p className="text-sm font-extrabold text-[#FFE89E]">🎁 สมาชิกฟรี</p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  ทดลองฟรี <strong>วันที่ 1</strong> (1 ครั้ง · 20 ข้อ + รับชุดคำโปรแกรมจิตทันที)
                </p>
              </div>
              <div
                className={`rounded-2xl border px-4 py-3 ${
                  !isFullVip && membershipTierId === 'basic'
                    ? 'border-[#FFE89E] bg-[#FFE89E]/18'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <p className="text-sm font-extrabold text-[#7DD3FC]">💎 สมาชิกพื้นฐาน 99 บ./เดือน</p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  ใช้ฟรี <strong>3 วัน</strong> (วันที่ 1–3 · รวม 60 ข้อ + ชุดคำโปรแกรมจิตทุกวัน)
                </p>
              </div>
              <div
                className={`rounded-2xl border px-4 py-3 ${
                  isFullVip
                    ? 'border-[#FFE89E] bg-[#FFE89E]/18'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <p className="text-sm font-extrabold text-[#F9A8D4]">👑 VIP รายเดือน 999 / รายปี 6,999</p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  ปลดล็อกครบ <strong>30 วัน (600 ข้อ)</strong> + กราฟพัฒนาการ &amp; ทำซ้ำได้
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs font-bold text-[#E9D5FF] sm:text-sm">
              สิทธิ์ปัจจุบันของคุณ: <span className="text-[#FFE89E]">{tierAccessLabel}</span>
            </p>
          </div>
        </div>

        {/* === 3-TAB SEGMENTED CONTROL === */}
        <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border-2 border-[#D4C5F9] bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setJustFinishedDay(null);
              setActiveTab('overview');
            }}
            className={`flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-extrabold transition-all sm:text-base ${
              activeTab === 'overview'
                ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-sm'
                : 'text-[#3B1578] hover:bg-[#F5F0FF]'
            }`}
          >
            <CalendarDays className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            <span className="truncate">📅 ภารกิจ 30 วัน</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedDay > maxAllowedDays) {
                setSelectedDay(recommendedNextDay);
              }
              setActiveTab('quiz');
            }}
            className={`flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-extrabold transition-all sm:text-base ${
              activeTab === 'quiz'
                ? 'bg-gradient-to-r from-[#9D174D] to-[#C026D3] text-white shadow-sm'
                : 'text-[#6E1878] hover:bg-[#FDF2FA]'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            <span className="truncate">📝 ทำแบบทดสอบ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-extrabold transition-all sm:text-base ${
              activeTab === 'report'
                ? 'bg-gradient-to-r from-[#0F766E] to-[#1D4ED8] text-white shadow-sm'
                : 'text-[#0E525C] hover:bg-[#ECFEFF]'
            }`}
          >
            <Award className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            <span className="truncate">✨ ผลวิเคราะห์</span>
          </button>
        </div>

        {/* === LOCKED DAY UPGRADE PROMPT === */}
        {lockedDayNotice !== null && (
          <div className="mt-5 rounded-3xl border-2 border-[#F59E0B] bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FFF7ED] p-5 shadow-md sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <p className="flex items-center gap-2 text-base font-extrabold text-[#92400E]">
                  <Lock className="h-5 w-5 text-[#D97706]" />
                  <span>วันที่ {lockedDayNotice} ล็อกอยู่ตามสิทธิ์สมาชิกปัจจุบันค่ะ</span>
                </p>
                <p className="text-sm font-semibold leading-relaxed text-[#78350F] sm:text-base">
                  {lockedDayNotice <= 3
                    ? 'สมาชิกฟรีใช้งานได้ฟรีวันที่ 1 (1 ครั้ง / 20 ข้อ) · อัปเกรดเป็น สมาชิกพื้นฐาน 99 บ./เดือน เพื่อเปิดใช้ฟรี 3 วัน (วันที่ 1–3) หรือ VIP รายเดือน 999 บ./เดือน เพื่อปลดล็อกครบ 30 วัน (600 คำถาม) ค่ะ'
                    : 'วันที่ 4 ถึงวันที่ 30 (ครบ 600 คำถาม พร้อมติดตามพัฒนาการ 4 ระดับการสื่อสาร) ปลดล็อกเฉพาะสมาชิก VIP รายเดือน (999 บ./เดือน) หรือ VIP รายปี (6,999 บ./ปี) ค่ะ'}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onUpgradeClick}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B45309] to-[#D97706] px-5 text-sm font-extrabold text-white shadow-sm hover:from-[#92400E] hover:to-[#B45309]"
                >
                  <Crown className="h-4 w-4" />
                  <span>ดูแพ็กเกจอัปเกรดสมาชิก</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLockedDayNotice(null)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#D97706]/40 bg-white px-4 text-sm font-bold text-[#78350F] hover:bg-[#FEF3C7]"
                >
                  ปิดข้อความ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 1: OVERVIEW — 30-DAY CALENDAR & 4-LEVEL FRAMEWORK OVERVIEW        */}
        {/* ===================================================================== */}
        {activeTab === 'overview' && (
          <div className="mt-6 space-y-6">
            {/* 4 Snapshot Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <div className="rounded-2xl border-2 border-[#C4B5FD] bg-white p-4 shadow-xs">
                <p className="text-xs font-extrabold text-[#5B21B6] sm:text-sm">📅 ทำครบแล้ว</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#2E1065] tabular-nums sm:text-3xl">
                  {completedCount}{' '}
                  <span className="text-base font-bold text-[#6D28D9]">/ 30 วัน</span>
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#F9A8D4] bg-white p-4 shadow-xs">
                <p className="text-xs font-extrabold text-[#9D174D] sm:text-sm">✍️ ตอบสะสม</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#831843] tabular-nums sm:text-3xl">
                  {overallResult.answeredCount}{' '}
                  <span className="text-base font-bold text-[#BE185D]">/ {TOTAL_SOUL_QUESTIONS}</span>
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#6EE7B7] bg-white p-4 shadow-xs">
                <p className="text-xs font-extrabold text-[#047857] sm:text-sm">✨ คะแนนล่าสุด</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#064E3B] tabular-nums sm:text-3xl">
                  {overallResult.answeredCount > 0 ? `${overallResult.scorePercent} คะแนน` : 'รอเริ่ม'}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#FCD34D] bg-white p-4 shadow-xs">
                <p className="text-xs font-extrabold text-[#B45309] sm:text-sm">🧭 ระดับปัจจุบัน</p>
                <p className="mt-1 font-display text-lg font-extrabold text-[#78350F] sm:text-xl">
                  {overallResult.answeredCount > 0
                    ? `${overallResult.level.emoji} ${overallResult.level.shortTitle}`
                    : 'เริ่มวันที่ 1'}
                </p>
              </div>
            </div>

            {/* 30-Day Interactive Calendar Grid */}
            <div className="rounded-3xl border-2 border-[#D4C5F9] bg-white p-5 shadow-md sm:p-7">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-xl font-extrabold text-[#1F1047] sm:text-2xl">
                    🗓️ เลือกชุดเช็กใจประจำวัน (วันที่ 1 – วันที่ 30)
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#4C3D7A] sm:text-base">
                    วันละ 20 คำถาม ใช้เวลาทำสมาธิจดจ่อเพียง 3–5 นาที · จบแต่ละวันรับผลวิเคราะห์และชุดคำโปรแกรมจิตทันทีค่ะ
                  </p>
                </div>
                {overallResult.answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('report')}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#EEF2FF] px-4 text-sm font-extrabold text-[#3730A3] hover:bg-[#E0E7FF]"
                  >
                    <span>ดูผลวิเคราะห์ &amp; คำแนะนำ</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-6">
                {Array.from({ length: TOTAL_SOUL_DAYS }, (_, idx) => {
                  const day = idx + 1;
                  const isDone = progress.completedDays.includes(day);
                  const answeredInDay = getDayAnsweredCount(day);
                  const isInProgress = !isDone && answeredInDay > 0;
                  const isLocked = day > maxAllowedDays;
                  const isNextSuggested = day === recommendedNextDay && !isLocked && !isDone;
                  const dayStat = isDone
                    ? completedDaySummaries.find((s) => s.day === day)
                    : undefined;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleOpenDay(day)}
                      className={`group relative flex min-h-[96px] flex-col justify-between rounded-2xl border-2 p-3 text-left transition-all active:scale-[0.98] ${
                        isDone
                          ? 'border-[#10B981] bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] text-[#064E3B] shadow-xs'
                          : isNextSuggested
                            ? 'border-[#6D28D9] bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white shadow-md ring-2 ring-[#DDD6FE]'
                            : isInProgress
                              ? 'border-[#3B82F6] bg-[#EFF6FF] text-[#1E3A8A]'
                              : isLocked
                                ? 'border-[#E5DFF5] bg-[#F8F6FC] text-[#6B5F8F] hover:border-[#F59E0B] hover:bg-[#FFFBEB]'
                                : 'border-[#D8CCF7] bg-[#FAF8FF] text-[#2B145F] hover:border-[#7C3AED] hover:bg-[#F3EEFF]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-base font-extrabold tabular-nums">
                          วันที่ {day}
                        </span>
                        <span className="text-base" aria-hidden="true">
                          {isDone
                            ? dayStat?.level.emoji || '✅'
                            : isLocked
                              ? '🔒'
                              : isNextSuggested
                                ? '✨'
                                : isInProgress
                                  ? '📝'
                                  : '🪷'}
                        </span>
                      </div>

                      <div className="mt-2">
                        {isDone && dayStat ? (
                          <p className="text-xs font-extrabold text-[#047857] tabular-nums">
                            {dayStat.scorePercent} คะแนน · {dayStat.level.shortTitle}
                          </p>
                        ) : isLocked ? (
                          <p className="text-xs font-extrabold text-[#B45309]">
                            {day <= 3 ? 'พื้นฐาน 99+' : 'VIP เท่านั้น'}
                          </p>
                        ) : isInProgress ? (
                          <p className="text-xs font-extrabold text-[#1D4ED8] tabular-nums">
                            ทำต่อ {answeredInDay}/20
                          </p>
                        ) : (
                          <p
                            className={`text-xs font-bold ${
                              isNextSuggested ? 'text-[#FFE89E]' : 'text-[#5B21B6]'
                            }`}
                          >
                            {day === 1 ? 'ฟรี 20 ข้อ' : 'พร้อมทำ 20 ข้อ'}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brief Preview of the 4 Inner Communication Levels */}
            <div className="rounded-3xl border-2 border-[#E2D6FA] bg-white p-5 shadow-sm sm:p-7">
              <h3 className="font-display text-lg font-extrabold text-[#1F1047] sm:text-xl">
                🧭 เกณฑ์ประเมินสภาวะการสื่อสารภายใน 4 ระดับ (คะแนน 0–100)
              </h3>
              <p className="mt-1 text-sm font-medium text-[#4C3D7A] sm:text-base">
                แบบประเมินนี้ไม่ได้วัดว่าใครถูกหรือผิด แต่ช่วยให้คุณ “ตระหนักรู้สภาวะใจของตัวเองตามความเป็นจริง” เพื่อรับชุดคำโปรแกรมจิตและแนวทางดูแลใจที่ตรงจุดที่สุดค่ะ
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {COMMUNICATION_LEVELS.map((lv) => (
                  <div
                    key={lv.id}
                    className={`rounded-2xl border-2 ${lv.borderColor} ${lv.softBg} p-4`}
                  >
                    <p className="text-2xl" aria-hidden="true">
                      {lv.emoji}
                    </p>
                    <p className={`mt-1.5 font-display text-base font-extrabold ${lv.textDark}`}>
                      ระดับ {lv.levelNumber}: {lv.shortTitle}
                    </p>
                    <p className="text-xs font-extrabold text-[#5B527A] tabular-nums">
                      ช่วงคะแนน {lv.minScore}–{lv.maxScore} คะแนน
                    </p>
                    <p className="mt-2 text-xs font-medium leading-relaxed text-[#3B2E66]">
                      {lv.tagline}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 2: BLIND MEDITATIVE 20-QUESTION QUIZ (NO CATEGORY SPOILERS!)      */}
        {/* ===================================================================== */}
        {activeTab === 'quiz' && (
          <div className="mt-6">
            {justFinishedDay === selectedDay ? (
              <UnifiedSoulResultCard
                result={dayResult}
                headingLabel={`🎉 บันทึกผลเช็กใจครบ 20 ข้อแล้ว · ชุดวันที่ ${selectedDay} / 30`}
                dayNumber={selectedDay}
                maxAllowedDays={maxAllowedDays}
                onNavigateSection={onNavigateSection}
                onOpenNextDay={handleOpenDay}
                onBackToCalendar={() => {
                  setJustFinishedDay(null);
                  setActiveTab('overview');
                }}
                isFullVip={isFullVip}
                completedCount={completedCount}
                onStartNewCycle={handleStartNewCycle}
              />
            ) : currentQuestion ? (
              <div className="mx-auto max-w-[780px] overflow-hidden rounded-3xl border-2 border-[#C4B5FD] bg-white shadow-xl">
                {/* Serene Illustrated Header — ZERO Category Name Shown */}
                <div className="relative overflow-hidden bg-[#220E4A] px-5 py-5 text-white sm:px-7">
                  <img
                    src={currentQuestion.visualImageUrl}
                    alt="ภาพประกอบสมาธิเช็กใจจิตเดิมแท้"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full scale-105 object-cover opacity-35"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#230B4E]/90 via-[#3E187C]/82 to-[#19285E]/88" />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveTab('overview')}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-white/18 px-3 text-xs font-extrabold text-white hover:bg-white/28 sm:text-sm"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>ตาราง 30 วัน</span>
                      </button>
                      <p className="font-display text-sm font-extrabold text-[#FFE89E] tabular-nums sm:text-base">
                        ชุดวันที่ {selectedDay} · ข้อที่ {questionIdx + 1} / {QUESTIONS_PER_SOUL_DAY}
                      </p>
                    </div>

                    <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-black/30">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FDE047] via-[#F59E0B] to-[#34D399] transition-all duration-200"
                        style={{
                          width: `${Math.round(((questionIdx + 1) / QUESTIONS_PER_SOUL_DAY) * 100)}%`,
                        }}
                      />
                    </div>

                    <p className="mt-3 text-xs font-bold text-[#EFE7FF] sm:text-sm">
                      🪷 หยุดนิ่ง หายใจสบายๆ แล้วเลือกคำตอบที่ตรงกับความรู้สึกแรกของคุณที่สุด — ไม่มีข้อถูกหรือผิดนะคะ
                    </p>
                  </div>
                </div>

                {/* Question Prompt & 4 Shuffled Non-Guessable Choices */}
                <div className="p-5 sm:p-7">
                  <div className="rounded-2xl border-2 border-[#D8CCF7] bg-gradient-to-br from-[#FAF7FF] to-[#F3EEFF] px-5 py-5 sm:px-6 sm:py-6">
                    <p className="text-sm font-extrabold text-[#5B21B6] sm:text-base">
                      {currentQuestion.leadIn}
                    </p>
                    <p className="mt-2 font-display text-lg font-extrabold leading-relaxed text-[#140E33] sm:text-2xl">
                      {currentQuestion.prompt}
                    </p>
                  </div>

                  {/* 4 Shuffled Natural Choices (Neutral Styling so Order/Color Never Hints at Score) */}
                  <div className="mt-5 space-y-3">
                    {currentQuestion.choices.map((choice) => {
                      const isSelected = currentSelectedLevel === choice.levelScore;
                      return (
                        <button
                          key={choice.choiceKey}
                          type="button"
                          onClick={() => handleSelectChoice(choice.levelScore)}
                          className={`flex min-h-[68px] w-full items-start gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left transition-all active:scale-[0.99] sm:items-center ${
                            isSelected
                              ? 'border-[#5B21B6] bg-[#F3EEFF] text-[#240B52] shadow-sm'
                              : 'border-[#DDD6F5] bg-white text-[#1C1440] hover:border-[#8B5CF6] hover:bg-[#FAF8FF]'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-base font-extrabold sm:mt-0 ${
                              isSelected
                                ? 'bg-[#5B21B6] text-[#FFE89E]'
                                : 'bg-[#EFEAFD] text-[#4C1D95]'
                            }`}
                          >
                            {choice.choiceKey}
                          </span>
                          <span className="min-w-0 flex-1 font-display text-base font-bold leading-relaxed sm:text-lg">
                            {choice.text}
                          </span>
                          <span
                            className={`mt-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 sm:mt-0 ${
                              isSelected
                                ? 'border-transparent bg-[#5B21B6] text-white'
                                : 'border-[#CFC5EE] bg-white'
                            }`}
                          >
                            {isSelected && <CheckCircle2 className="h-4 w-4" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Bottom Step Navigation */}
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#ECE6FA] pt-4">
                    <button
                      type="button"
                      disabled={questionIdx === 0}
                      onClick={() => setQuestionIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex min-h-[46px] items-center gap-1 rounded-xl border border-[#D4C5F9] bg-white px-4 text-sm font-extrabold text-[#3B1578] disabled:opacity-40 hover:bg-[#F5F0FF]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>ข้อก่อนหน้า</span>
                    </button>

                    <span className="text-xs font-extrabold text-[#5B21B6] tabular-nums sm:text-sm">
                      ตอบแล้ว {currentDayAnsweredCount} / {QUESTIONS_PER_SOUL_DAY} ข้อ
                    </span>

                    {questionIdx < dayQuestions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestionIdx((i) => Math.min(dayQuestions.length - 1, i + 1))
                        }
                        className="inline-flex min-h-[46px] items-center gap-1 rounded-xl bg-[#5B21B6] px-4 text-sm font-extrabold text-white hover:bg-[#4C1D95]"
                      >
                        <span>ข้อถัดไป</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={currentDayAnsweredCount < QUESTIONS_PER_SOUL_DAY}
                        onClick={() => setJustFinishedDay(selectedDay)}
                        className="inline-flex min-h-[46px] items-center gap-1 rounded-xl bg-[#059669] px-5 text-sm font-extrabold text-white disabled:opacity-40 hover:bg-[#047857]"
                      >
                        <span>ประมวลผลสรุป</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 3: UNIFIED RESULT & MULTI-DAY EVOLUTION TIMELINE                  */}
        {/* ===================================================================== */}
        {activeTab === 'report' && (
          <div className="mt-6 space-y-6">
            {overallResult.answeredCount === 0 ? (
              <div className="rounded-3xl border-2 border-[#D4C5F9] bg-white p-8 text-center shadow-sm">
                <p className="text-4xl">🪷</p>
                <h3 className="mt-3 font-display text-xl font-extrabold text-[#2E1065] sm:text-2xl">
                  ยังไม่มีผลประเมินในรอบนี้ค่ะ
                </h3>
                <p className="mx-auto mt-2 max-w-lg text-base font-medium text-[#524680]">
                  เริ่มทำชุดวันที่ 1 เพียง 20 ข้อ (ฟรี) เพื่อดูคะแนนระดับสภาวะการสื่อสารของคุณ พร้อมรับชุดคำโปรแกรมจิตจากวงแสงลมหายใจไปฝึกทันทีค่ะ
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenDay(1)}
                  className="mt-5 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-7 text-base font-extrabold text-white shadow-md hover:opacity-95"
                >
                  <Sparkles className="h-5 w-5" />
                  <span>เริ่มทำวันที่ 1 (20 ข้อ) ฟรีทันที</span>
                </button>
              </div>
            ) : (
              <>
                <UnifiedSoulResultCard
                  result={overallResult}
                  headingLabel={`✨ ผลวิเคราะห์ภาพรวมของคุณ (รอบที่ ${progress.cycleNumber} · ตอบแล้ว ${overallResult.answeredCount} ข้อ · ครบ ${completedCount} วัน)`}
                  dayNumber={recommendedNextDay > 1 ? recommendedNextDay - 1 : 1}
                  maxAllowedDays={maxAllowedDays}
                  onNavigateSection={onNavigateSection}
                  onOpenNextDay={handleOpenDay}
                  onBackToCalendar={() => setActiveTab('overview')}
                  isFullVip={isFullVip}
                  completedCount={completedCount}
                  onStartNewCycle={handleStartNewCycle}
                />

                {/* Daily Progress History Strip (when user completes 1+ days) */}
                {completedDaySummaries.length > 0 && (
                  <div className="rounded-3xl border-2 border-[#D4C5F9] bg-white p-5 shadow-sm sm:p-7">
                    <h4 className="font-display text-lg font-extrabold text-[#1F1047] sm:text-xl">
                      📈 เส้นทางพัฒนาการคะแนนรายวันของคุณ ({completedDaySummaries.length} / 30 วัน)
                    </h4>
                    <p className="mt-1 text-sm font-medium text-[#4C3D7A]">
                      แตะวันที่ทำเสร็จแล้วเพื่อทบทวนคำตอบ หรือสังเกตการขยับขึ้นของระดับสภาวะใจในแต่ละวันค่ะ
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
                      {completedDaySummaries.map((item) => (
                        <button
                          key={item.day}
                          type="button"
                          onClick={() => {
                            setSelectedDay(item.day);
                            setJustFinishedDay(item.day);
                            setActiveTab('quiz');
                          }}
                          className={`rounded-2xl border-2 ${item.level.borderColor} ${item.level.softBg} p-3 text-left transition-transform hover:-translate-y-0.5`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-[#4C1D95] tabular-nums">
                              วันที่ {item.day}
                            </span>
                            <span aria-hidden="true">{item.level.emoji}</span>
                          </div>
                          <p className="mt-1 font-display text-xl font-extrabold text-[#1F1047] tabular-nums">
                            {item.scorePercent}{' '}
                            <span className="text-xs font-bold text-[#5B527A]">คะแนน</span>
                          </p>
                          <p className={`text-xs font-extrabold ${item.level.textDark}`}>
                            {item.level.shortTitle}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
