import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calculator,
  Check,
  Compass,
  Copy,
  Heart,
  HeartPulse,
  Home,
  Layers,
  LogIn,
  ShieldCheck,
  Smile,
  Sparkles,
  Sun,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { THAI_MONTHS_FULL, WeekdayIndex } from '../data/dailyAuspiciousEngine';
import {
  DESTINY_WEEKDAY_PROFILES,
  DestinyDeepProfile,
  getWeekdayDestinyProfile,
} from '../data/destinyWeekdayProfiles';
import {
  getWeekdayLovePair,
  getWeekdayLovePairsForDay,
  WeekdayLovePairProfile,
} from '../data/destinyWeekdayLovePairsPart2';
import {
  DESTINY_ZODIAC_PROFILES,
  findThaiZodiacByDayMonth,
  findWeekdayByThaiBirthdate,
  getZodiacDestinyProfile,
  ZodiacId,
} from '../data/destinyZodiacProfiles';

const SAVED_WEEKDAY_KEY = 'jitdermtae_birth_weekday_v1';
const SAVED_ZODIAC_KEY = 'jitdermtae_birth_zodiac_v1';

type EncyclopediaMode = 'weekday' | 'love-pairs' | 'zodiac' | 'combined';
type AspectGroupFilter = 'all' | 'identity' | 'career-wealth' | 'love-life' | 'action';

interface DestinyEncyclopediaSectionProps {
  requiresGuestRegistration: boolean;
  onPromptRegister: (reason?: string) => void;
  onNavigateSection: (sectionId: string) => void;
}

const ASPECT_FILTERS: Array<{ id: AspectGroupFilter; label: string }> = [
  { id: 'all', label: 'อ่านครบทุกด้าน (12 หัวข้อ)' },
  { id: 'identity', label: 'ตัวตน นิสัย & บุคลิก' },
  { id: 'career-wealth', label: 'การงาน การเงิน & ลงทุน' },
  { id: 'love-life', label: 'ความรัก สุขภาพ & บั้นปลาย' },
  { id: 'action', label: 'แก้อุปสรรค & แนวทางลงมือทำ' },
];

export const DestinyEncyclopediaSection: React.FC<DestinyEncyclopediaSectionProps> = ({
  requiresGuestRegistration,
  onPromptRegister,
  onNavigateSection,
}) => {
  const [mode, setMode] = useState<EncyclopediaMode>('weekday');
  const [aspectFilter, setAspectFilter] = useState<AspectGroupFilter>('all');

  const [selectedWeekday, setSelectedWeekday] = useState<WeekdayIndex>(() => {
    try {
      const saved = window.localStorage.getItem(SAVED_WEEKDAY_KEY);
      if (saved !== null && saved !== '') {
        const parsed = Number(saved);
        if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 6) {
          return parsed as WeekdayIndex;
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return 0;
  });

  const [selectedZodiac, setSelectedZodiac] = useState<ZodiacId>(() => {
    try {
      const saved = window.localStorage.getItem(SAVED_ZODIAC_KEY) as ZodiacId | null;
      if (saved && DESTINY_ZODIAC_PROFILES.some((z) => z.zodiacId === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'aries';
  });

  // Optional 1-click birthdate finder
  const [showFinder, setShowFinder] = useState(false);
  const [birthDay, setBirthDay] = useState<number>(15);
  const [birthMonth, setBirthMonth] = useState<number>(4);
  const [birthYearBE, setBirthYearBE] = useState<number>(2535);
  const [finderNotice, setFinderNotice] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [selectedPartnerWeekday, setSelectedPartnerWeekday] = useState<WeekdayIndex>(0);
  const [loveViewScope, setLoveViewScope] = useState<'single' | 'all-seven'>('single');
  const [copiedLovePairId, setCopiedLovePairId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_WEEKDAY_KEY, String(selectedWeekday));
    } catch {
      // Ignore storage errors
    }
  }, [selectedWeekday]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_ZODIAC_KEY, selectedZodiac);
    } catch {
      // Ignore storage errors
    }
  }, [selectedZodiac]);

  const weekdayProfile = useMemo(
    () => getWeekdayDestinyProfile(selectedWeekday),
    [selectedWeekday],
  );
  const zodiacProfile = useMemo(
    () => getZodiacDestinyProfile(selectedZodiac),
    [selectedZodiac],
  );

  const activeProfile: DestinyDeepProfile =
    mode === 'zodiac' ? zodiacProfile : weekdayProfile;

  const activeLovePair = useMemo(
    () => getWeekdayLovePair(selectedWeekday, selectedPartnerWeekday),
    [selectedWeekday, selectedPartnerWeekday],
  );

  const allSevenLovePairsForSelectedDay = useMemo(
    () => getWeekdayLovePairsForDay(selectedWeekday),
    [selectedWeekday],
  );

  const handleCopyLovePairGuide = async (pair: WeekdayLovePairProfile) => {
    const text = [
      `คลังความรัก 7 วันเกิด จิตเดิมแท้ — ${pair.pairTitle}`,
      `${pair.harmonyHeadline} (${pair.harmonyBadge})`,
      '',
      `• ความรู้สึกและอารมณ์: ${pair.emotionsAndFeelings}`,
      `• การปรับตัวและเอาใจใส่: ${pair.adaptationAndCare}`,
      `• สิ่งที่มักซ่อนไว้ในใจ: ${pair.hiddenBehaviors}`,
      `• ความมั่นคงและโอกาสแต่งงาน: ${pair.stabilitySincerityAndMarriage}`,
      `• คำแนะนำเมื่อใช้ชีวิตคู่ด้วยกัน: ${pair.livingTogetherAdvice}`,
      '',
      `เสริมดวงความรักให้สมปรารถนา:`,
      `- ไหว้พระขอพร: ${pair.loveWorshipAndPrayers}`,
      `- ทำบุญเสริมดวง: ${pair.meritMaking}`,
      `- สวดมนต์เจริญเมตตา: ${pair.mantraPractice}`,
      `- เลขมงคลชีวิตคู่: ${pair.luckyCoupleNumbers.numbers} (${pair.luckyCoupleNumbers.meaning})`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedLovePairId(pair.id);
      window.setTimeout(() => setCopiedLovePairId(null), 2200);
    } catch {
      setCopiedLovePairId(null);
    }
  };

  const yearBEOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = 2569; y >= 2480; y--) {
      years.push(y);
    }
    return years;
  }, []);

  const handleCalculateBirthProfile = () => {
    const maxDay = new Date(Date.UTC(birthYearBE - 543, birthMonth, 0)).getUTCDate();
    const safeDay = Math.min(birthDay, maxDay);
    const computedWd = findWeekdayByThaiBirthdate(safeDay, birthMonth, birthYearBE);
    const computedZodiac = findThaiZodiacByDayMonth(safeDay, birthMonth);
    setSelectedWeekday(computedWd);
    setSelectedZodiac(computedZodiac);
    const wdTitle = getWeekdayDestinyProfile(computedWd).title;
    const zTitle = getZodiacDestinyProfile(computedZodiac).title;
    setFinderNotice(
      `เกิดวันที่ ${safeDay} ${THAI_MONTHS_FULL[birthMonth - 1]} พ.ศ. ${birthYearBE} ตรงกับ ${wdTitle} และ ${zTitle} — ระบบเลือกให้อัตโนมัติแล้วค่ะ`,
    );
  };

  const handleCopyActionGuide = async (profile: DestinyDeepProfile) => {
    const lines = [
      `คลังความรู้เจาะลึกตัวตน จิตเดิมแท้ — ${profile.title}`,
      `${profile.subtitle}`,
      `แก่นสำคัญ: ${profile.signatureTagline}`,
      '',
      `แนวทางแก้ไขเมื่อพบอุปสรรค:`,
      ...profile.obstacleActionPlan.actionSteps.map((s, idx) => `${idx + 1}. ${s}`),
      '',
      `คำแนะนำลงมือทำจริง: ${profile.actionableAdvice}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      setCopiedSummary(false);
    }
  };

  const showIdentity = aspectFilter === 'all' || aspectFilter === 'identity';
  const showCareerWealth = aspectFilter === 'all' || aspectFilter === 'career-wealth';
  const showLoveLife = aspectFilter === 'all' || aspectFilter === 'love-life';
  const showAction = aspectFilter === 'all' || aspectFilter === 'action';

  const renderFreeMemberUnlockCard = () => (
    <div className="rounded-3xl border-2 border-[#D7C8F5] bg-gradient-to-br from-[#FAF8FF] via-white to-[#FFFDF5] p-6 text-center shadow-xs sm:p-8">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFE9FE] text-[#5B21B6]">
        <LogIn className="h-7 w-7" />
      </span>
      <p className="mt-4 text-xs font-extrabold text-[#6D28D9]">
        สิทธิพิเศษเริ่มต้นตั้งแต่สมาชิกฟรี (0 บาท · ใช้เพียงเบอร์โทรศัพท์)
      </p>
      <h3 className="mt-1 font-display text-xl font-extrabold text-[#2B1557] sm:text-2xl">
        เข้าสู่ระบบสมาชิกฟรี เพื่อปลดล็อกอ่านครบทั้ง 12 หัวข้อเชิงลึกของ 7 วันเกิด &amp; 12 ราศี
      </h3>
      <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#524678]">
        ปลดล็อกเนื้อหาเจาะลึกครบทุกด้าน ทั้งจุดเด่น-จุดด้อย การงานที่ใช่ ความสำเร็จ การเงิน การลงทุน ความรัก ลักษณะเนื้อคู่ สุขภาพ แนวทางลงมือทำเวลาเจออุปสรรค ครอบครัว บุตร และความสุขในบั้นปลายชีวิต พร้อมรับแต้มต้อนรับ 300 แต้มทันทีค่ะ
      </p>
      <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={() =>
            onPromptRegister(
              'เข้าสู่ระบบสมาชิกฟรีด้วยเบอร์โทรศัพท์ เพื่ออ่านคลังความรู้เจาะลึก 7 วันเกิด & 12 ราศี ครบทุกด้านฟรีทันทีค่ะ',
            )
          }
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B21B6] to-[#3730A3] px-6 text-sm font-extrabold text-white shadow-xs transition-opacity hover:opacity-95"
        >
          <LogIn className="h-4 w-4" />
          <span>เข้าสู่ระบบสมาชิกฟรีด้วยเบอร์โทรศัพท์ (เปิดอ่านครบทุกด้าน)</span>
        </button>
      </div>
    </div>
  );

  return (
    <section
      id="destiny-encyclopedia"
      className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8"
    >
      {/* Editorial Hero Header */}
      <div className="overflow-hidden rounded-3xl border-2 border-[#D4C3F5] bg-gradient-to-br from-[#2B1557] via-[#45218A] to-[#23124A] text-white shadow-md">
        <div className="px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-2.5">
              <p className="text-xs font-bold tracking-wide text-[#FFE89E]">
                {requiresGuestRegistration
                  ? 'คลังความรู้ประจำดวงชะตา · เปิดอ่านครบทุกด้านเริ่มต้นตั้งแต่สมาชิกฟรี (ล็อกอินด้วยเบอร์โทร)'
                  : 'สิทธิ์สมาชิกจิตเดิมแท้ · อ่านคลังความรู้เจาะลึก 7 วันเกิด & 12 ราศี ครบทั้ง 12 มิติชีวิตได้ไม่จำกัด'}
              </p>
              <h2 className="font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                คลังความรู้เจาะลึกตัวตน 7 วันเกิด &amp; 12 ราศีเกิด
              </h2>
              <p className="text-sm leading-relaxed text-[#EFE7FF]">
                เข้าใจนิสัยลึกๆ สิ่งที่ซ่อนเร้น บุคลิกภาพ การงาน การเงิน การลงทุน ความรัก เนื้อคู่ สุขภาพ วิธีลงมือทำเมื่อพบอุปสรรค ครอบครัว บุตร และความสุขในบั้นปลายชีวิต เพื่อใช้เป็นแผนที่พัฒนาตนเองอย่างแท้จริง
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowFinder((prev) => !prev)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#FFE89E]/50 bg-[#FFE89E]/15 px-4 text-sm font-extrabold text-[#FFE89E] transition-colors hover:bg-[#FFE89E]/25 whitespace-nowrap"
            >
              <Calculator className="h-4 w-4" />
              <span>{showFinder ? 'ซ่อนตัวช่วยเช็กวันเกิด & ราศี' : 'เช็กวันเกิด & ราศีจากวันเดือนปีเกิด'}</span>
            </button>
          </div>

          {/* Optional Birthdate Auto-Finder */}
          {showFinder && (
            <div className="mt-5 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-xs">
              <p className="text-xs font-bold text-[#FFE89E]">
                เลือกวัน-เดือน-ปี พ.ศ. เกิด เพื่อคำนวณทั้ง “วันเกิด (อาทิตย์–เสาร์)” และ “ราศีเกิด (โหราศาสตร์ไทย)” อัตโนมัติ
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                <select
                  aria-label="เลือกวันที่เกิด"
                  value={birthDay}
                  onChange={(e) => setBirthDay(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-white/25 bg-white px-3 text-sm font-bold text-[#2B1557] tabular-nums"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      วันที่ {d}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="เลือกเดือนเกิด"
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-white/25 bg-white px-3 text-sm font-bold text-[#2B1557]"
                >
                  {THAI_MONTHS_FULL.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="เลือกปี พ.ศ. เกิด"
                  value={birthYearBE}
                  onChange={(e) => setBirthYearBE(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-white/25 bg-white px-3 text-sm font-bold text-[#2B1557] tabular-nums"
                >
                  {yearBEOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      พ.ศ. {yr} ({yr - 543})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleCalculateBirthProfile}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#FFE89E] px-4 text-sm font-extrabold text-[#2B1557] transition-colors hover:bg-[#FDE084]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>คำนวณดวงของฉัน</span>
                </button>
              </div>
              {finderNotice && (
                <p className="mt-2.5 text-xs font-bold text-[#A7F3D0]">{finderNotice}</p>
              )}
            </div>
          )}

          {/* 4-Tab Mode Switcher */}
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setMode('weekday')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-extrabold transition-all ${
                mode === 'weekday'
                  ? 'border-[#FFE89E] bg-[#FFE89E] text-[#2B1557] shadow-sm'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              <Sun className="h-4 w-4 shrink-0" />
              <span>คนเกิดทั้ง 7 วัน (อาทิตย์ – เสาร์)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('love-pairs')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-extrabold transition-all ${
                mode === 'love-pairs'
                  ? 'border-[#FBCFE8] bg-gradient-to-r from-[#FDF2F8] to-[#FFE4E6] text-[#831843] shadow-sm'
                  : 'border-[#F9A8D4]/50 bg-[#BE185D]/35 text-white hover:bg-[#BE185D]/50'
              }`}
            >
              <Heart className="h-4 w-4 shrink-0" />
              <span>ความรักจับคู่ 7 วันเกิด (ครบ 49 คู่)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('zodiac')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-extrabold transition-all ${
                mode === 'zodiac'
                  ? 'border-[#FFE89E] bg-[#FFE89E] text-[#2B1557] shadow-sm'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>คนเกิดทั้ง 12 ราศี (เมษ – มีน)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('combined')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-extrabold transition-all ${
                mode === 'combined'
                  ? 'border-[#FFE89E] bg-[#FFE89E] text-[#2B1557] shadow-sm'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              <Layers className="h-4 w-4 shrink-0" />
              <span>ผสานดวง ({weekdayProfile.shortTitle} × {zodiacProfile.shortTitle})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Selector Bar for 7 Weekdays, Partner Weekday (Love Pairs), or 12 Zodiac Signs */}
      <div className="mt-5 rounded-3xl border border-[#DDD5F3] bg-white p-4 shadow-2xs sm:p-5">
        {(mode === 'weekday' || mode === 'combined' || mode === 'love-pairs') && (
          <div>
            <p className="text-xs font-extrabold text-[#5B21B6]">
              {mode === 'love-pairs'
                ? 'ขั้นที่ 1 · เลือกวันเกิดของคุณ (เรียงวันอาทิตย์ – วันเสาร์)'
                : 'เลือกวันเกิด (7 วัน)'}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {DESTINY_WEEKDAY_PROFILES.map((item) => {
                const isActive = selectedWeekday === item.weekdayIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedWeekday(item.weekdayIndex)}
                    className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-extrabold transition-all ${
                      isActive
                        ? 'border-[#4C1D95] bg-[#4C1D95] text-white shadow-xs'
                        : 'border-[#E3DCF6] bg-[#FAF8FF] text-[#2B1557] hover:border-[#9E8CE0] hover:bg-[#EFE9FE]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: item.accentHex,
                        border: isActive ? '1.5px solid #FFE89E' : '1px solid rgba(30,20,70,0.2)',
                      }}
                      aria-hidden="true"
                    />
                    <span>{item.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'love-pairs' && (
          <div className="mt-4 border-t border-[#F4E6F0] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#9D174D]">
                ขั้นที่ 2 · เลือกวันเกิดของคนรัก (ครบทั้ง 7 วัน × 7 วัน = 49 คู่)
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLoveViewScope('single')}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-extrabold transition-colors ${
                    loveViewScope === 'single'
                      ? 'border-[#BE185D] bg-[#BE185D] text-white'
                      : 'border-[#F3D2E2] bg-[#FFF5F9] text-[#831843] hover:bg-[#FCE7F3]'
                  }`}
                >
                  เจาะลึกทีละคู่
                </button>
                <button
                  type="button"
                  onClick={() => setLoveViewScope('all-seven')}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-extrabold transition-colors ${
                    loveViewScope === 'all-seven'
                      ? 'border-[#BE185D] bg-[#BE185D] text-white'
                      : 'border-[#F3D2E2] bg-[#FFF5F9] text-[#831843] hover:bg-[#FCE7F3]'
                  }`}
                >
                  ดูครบทั้ง 7 คู่ของ{weekdayProfile.shortTitle}
                </button>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {DESTINY_WEEKDAY_PROFILES.map((item) => {
                const isActive =
                  loveViewScope === 'single' && selectedPartnerWeekday === item.weekdayIndex;
                return (
                  <button
                    key={`partner-${item.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedPartnerWeekday(item.weekdayIndex);
                      setLoveViewScope('single');
                    }}
                    className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-extrabold transition-all ${
                      isActive
                        ? 'border-[#BE185D] bg-[#BE185D] text-white shadow-xs'
                        : 'border-[#F5D5E4] bg-[#FFF6FA] text-[#831843] hover:border-[#DB2777] hover:bg-[#FCE7F3]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: item.accentHex,
                        border: isActive ? '1.5px solid #FFE89E' : '1px solid rgba(131,24,67,0.2)',
                      }}
                      aria-hidden="true"
                    />
                    <span>รัก{item.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(mode === 'zodiac' || mode === 'combined') && (
          <div className={mode === 'combined' ? 'mt-4 border-t border-[#EEE9FA] pt-4' : ''}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-extrabold text-[#5B21B6]">
                เลือกราศีเกิด (12 ราศี · ช่วงวันที่ตามโหราศาสตร์ไทย)
              </p>
              <p className="text-xs text-[#6B5D95]">
                ราศีที่เลือก: <strong className="text-[#2B1557]">{zodiacProfile.title}</strong> ({zodiacProfile.thaiDateRange})
              </p>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {DESTINY_ZODIAC_PROFILES.map((z) => {
                const isActive = selectedZodiac === z.zodiacId;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedZodiac(z.zodiacId)}
                    className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-all ${
                      isActive
                        ? 'border-[#92400E] bg-[#92400E] text-white shadow-xs'
                        : 'border-[#E3DCF6] bg-[#FAF8FF] text-[#2B1557] hover:border-[#C27803] hover:bg-[#FFFBF0]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-sm font-extrabold">
                      <span aria-hidden="true">{z.thaiSymbol}</span>
                      <span>ราศี{z.shortTitle}</span>
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] font-medium tabular-nums ${
                        isActive ? 'text-[#FFE89E]' : 'text-[#675A90]'
                      }`}
                    >
                      {z.thaiDateRange}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ==================== COMBINED VIEW: WEEKDAY × ZODIAC ==================== */}
      {mode === 'combined' && (
        <div className="mt-6 space-y-6">
          {requiresGuestRegistration ? (
            renderFreeMemberUnlockCard()
          ) : (
            <>
              <div className="rounded-3xl border border-[#DFC78B] bg-gradient-to-br from-[#FFFDF5] via-white to-[#FAF6FF] p-5 shadow-2xs sm:p-7">
                <p className="text-xs font-extrabold text-[#92400E]">
                  แผนที่ชีวิตผสานสองศาสตร์ · {weekdayProfile.dateRangeOrRuler} · {zodiacProfile.thaiDateRange}
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-extrabold text-[#2B1557] sm:text-3xl">
                  {weekdayProfile.title} × {zodiacProfile.title}
                </h3>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4C3F74]">
                  การอ่านควบคู่กันระหว่าง <strong>วันเกิด ({weekdayProfile.elementLabel})</strong> ซึ่งบอกนิสัยพื้นฐานและจังหวะพลังใจ กับ <strong>ราศีเกิด ({zodiacProfile.elementLabel})</strong> ซึ่งบอกทิศทางชีวิต สังคม และวิธีเติบโต จะช่วยให้คุณวางแผนชีวิตได้แม่นยำยิ่งขึ้นค่ะ
                </p>

                <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2 border-t border-[#ECE4FA] pt-4">
                    <p className="text-xs font-extrabold text-[#5B21B6]">
                      01. แก่นตัวตนและสิ่งที่ซ่อนเร้น
                    </p>
                    <p className="text-sm leading-relaxed text-[#382C61]">
                      <strong>พลังวันเกิด ({weekdayProfile.shortTitle}):</strong> {weekdayProfile.deepPersonality}
                    </p>
                    <p className="text-sm leading-relaxed text-[#382C61]">
                      <strong>พลังราศี ({zodiacProfile.shortTitle}):</strong> {zodiacProfile.deepPersonality}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-[#ECE4FA] pt-4">
                    <p className="text-xs font-extrabold text-[#92400E]">
                      02. ทิศทางการงาน การเงิน &amp; การลงทุนที่ลงตัว
                    </p>
                    <p className="text-sm leading-relaxed text-[#382C61]">
                      <strong>แนวทางงาน:</strong> {weekdayProfile.careerDirection}
                    </p>
                    <p className="text-sm leading-relaxed text-[#382C61]">
                      <strong>แนวทางลงทุนที่เสริมกัน:</strong> {zodiacProfile.investmentGuidance}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-[#ECE4FA] pt-4">
                    <p className="text-xs font-extrabold text-[#9D174D]">
                      03. ความรัก คู่ครอง &amp; ครอบครัวในอนาคต
                    </p>
                    <p className="text-sm leading-relaxed text-[#382C61]">
                      <strong>เนื้อคู่ตามวันเกิด:</strong> {weekdayProfile.soulmateTraits}
                    </p>
                    <p className="text-sm leading-relaxed text-[#382C61]">
                      <strong>บั้นปลายชีวิตตามราศี:</strong> {zodiacProfile.laterLifeAndAging}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-[#ECE4FA] pt-4">
                    <p className="text-xs font-extrabold text-[#0F766E]">
                      04. กุญแจลงมือทำเมื่อพบอุปสรรค
                    </p>
                    <ul className="space-y-1.5 text-sm leading-relaxed text-[#2F4F4F]">
                      <li>• {weekdayProfile.obstacleActionPlan.actionSteps[0]}</li>
                      <li>• {zodiacProfile.obstacleActionPlan.actionSteps[0]}</li>
                      <li>• {weekdayProfile.actionableAdvice}</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-[#EFE1BA] pt-5">
                  <button
                    type="button"
                    onClick={() => setMode('weekday')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8CDF2] bg-white px-4 text-sm font-bold text-[#4C1D95] hover:bg-[#F5F0FF]"
                  >
                    <span>อ่านฉบับเต็ม {weekdayProfile.title} (12 หัวข้อ)</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('zodiac')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6C770] bg-[#FFFBEB] px-4 text-sm font-bold text-[#92400E] hover:bg-[#FEF3C7]"
                  >
                    <span>อ่านฉบับเต็ม {zodiacProfile.title} (12 หัวข้อ)</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== 7x7 = 49 WEEKDAY LOVE COMPATIBILITY VIEW ==================== */}
      {mode === 'love-pairs' && (
        <div className="mt-6 space-y-6">
          {(loveViewScope === 'all-seven' && !requiresGuestRegistration
            ? allSevenLovePairsForSelectedDay
            : [activeLovePair]
          ).map((pair) => {
            const pairNumber = pair.myDay * 7 + pair.partnerDay + 1;
            const isCopied = copiedLovePairId === pair.id;
            return (
              <article
                key={pair.id}
                className="overflow-hidden rounded-3xl border-2 border-[#EBC6DB] bg-white shadow-xs"
              >
                {/* Pair Header */}
                <div className="bg-gradient-to-r from-[#581C5C] via-[#831843] to-[#4C1D95] px-5 py-5 text-white sm:px-7 sm:py-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold tracking-wide text-[#FDE68A] tabular-nums">
                        คู่ที่ {pairNumber} / 49 · {pair.harmonyBadge}
                      </p>
                      <h3 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                        {pair.pairTitle}
                      </h3>
                      <p className="text-sm font-medium leading-relaxed text-[#FCE7F3] sm:text-base">
                        “{pair.harmonyHeadline}”
                      </p>
                    </div>

                    {!requiresGuestRegistration && (
                      <button
                        type="button"
                        onClick={() => void handleCopyLovePairGuide(pair)}
                        className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 text-xs font-extrabold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4 text-[#86EFAC]" />
                        ) : (
                          <Copy className="h-4 w-4 text-[#FDE68A]" />
                        )}
                        <span>{isCopied ? 'คัดลอกคำแนะนำคู่รักแล้ว ✓' : 'คัดลอกคำแนะนำคู่รัก'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Pair Content */}
                <div className="space-y-5 p-5 sm:p-7">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* 01. ความรู้สึก อารมณ์ และการแสดงออก */}
                    <div className="rounded-2xl border border-[#F3D5E4] bg-[#FFF8FB] p-4 sm:p-5">
                      <p className="text-xs font-extrabold text-[#9D174D]">
                        01. ความรู้สึก อารมณ์ และการแสดงออกของทั้งสองฝ่าย
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#3B1D3F]">
                        {pair.emotionsAndFeelings}
                      </p>
                    </div>

                    {/* 02. การปรับตัวและการเอาใจใส่กัน */}
                    <div className="rounded-2xl border border-[#E4D8F8] bg-[#FAF7FF] p-4 sm:p-5">
                      <p className="text-xs font-extrabold text-[#5B21B6]">
                        02. การปรับตัวและการเอาใจใส่ซึ่งกันและกัน
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#2F2157]">
                        {pair.adaptationAndCare}
                      </p>
                    </div>

                    {!requiresGuestRegistration && (
                      <>
                        {/* 03. พฤติกรรมที่ปิดบังซ่อนไว้ */}
                        <div className="rounded-2xl border border-[#F4DFC1] bg-[#FFFBF2] p-4 sm:p-5">
                          <p className="text-xs font-extrabold text-[#92400E]">
                            03. พฤติกรรมที่ปิดบังซ่อนไว้ (ความในใจที่มักไม่พูดออกมา)
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-[#573B12]">
                            {pair.hiddenBehaviors}
                          </p>
                        </div>

                        {/* 04. ความมั่นคง ความจริงใจ ความสำเร็จ และโอกาสแต่งงาน */}
                        <div className="rounded-2xl border border-[#CBECE0] bg-[#F4FBF8] p-4 sm:p-5">
                          <p className="text-xs font-extrabold text-[#065F46]">
                            04. ความมั่นคง ความจริงใจ ความสำเร็จ &amp; โอกาสแต่งงานสร้างครอบครัว
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-[#1B4332]">
                            {pair.stabilitySincerityAndMarriage}
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {!requiresGuestRegistration && (
                    <>
                      {/* 05. คำแนะนำเมื่อตกลงปลงใจอยู่ด้วยกันแล้ว */}
                      <div className="rounded-2xl border-2 border-[#E6C770] bg-gradient-to-br from-[#FFFDF4] via-white to-[#FFF7FB] p-5">
                        <p className="text-xs font-extrabold text-[#92400E]">
                          05. คำแนะนำเมื่อตกลงปลงใจใช้ชีวิตอยู่ด้วยกันแล้ว (วิธีปรับแก้ไขให้มั่นคง รักกันมากขึ้น และสมปรารถนา)
                        </p>
                        <p className="mt-2 text-sm font-medium leading-relaxed text-[#2B1557] sm:text-base">
                          {pair.livingTogetherAdvice}
                        </p>
                      </div>

                      {/* 06. เสริมดวงความรักให้สมปรารถนา 4 แนวทาง */}
                      <div className="rounded-2xl border border-[#DFD2F6] bg-[#FAF8FF] p-5">
                        <p className="font-display text-base font-extrabold text-[#4C1D95]">
                          แนวทางเสริมดวงความรักให้สมปรารถนา ({pair.myDayLabel} × {pair.partnerDayLabel})
                        </p>
                        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                          <div className="rounded-xl border border-[#EBD8F7] bg-white p-3.5">
                            <p className="text-xs font-extrabold text-[#7E22CE]">
                              🙏 การไหว้พระขอพรเรื่องความรัก
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#382A5E]">
                              {pair.loveWorshipAndPrayers}
                            </p>
                          </div>
                          <div className="rounded-xl border border-[#F3DCBC] bg-white p-3.5">
                            <p className="text-xs font-extrabold text-[#B45309]">
                              🪷 การทำบุญเสริมดวงชีวิตคู่
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#4E3616]">
                              {pair.meritMaking}
                            </p>
                          </div>
                          <div className="rounded-xl border border-[#CBE7EA] bg-white p-3.5">
                            <p className="text-xs font-extrabold text-[#0F766E]">
                              ✨ การสวดมนต์เจริญเมตตาเสริมพลังคู่
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#184B4A]">
                              {pair.mantraPractice}
                            </p>
                          </div>
                          <div className="rounded-xl border-2 border-[#E6C770] bg-gradient-to-br from-[#FFFBEB] to-[#FAF5FF] p-3.5">
                            <p className="text-xs font-extrabold text-[#92400E]">
                              🔢 เลขมงคลสำหรับชีวิตคู่
                            </p>
                            <p className="mt-1 font-display text-xl font-extrabold tracking-wide text-[#4C1D95] tabular-nums">
                              {pair.luckyCoupleNumbers.numbers}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#4C3F74]">
                              {pair.luckyCoupleNumbers.meaning}
                            </p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}

          {requiresGuestRegistration && renderFreeMemberUnlockCard()}
        </div>
      )}

      {/* ==================== SINGLE PROFILE FULL 12-CHAPTER DOSSIER ==================== */}
      {(mode === 'weekday' || mode === 'zodiac') && (
        <div className="mt-6 space-y-6">
          {/* Editorial Title Sheet & Aspect Filter */}
          <div className="rounded-3xl border border-[#DDD5F3] bg-white p-5 shadow-2xs sm:p-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl space-y-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold text-[#6D28D9]">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: activeProfile.accentHex }}
                    aria-hidden="true"
                  />
                  <span>{activeProfile.dateRangeOrRuler}</span>
                  <span aria-hidden="true" className="text-[#C4B5E3]">·</span>
                  <span>{activeProfile.elementLabel}</span>
                  {activeProfile.kind === 'zodiac' && (
                    <>
                      <span aria-hidden="true" className="text-[#C4B5E3]">·</span>
                      <span className="text-[#78350F]">
                        สากล: {(activeProfile as typeof zodiacProfile).westernDateRange}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-2xl font-extrabold text-[#2B1557] sm:text-3xl">
                  {activeProfile.kind === 'zodiac'
                    ? `${(activeProfile as typeof zodiacProfile).thaiSymbol} ${activeProfile.title}`
                    : activeProfile.title}
                </h3>
                <p className="text-base font-semibold text-[#53447E]">{activeProfile.subtitle}</p>
              </div>

              {!requiresGuestRegistration && (
                <button
                  type="button"
                  onClick={() => handleCopyActionGuide(activeProfile)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#D8CDF2] bg-[#FAF8FF] px-4 text-xs font-extrabold text-[#4C1D95] transition-colors hover:bg-[#EFE9FE] whitespace-nowrap"
                >
                  {copiedSummary ? <Check className="h-4 w-4 text-[#059669]" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedSummary ? 'คัดลอกสรุปแล้วค่ะ' : 'คัดลอกแนวทางลงมือทำ'}</span>
                </button>
              )}
            </div>

            {/* Signature Pull Quote (clean top/bottom hairline, no thick left bar) */}
            <div className="mt-5 border-y border-[#ECE4FA] py-4">
              <p className="text-xs font-bold text-[#92400E]">แก่นพลังประจำดวงชะตา</p>
              <p className="mt-1 font-display text-lg font-extrabold leading-relaxed text-[#2B1557]">
                “{activeProfile.signatureTagline}”
              </p>
            </div>

            {/* Interactive Chapter Filter Tabs */}
            {!requiresGuestRegistration && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {ASPECT_FILTERS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAspectFilter(tab.id)}
                    className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-extrabold transition-colors whitespace-nowrap ${
                      aspectFilter === tab.id
                        ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                        : 'border-[#E3DCF6] bg-[#FAF8FF] text-[#4C3F74] hover:bg-[#EFE9FE]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* CHAPTERS 01–03 (Always readable; preview for guests, full for Free members+) */}
          {(requiresGuestRegistration || showIdentity) && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* 01. นิสัยลึกๆ ตัวตน & สิ่งที่ซ่อนเร้น */}
              <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6">
                <div className="flex items-center gap-2 text-[#4C1D95]">
                  <UserCheck className="h-5 w-5 shrink-0" />
                  <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                    01. นิสัยลึกๆ ตัวตน &amp; สิ่งที่ซ่อนเร้นภายใน
                  </h4>
                </div>
                <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-[#3A2F63]">
                  <div>
                    <p className="text-xs font-extrabold text-[#6D28D9]">ตัวตนแท้จริง</p>
                    <p className="mt-1">{activeProfile.deepPersonality}</p>
                  </div>
                  <div className="border-t border-[#F0EBFC] pt-3.5">
                    <p className="text-xs font-extrabold text-[#92400E]">สิ่งที่ซ่อนเร้นอยู่ในใจ</p>
                    <p className="mt-1">{activeProfile.hiddenInnerSelf}</p>
                  </div>
                </div>
              </article>

              {/* 02. ลักษณะท่าทาง รูปร่าง การแต่งตัว & สิ่งที่ชื่นชอบ */}
              <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6">
                <div className="flex items-center gap-2 text-[#4C1D95]">
                  <Sparkles className="h-5 w-5 shrink-0" />
                  <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                    02. ลักษณะท่าทาง รูปร่าง การแต่งตัว &amp; ความชื่นชอบ
                  </h4>
                </div>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#3A2F63]">
                  <div>
                    <p className="text-xs font-extrabold text-[#6D28D9]">บุคลิกภาพ ท่าทาง &amp; รูปร่าง</p>
                    <p className="mt-1">{activeProfile.appearanceAndPosture}</p>
                  </div>
                  <div className="border-t border-[#F0EBFC] pt-3">
                    <p className="text-xs font-extrabold text-[#6D28D9]">สไตล์การแต่งตัวที่เสริมเสน่ห์</p>
                    <p className="mt-1">{activeProfile.dressingAndStyle}</p>
                  </div>
                  <div className="border-t border-[#F0EBFC] pt-3">
                    <p className="text-xs font-extrabold text-[#92400E]">ลักษณะความชื่นชอบ &amp; ไลฟ์สไตล์</p>
                    <p className="mt-1">{activeProfile.personalTastes}</p>
                  </div>
                </div>
              </article>

              {/* 03. ทัศนคติ วิธีคิด อารมณ์ & พฤติกรรม */}
              <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6 lg:col-span-2">
                <div className="flex items-center gap-2 text-[#4C1D95]">
                  <BookOpen className="h-5 w-5 shrink-0" />
                  <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                    03. ทัศนคติ วิธีคิด อารมณ์ &amp; พฤติกรรมประจำตัว
                  </h4>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-5 text-sm leading-relaxed text-[#3A2F63] md:grid-cols-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#6D28D9]">ทัศนคติ &amp; กรอบวิธีคิด</p>
                    <p className="mt-1.5">{activeProfile.mindsetAndAttitude}</p>
                  </div>
                  <div className="border-t border-[#F0EBFC] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                    <p className="text-xs font-extrabold text-[#92400E]">อารมณ์ &amp; การแสดงออกทางพฤติกรรม</p>
                    <p className="mt-1.5">{activeProfile.emotionsAndBehavior}</p>
                  </div>
                </div>
              </article>
            </div>
          )}

          {/* GUEST UNLOCK CARD FOR CHAPTERS 04–12 */}
          {requiresGuestRegistration && renderFreeMemberUnlockCard()}

          {/* FULL CHAPTERS 04–12 FOR FREE MEMBERS & UP */}
          {!requiresGuestRegistration && (
            <>
              {/* 04. จุดเด่น vs จุดด้อย & สิ่งที่ควรปรับปรุง */}
              {showIdentity && (
                <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6">
                  <div className="flex items-center gap-2 text-[#4C1D95]">
                    <ShieldCheck className="h-5 w-5 shrink-0" />
                    <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                      04. สิ่งที่โดดเด่น vs จุดด้อย &amp; สิ่งที่ควรปรับปรุง
                    </h4>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="rounded-2xl bg-[#F4FBF7] p-4">
                      <p className="text-xs font-extrabold text-[#065F46]">
                        จุดเด่น &amp; พรสวรรค์ประจำตัว
                      </p>
                      <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#1F4535]">
                        {activeProfile.keyStrengths.map((s) => (
                          <li key={s} className="flex items-start gap-2">
                            <span className="mt-1 font-extrabold text-[#059669]">✓</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-[#FFF8F6] p-4">
                      <p className="text-xs font-extrabold text-[#991B1B]">
                        จุดด้อยที่ควรระวัง &amp; แนวทางปรับปรุง
                      </p>
                      <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#6B2121]">
                        {activeProfile.blindSpotsAndImprove.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <span className="mt-1 font-extrabold text-[#DC2626]">•</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              )}

              {/* 05 & 06. การงาน อาชีพ ความสำเร็จ & การเงิน ความมั่นคง การลงทุน */}
              {showCareerWealth && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {/* 05. การงาน อาชีพที่เหมาะสม & ความสำเร็จในชีวิต */}
                  <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-[#4C1D95]">
                      <Briefcase className="h-5 w-5 shrink-0" />
                      <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                        05. ทิศทางการงาน อาชีพที่เหมาะ &amp; ความสำเร็จในชีวิต
                      </h4>
                    </div>
                    <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-[#3A2F63]">
                      <div>
                        <p className="text-xs font-extrabold text-[#6D28D9]">ทิศทางดวงการงาน</p>
                        <p className="mt-1">{activeProfile.careerDirection}</p>
                      </div>
                      <div className="border-t border-[#F0EBFC] pt-3.5">
                        <p className="text-xs font-extrabold text-[#6D28D9]">แนวทางงานและอาชีพที่โดดเด่น</p>
                        <ul className="mt-2 space-y-1.5">
                          {activeProfile.suitableJobs.map((job) => (
                            <li key={job} className="flex items-start gap-2">
                              <span className="font-extrabold text-[#5B21B6]">•</span>
                              <span>{job}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="border-t border-[#F0EBFC] pt-3.5">
                        <p className="text-xs font-extrabold text-[#92400E]">เส้นทางความสำเร็จในชีวิต</p>
                        <p className="mt-1">{activeProfile.lifeSuccessPath}</p>
                      </div>
                    </div>
                  </article>

                  {/* 06. การเงิน ความมั่นคง & การลงทุน */}
                  <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-[#92400E]">
                      <Wallet className="h-5 w-5 shrink-0" />
                      <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                        06. ทิศทางการเงิน ความมั่นคง &amp; แนวทางการลงทุน
                      </h4>
                    </div>
                    <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#3A2F63]">
                      <div>
                        <p className="text-xs font-extrabold text-[#92400E]">กระแสการเงิน &amp; การสร้างความมั่นคง</p>
                        <p className="mt-1">{activeProfile.financeAndStability}</p>
                      </div>
                      <div className="rounded-2xl border border-[#EFE1BA] bg-[#FFFDF5] p-4">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#78350F]">
                          <TrendingUp className="h-4 w-4" />
                          <span>แนวทางการลงทุนที่เหมาะกับพื้นดวง</span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#5C3D0E]">
                          {activeProfile.investmentGuidance}
                        </p>
                      </div>
                    </div>
                  </article>
                </div>
              )}

              {/* 07, 08, 10, 11. ความรัก สุขภาพ เวลามีความสุข ครอบครัว & บั้นปลายชีวิต */}
              {showLoveLife && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {/* 07. ความรัก คู่ครอง & ลักษณะเนื้อคู่ */}
                  <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-[#BE185D]">
                      <Heart className="h-5 w-5 shrink-0" />
                      <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                        07. ทิศทางความรัก คู่ครอง &amp; ลักษณะเนื้อคู่
                      </h4>
                    </div>
                    <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-[#3A2F63]">
                      <div>
                        <p className="text-xs font-extrabold text-[#9D174D]">รูปแบบความรักและการใช้ชีวิตคู่</p>
                        <p className="mt-1">{activeProfile.loveAndPartnership}</p>
                      </div>
                      <div className="border-t border-[#F0EBFC] pt-3.5">
                        <p className="text-xs font-extrabold text-[#6D28D9]">ลักษณะเนื้อคู่ที่สมพงษ์กัน</p>
                        <p className="mt-1">{activeProfile.soulmateTraits}</p>
                      </div>
                      {mode === 'weekday' && (
                        <div className="border-t border-[#F0EBFC] pt-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              setLoveViewScope('all-seven');
                              setMode('love-pairs');
                            }}
                            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#F3B8D3] bg-[#FFF5FA] px-4 text-xs font-extrabold text-[#9D174D] transition-colors hover:bg-[#FCE7F3] sm:text-sm"
                          >
                            <Heart className="h-4 w-4 shrink-0" />
                            <span>
                              อ่านดวงความรักจับคู่ของคนเกิด{weekdayProfile.shortTitle} ครบทั้ง 7 วันเกิด (รวม 49 คู่)
                            </span>
                            <ArrowRight className="h-4 w-4 shrink-0" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>

                  {/* 08. ทิศทางสุขภาพ & 10. เวลาเจอเรื่องดีและมีความสุข */}
                  <div className="flex flex-col gap-5">
                    <article className="rounded-3xl border border-[#E2D9F5] bg-white p-5 sm:p-6">
                      <div className="flex items-center gap-2 text-[#0F766E]">
                        <HeartPulse className="h-5 w-5 shrink-0" />
                        <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                          08. ทิศทางเรื่องสุขภาพ &amp; การดูแลกายใจ
                        </h4>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#3A2F63]">
                        {activeProfile.healthGuidance}
                      </p>
                    </article>

                    <article className="rounded-3xl border border-[#E2D9F5] bg-[#FAF8FF] p-5 sm:p-6">
                      <div className="flex items-center gap-2 text-[#92400E]">
                        <Smile className="h-5 w-5 shrink-0" />
                        <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                          10. เวลาเจอเรื่องดีและมีความสุข เป็นอย่างไร?
                        </h4>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#3A2F63]">
                        {activeProfile.whenHappyBehavior}
                      </p>
                    </article>
                  </div>

                  {/* 11. ครอบครัวในอนาคต บุตร & ความสุขในบั้นปลายชีวิต */}
                  <article className="rounded-3xl border border-[#DFC78B] bg-gradient-to-br from-[#FFFDF6] to-white p-5 sm:p-6 lg:col-span-2">
                    <div className="flex items-center gap-2 text-[#92400E]">
                      <Home className="h-5 w-5 shrink-0" />
                      <h4 className="font-display text-lg font-extrabold text-[#2B1557]">
                        11. ครอบครัวในอนาคต บุตร &amp; ความสุขในบั้นปลายชีวิตเมื่ออายุมากขึ้น
                      </h4>
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-5 text-sm leading-relaxed text-[#3A2F63] md:grid-cols-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#6D28D9]">ครอบครัวในอนาคต &amp; บุตรหลาน</p>
                        <p className="mt-1.5">{activeProfile.futureFamilyAndChildren}</p>
                      </div>
                      <div className="border-t border-[#EFE1BA] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                        <p className="text-xs font-extrabold text-[#92400E]">เมื่ออายุมากขึ้น &amp; ความสุขในบั้นปลายชีวิต</p>
                        <p className="mt-1.5">{activeProfile.laterLifeAndAging}</p>
                      </div>
                    </div>
                  </article>
                </div>
              )}

              {/* 09 & 12. เมื่อพบอุปสรรคปัญหา (วิธีแก้ไข/ลงมือทำ) + คำแนะนำจิตเดิมแท้ */}
              {showAction && (
                <article className="rounded-3xl border-2 border-[#CBB8F2] bg-white p-5 shadow-xs sm:p-7">
                  <div className="flex items-center gap-2 text-[#4C1D95]">
                    <Compass className="h-5 w-5 shrink-0" />
                    <h4 className="font-display text-xl font-extrabold text-[#2B1557]">
                      09. เมื่อพบเจออุปสรรคปัญหาในชีวิต — แนวทางแก้ไขและลงมือทำจริง
                    </h4>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#524678]">
                    <strong className="text-[#2B1557]">รูปแบบที่มักเกิดขึ้นเวลาเจอปัญหา: </strong>
                    {activeProfile.obstacleActionPlan.typicalPattern}
                  </p>

                  <ol className="mt-4 space-y-2.5">
                    {activeProfile.obstacleActionPlan.actionSteps.map((step, idx) => (
                      <li
                        key={step}
                        className="flex items-start gap-3 rounded-2xl border border-[#EBE4FA] bg-[#FAF8FF] p-3.5 text-sm leading-relaxed text-[#2F2457]"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#4C1D95] text-xs font-extrabold text-white tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  {/* 12. คำแนะนำจิตเดิมแท้ */}
                  <div className="mt-6 rounded-2xl border border-[#E6C770] bg-[#FFFBEB] p-5">
                    <p className="text-xs font-extrabold text-[#92400E]">
                      12. คำแนะนำลงมือทำจริงจากแนวทาง “จิตเดิมแท้”
                    </p>
                    <p className="mt-1.5 font-display text-base font-bold leading-relaxed text-[#2B1557]">
                      {activeProfile.actionableAdvice}
                    </p>
                  </div>
                </article>
              )}

              {/* Contextual Next Actions */}
              <div className="flex flex-col gap-3 rounded-3xl border border-[#DDD5F3] bg-[#FAF8FF] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-base font-extrabold text-[#2B1557]">
                    ต่อยอดจากพื้นดวงสู่การวางแผนชีวิตประจำวัน
                  </p>
                  <p className="mt-0.5 text-xs text-[#5B4F84]">
                    เช็กสีมงคลประจำวันเกิดวันนี้ หรือเปิดไพ่จิตเดิมแท้เพื่อดูจังหวะปัจจุบันแบบเฉพาะเจาะจงได้เลยค่ะ
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateSection('daily-auspicious')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#3B1578]"
                  >
                    <span>เช็กพลังมงคลวันนี้</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('single-card')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D8CDF2] bg-white px-4 text-xs font-extrabold text-[#4C1D95] transition-colors hover:bg-[#EFE9FE]"
                  >
                    <span>เปิดไพ่จิตเดิมแท้ 1 ใบ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('private-reading')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E6C770] bg-[#FFFBEB] px-4 text-xs font-extrabold text-[#92400E] transition-colors hover:bg-[#FEF3C7]"
                  >
                    <span>ดูดวงส่วนตัว 1 ต่อ 1</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Clear Philosophy Disclaimer */}
      <p className="mt-6 text-center text-xs leading-relaxed text-[#6E6096]">
        คำทำนายและแนวทางพัฒนาตนเองในคลังความรู้นี้จัดทำขึ้นตามหลักโหราศาสตร์ ปรัชญา และจิตวิทยาเพื่อเป็นเข็มทิศในการทบทวนตนเองและลงมือทำ เป็นวิจารณญาณส่วนบุคคล ไม่ใช่การรับประกันผลทางการเงินหรือการรักษาทางการแพทย์ค่ะ
      </p>
    </section>
  );
};
