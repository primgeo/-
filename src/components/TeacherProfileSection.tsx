import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  PlayCircle,
  X,
  ZoomIn,
} from 'lucide-react';
import { COACHING_RESULT_VIDEOS } from '../data/coachingCoursesData';
import {
  JITDERMTAE_DECK_SUITS,
  TEACHER_COACHING_COURSES,
  TEACHER_DIVINATION_COURSES,
  TEACHER_GALLERY_ITEMS,
  TEACHER_IDENTITY,
  TEACHER_KEY_METRICS,
  TEACHER_NLP_CERTIFICATIONS,
  TEACHER_ORG_EXPERIENCES,
  TEACHER_PORTRAIT_URL,
  TEACHER_PROFILE_PDF_URL,
  TEACHER_SOCIAL_CHANNELS,
  TEACHER_VOLUNTEER_TRIPS,
  TeacherGalleryItem,
} from '../data/teacherProfileData';

interface TeacherProfileSectionProps {
  onNavigateToSection: (sectionId: string) => void;
}

type ProfileTabId = 'courses' | 'videos' | 'organizations' | 'volunteer' | 'gallery';

const PROFILE_TABS: Array<{ id: ProfileTabId; label: string }> = [
  { id: 'courses', label: 'หลักสูตรพยากรณ์ & โค้ชชิ่ง' },
  { id: 'videos', label: 'วิดีโอรีวิวผลลัพธ์จริง' },
  { id: 'organizations', label: 'วิทยากรองค์กร & กีฬาทีมชาติ' },
  { id: 'volunteer', label: 'จิตอาสา “เติมฝันกับฟ้าใส”' },
  { id: 'gallery', label: 'คลังภาพผลงานจริง' },
];

export const TeacherProfileSection: React.FC<TeacherProfileSectionProps> = ({
  onNavigateToSection,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTabId>('courses');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const openLightboxById = (id: string) => {
    const idx = TEACHER_GALLERY_ITEMS.findIndex((item) => item.id === id);
    if (idx >= 0) setLightboxIndex(idx);
  };

  const openLightboxByImage = (imageUrl: string, fallbackTitle: string, fallbackCaption: string) => {
    const idx = TEACHER_GALLERY_ITEMS.findIndex((item) => item.imageUrl === imageUrl);
    if (idx >= 0) {
      setLightboxIndex(idx);
      return;
    }
    setCustomLightboxItem({
      id: 'custom',
      title: fallbackTitle,
      category: 'ผลงานอาจารย์วนีย์ณัท',
      caption: fallbackCaption,
      imageUrl,
    });
  };

  const [customLightboxItem, setCustomLightboxItem] = useState<TeacherGalleryItem | null>(null);

  const activeLightboxItem: TeacherGalleryItem | null =
    customLightboxItem ??
    (lightboxIndex !== null ? TEACHER_GALLERY_ITEMS[lightboxIndex] ?? null : null);

  const closeLightbox = () => {
    setLightboxIndex(null);
    setCustomLightboxItem(null);
  };

  const stepLightbox = (delta: number) => {
    if (lightboxIndex === null) return;
    const total = TEACHER_GALLERY_ITEMS.length;
    setLightboxIndex((lightboxIndex + delta + total) % total);
  };

  useEffect(() => {
    if (!activeLightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight' && lightboxIndex !== null) stepLightbox(1);
      if (e.key === 'ArrowLeft' && lightboxIndex !== null) stepLightbox(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightboxItem, lightboxIndex]);

  return (
    <section
      id="about-teacher"
      className="theme-coaching scroll-mt-28 border-y-2 border-[#DFA0DA] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Editorial Section Header */}
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-[#248999]">
            ผู้ก่อตั้งและผู้ประพันธ์ไพ่จิตเดิมแท้
          </p>
          <h2 className="mt-2 text-balance text-2xl font-bold tracking-tight text-[#1F1947] sm:text-3xl lg:text-4xl">
            รู้จัก {TEACHER_IDENTITY.fullName}
          </h2>
          <p className="mt-2 text-sm text-[#5A5284]">
            <span>{TEACHER_IDENTITY.alias}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>NLP Master Coach รุ่นที่ 2</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>ประสบการณ์พยากรณ์และโค้ชชิ่งตั้งแต่ พ.ศ. 2560</span>
          </p>
        </div>

        {/* 1. Hero Bio Split (12-column items-stretch) */}
        <div className="mt-10 grid items-stretch gap-8 lg:grid-cols-12">
          {/* Left Portrait & Academic Identity */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#DDD8F2] bg-[#FAF9FE] p-6 sm:p-8 lg:col-span-4">
            <div>
              <div className="mx-auto h-52 w-52 overflow-hidden rounded-full border border-[#CFC9EC] bg-white shadow-sm sm:h-56 sm:w-56">
                {!portraitFailed ? (
                  <img
                    src={TEACHER_PORTRAIT_URL}
                    alt={TEACHER_IDENTITY.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="h-full w-full scale-[1.03] object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#EFEBFD] px-4 text-center">
                    <span className="font-display text-2xl font-bold text-[#3948B3]">วนีย์ณัท</span>
                    <span className="mt-1 text-xs text-[#5E558B]">{TEACHER_IDENTITY.brandEn}</span>
                  </div>
                )}
              </div>

              <div className="mt-6 text-center">
                <h3 className="font-display text-xl font-bold text-[#1F1947]">
                  {TEACHER_IDENTITY.fullName}
                </h3>
                <p className="mt-1 text-sm font-medium text-[#5846B4]">
                  {TEACHER_IDENTITY.alias} ({TEACHER_IDENTITY.brandEn})
                </p>
              </div>

              <div className="mt-6 space-y-3 border-t border-[#E4DFF6] pt-5 text-sm">
                <div>
                  <p className="text-xs font-semibold text-[#248999]">การศึกษา</p>
                  <p className="mt-1 font-medium text-[#1F1947]">
                    {TEACHER_IDENTITY.educationDegree}
                  </p>
                  <p className="text-xs text-[#5A5284]">
                    {TEACHER_IDENTITY.educationInstitution}
                  </p>
                </div>

                <div className="border-t border-[#ECE8F9] pt-3">
                  <p className="text-xs font-semibold text-[#248999]">
                    ประสบการณ์พยากรณ์และให้คำปรึกษา
                  </p>
                  <p className="mt-1 font-medium text-[#1F1947]">
                    ต่อเนื่องตั้งแต่ {TEACHER_IDENTITY.experienceSince}
                  </p>
                </div>

                <div className="border-t border-[#ECE8F9] pt-3">
                  <p className="text-xs font-semibold text-[#248999]">ช่องทางติดตามทางการ</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {TEACHER_SOCIAL_CHANNELS.map((ch) => (
                      <a
                        key={ch.id}
                        href={ch.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between gap-1.5 rounded-xl border border-[#DFDAF4] bg-white px-3 py-2 text-left transition-colors hover:border-[#5846B4] hover:bg-[#F5F2FD]"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1F1947]">{ch.platform}</p>
                          <p className="truncate text-[11px] text-[#5E558B]">{ch.handle}</p>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#7A71A8] transition-colors group-hover:text-[#5846B4]" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 border-t border-[#E4DFF6] pt-5">
              <button
                type="button"
                onClick={() => onNavigateToSection('private-reading')}
                className="prism-gradient-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-transform duration-150 hover:scale-[1.01] whitespace-nowrap"
              >
                <span>จองดูดวงส่วนตัวกับอาจารย์</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <a
                href={TEACHER_PROFILE_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#CFC9EC] bg-white px-4 text-xs font-semibold text-[#2D2463] transition-colors hover:border-[#5846B4] hover:bg-[#F5F2FD] whitespace-nowrap"
              >
                <FileText className="h-4 w-4 shrink-0 text-[#5846B4]" />
                <span>เปิดอ่านเอกสารประวัติฉบับเต็ม (PDF 15 หน้า)</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#7A71A8]" />
              </a>
            </div>
          </div>

          {/* Right Narrative + 4 NLP Certifications */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#DDD8F2] bg-white p-6 sm:p-8 lg:col-span-8">
            <div>
              <h3 className="text-lg font-bold text-[#1F1947] sm:text-xl">
                เส้นทางการพยากรณ์และปรัชญาการทำงาน
              </h3>

              <div className="mt-4 space-y-3.5 text-[15px] leading-relaxed text-[#3F376A]">
                {TEACHER_IDENTITY.bioParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <blockquote className="mt-6 rounded-xl border border-[#DFDAF4] bg-[#F8F6FE] px-5 py-4">
                <p className="font-display text-base font-medium leading-relaxed text-[#2A225A]">
                  “{TEACHER_IDENTITY.philosophyQuote}”
                </p>
                <footer className="mt-1.5 text-xs font-medium text-[#248999]">
                  {TEACHER_IDENTITY.fullName}
                </footer>
              </blockquote>
            </div>

            {/* 4 NLP & Psychology Certifications */}
            <div className="mt-7 border-t border-[#E6E2F5] pt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-bold text-[#1F1947]">
                  คุณวุฒิและใบรับรองด้านจิตวิทยา NLP และกระบวนการบำบัด
                </h4>
                <span className="text-xs text-[#645B8F] tabular-nums">4 หลักสูตรรับรอง</span>
              </div>

              <div className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {TEACHER_NLP_CERTIFICATIONS.map((cert, index) => (
                  <div
                    key={cert.title}
                    className="border-b border-[#EFEBF9] pb-3 last:border-b-0 sm:pb-3.5"
                  >
                    <p className="text-xs font-semibold text-[#5846B4] tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#1F1947]">{cert.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5D5488]">
                      {cert.institution}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Full-Width 4-Column Quantitative Proof Row */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-y border-[#E4DFF6] py-6 lg:grid-cols-4">
          {TEACHER_KEY_METRICS.map((item) => (
            <div key={item.label} className="px-2 sm:px-4">
              <p className="font-display text-2xl font-bold tracking-tight text-[#1F1947] tabular-nums sm:text-3xl">
                {item.value}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#574E82] sm:text-sm">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        {/* 3. Featured Monograph: Authorship of "ไพ่จิตเดิมแท้ 99 ใบ" & "การ์ดจิตเดิมแท้" */}
        <div className="mt-12 rounded-2xl border border-[#D8D3F0] bg-[#FAF9FE] p-6 sm:p-8 lg:p-10">
          <div className="grid items-start gap-8 lg:grid-cols-12">
            {/* Left: Authorship Narrative & 5-Suit Breakdown */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-[#A83BB6]">
                ผลงานประพันธ์และออกแบบลิขสิทธิ์เฉพาะ
              </p>
              <h3 className="mt-2 text-balance text-xl font-bold text-[#1F1947] sm:text-2xl">
                ผู้ประพันธ์ “ไพ่จิตเดิมแท้ 99 ใบ” และ “การ์ดจิตเดิมแท้”
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#3F376A] sm:text-[15px]">
                อาจารย์วนีย์ณัทได้ถ่ายทอดประสบการณ์จริงจากการพยากรณ์และการโค้ชด้วยศาสตร์ NLP
                มาประพันธ์และออกแบบเป็น{' '}
                <strong className="font-semibold text-[#1F1947]">
                  “ไพ่จิตเดิมแท้ ชุดมืออาชีพ 99 ใบ”
                </strong>{' '}
                เพื่อให้เป็นเครื่องมือที่อ่านง่าย ชัดเจน และลึกซึ้ง โดยไพ่ทุกใบมีชื่อเฉพาะ
                สัญลักษณ์สื่อความหมายบนหน้าไพ่ คำทำนายครบทั้งด้านการงาน การเงิน ความรัก สุขภาพ
                พร้อม <strong className="font-semibold text-[#1F1947]">คำแนะนำแนวทาง Coach</strong>{' '}
                และคู่มือขั้นตอนการเปิดไพ่ทั้งสำหรับเปิดให้ตัวเองและเปิดให้ผู้อื่น
              </p>

              {/* 5 Color-Coded Suits Table/List */}
              <div className="mt-6 divide-y divide-[#E7E2F6] border-y border-[#E7E2F6]">
                {JITDERMTAE_DECK_SUITS.map((suit) => (
                  <div
                    key={suit.range}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="flex shrink-0 items-center gap-2.5 sm:w-48">
                      <span
                        className={`h-3.5 w-3.5 shrink-0 rounded-sm ${suit.swatchClass}`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-[#1F1947] tabular-nums">
                        {suit.range}
                      </span>
                      <span className="text-xs text-[#645B8F]">({suit.colorName})</span>
                    </div>
                    <div className="text-xs leading-relaxed text-[#433B6E] sm:text-sm">
                      <span className="font-semibold text-[#2A225A]">{suit.name}</span>
                      <span className="mx-1.5 text-[#9C94C2]" aria-hidden="true">
                        —
                      </span>
                      <span>{suit.meaning}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Companion Note on การ์ดจิตเดิมแท้ */}
              <div className="mt-6 rounded-xl border border-[#DFDAF4] bg-white px-5 py-4">
                <p className="text-sm font-bold text-[#1F1947]">
                  การ์ดจิตเดิมแท้ (การ์ดโปรแกรมจิตพลังบวก 7–21 วัน)
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4C4477] sm:text-sm">
                  นอกจากไพ่พยากรณ์ 99 ใบ อาจารย์ยังออกแบบ “การ์ดจิตเดิมแท้”
                  ที่รวบรวมข้อความเชิงจิตวิทยาเพื่อให้กำลังใจและแนวทางปฏิบัติในชีวิตประจำวัน
                  ด้วยหลักการอ่านและทบทวนต่อเนื่อง 7–21 วัน
                  เพื่อปรับจูนระดับจิตใต้สำนึกให้จิตใจภายในมั่นคงและชัดเจนยิ่งขึ้น
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateToSection('single-card')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#5846B4] bg-[#5846B4] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#463699] whitespace-nowrap"
                >
                  <span>ทดลองเปิดไพ่จิตเดิมแท้ 99 ใบ</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateToSection('card-shop')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#CFC9EC] bg-white px-5 text-sm font-semibold text-[#2A225A] transition-colors hover:border-[#5846B4] hover:bg-[#F5F2FD] whitespace-nowrap"
                >
                  <span>ดูรายละเอียดชุดไพ่และ Ebook</span>
                </button>
              </div>
            </div>

            {/* Right: 2 Real Card Deck Showcase Plates (Clickable Lightbox) */}
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <button
                type="button"
                onClick={() => openLightboxById('deck-main')}
                className="group relative overflow-hidden rounded-xl border border-[#DDD8F2] bg-white text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5846B4]"
              >
                <div className="aspect-square overflow-hidden bg-[#16152B]">
                  <img
                    src="/assets/teacher-profile/deck_jitdermtae_1.jpg"
                    alt="ผลงานการประพันธ์ไพ่จิตเดิมแท้ ชุดมืออาชีพ 1-43 สีขาว"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-[#1F1947]">
                      ไพ่จิตเดิมแท้ ชุดหลัก (ใบที่ 1–43 สีขาว)
                    </p>
                    <p className="text-[11px] text-[#645B8F]">แตะเพื่อขยายดูภาพชุดไพ่จริง</p>
                  </div>
                  <ZoomIn className="h-4 w-4 shrink-0 text-[#5846B4]" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => openLightboxById('deck-suits')}
                className="group relative overflow-hidden rounded-xl border border-[#DDD8F2] bg-white text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5846B4]"
              >
                <div className="aspect-square overflow-hidden bg-[#16152B]">
                  <img
                    src="/assets/teacher-profile/deck_jitdermtae_2.jpg"
                    alt="ผลงานการประพันธ์ไพ่จิตเดิมแท้ 4 ชุดสี ไม้เท้า ดาบ เหรียญ ถ้วย"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-[#1F1947]">
                      ไพ่จิตเดิมแท้ 4 ชุดสีพลังงาน (ใบที่ 44–99)
                    </p>
                    <p className="text-[11px] text-[#645B8F]">ไม้เท้า · ดาบ · เหรียญ · ถ้วย</p>
                  </div>
                  <ZoomIn className="h-4 w-4 shrink-0 text-[#5846B4]" />
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* 4. Interactive Tabbed Track Record & Real Photo Gallery */}
        <div className="mt-14">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#248999]">ผลงานและประสบการณ์จริง</p>
              <h3 className="mt-1 text-xl font-bold text-[#1F1947] sm:text-2xl">
                หลักสูตร การอบรมองค์กร และโครงการจิตอาสา
              </h3>
            </div>

            {/* Clean Segmented Tab Control */}
            <div
              role="tablist"
              aria-label="หมวดผลงานของอาจารย์วนีย์ณัท"
              className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl bg-[#F1EEFA] p-1"
            >
              {PROFILE_TABS.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-10 shrink-0 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                      isSelected
                        ? 'bg-white text-[#1F1947] shadow-xs'
                        : 'text-[#5A5284] hover:text-[#1F1947]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Panel 1: Courses & Coaching */}
          {activeTab === 'courses' && (
            <div className="mt-6 grid gap-8 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#DDD8F2] bg-white p-6 sm:p-7">
                <div className="flex items-baseline justify-between gap-2 border-b border-[#ECE8F9] pb-4">
                  <h4 className="text-base font-bold text-[#1F1947]">
                    หลักสูตรสอนศาสตร์การทำนายดวงชะตา
                  </h4>
                  <span className="text-xs font-medium text-[#5846B4] tabular-nums">
                    4 หลักสูตร
                  </span>
                </div>
                <div className="mt-2 divide-y divide-[#F0ECFA]">
                  {TEACHER_DIVINATION_COURSES.map((course, idx) => (
                    <div key={course.title} className="py-4 first:pt-3 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-bold text-[#1F1947]">
                          {String(idx + 1).padStart(2, '0')}. {course.title}
                        </p>
                        <span className="text-xs font-semibold text-[#248999] tabular-nums">
                          {course.metric}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4E467A] sm:text-sm">
                        {course.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#DDD8F2] bg-white p-6 sm:p-7">
                <div className="flex items-baseline justify-between gap-2 border-b border-[#ECE8F9] pb-4">
                  <h4 className="text-base font-bold text-[#1F1947]">
                    หลักสูตรเปลี่ยนแปลงตัวเองและโค้ชชิ่ง (NLP)
                  </h4>
                  <span className="text-xs font-medium text-[#5846B4] tabular-nums">
                    5 หลักสูตร
                  </span>
                </div>
                <div className="mt-2 divide-y divide-[#F0ECFA]">
                  {TEACHER_COACHING_COURSES.map((course, idx) => (
                    <div key={course.title} className="py-4 first:pt-3 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-bold text-[#1F1947]">
                          {String(idx + 1).padStart(2, '0')}. {course.title}
                        </p>
                        <span className="text-xs font-semibold text-[#A83BB6] tabular-nums">
                          {course.metric}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4E467A] sm:text-sm">
                        {course.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab Panel: Video Reviews (3 Real YouTube Result Links) */}
          {activeTab === 'videos' && (
            <div className="mt-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFDAF4] bg-[#FAF9FE] px-5 py-4">
                <div>
                  <p className="text-xs font-bold text-[#7A1FA2]">
                    วิดีโอผลลัพธ์จริงจากผู้เรียนและองค์กร
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#1F1947]">
                    ชมคลิปผลลัพธ์คอร์สรักตัวเอง หลักสูตร Power of Love (7–21 วัน) และการอบรมกลุ่มบริษัท
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateToSection('coaching-courses')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#5846B4] px-4 text-xs font-bold text-white transition-colors hover:bg-[#463699] whitespace-nowrap"
                >
                  <span>ดูรายละเอียดทุกหลักสูตร &amp; รีวิว 3 Day</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                {COACHING_RESULT_VIDEOS.map((video) => (
                  <article
                    key={video.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#DDD8F2] bg-white"
                  >
                    <div className="aspect-video w-full bg-[#16122E]">
                      <iframe
                        src={video.embedUrl}
                        title={video.title}
                        className="h-full w-full"
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-xs font-bold text-[#248999]">{video.courseTag}</p>
                        <h4 className="mt-1 font-display text-base font-bold text-[#1F1947]">
                          {video.title}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#52497A]">
                          {video.description}
                        </p>
                      </div>
                      <a
                        href={video.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#CFC9EC] bg-[#FAF8FE] px-3.5 text-xs font-bold text-[#3B1578] transition-colors hover:border-[#5846B4] hover:bg-[#F1ECFD]"
                      >
                        <PlayCircle className="h-4 w-4 text-[#C62828]" />
                        <span>{video.ctaLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Tab Panel 2: Corporate Training, National Athletes & Public Institutions */}
          {activeTab === 'organizations' && (
            <div className="mt-6 grid gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#DDD8F2] bg-white p-6 sm:p-7 lg:col-span-7">
                <div className="divide-y divide-[#EFEBF9]">
                  {TEACHER_ORG_EXPERIENCES.map((exp, idx) => (
                    <div key={exp.organization} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#1F1947] sm:text-base">
                          {String(idx + 1).padStart(2, '0')}. {exp.organization}
                        </h4>
                        <span className="text-xs font-medium text-[#248999]">{exp.scope}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4E467A] sm:text-sm">
                        {exp.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                <button
                  type="button"
                  onClick={() => openLightboxById('nongnooch')}
                  className="group overflow-hidden rounded-2xl border border-[#DDD8F2] bg-white text-left transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#EFEBFD]">
                    <img
                      src="/assets/teacher-profile/nongnooch_executives.jpg"
                      alt="อบรมคอร์สรักตัวเอง ผู้บริหาร สวนนงนุช พัทยา"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-[#1F1947]">
                        อบรมคอร์สรักตัวเอง ผู้บริหารสวนนงนุช พัทยา
                      </p>
                      <p className="text-[11px] text-[#645B8F]">แตะเพื่อดูภาพขนาดเต็ม</p>
                    </div>
                    <ZoomIn className="h-4 w-4 shrink-0 text-[#5846B4]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openLightboxById('nonthaburi-court')}
                  className="group overflow-hidden rounded-2xl border border-[#DDD8F2] bg-white text-left transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#EFEBFD]">
                    <img
                      src="/assets/teacher-profile/nonthaburi_court.jpg"
                      alt="Coaching ศาลเยาวชนและครอบครัวจังหวัดนนทบุรี"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-[#1F1947]">
                        Coaching ศาลเยาวชนและครอบครัวจังหวัดนนทบุรี
                      </p>
                      <p className="text-[11px] text-[#645B8F]">6 ธันวาคม 2561 · แตะเพื่อขยาย</p>
                    </div>
                    <ZoomIn className="h-4 w-4 shrink-0 text-[#5846B4]" />
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Tab Panel 3: Volunteer Project "เติมฝันกับฟ้าใส" */}
          {activeTab === 'volunteer' && (
            <div className="mt-6">
              <p className="max-w-3xl text-sm leading-relaxed text-[#4B4376]">
                อาจารย์วนีย์ณัทได้ร่วมกับลูกศิษย์ที่ผ่านการอบรม “คอร์สรักตัวเอง” ก่อตั้งกลุ่มจิตอาสา{' '}
                <strong className="font-semibold text-[#1F1947]">“กลุ่มฟ้าใสด้วยมือเรา”</strong>{' '}
                จัดโครงการ{' '}
                <strong className="font-semibold text-[#1F1947]">“เติมฝันกับฟ้าใส”</strong>{' '}
                เพื่อส่งต่อพลังบวกและกำลังใจให้คุณครูและนักเรียนในโรงเรียนต่างๆ รวม 4 ครั้ง
              </p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {TEACHER_VOLUNTEER_TRIPS.map((trip) => (
                  <button
                    key={trip.round}
                    type="button"
                    onClick={() =>
                      openLightboxByImage(
                        trip.imageUrl,
                        `โครงการจิตอาสา “เติมฝันกับฟ้าใส” ${trip.round}`,
                        `${trip.target} ${trip.location} (${trip.dateLabel})`,
                      )
                    }
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#DDD8F2] bg-white text-left transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-[#EFEBFD]">
                      <img
                        src={trip.imageUrl}
                        alt={`โครงการเติมฝันกับฟ้าใส ${trip.round} ${trip.target}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="text-xs font-semibold text-[#248999] tabular-nums">
                          {trip.round} · {trip.dateLabel}
                        </p>
                        <h4 className="mt-1 text-sm font-bold text-[#1F1947]">{trip.target}</h4>
                        <p className="mt-0.5 text-xs text-[#5E558B]">{trip.location}</p>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#5846B4]">
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>ขยายดูภาพกิจกรรม</span>
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tab Panel 4: Complete Real Portfolio Photo Gallery */}
          {activeTab === 'gallery' && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {TEACHER_GALLERY_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#DDD8F2] bg-white text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5846B4]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFEBFD]">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-xs font-medium text-[#248999]">{item.category}</p>
                      <h4 className="mt-1 text-sm font-bold text-[#1F1947]">{item.title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#5A5284]">{item.caption}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen High-Resolution Photo Lightbox */}
      {activeLightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
          onClick={closeLightbox}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#120E29]/90 p-4 backdrop-blur-xs sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E5E0F5] px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#248999]">
                  {activeLightboxItem.category}
                </p>
                <h4 className="truncate text-sm font-bold text-[#1F1947] sm:text-base">
                  {activeLightboxItem.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="ปิดภาพขยาย"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DDD8F2] text-[#2A225A] transition-colors hover:bg-[#F3EEFD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[#16132B] p-3 sm:p-5">
              <img
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />

              {lightboxIndex !== null && (
                <>
                  <button
                    type="button"
                    onClick={() => stepLightbox(-1)}
                    aria-label="ภาพก่อนหน้า"
                    className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1F1947] shadow-md transition-colors hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepLightbox(1)}
                    aria-label="ภาพถัดไป"
                    className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1F1947] shadow-md transition-colors hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E0F5] bg-[#FAF9FE] px-5 py-3 text-xs text-[#4E467A]">
              <p>{activeLightboxItem.caption}</p>
              {lightboxIndex !== null && (
                <span className="shrink-0 font-semibold text-[#5846B4] tabular-nums">
                  {lightboxIndex + 1} / {TEACHER_GALLERY_ITEMS.length}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
