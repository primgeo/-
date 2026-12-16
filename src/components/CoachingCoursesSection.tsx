import React from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Heart,
  MessageCircle,
  PhoneCall,
  PlayCircle,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  COACHING_LINKS,
  PRIVATE_COACH_ONE_ON_ONE,
  SELF_LOVE_COURSE,
  THREE_DAY_COURSE,
} from '../data/coachingCoursesData';

export const CoachingCoursesSection: React.FC = () => {
  const scrollToSubCard = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="coaching-courses"
      className="theme-coaching scroll-mt-28 border-b-2 border-[#D792D2] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Section Header Banner */}
        <div className="overflow-hidden rounded-2xl border-2 border-[#D4C7F4] bg-white shadow-xs">
          <div className="bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7D] px-5 py-3 text-white sm:px-7">
            <p className="text-xs font-extrabold tracking-wide text-[#FFE89E] sm:text-sm">
              หลักสูตรโค้ชชิ่งและคอร์สพัฒนาตนเอง · โดย อาจารย์วนีย์ณัท เจริญพันธ์ (NLP Master Coach)
            </p>
          </div>

          <div className="flex flex-col gap-5 px-5 py-6 sm:px-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-[#1A1342] sm:text-4xl">
                <span className="text-[#7A1FA2]">คอร์สรักตัวเอง</span>{' '}
                <span className="text-[#1A1342]">&amp;</span>{' '}
                <span className="text-[#0F6E7A]">หลักสูตรโค้ชชิ่ง</span>
              </h2>
              <p className="mt-1.5 text-sm font-bold text-[#6E188F] sm:text-base">
                รักตัวเอง / หลักสูตร 3 Day / Private Coach
              </p>
              <p className="mt-2 text-sm font-medium leading-relaxed text-[#3F366B] sm:text-base">
                ออกแบบเพื่อปลดล็อกปมในอดีต เปลี่ยนพลังงานลบเป็นพลังบวก และสร้างความรักความศรัทธาในตัวเองอย่างยั่งยืน —{' '}
                <strong className="font-extrabold text-[#7A1FA2]">
                  “{THREE_DAY_COURSE.motto}”
                </strong>
              </p>
            </div>

            {/* Quick Jump Bar to All 3 Courses + Video Reviews */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => scrollToSubCard(SELF_LOVE_COURSE.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#D49FE3] bg-[#FDF5FF] px-3.5 text-xs font-extrabold text-[#6E188F] transition-colors hover:bg-[#F5E3FA] whitespace-nowrap"
              >
                <span>01 คอร์สรักตัวเอง</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSubCard(THREE_DAY_COURSE.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#5D33B3] bg-[#F3EEFF] px-3.5 text-xs font-extrabold text-[#3B1578] transition-colors hover:bg-[#E7DCFF] whitespace-nowrap"
              >
                <span>02 หลักสูตร 3 Day</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSubCard(PRIVATE_COACH_ONE_ON_ONE.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#16818F] bg-[#E5F7F9] px-3.5 text-xs font-extrabold text-[#0F5963] transition-colors hover:bg-[#D1EFF4] whitespace-nowrap"
              >
                <span>03 Private Coach 1:1</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSubCard('coaching-video-reviews')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#E5A93B] bg-[#FFF9EB] px-3.5 text-xs font-extrabold text-[#8A4B00] transition-colors hover:bg-[#FEF0CE] whitespace-nowrap"
              >
                <PlayCircle className="h-4 w-4 text-[#C26A00]" />
                <span>รีวิววิดีโอ</span>
              </button>
            </div>
          </div>
        </div>

        {/* ==================== COURSE 01: คอร์สรักตัวเอง ==================== */}
        <article
          id={SELF_LOVE_COURSE.id}
          className="mt-8 scroll-mt-32 overflow-hidden rounded-2xl border-2 border-[#D49FE3] bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#5D1C8C] via-[#7A1FA2] to-[#A130A8] px-6 py-4 text-white sm:px-8">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 font-display text-base font-extrabold text-[#FFE89E]">
                {SELF_LOVE_COURSE.code}
              </span>
              <div>
                <p className="text-xs font-bold text-[#FFE89E]">หลักสูตรโค้ชชิ่งที่ 1</p>
                <h3 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {SELF_LOVE_COURSE.title}
                </h3>
              </div>
            </div>

            <div className="rounded-xl bg-white/15 px-4 py-2 text-right">
              <p className="text-[11px] font-bold text-[#F5DDFB]">รูปแบบกลุ่ม (4–10 ท่าน)</p>
              <p className="font-display text-xl font-extrabold text-[#FFE89E] tabular-nums">
                {SELF_LOVE_COURSE.groupPriceLabel}
              </p>
            </div>
          </div>

          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
            {/* Left Photo & Pricing Comparison */}
            <div className="space-y-5 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border-2 border-[#E5D4F2] bg-[#FAF6FE]">
                <img
                  src={SELF_LOVE_COURSE.imageUrl}
                  alt="บรรยากาศการอบรมคอร์สรักตัวเอง โดยอาจารย์วนีย์ณัท"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="bg-[#FAF4FE] px-4 py-2.5 text-xs font-semibold text-[#5E288A]">
                  ภาพบรรยากาศจริง คอร์สอบรม “รักตัวเอง” โดยอาจารย์วนีย์ณัท เจริญพันธ์
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="rounded-xl border-2 border-[#D9B6EC] bg-[#FDF7FF] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#7A1FA2]">
                    <Users className="h-4 w-4" />
                    <span>เรียนเป็นกลุ่ม (4–10 ท่าน)</span>
                  </div>
                  <p className="mt-1 font-display text-2xl font-extrabold text-[#240D48] tabular-nums">
                    45,000 บาท <span className="text-sm font-semibold text-[#664A88]">/ ต่อครั้ง</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#4F3B6E]">
                    {SELF_LOVE_COURSE.groupSizeLabel}
                  </p>
                  <p className="mt-2 rounded-lg border border-[#E5C9F4] bg-white/90 px-3 py-2 text-xs font-semibold leading-relaxed text-[#5E1A80]">
                    {SELF_LOVE_COURSE.groupScheduleNote}
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#C5CEF7] bg-[#F5F7FF] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B3696]">
                    <UserCheck className="h-4 w-4" />
                    <span>เรียนคนเดียว (ส่วนตัว 1 ท่าน)</span>
                  </div>
                  <p className="mt-1 font-display text-2xl font-extrabold text-[#1A1442] tabular-nums">
                    29,000 บาท <span className="text-sm font-semibold text-[#55508C]">/ ท่าน</span>
                  </p>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-[#3F3B70]">
                    {SELF_LOVE_COURSE.soloNote}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Full Details */}
            <div className="flex flex-col justify-between space-y-6 lg:col-span-7">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DFC7F2] bg-[#FAF6FF] px-4 py-3 text-sm font-bold text-[#4E1B7A]">
                  <Clock className="h-5 w-5 shrink-0 text-[#7A1FA2]" />
                  <span>{SELF_LOVE_COURSE.durationLabel}</span>
                </div>

                <div>
                  <p className="text-xs font-extrabold tracking-wide text-[#7A1FA2]">
                    รายละเอียดการอบรม
                  </p>
                  <p className="mt-2 text-base font-medium leading-[1.9] text-[#22174A]">
                    {SELF_LOVE_COURSE.summaryText}
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#E4D8F8] bg-[#FCFAFF] p-5">
                  <p className="text-sm font-extrabold text-[#3B1578]">
                    หัวใจสำคัญที่จะได้เรียนรู้และลงมือฝึกใน 6 ชั่วโมง
                  </p>
                  <ul className="mt-3.5 space-y-2.5">
                    {SELF_LOVE_COURSE.learningTopics.map((topic, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-[#291E59] sm:text-[15px]"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1FA2]" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t-2 border-[#EFE8FA] pt-5">
                <a
                  href={COACHING_LINKS.lineOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prism-gradient-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-extrabold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>สอบถาม / นัดวันกับอาจารย์ทาง LINE {COACHING_LINKS.lineOfficialLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => scrollToSubCard('coaching-video-reviews')}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#D49FE3] bg-[#FDF5FF] px-5 text-sm font-bold text-[#6E188F] transition-colors hover:bg-[#F5E3FA] whitespace-nowrap"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>ดูวิดีโอรีวิวคอร์สรักตัวเอง</span>
                </button>
              </div>
            </div>
          </div>
        </article>

        {/* ==================== COURSE 02: หลักสูตร 3 Day (ผ่าน Call LINE) ==================== */}
        <article
          id={THREE_DAY_COURSE.id}
          className="mt-8 scroll-mt-32 overflow-hidden rounded-2xl border-2 border-[#6D47C7] bg-white shadow-md"
        >
          {/* Flagship Banner */}
          <div className="bg-gradient-to-br from-[#211554] via-[#4A258C] to-[#0E6A78] px-6 py-6 text-white sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 font-display text-lg font-extrabold text-[#FFE89E]">
                  {THREE_DAY_COURSE.code}
                </span>
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFE89E]">
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>หลักสูตรเจาะลึกเข้มข้น · โค้ชชิ่งส่วนตัวผ่าน Call LINE</span>
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {THREE_DAY_COURSE.title}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#DCF6F9]">
                    {THREE_DAY_COURSE.subtitle}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#FFE89E]/45 bg-white/12 px-5 py-3 text-right">
                <p className="text-xs font-bold text-[#D9F4F7]">ราคาคอร์สครบทั้ง 3 วัน + ติดตามผล 7 วัน</p>
                <p className="mt-0.5 font-display text-3xl font-extrabold text-[#FFE89E] tabular-nums">
                  {THREE_DAY_COURSE.priceLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-7 p-6 sm:p-8">
            {/* Day 1 / Day 2 / Day 3 Full Unabridged Curriculum */}
            <div>
              <p className="text-sm font-extrabold text-[#4A258C] sm:text-base">
                โครงสร้างเนื้อหาการโค้ชครบทั้ง 3 วัน (12–15 ชั่วโมง)
              </p>

              <div className="mt-4 grid gap-5 lg:grid-cols-3">
                {THREE_DAY_COURSE.days.map((day) => (
                  <div
                    key={day.dayLabel}
                    className={`flex flex-col overflow-hidden rounded-2xl border-2 ${day.borderClass} ${day.surfaceClass}`}
                  >
                    <div className={`${day.accentBg} px-5 py-3.5 text-white`}>
                      <span className="text-xs font-extrabold tracking-wide text-[#FFE89E] uppercase">
                        {day.dayLabel}
                      </span>
                      <h4 className="mt-0.5 font-display text-base font-extrabold leading-snug text-white">
                        {day.title}
                      </h4>
                    </div>
                    <div className="flex-1 p-5">
                      <p className="text-sm font-medium leading-[1.9] text-[#1D1645] sm:text-[15px]">
                        {day.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Duration, Study Method & 7-Day Follow-up Highlights */}
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border-2 border-[#C5CEF7] bg-[#F5F7FF] p-5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#2B3696]">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>ระยะเวลาการเรียน</span>
                </div>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#211C54]">
                  {THREE_DAY_COURSE.hoursNote}
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[#E7C677] bg-[#FFFBF0] p-5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#8A4B00]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#C26A00]" />
                  <span>ติดตามผลลัพธ์ต่อเนื่อง 7 วัน</span>
                </div>
                <p className="mt-2 text-sm font-bold leading-relaxed text-[#4F2D00]">
                  {THREE_DAY_COURSE.followUpHighlight}
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[#7ED0D8] bg-[#ECF9FA] p-5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F6E7A]">
                  <CalendarCheck className="h-4 w-4 shrink-0" />
                  <span>วิธีการเรียน & การบ้าน</span>
                </div>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#0E3940]">
                  {THREE_DAY_COURSE.studyMethod}
                </p>
                <div className="mt-3 space-y-2 border-t border-[#BDE6EA] pt-3">
                  <p className="flex items-start gap-2 text-xs font-bold leading-relaxed text-[#0B4F59] sm:text-[13px]">
                    <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6E7A]" />
                    <span>{THREE_DAY_COURSE.homeworkNote}</span>
                  </p>
                  <p className="flex items-start gap-2 text-xs font-bold leading-relaxed text-[#5D1C8C] sm:text-[13px]">
                    <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1FA2]" />
                    <span>{THREE_DAY_COURSE.scheduleConsultNote}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* 9 Complete Outcomes */}
            <div className="overflow-hidden rounded-2xl border-2 border-[#D4C7F4] bg-[#FAF8FF]">
              <div className="bg-[#3B1F7A] px-5 py-3 text-white sm:px-6">
                <p className="text-sm font-extrabold text-[#FFE89E] sm:text-base">
                  ผลลัพธ์ที่จะได้รับจากหลักสูตร 3 Day (ครบทั้ง 9 ด้าน)
                </p>
              </div>
              <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
                {THREE_DAY_COURSE.outcomes.map((outcome, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-[#E3DBF7] bg-white px-4 py-3"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5D33B3] text-[11px] font-extrabold text-[#FFE89E] tabular-nums">
                      {idx + 1}
                    </span>
                    <p className="text-sm font-semibold leading-relaxed text-[#221850]">{outcome}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Motto & Google Form Registration Callout */}
            <div className="rounded-2xl border-2 border-[#C77CD9] bg-gradient-to-r from-[#FDF4FF] via-[#FFFBF2] to-[#EDF9FA] p-6 text-center">
              <p className="inline-flex items-center justify-center gap-2 font-display text-xl font-extrabold text-[#6E188F] sm:text-2xl">
                <Heart className="h-5 w-5 fill-[#B034B8] text-[#B034B8]" />
                <span>“{THREE_DAY_COURSE.motto}”</span>
                <Heart className="h-5 w-5 fill-[#B034B8] text-[#B034B8]" />
              </p>
              <p className="mx-auto mt-2.5 max-w-2xl text-sm font-semibold leading-relaxed text-[#35265E] sm:text-base">
                {THREE_DAY_COURSE.registrationInstruction}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={COACHING_LINKS.googleFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prism-gradient-btn inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-extrabold text-white shadow-md transition-transform hover:scale-[1.01] whitespace-nowrap sm:text-base"
                >
                  <ClipboardList className="h-5 w-5" />
                  <span>ลงทะเบียนยืนยันใน Google Form</span>
                  <ExternalLink className="h-4 w-4" />
                </a>

                <a
                  href={COACHING_LINKS.lineOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#0F6E7A] bg-white px-5 text-sm font-bold text-[#0F5963] transition-colors hover:bg-[#E7F8FA] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>สอบถามตารางวันเรียนทาง LINE {COACHING_LINKS.lineOfficialLabel}</span>
                </a>
              </div>
            </div>
          </div>
        </article>

        {/* ==================== COURSE 03: Coaching One on One (Private Coach) ==================== */}
        <article
          id={PRIVATE_COACH_ONE_ON_ONE.id}
          className="mt-8 scroll-mt-32 overflow-hidden rounded-2xl border-2 border-[#6BC2CC] bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#134E5E] via-[#0F6E7A] to-[#1D7E8C] px-6 py-4 text-white sm:px-8">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 font-display text-base font-extrabold text-[#FFE89E]">
                {PRIVATE_COACH_ONE_ON_ONE.code}
              </span>
              <div>
                <p className="text-xs font-bold text-[#FFE89E]">หลักสูตรโค้ชชิ่งที่ 3 · เฉพาะบุคคล</p>
                <h3 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {PRIVATE_COACH_ONE_ON_ONE.title}
                </h3>
              </div>
            </div>

            <div className="rounded-xl bg-white/15 px-4 py-2 text-right">
              <p className="text-xs font-extrabold text-[#FFE89E]">
                {PRIVATE_COACH_ONE_ON_ONE.pricingLabel}
              </p>
            </div>
          </div>

          <div className="grid gap-7 p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border-2 border-[#D4EBF0] bg-[#F2FAFB] p-5">
                <p className="text-xs font-extrabold tracking-wide text-[#0F6E7A]">
                  เหมาะสำหรับใคร?
                </p>
                <p className="mt-2 text-sm font-medium leading-[1.9] text-[#113940] sm:text-base">
                  {PRIVATE_COACH_ONE_ON_ONE.suitableForParagraph}
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[#D4C7F4] bg-[#FAF7FF] p-5">
                <p className="text-xs font-extrabold tracking-wide text-[#5D33B3]">
                  กระบวนการเจาะลึกถึง “รากของปัญหา”
                </p>
                <p className="mt-2 text-sm font-semibold leading-[1.9] text-[#241654] sm:text-base">
                  {PRIVATE_COACH_ONE_ON_ONE.methodologyParagraph}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5D5F5] bg-white p-5">
                <p className="text-xs font-extrabold tracking-wide text-[#8E24AA]">
                  ขั้นตอนการเริ่มต้นและวางแผนการโค้ช
                </p>
                <p className="mt-2 text-sm font-medium leading-[1.9] text-[#35275E] sm:text-base">
                  {PRIVATE_COACH_ONE_ON_ONE.consultationParagraph}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border-2 border-[#B9E2E8] bg-gradient-to-b from-[#F1FAFB] to-[#FAF7FF] p-6 lg:col-span-5">
              <div>
                <p className="text-xs font-extrabold tracking-wide text-[#0F6E7A]">
                  จุดเด่นของ Private Coach 1 ต่อ 1
                </p>
                <h4 className="mt-1 font-display text-xl font-extrabold text-[#123940]">
                  พื้นที่ปลอดภัยที่เข้าใจคุณอย่างแท้จริง
                </h4>
                <ul className="mt-4 space-y-3">
                  {PRIVATE_COACH_ONE_ON_ONE.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-[#18444C]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6E7A]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-[#CBE7EC] pt-5">
                <a
                  href={COACHING_LINKS.lineOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prism-gradient-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>นัดเวลาพูดคุยส่วนตัวกับอาจารย์ก่อนตัดสินใจ</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={COACHING_LINKS.googleFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#5D33B3] bg-white px-4 text-xs font-bold text-[#3B1578] transition-colors hover:bg-[#F4EEFF] whitespace-nowrap sm:text-sm"
                >
                  <ClipboardList className="h-4 w-4" />
                  <span>หรือกรอกแบบฟอร์มข้อมูลเบื้องต้น (Google Form)</span>
                </a>
              </div>
            </div>
          </div>
        </article>

        {/* ==================== VIDEO REVIEWS PLAYLIST (YouTube) ==================== */}
        <div
          id="coaching-video-reviews"
          className="mt-10 scroll-mt-32 overflow-hidden rounded-2xl border-2 border-[#D4C7F4] bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7D] px-6 py-4 text-white sm:px-8">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#FFE89E]">
                เสียงตอบรับและบรรยากาศจริงจากผู้เรียน
              </p>
              <h3 className="mt-0.5 font-display text-xl font-extrabold text-white sm:text-2xl">
                รีวิววิดีโอคอร์สรักตัวเอง (YouTube Playlist)
              </h3>
            </div>
            <a
              href={COACHING_LINKS.youtubePlaylistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-extrabold text-[#5B1B88] shadow-xs transition-colors hover:bg-[#F9EEFF] whitespace-nowrap sm:text-sm"
            >
              <PlayCircle className="h-4 w-4 text-[#C62828]" />
              <span>เปิดดูครบทุกคลิปบน YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid items-center gap-7 p-6 sm:p-8 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border-2 border-[#DDD6F5] bg-[#140F2D] shadow-md lg:col-span-7">
              <div className="aspect-video w-full">
                <iframe
                  src={COACHING_LINKS.youtubeEmbedUrl}
                  title="เพลย์ลิสต์รีวิววิดีโอคอร์สรักตัวเอง โดยอาจารย์วนีย์ณัท จิตเดิมแท้"
                  className="h-full w-full"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-extrabold tracking-wide text-[#7A1FA2]">
                ชมเรื่องราวจริงหลังผ่านการอบรม
              </p>
              <h4 className="font-display text-2xl font-extrabold text-[#1A1342]">
                ความเปลี่ยนแปลงที่เกิดขึ้นจริงของผู้เรียนคอร์สรักตัวเอง
              </h4>
              <p className="text-sm font-medium leading-relaxed text-[#433A70] sm:text-base">
                รับชมคลิปแบ่งปันประสบการณ์ ความรู้สึก และผลลัพธ์หลังเข้าอบรมคอร์สรักตัวเองกับอาจารย์วนีย์ณัทได้โดยตรงจากเพลย์ลิสต์ YouTube ด้านข้าง (สามารถกดปุ่มมุมขวาบนของวิดีโอเพื่อเลือกดูคลิปถัดไปในเพลย์ลิสต์ได้ทันทีค่ะ)
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <a
                  href={COACHING_LINKS.youtubePlaylistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-xs whitespace-nowrap"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>ดูเพลย์ลิสต์เต็มบน YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
