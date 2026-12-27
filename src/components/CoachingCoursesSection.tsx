import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  ExternalLink,
  Heart,
  MessageCircle,
  PhoneCall,
  PlayCircle,
  Quote,
  Sparkles,
  UserCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  COACHING_LINKS,
  COACHING_RESULT_VIDEOS,
  CoachingVideoResource,
  PRIVATE_COACH_ONE_ON_ONE,
  SELF_LOVE_COURSE,
  SELF_LOVE_WORKSHOP_PHOTOS,
  THREE_DAY_AFTER_FEEDBACKS,
  THREE_DAY_BEFORE_PROBLEMS,
  THREE_DAY_COURSE,
  THREE_DAY_IMMEDIATE_SIX_RESULTS,
  ThreeDayProblemCategory,
} from '../data/coachingCoursesData';

export const CoachingCoursesSection: React.FC = () => {
  const [selectedSelfLovePhotoIdx, setSelectedSelfLovePhotoIdx] = useState<number>(0);
  const [lightboxPhotoIdx, setLightboxPhotoIdx] = useState<number | null>(null);
  const [activeVideoId, setActiveVideoId] =
    useState<CoachingVideoResource['id']>('self-love-playlist');
  const [reviewViewTab, setReviewViewTab] = useState<'after' | 'before'>('after');
  const [showAllFeedbacks, setShowAllFeedbacks] = useState(false);
  const [selectedProblemCategory, setSelectedProblemCategory] = useState<
    'all' | ThreeDayProblemCategory['id']
  >('love');

  const scrollToSubCard = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openVideoTheater = (videoId: CoachingVideoResource['id']) => {
    setActiveVideoId(videoId);
    scrollToSubCard('coaching-video-reviews');
  };

  const activePhoto =
    SELF_LOVE_WORKSHOP_PHOTOS[selectedSelfLovePhotoIdx] ?? SELF_LOVE_WORKSHOP_PHOTOS[0];
  const activeVideo =
    COACHING_RESULT_VIDEOS.find((v) => v.id === activeVideoId) ?? COACHING_RESULT_VIDEOS[0];

  const visibleFeedbacks = showAllFeedbacks
    ? THREE_DAY_AFTER_FEEDBACKS
    : THREE_DAY_AFTER_FEEDBACKS.filter((item) => item.featured);

  const visibleProblemCategories =
    selectedProblemCategory === 'all'
      ? THREE_DAY_BEFORE_PROBLEMS
      : THREE_DAY_BEFORE_PROBLEMS.filter((cat) => cat.id === selectedProblemCategory);

  useEffect(() => {
    if (lightboxPhotoIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhotoIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxPhotoIdx((prev) =>
          prev === null ? null : (prev + 1) % SELF_LOVE_WORKSHOP_PHOTOS.length,
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxPhotoIdx((prev) =>
          prev === null
            ? null
            : (prev - 1 + SELF_LOVE_WORKSHOP_PHOTOS.length) % SELF_LOVE_WORKSHOP_PHOTOS.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhotoIdx]);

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
                รักตัวเอง · อบรมองค์กร · หลักสูตร 3 Day · Power of Love · Private Coach
              </p>
              <p className="mt-2 text-sm font-medium leading-relaxed text-[#3F366B] sm:text-base">
                ออกแบบเพื่อปลดล็อกปมในอดีต เปลี่ยนพลังงานลบเป็นพลังบวก และสร้างความรักความศรัทธาในตัวเองอย่างยั่งยืน —{' '}
                <strong className="font-extrabold text-[#7A1FA2]">
                  “{THREE_DAY_COURSE.motto}”
                </strong>
              </p>
            </div>

            {/* Quick Jump Bar to All Courses + Reviews + Video Results */}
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
                onClick={() => scrollToSubCard('three-day-real-reviews')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#A855F7] bg-[#FAF5FF] px-3.5 text-xs font-extrabold text-[#6B21A8] transition-colors hover:bg-[#F3E8FF] whitespace-nowrap"
              >
                <span>รีวิวจริง 3 Day</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSubCard(PRIVATE_COACH_ONE_ON_ONE.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#16818F] bg-[#E5F7F9] px-3.5 text-xs font-extrabold text-[#0F5963] transition-colors hover:bg-[#D1EFF4] whitespace-nowrap"
              >
                <span>03 Private Coach</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSubCard('coaching-video-reviews')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#E5A93B] bg-[#FFF9EB] px-3.5 text-xs font-extrabold text-[#8A4B00] transition-colors hover:bg-[#FEF0CE] whitespace-nowrap"
              >
                <PlayCircle className="h-4 w-4 text-[#C26A00]" />
                <span>วิดีโอผลลัพธ์</span>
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
              <p className="text-[11px] font-bold text-[#F5DDFB]">
                รับจัดอบรมบริษัท · องค์กร · โรงเรียน
              </p>
              <p className="font-display text-lg font-extrabold text-[#FFE89E] sm:text-xl">
                {SELF_LOVE_COURSE.groupPriceLabel}
              </p>
            </div>
          </div>

          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
            {/* Left Real Workshop 6-Photo Gallery & Pricing Cards */}
            <div className="space-y-5 lg:col-span-5">
              {/* Interactive Main Photo + 6-Thumbnail Strip */}
              <div className="overflow-hidden rounded-2xl border-2 border-[#E5D4F2] bg-[#FAF6FE]">
                <button
                  type="button"
                  onClick={() => setLightboxPhotoIdx(selectedSelfLovePhotoIdx)}
                  className="group relative block w-full overflow-hidden bg-[#1D1538] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A1FA2]"
                  aria-label={`ขยายภาพ ${activePhoto.title}`}
                >
                  <img
                    src={activePhoto.imageUrl}
                    alt={activePhoto.title}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1A1238]/80 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-xs">
                    <ZoomIn className="h-3.5 w-3.5 text-[#FFE89E]" />
                    <span>แตะขยายดูภาพเต็ม ({selectedSelfLovePhotoIdx + 1}/{SELF_LOVE_WORKSHOP_PHOTOS.length})</span>
                  </span>
                </button>

                <div className="border-t border-[#E8DCF5] bg-[#FAF4FE] px-4 py-3">
                  <p className="text-xs font-extrabold text-[#4E1B7A]">{activePhoto.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#5F4B7E]">
                    {activePhoto.caption}
                  </p>

                  {/* 6 Real Photo Thumbnails */}
                  <div className="mt-3 grid grid-cols-6 gap-1.5">
                    {SELF_LOVE_WORKSHOP_PHOTOS.map((photo, idx) => {
                      const isSelected = idx === selectedSelfLovePhotoIdx;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setSelectedSelfLovePhotoIdx(idx)}
                          aria-label={`เลือกดูภาพที่ ${idx + 1}: ${photo.title}`}
                          className={`overflow-hidden rounded-lg border-2 transition-all ${
                            isSelected
                              ? 'border-[#7A1FA2] ring-2 ring-[#E8B8F7]'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={photo.imageUrl}
                            alt={photo.title}
                            loading="lazy"
                            className="aspect-square w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Updated Corporate/School Seminar Card + Solo Training Card */}
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
                <div className="rounded-xl border-2 border-[#D9B6EC] bg-[#FDF7FF] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#7A1FA2]">
                    <Building2 className="h-4 w-4 shrink-0" />
                    <span>{SELF_LOVE_COURSE.groupTitle}</span>
                  </div>
                  <p className="mt-1.5 font-display text-xl font-extrabold text-[#240D48]">
                    เริ่มตั้งแต่ 4 ท่านขึ้นไป – 20 ท่าน
                  </p>
                  <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#4F3B6E]">
                    {SELF_LOVE_COURSE.groupSizeLabel}
                  </p>
                  <p className="mt-2 rounded-lg border border-[#E5C9F4] bg-white/95 px-3 py-2.5 text-xs font-semibold leading-relaxed text-[#5E1A80]">
                    {SELF_LOVE_COURSE.groupScheduleNote}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a
                      href={COACHING_LINKS.corporateSeminarVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0F6E7A] bg-[#EDF9FA] px-3 text-xs font-bold text-[#0E5963] transition-colors hover:bg-[#D9F2F5]"
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-[#0F6E7A]" />
                      <span>ชมผลลัพธ์อบรมกลุ่มบริษัท</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => openVideoTheater('corporate-seminar')}
                      className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-[#7A1FA2] hover:bg-[#F3E1FA]"
                    >
                      <span>เปิดดูคลิปในหน้านี้</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#C5CEF7] bg-[#F5F7FF] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B3696]">
                    <UserCheck className="h-4 w-4 shrink-0" />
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

            {/* Right Full Details + Inline Video Links */}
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

                {/* Inline Direct Result Videos for Self-Love & Power of Love */}
                <div className="rounded-2xl border border-[#E2D6F5] bg-[#FAF8FE] p-5">
                  <p className="text-xs font-extrabold tracking-wide text-[#5B21B6]">
                    ชมวิดีโอผลลัพธ์จริงจากผู้เรียนและองค์กร (คลิกรับชมได้ทันที)
                  </p>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <a
                      href={COACHING_LINKS.youtubePlaylistUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-2 rounded-xl border border-[#DFC7F2] bg-white px-3.5 py-3 transition-colors hover:border-[#7A1FA2] hover:bg-[#FDF6FF]"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#6E188F]">
                          <PlayCircle className="h-4 w-4 shrink-0 text-[#C62828]" />
                          <span>ผลลัพธ์คอร์สรักตัวเอง</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5B4D7D]">
                          YouTube Playlist รีวิวผู้เรียนจริงครบทุกคลิป
                        </p>
                      </div>
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8673AD] group-hover:text-[#7A1FA2]" />
                    </a>

                    <a
                      href={COACHING_LINKS.corporateSeminarVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-2 rounded-xl border border-[#BFE2E8] bg-white px-3.5 py-3 transition-colors hover:border-[#0F6E7A] hover:bg-[#EFF9FA]"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F5963]">
                          <PlayCircle className="h-4 w-4 shrink-0 text-[#0F6E7A]" />
                          <span>ผลลัพธ์อบรมสัมมนากลุ่มบริษัท</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#35636B]">
                          ชมบรรยากาศและผลลัพธ์การจัดอบรมองค์กร
                        </p>
                      </div>
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5C8F96] group-hover:text-[#0F6E7A]" />
                    </a>

                    <a
                      href={COACHING_LINKS.powerOfLoveVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-2 rounded-xl border border-[#CFC5F2] bg-white px-3.5 py-3 transition-colors hover:border-[#4C1D95] hover:bg-[#F5F1FF] sm:col-span-2"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#3B1578]">
                          <PlayCircle className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                          <span>ผลลัพธ์หลักสูตร Power of Love (โปรแกรมจิต 7–21 วัน)</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#554780]">
                          ชมคลิปผลลัพธ์การฝึกโปรแกรมจิตต่อเนื่อง 7–21 วัน เพื่อสร้างพลังงานบวกอย่างยั่งยืน
                        </p>
                      </div>
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7B69A8] group-hover:text-[#4C1D95]" />
                    </a>
                  </div>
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
                  <span>นัดคุยวางแผนอบรมกับอาจารย์ทาง LINE {COACHING_LINKS.lineOfficialLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => openVideoTheater('self-love-playlist')}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#D49FE3] bg-[#FDF5FF] px-5 text-sm font-bold text-[#6E188F] transition-colors hover:bg-[#F5E3FA] whitespace-nowrap"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>เปิดดูวิดีโอผลลัพธ์ด้านล่าง</span>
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

          <div className="space-y-8 p-6 sm:p-8">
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

            {/* ==================== AUTHENTIC 3-DAY BEFORE & AFTER REVIEW SHOWCASE ==================== */}
            <div
              id="three-day-real-reviews"
              className="scroll-mt-32 overflow-hidden rounded-2xl border-2 border-[#D4C4F4] bg-[#FCFBFD]"
            >
              <div className="border-b border-[#E5DCF8] bg-gradient-to-r from-[#F6F0FF] via-[#FDF7FF] to-[#EFF9FA] px-5 py-5 sm:px-7">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-2xl">
                    <p className="text-xs font-extrabold tracking-wide text-[#7A1FA2]">
                      ข้อมูลจริงจากผู้ตัดสินใจเรียนหลักสูตร 3 Day (สงวนชื่อเพื่อความเป็นส่วนตัว)
                    </p>
                    <h4 className="mt-1 font-display text-xl font-extrabold text-[#1E1547] sm:text-2xl">
                      ก่อนเรียนพบปัญหาอะไรบ้าง — และผลลัพธ์จริงที่เกิดขึ้นหลังเรียน
                    </h4>
                  </div>

                  {/* Clean 2-Tab Segmented Switcher */}
                  <div
                    role="tablist"
                    aria-label="มุมมองรีวิวหลักสูตร 3 Day"
                    className="inline-flex rounded-xl border border-[#D8CCF4] bg-white p-1 shadow-2xs"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={reviewViewTab === 'after'}
                      onClick={() => setReviewViewTab('after')}
                      className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-extrabold transition-colors whitespace-nowrap sm:text-sm ${
                        reviewViewTab === 'after'
                          ? 'bg-[#4C1D95] text-white'
                          : 'text-[#4C3F78] hover:bg-[#F5F1FF]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>ผลลัพธ์จริงหลังเรียน</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={reviewViewTab === 'before'}
                      onClick={() => setReviewViewTab('before')}
                      className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-extrabold transition-colors whitespace-nowrap sm:text-sm ${
                        reviewViewTab === 'before'
                          ? 'bg-[#0F5963] text-white'
                          : 'text-[#39555C] hover:bg-[#ECF8FA]'
                      }`}
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      <span>สรุปปัญหาก่อนตัดสินใจเรียน</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-7">
                {reviewViewTab === 'after' ? (
                  <div className="space-y-7">
                    {/* 6 Immediate Transformations Highlight Block */}
                    <div className="rounded-2xl border border-[#DFD2F7] bg-white p-5 sm:p-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EFEAF9] pb-3.5">
                        <div>
                          <p className="text-xs font-extrabold text-[#0F6E7A]">
                            สรุปจากผู้เรียนจริงหลังจบคอร์ส
                          </p>
                          <h5 className="mt-0.5 font-display text-lg font-extrabold text-[#1E1547]">
                            6 ผลลัพธ์ที่เกิดขึ้นทันทีหลังเรียนหลักสูตร 3 Day
                          </h5>
                        </div>
                        <span className="text-xs font-semibold text-[#64598F] tabular-nums">
                          6 การเปลี่ยนแปลงหลัก
                        </span>
                      </div>

                      <div className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-2">
                        {THREE_DAY_IMMEDIATE_SIX_RESULTS.map((item, idx) => (
                          <div key={idx} className="flex items-start gap-3">
                            <span className="mt-0.5 font-display text-sm font-extrabold text-[#7A1FA2] tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <p className="text-sm leading-relaxed text-[#2D2258]">{item}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Real Student Feedback Voices */}
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h5 className="font-display text-lg font-extrabold text-[#1E1547]">
                          เสียงสะท้อนจริงจากผู้เรียนหลังจบหลักสูตร 3 Day
                        </h5>
                        <span className="text-xs font-semibold text-[#64598F] tabular-nums">
                          แสดง {visibleFeedbacks.length} จาก {THREE_DAY_AFTER_FEEDBACKS.length} เคสจริง
                        </span>
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {visibleFeedbacks.map((fb) => (
                          <blockquote
                            key={fb.id}
                            className="flex flex-col justify-between rounded-2xl border border-[#E2DAF6] bg-white p-5 transition-colors hover:border-[#C5B3EE]"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#7A1FA2]">{fb.tag}</span>
                                <Quote className="h-4 w-4 shrink-0 text-[#D4C7F4]" />
                              </div>
                              <p className="mt-2 font-display text-sm font-extrabold leading-snug text-[#1F1547]">
                                {fb.headline}
                              </p>
                              <p className="mt-2.5 text-sm leading-relaxed text-[#433A6D]">
                                “{fb.quote}”
                              </p>
                            </div>
                            <footer className="mt-4 border-t border-[#F1ECFA] pt-2.5 text-[11px] font-semibold text-[#6B5F96]">
                              ผู้เรียนจริง หลักสูตร 3 Day · สงวนชื่อ
                            </footer>
                          </blockquote>
                        ))}
                      </div>

                      <div className="mt-5 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setShowAllFeedbacks((prev) => !prev)}
                          className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#C7B7EE] bg-white px-5 text-sm font-bold text-[#3B1578] transition-colors hover:bg-[#F5F1FF]"
                        >
                          {showAllFeedbacks ? (
                            <>
                              <ChevronUp className="h-4 w-4" />
                              <span>ย่อแสดงเฉพาะเคสไฮไลต์</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-4 w-4" />
                              <span>
                                อ่านเสียงสะท้อนจริงทั้งหมดครบ {THREE_DAY_AFTER_FEEDBACKS.length} เคส
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div>
                      <p className="text-sm leading-relaxed text-[#383063]">
                        รวบรวมจากแบบสอบถามจริงของผู้ที่ตัดสินใจเข้าเรียนหลักสูตร 3 Day
                        แบ่งออกเป็น 5 กลุ่มปัญหาหลัก เพื่อให้คุณได้ลองสำรวจใจว่าเรื่องใดกำลังฉุดรั้งชีวิตคุณอยู่ในตอนนี้
                      </p>

                      {/* 5 Category Tabs + All */}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {THREE_DAY_BEFORE_PROBLEMS.map((cat) => {
                          const isSelected = selectedProblemCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setSelectedProblemCategory(cat.id)}
                              className={`h-9 rounded-lg border px-3.5 text-xs font-bold transition-colors whitespace-nowrap sm:text-sm ${
                                isSelected
                                  ? 'border-[#0F5963] bg-[#0F5963] text-white'
                                  : 'border-[#CFE3E7] bg-white text-[#1E4B52] hover:bg-[#EEF9FA]'
                              }`}
                            >
                              {cat.shortLabel}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setSelectedProblemCategory('all')}
                          className={`h-9 rounded-lg border px-3.5 text-xs font-bold transition-colors whitespace-nowrap sm:text-sm ${
                            selectedProblemCategory === 'all'
                              ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                              : 'border-[#D8CCF4] bg-white text-[#4C1D95] hover:bg-[#F5F1FF]'
                          }`}
                        >
                          ดูครบทั้ง 5 หมวด
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {visibleProblemCategories.map((cat, catIdx) => (
                        <div
                          key={cat.id}
                          className="rounded-2xl border border-[#D8E7EC] bg-white p-5 sm:p-6"
                        >
                          <div className="border-b border-[#EDF4F6] pb-3.5">
                            <p className="text-xs font-extrabold text-[#0F6E7A] tabular-nums">
                              หมวดปัญหาที่ {String(catIdx + 1).padStart(2, '0')}
                            </p>
                            <h5 className="mt-0.5 font-display text-lg font-extrabold text-[#163A42]">
                              {cat.title}
                            </h5>
                            <p className="mt-1 text-xs text-[#4C6C73] sm:text-sm">{cat.summary}</p>
                          </div>

                          <ul className="mt-4 grid gap-3 md:grid-cols-2">
                            {cat.problems.map((problem, pIdx) => (
                              <li
                                key={pIdx}
                                className="flex items-start gap-2.5 rounded-xl border border-[#EDF2F7] bg-[#FAFBFD] px-3.5 py-3 text-sm leading-relaxed text-[#25364A]"
                              >
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0F6E7A]" />
                                <span>{problem}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col gap-3 rounded-2xl border border-[#DFD0F5] bg-[#FAF6FF] p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-display text-base font-extrabold text-[#4A1772]">
                          หากคุณกำลังเผชิญอย่างน้อย 1 ข้อด้านบน คุณไม่ได้อยู่ลำพังค่ะ
                        </p>
                        <p className="mt-0.5 text-xs text-[#54447A] sm:text-sm">
                          หลักสูตร 3 Day ออกแบบมาเพื่อปลดล็อกปมเหล่านี้จากรากภายในทีละขั้นตอนแบบส่วนตัว 1 ต่อ 1
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReviewViewTab('after')}
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#5D33B3] px-4 text-xs font-extrabold text-white hover:bg-[#492296] whitespace-nowrap"
                      >
                        <span>ดูผลลัพธ์จริงหลังเรียน</span>
                      </button>
                    </div>
                  </div>
                )}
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

        {/* ==================== VIDEO RESULTS THEATER (ALL 3 REAL YOUTUBE LINKS) ==================== */}
        <div
          id="coaching-video-reviews"
          className="mt-10 scroll-mt-32 overflow-hidden rounded-2xl border-2 border-[#D4C7F4] bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7D] px-6 py-4 text-white sm:px-8">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#FFE89E]">
                เสียงตอบรับและบรรยากาศจริงจากผู้เรียนและองค์กร (3 หมวดหลักสูตร)
              </p>
              <h3 className="mt-0.5 font-display text-xl font-extrabold text-white sm:text-2xl">
                วิดีโอผลลัพธ์จริง · คอร์สรักตัวเอง · อบรมกลุ่มบริษัท · Power of Love
              </h3>
            </div>
            <a
              href={activeVideo.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-extrabold text-[#5B1B88] shadow-xs transition-colors hover:bg-[#F9EEFF] whitespace-nowrap sm:text-sm"
            >
              <PlayCircle className="h-4 w-4 text-[#C62828]" />
              <span>เปิดดูบน YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="p-6 sm:p-8">
            {/* 3 Clear Video Selector Tabs */}
            <div className="grid gap-3 md:grid-cols-3">
              {COACHING_RESULT_VIDEOS.map((video, idx) => {
                const isSelected = video.id === activeVideo.id;
                return (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => setActiveVideoId(video.id)}
                    className={`flex flex-col justify-between rounded-xl border-2 p-4 text-left transition-all ${
                      isSelected
                        ? 'border-[#5D33B3] bg-[#F6F1FF] shadow-xs'
                        : 'border-[#E5DFF5] bg-white hover:border-[#C5B3EE] hover:bg-[#FAF8FF]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#7A1FA2]">
                          วิดีโอที่ {idx + 1} · {video.courseTag}
                        </span>
                        <PlayCircle
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-[#C62828]' : 'text-[#8B7AB0]'
                          }`}
                        />
                      </div>
                      <p className="mt-1.5 font-display text-sm font-extrabold leading-snug text-[#1F1547]">
                        {video.title}
                      </p>
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#5A4D82]">
                      {isSelected ? 'กำลังเปิดแสดงด้านล่าง' : 'แตะเพื่อเปิดรับชมคลิปนี้'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Embedded Video Player + Direct Links */}
            <div className="mt-6 grid items-center gap-7 lg:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border-2 border-[#DDD6F5] bg-[#140F2D] shadow-md lg:col-span-7">
                <div className="aspect-video w-full">
                  <iframe
                    key={activeVideo.id}
                    src={activeVideo.embedUrl}
                    title={activeVideo.title}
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
                  {activeVideo.courseTag}
                </p>
                <h4 className="font-display text-2xl font-extrabold text-[#1A1342]">
                  {activeVideo.title}
                </h4>
                <p className="text-sm font-medium leading-relaxed text-[#433A70] sm:text-base">
                  {activeVideo.description}
                </p>

                <div className="pt-1">
                  <a
                    href={activeVideo.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-xs whitespace-nowrap"
                  >
                    <PlayCircle className="h-4 w-4" />
                    <span>{activeVideo.ctaLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* All 3 Direct YouTube Links for Quick Access */}
                <div className="space-y-2 border-t border-[#EAE4F7] pt-4">
                  <p className="text-xs font-bold text-[#5E5389]">
                    ลิงก์ YouTube ผลลัพธ์จริงทั้งหมด:
                  </p>
                  {COACHING_RESULT_VIDEOS.map((video) => (
                    <a
                      key={video.id}
                      href={video.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#EAE4F7] bg-[#FAF8FE] px-3 py-2 text-xs font-semibold text-[#2E225C] transition-colors hover:border-[#7A1FA2] hover:text-[#7A1FA2]"
                    >
                      <span className="truncate">{video.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox for the 6 Self-Love Workshop Photos */}
      {lightboxPhotoIdx !== null && SELF_LOVE_WORKSHOP_PHOTOS[lightboxPhotoIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={SELF_LOVE_WORKSHOP_PHOTOS[lightboxPhotoIdx].title}
          onClick={() => setLightboxPhotoIdx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#120E29]/90 p-4 backdrop-blur-xs sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E5E0F5] px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#7A1FA2]">
                  ภาพบรรยากาศจริง · คอร์สรักตัวเอง ({lightboxPhotoIdx + 1} /{' '}
                  {SELF_LOVE_WORKSHOP_PHOTOS.length})
                </p>
                <h4 className="truncate text-sm font-bold text-[#1F1947] sm:text-base">
                  {SELF_LOVE_WORKSHOP_PHOTOS[lightboxPhotoIdx].title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhotoIdx(null)}
                aria-label="ปิดภาพขยาย"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DDD8F2] text-[#2A225A] transition-colors hover:bg-[#F3EEFD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[#16132B] p-3 sm:p-5">
              <img
                src={SELF_LOVE_WORKSHOP_PHOTOS[lightboxPhotoIdx].imageUrl}
                alt={SELF_LOVE_WORKSHOP_PHOTOS[lightboxPhotoIdx].title}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />

              <button
                type="button"
                onClick={() =>
                  setLightboxPhotoIdx(
                    (lightboxPhotoIdx - 1 + SELF_LOVE_WORKSHOP_PHOTOS.length) %
                      SELF_LOVE_WORKSHOP_PHOTOS.length,
                  )
                }
                aria-label="ภาพก่อนหน้า"
                className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1F1947] shadow-md transition-colors hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxPhotoIdx((lightboxPhotoIdx + 1) % SELF_LOVE_WORKSHOP_PHOTOS.length)
                }
                aria-label="ภาพถัดไป"
                className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1F1947] shadow-md transition-colors hover:bg-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="border-t border-[#E5E0F5] bg-[#FAF9FE] px-5 py-3 text-xs text-[#4E467A]">
              {SELF_LOVE_WORKSHOP_PHOTOS[lightboxPhotoIdx].caption}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
