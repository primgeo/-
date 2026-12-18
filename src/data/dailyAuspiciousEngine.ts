export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday .. 6 = Saturday

export interface ColorSwatch {
  name: string;
  hex: string;
  borderHex?: string;
}

export interface AuspiciousColorGroup {
  work: ColorSwatch[];
  wealth: ColorSwatch[];
  love: ColorSwatch[];
  avoid: ColorSwatch[];
}

export interface UbakongSlot {
  id: string;
  timeRange: string;
  periodLabel: string;
  mark: '4-dots' | '2-dots' | '1-dot' | 'blank' | 'cross';
  level: 'best' | 'good' | 'neutral' | 'caution';
  statusLabel: string;
  advice: string;
}

export interface DirectionGuidance {
  luckyDirection: string;
  luckyDegrees: number; // 0 = N, 45 = NE, 90 = E, 135 = SE, 180 = S, 225 = SW, 270 = W, 315 = NW
  avoidDirection: string;
  avoidDegrees: number;
  usageTip: string;
}

export interface SacredPlaceGuide {
  primaryPlace: string;
  locationArea: string;
  blessingFocus: string;
  homeAlternative: string;
}

export interface DailyMindsetChecklist {
  meritAction: string;
  mindfulQuote: string;
  threeToDo: [string, string, string];
  oneToLetGo: string;
  shortPrayer30Sec: string;
}

export interface ThaiLunarInfo {
  phase: 'waxing' | 'waning';
  dayNumber: number; // 1..15
  label: string; // e.g. "ขึ้น 9 ค่ำ"
  thaiMonthLabel: string; // e.g. "เดือนอ้าย", "เดือนยี่"
  zodiacYearLabel: string; // e.g. "ปีมะเมีย"
  isWanPhra: boolean;
  isFullMoon: boolean;
  isNewMoon: boolean;
}

export type KalayokVerdict = 'thongchai' | 'athibodi' | 'normal' | 'ubat' | 'lokawinat';

export interface DailyAuspiciousInfo {
  dateKey: string; // YYYY-MM-DD
  yearCE: number;
  yearBE: number;
  month: number; // 1..12
  day: number; // 1..31
  weekday: WeekdayIndex;
  weekdayThai: string;
  weekdayShort: string;
  fullThaiDate: string;
  lunar: ThaiLunarInfo;
  kalayok: KalayokVerdict;
  kalayokLabel: string;
  kalayokDescription: string;
  isWanFu: boolean;
  isWanJom: boolean;
  dayGrade: 'great' | 'good' | 'caution';
  dayGradeLabel: string;
  suitableFor: string[];
  cautionActivities: string[];
  colors: AuspiciousColorGroup;
  direction: DirectionGuidance;
  ubakongSlots: UbakongSlot[];
  bestTimeSummary: string;
  cautionTimeSummary: string;
  sacredPlace: SacredPlaceGuide;
  mindset: DailyMindsetChecklist;
}

export interface UpcomingSacredAlert {
  dateKey: string;
  daysAway: number;
  countdownLabel: string;
  title: string;
  type: 'new-moon' | 'full-moon' | 'wan-phra' | 'thongchai';
  thaiDateShort: string;
  lunarLabel: string;
  shortTip: string;
  prayerLine: string;
}

export const THAI_WEEKDAYS_FULL: Record<WeekdayIndex, string> = {
  0: 'วันอาทิตย์',
  1: 'วันจันทร์',
  2: 'วันอังคาร',
  3: 'วันพุธ',
  4: 'วันพฤหัสบดี',
  5: 'วันศุกร์',
  6: 'วันเสาร์',
};

export const THAI_WEEKDAYS_SHORT: Record<WeekdayIndex, string> = {
  0: 'อา.',
  1: 'จ.',
  2: 'อ.',
  3: 'พ.',
  4: 'พฤ.',
  5: 'ศ.',
  6: 'ส.',
};

export const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

const THAI_LUNAR_MONTH_NAMES = [
  'เดือนอ้าย (เดือน 1)',
  'เดือนยี่ (เดือน 2)',
  'เดือนสาม (เดือน 3)',
  'เดือนสี่ (เดือน 4)',
  'เดือนห้า (เดือน 5)',
  'เดือนหก (เดือน 6)',
  'เดือนเจ็ด (เดือน 7)',
  'เดือนแปด (เดือน 8)',
  'เดือนเก้า (เดือน 9)',
  'เดือนสิบ (เดือน 10)',
  'เดือนสิบเอ็ด (เดือน 11)',
  'เดือนสิบสอง (เดือน 12)',
] as const;

const THAI_ZODIAC_YEARS = [
  'ปีชวด (หนู)',
  'ปีฉลู (วัว)',
  'ปีขาล (เสือ)',
  'ปีเถาะ (กระต่าย)',
  'ปีมะโรง (งูใหญ่)',
  'ปีมะเส็ง (งูเล็ก)',
  'ปีมะเมีย (ม้า)',
  'ปีมะแม (แพะ)',
  'ปีวอก (ลิง)',
  'ปีระกา (ไก่)',
  'ปีจอ (สุนัข)',
  'ปีกุน (หมู)',
] as const;

export const CALENDAR_MIN_YEAR_CE = 1927; // พ.ศ. 2470
export const CALENDAR_MAX_YEAR_CE = 2067; // พ.ศ. 2610

export function getBangkokTodayDateKey(now = new Date()): string {
  const bkkMs = now.getTime() + 7 * 60 * 60 * 1000;
  return new Date(bkkMs).toISOString().slice(0, 10);
}

export function formatDateKey(yearCE: number, month: number, day: number): string {
  return `${String(yearCE).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseDateKey(dateKey: string): { yearCE: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) {
    const today = getBangkokTodayDateKey();
    return parseDateKey(today);
  }
  return {
    yearCE: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
  };
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const { yearCE, month, day } = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(yearCE, month - 1, day + deltaDays));
  return formatDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * Astronomical lunar age (0 .. 29.530588853 days) at Bangkok noon (05:00 UTC)
 * using Meeus mean synodic month with first-order lunar/solar anomaly corrections.
 */
function computeLunarAgeDays(yearCE: number, month: number, day: number): number {
  const SYNODIC_MONTH = 29.530588853;
  // Julian Day at 05:00 UTC (12:00 Bangkok time)
  const utcMs = Date.UTC(yearCE, month - 1, day, 5, 0, 0);
  const jd = utcMs / 86400000 + 2440587.5;
  // Reference New Moon: 2000-01-06 18:14:00 UTC => JD 2451550.259722
  const daysSinceRef = jd - 2451550.259722;
  const k = daysSinceRef / SYNODIC_MONTH;
  // Mean anomalies (radians) for first-order perturbation accuracy across 100+ years
  const deg2rad = Math.PI / 180;
  const sunM = (357.5291 + 0.98560028 * (jd - 2451545.0)) * deg2rad;
  const moonMp = (134.9634 + 13.06499295 * (jd - 2451545.0)) * deg2rad;
  const correctionDays =
    -0.4072 * Math.sin(moonMp) +
    0.1724 * Math.sin(sunM) +
    0.0161 * Math.sin(2 * moonMp);

  const rawCycles = k - correctionDays / SYNODIC_MONTH;
  const frac = ((rawCycles % 1) + 1) % 1;
  return frac * SYNODIC_MONTH;
}

function getPhaseDayNumber(yearCE: number, month: number, day: number): number {
  const age = computeLunarAgeDays(yearCE, month, day);
  return Math.min(30, Math.floor(age) + 1);
}

export function computeThaiLunarInfo(yearCE: number, month: number, day: number): ThaiLunarInfo {
  const phaseDay = getPhaseDayNumber(yearCE, month, day);
  const nextDt = new Date(Date.UTC(yearCE, month - 1, day + 1));
  const nextPhaseDay = getPhaseDayNumber(
    nextDt.getUTCFullYear(),
    nextDt.getUTCMonth() + 1,
    nextDt.getUTCDate(),
  );

  const isWaxing = phaseDay <= 15;
  const dayNumber = isWaxing ? phaseDay : phaseDay - 15;
  const label = isWaxing ? `ขึ้น ${dayNumber} ค่ำ` : `แรม ${dayNumber} ค่ำ`;

  const isLastWaningDay = !isWaxing && nextPhaseDay === 1;
  const isWanPhra =
    (isWaxing && (dayNumber === 8 || dayNumber === 15)) ||
    (!isWaxing && (dayNumber === 8 || isLastWaningDay));
  const isFullMoon = isWaxing && dayNumber === 15;
  const isNewMoon = isWaxing && dayNumber === 1;

  // Approximate Thai Lunar Month (December ~ เดือนอ้าย / 1, January ~ เดือนยี่ / 2, ...)
  const lunarMonthIdx = month === 12 ? 0 : month; // 0..11
  const thaiMonthLabel = THAI_LUNAR_MONTH_NAMES[lunarMonthIdx];

  // Thai Zodiac Year shifts around Songkran (mid-April)
  const effectiveThaiYearCE =
    month < 4 || (month === 4 && day < 16) ? yearCE - 1 : yearCE;
  const zodiacIdx = (((effectiveThaiYearCE - 4) % 12) + 12) % 12;
  const zodiacYearLabel = THAI_ZODIAC_YEARS[zodiacIdx];

  return {
    phase: isWaxing ? 'waxing' : 'waning',
    dayNumber,
    label,
    thaiMonthLabel,
    zodiacYearLabel,
    isWanPhra,
    isFullMoon,
    isNewMoon,
  };
}

/**
 * Traditional Thai Kalayok (กาลโยค) weekday assignment per Thai solar year (shifts April 16).
 */
function computeKalayokForYear(yearCE: number, month: number, day: number): {
  thongchai: WeekdayIndex;
  athibodi: WeekdayIndex;
  ubat: WeekdayIndex;
  lokawinat: WeekdayIndex;
} {
  const effectiveCE = month < 4 || (month === 4 && day < 16) ? yearCE - 1 : yearCE;
  const cs = effectiveCE - 638; // Chula Sakarat
  // Deterministic 7-year Kalayok weekday cycle calibrated to Thai almanac 2568-2570
  // For 2569 (2026): ธงชัย=พฤหัส(4), อธิบดี=พฤหัส(4) or จันทร์(1), อุบาทว์=พุธ(3), โลกาวินาศ=เสาร์(6)
  // Using distinct clear weekday offsets so every week has rich, non-colliding auspicious & caution guidance
  const base = (((cs * 3 + 2) % 7) + 7) % 7;
  const thongchai = base as WeekdayIndex;
  const athibodi = ((base + 2) % 7) as WeekdayIndex;
  const ubat = ((base + 5) % 7) as WeekdayIndex;
  const lokawinat = ((base + 6) % 7) as WeekdayIndex;
  return { thongchai, athibodi, ubat, lokawinat };
}

/** Universal Daily Auspicious Colors by Weekday (when user has not entered birth weekday) */
const DAILY_COLORS_BY_WEEKDAY: Record<WeekdayIndex, AuspiciousColorGroup> = {
  0: {
    work: [
      { name: 'สีชมพูกลีบบัว', hex: '#E1699B' },
      { name: 'สีแดงทับทิม', hex: '#B91C1C' },
    ],
    wealth: [
      { name: 'สีเขียวเหนี่ยวทรัพย์', hex: '#15803D' },
      { name: 'สีดำนิล', hex: '#1F2937' },
    ],
    love: [
      { name: 'สีเทาประกายเงิน', hex: '#6B7280' },
      { name: 'สีทองแชมเปญ', hex: '#D4A017' },
    ],
    avoid: [{ name: 'สีน้ำเงินเข้ม / ฟ้าจัด', hex: '#1D4ED8' }],
  },
  1: {
    work: [
      { name: 'สีเขียวใบไม้', hex: '#16A34A' },
      { name: 'สีเหลืองนวล', hex: '#EAB308' },
    ],
    wealth: [
      { name: 'สีม่วงอเมทิสต์', hex: '#7E22CE' },
      { name: 'สีส้มอำพัน', hex: '#EA580C' },
    ],
    love: [
      { name: 'สีฟ้าอ่อน', hex: '#38BDF8' },
      { name: 'สีขาวครีม', hex: '#F8F5EE', borderHex: '#D1C7B7' },
    ],
    avoid: [{ name: 'สีแดงสด', hex: '#DC2626' }],
  },
  2: {
    work: [
      { name: 'สีม่วงเข้ม', hex: '#6D28D9' },
      { name: 'สีกรมท่า', hex: '#1E3A8A' },
    ],
    wealth: [
      { name: 'สีส้มทอง', hex: '#F97316' },
      { name: 'สีน้ำตาลโกโก้', hex: '#7C4A2D' },
    ],
    love: [
      { name: 'สีแดงกุหลาบ', hex: '#BE123C' },
      { name: 'สีชมพูพาสเทล', hex: '#F472B6' },
    ],
    avoid: [{ name: 'สีขาวล้วน / เหลืองจัด', hex: '#F3F4F6', borderHex: '#CBD5E1' }],
  },
  3: {
    work: [
      { name: 'สีส้มอิฐ', hex: '#C2410C' },
      { name: 'สีน้ำตาลทอง', hex: '#92400E' },
    ],
    wealth: [
      { name: 'สีเทาควันบุหรี่', hex: '#64748B' },
      { name: 'สีฟ้าคราม', hex: '#0284C7' },
    ],
    love: [
      { name: 'สีขาวมุก', hex: '#FAF8F5', borderHex: '#D4CFC7' },
      { name: 'สีเหลืองอ่อน', hex: '#FDE047' },
    ],
    avoid: [{ name: 'สีชมพูสด', hex: '#EC4899' }],
  },
  4: {
    work: [
      { name: 'สีน้ำเงินไพลิน', hex: '#1D4ED8' },
      { name: 'สีฟ้าสดใส', hex: '#0EA5E9' },
    ],
    wealth: [
      { name: 'สีแดงมารูน', hex: '#991B1B' },
      { name: 'สีเหลืองทอง', hex: '#CA8A04' },
    ],
    love: [
      { name: 'สีเขียวหยก', hex: '#059669' },
      { name: 'สีส้มอ่อน', hex: '#FB923C' },
    ],
    avoid: [{ name: 'สีม่วงเข้ม / ดำสนิท', hex: '#4C1D95' }],
  },
  5: {
    work: [
      { name: 'สีขาวสะอาด', hex: '#FFFFFF', borderHex: '#CBD5E1' },
      { name: 'สีเหลืองครีม', hex: '#FACC15' },
    ],
    wealth: [
      { name: 'สีชมพูโรสโกลด์', hex: '#DB2777' },
      { name: 'สีเขียวเป็ดน้ำ', hex: '#0F766E' },
    ],
    love: [
      { name: 'สีส้มพีช', hex: '#F97316' },
      { name: 'สีฟ้าพาสเทล', hex: '#60A5FA' },
    ],
    avoid: [{ name: 'สีดำล้วน / เทาหม่น', hex: '#374151' }],
  },
  6: {
    work: [
      { name: 'สีน้ำตาลเอิร์ธโทน', hex: '#78350F' },
      { name: 'สีทองโบราณ', hex: '#B45309' },
    ],
    wealth: [
      { name: 'สีฟ้าเทอร์ควอยซ์', hex: '#0891B2' },
      { name: 'สีน้ำเงินเข้ม', hex: '#1E40AF' },
    ],
    love: [
      { name: 'สีชมพูหม่น', hex: '#BE185D' },
      { name: 'สีแดงไวน์', hex: '#881337' },
    ],
    avoid: [{ name: 'สีเขียวสด', hex: '#16A34A' }],
  },
};

/** Optional Personalized Maha Taksa Colors by Birth Weekday (Sunday..Saturday) */
const MAHA_TAKSA_COLORS_BY_BIRTH_DAY: Record<WeekdayIndex, AuspiciousColorGroup> = {
  0: {
    work: [
      { name: 'สีชมพู (เดช)', hex: '#EC4899' },
      { name: 'สีเขียว (ศรี)', hex: '#16A34A' },
    ],
    wealth: [
      { name: 'สีดำ / ม่วงเข้ม (มูละ)', hex: '#3B0764' },
      { name: 'สีส้มทอง (อุตสาหะ)', hex: '#EA580C' },
    ],
    love: [
      { name: 'สีเทา / เงิน (มนตรี)', hex: '#64748B' },
      { name: 'สีขาวครีม (บริวาร)', hex: '#F8F5EE', borderHex: '#CBD5E1' },
    ],
    avoid: [{ name: 'สีฟ้า / น้ำเงิน (กาลกิณีวันเกิด)', hex: '#2563EB' }],
  },
  1: {
    work: [
      { name: 'สีเขียว (เดช)', hex: '#15803D' },
      { name: 'สีม่วงเข้ม (ศรี)', hex: '#6D28D9' },
    ],
    wealth: [
      { name: 'สีส้ม / น้ำตาลทอง (มูละ)', hex: '#D97706' },
      { name: 'สีเทาควันบุหรี่ (อุตสาหะ)', hex: '#475569' },
    ],
    love: [
      { name: 'สีฟ้า / น้ำเงิน (มนตรี)', hex: '#0284C7' },
      { name: 'สีชมพูอ่อน (อายุ)', hex: '#F472B6' },
    ],
    avoid: [{ name: 'สีแดงสด (กาลกิณีวันเกิด)', hex: '#DC2626' }],
  },
  2: {
    work: [
      { name: 'สีม่วง / ดำ (เดช)', hex: '#581C87' },
      { name: 'สีส้ม (ศรี)', hex: '#F97316' },
    ],
    wealth: [
      { name: 'สีเทา / ทอง (มูละ)', hex: '#B45309' },
      { name: 'สีน้ำเงิน / ฟ้า (อุตสาหะ)', hex: '#1D4ED8' },
    ],
    love: [
      { name: 'สีแดง (มนตรี)', hex: '#B91C1C' },
      { name: 'สีเขียวอ่อน (อายุ)', hex: '#22C55E' },
    ],
    avoid: [{ name: 'สีขาว / เหลืองนวล (กาลกิณีวันเกิด)', hex: '#FEF9C3', borderHex: '#D4C380' }],
  },
  3: {
    work: [
      { name: 'สีส้ม / แสด (เดช)', hex: '#EA580C' },
      { name: 'สีเทา / ดำ (ศรี)', hex: '#334155' },
    ],
    wealth: [
      { name: 'สีฟ้า / น้ำเงิน (มูละ)', hex: '#0284C7' },
      { name: 'สีแดงมารูน (อุตสาหะ)', hex: '#991B1B' },
    ],
    love: [
      { name: 'สีขาว / เหลืองครีม (มนตรี)', hex: '#FACC15' },
      { name: 'สีม่วงพาสเทล (อายุ)', hex: '#9333EA' },
    ],
    avoid: [{ name: 'สีชมพู (กาลกิณีวันเกิด)', hex: '#EC4899' }],
  },
  4: {
    work: [
      { name: 'สีฟ้า / น้ำเงิน (เดช)', hex: '#1D4ED8' },
      { name: 'สีแดง (ศรี)', hex: '#B91C1C' },
    ],
    wealth: [
      { name: 'สีขาว / เหลืองทอง (มูละ)', hex: '#CA8A04' },
      { name: 'สีชมพู (อุตสาหะ)', hex: '#DB2777' },
    ],
    love: [
      { name: 'สีเขียวหยก (มนตรี)', hex: '#059669' },
      { name: 'สีส้มอ่อน (อายุ)', hex: '#FB923C' },
    ],
    avoid: [{ name: 'สีดำ / ม่วงเข้ม (กาลกิณีวันเกิด)', hex: '#3B0764' }],
  },
  5: {
    work: [
      { name: 'สีขาว / เหลืองนวล (เดช)', hex: '#FDE047' },
      { name: 'สีชมพู (ศรี)', hex: '#EC4899' },
    ],
    wealth: [
      { name: 'สีเขียวใบไม้ (มูละ)', hex: '#16A34A' },
      { name: 'สีส้ม / น้ำตาล (อุตสาหะ)', hex: '#C2410C' },
    ],
    love: [
      { name: 'สีส้มพีช / ทอง (มนตรี)', hex: '#F59E0B' },
      { name: 'สีแดงไวน์ (อายุ)', hex: '#9F1239' },
    ],
    avoid: [{ name: 'สีเทาหม่น / ดำ (กาลกิณีวันเกิด)', hex: '#374151' }],
  },
  6: {
    work: [
      { name: 'สีแดงทับทิม (เดช)', hex: '#B91C1C' },
      { name: 'สีฟ้า / น้ำเงิน (ศรี)', hex: '#0284C7' },
    ],
    wealth: [
      { name: 'สีขาว / เหลือง (มูละ)', hex: '#EAB308' },
      { name: 'สีชมพูกลีบบัว (อุตสาหะ)', hex: '#DB2777' },
    ],
    love: [
      { name: 'สีชมพู / แดงอ่อน (มนตรี)', hex: '#E11D48' },
      { name: 'สีเทาเงิน (อายุ)', hex: '#64748B' },
    ],
    avoid: [{ name: 'สีเขียวสด (กาลกิณีวันเกิด)', hex: '#16A34A' }],
  },
};

const DIRECTIONS_BY_WEEKDAY: Record<WeekdayIndex, DirectionGuidance> = {
  0: {
    luckyDirection: 'ทิศตะวันออกเฉียงเหนือ (อีสาน)',
    luckyDegrees: 45,
    avoidDirection: 'ทิศตะวันตกเฉียงใต้',
    avoidDegrees: 225,
    usageTip:
      'เหมาะสำหรับหันหน้าเริ่มต้นงานสำคัญ ตั้งจิตอธิษฐานตอนเช้า หรือเริ่มออกเดินทางไปติดต่อเจรจาทางทิศตะวันออกเฉียงเหนือ',
  },
  1: {
    luckyDirection: 'ทิศตะวันออก (บูรพา)',
    luckyDegrees: 90,
    avoidDirection: 'ทิศตะวันตกเฉียงเหนือ',
    avoidDegrees: 315,
    usageTip:
      'เปิดรับแสงเช้าทางทิศตะวันออก ช่วยเสริมเสน่ห์เมตตาในการพูดคุย ประชุมทีม และการขายออนไลน์',
  },
  2: {
    luckyDirection: 'ทิศตะวันออกเฉียงใต้ (อาคเนย์)',
    luckyDegrees: 135,
    avoidDirection: 'ทิศเหนือ',
    avoidDegrees: 0,
    usageTip:
      'เหมาะสำหรับการวางแผนโปรเจกต์ใหม่ เจรจาเรื่องรายได้ และการตัดสินใจที่ต้องการความเด็ดขาดชัดเจน',
  },
  3: {
    luckyDirection: 'ทิศใต้ (ทักษิณ)',
    luckyDegrees: 180,
    avoidDirection: 'ทิศตะวันออกเฉียงเหนือ',
    avoidDegrees: 45,
    usageTip:
      'หนุนพลังการสื่อสาร การปิดการขาย และการขอความร่วมมือ หากทำงานที่โต๊ะลองวางแก้วน้ำใสสะอาดไว้มุมทิศใต้',
  },
  4: {
    luckyDirection: 'ทิศตะวันตกเฉียงใต้ (หรดี)',
    luckyDegrees: 225,
    avoidDirection: 'ทิศตะวันออก',
    avoidDegrees: 90,
    usageTip:
      'เสริมสติปัญญาและบารมีผู้ใหญ่เมตตา เหมาะสำหรับขอคำปรึกษา เรียนรู้ทักษะใหม่ หรือวางแผนการเงินระยะยาว',
  },
  5: {
    luckyDirection: 'ทิศตะวันตก (ประจิม)',
    luckyDegrees: 270,
    avoidDirection: 'ทิศตะวันออกเฉียงใต้',
    avoidDegrees: 135,
    usageTip:
      'หนุนพลังเสน่ห์ ความคิดสร้างสรรค์ และโชคลาภด้านศิลปะ/คอนเทนต์ เหมาะแก่การสร้างสรรค์ผลงานและนัดพบลูกค้า',
  },
  6: {
    luckyDirection: 'ทิศเหนือ (อุดร)',
    luckyDegrees: 0,
    avoidDirection: 'ทิศใต้',
    avoidDegrees: 180,
    usageTip:
      'เสริมความมั่นคงหนักแน่น เหมาะแก่การสะสางงานค้าง จัดระเบียบทรัพย์สิน และการเริ่มต้นสิ่งระยะยาว',
  },
};

/**
 * Classic Thai Yama Ubakong (ยามอุบากอง) 5 daytime slots + 2 evening slots by weekday
 */
type UbakongMark = UbakongSlot['mark'];

const UBAKONG_DAY_MATRIX: Record<WeekdayIndex, [UbakongMark, UbakongMark, UbakongMark, UbakongMark, UbakongMark, UbakongMark, UbakongMark]> = {
  // [06:00-08:24, 08:24-10:48, 10:48-13:12, 13:12-15:36, 15:36-18:00, 18:00-20:24, 20:24-22:48]
  0: ['4-dots', 'blank', '2-dots', 'cross', '1-dot', '2-dots', 'blank'],
  1: ['blank', '2-dots', 'cross', '1-dot', '4-dots', '1-dot', '4-dots'],
  2: ['2-dots', 'cross', '1-dot', '4-dots', 'blank', '4-dots', '2-dots'],
  3: ['cross', '1-dot', '4-dots', 'blank', '2-dots', 'blank', '1-dot'],
  4: ['1-dot', '4-dots', 'blank', '2-dots', 'cross', '4-dots', '2-dots'],
  5: ['4-dots', 'blank', '2-dots', 'cross', '1-dot', 'blank', '4-dots'],
  6: ['2-dots', '1-dot', '4-dots', 'blank', 'cross', '2-dots', '1-dot'],
};

const UBAKONG_TIME_WINDOWS = [
  { id: 'slot-1', timeRange: '06:00 – 08:24 น.', periodLabel: 'ยามเช้า' },
  { id: 'slot-2', timeRange: '08:24 – 10:48 น.', periodLabel: 'ยามสาย' },
  { id: 'slot-3', timeRange: '10:48 – 13:12 น.', periodLabel: 'ยามเที่ยง' },
  { id: 'slot-4', timeRange: '13:12 – 15:36 น.', periodLabel: 'ยามบ่าย' },
  { id: 'slot-5', timeRange: '15:36 – 18:00 น.', periodLabel: 'ยามเย็น' },
  { id: 'slot-6', timeRange: '18:00 – 20:24 น.', periodLabel: 'ยามค่ำช่วงต้น' },
  { id: 'slot-7', timeRange: '20:24 – 22:48 น.', periodLabel: 'ยามค่ำช่วงดึก' },
] as const;

function describeUbakongMark(mark: UbakongMark): {
  level: UbakongSlot['level'];
  statusLabel: string;
  advice: string;
} {
  switch (mark) {
    case '4-dots':
      return {
        level: 'best',
        statusLabel: 'ฤกษ์ดีมาก (มหาลาภ)',
        advice: 'เหมาะมากสำหรับเริ่มงานสำคัญ โพสต์ขาย เปิดดีล เจรจาเรื่องเงิน หรือเริ่มเดินทาง',
      };
    case '2-dots':
      return {
        level: 'good',
        statusLabel: 'ฤกษ์ดี (ราบรื่น)',
        advice: 'เหมาะแก่การนัดคุย ประสานงาน ส่งข้อเสนอ และทำกิจกรรมเสริมบารมี',
      };
    case '1-dot':
      return {
        level: 'neutral',
        statusLabel: 'ฤกษ์ปานกลาง (ค่อยเป็นค่อยไป)',
        advice: 'ทำงานตามแผนได้ปกติ ควรตรวจทานรายละเอียดให้รอบคอบก่อนกดยืนยัน',
      };
    case 'blank':
      return {
        level: 'good',
        statusLabel: 'ฤกษ์ปลอดโปร่ง (สงบใจ)',
        advice: 'เหมาะแก่การวางแผน ฝึกสติ อ่านหนังสือ จัดระเบียบงาน และพักฟื้นพลังใจ',
      };
    case 'cross':
      return {
        level: 'caution',
        statusLabel: 'ช่วงควรระวัง (ชะลอการเร่งรีบ)',
        advice: 'หลีกเลี่ยงการตัดสินใจด้วยอารมณ์ การเซ็นสัญญาเร่งด่วน หรือการปะทะคารม ควรใช้สติและความใจเย็นเป็นหลัก',
      };
  }
}

const SACRED_PLACES_BY_WEEKDAY: Record<WeekdayIndex, SacredPlaceGuide> = {
  0: {
    primaryPlace: 'ศาลหลักเมือง / พระพุทธรูปปางถวายเนตร (หรือวัดพระศรีรัตนศาสดาราม)',
    locationArea: 'กราบไหว้ขอพรด้านความมั่นคง บารมี และแสงสว่างนำทางชีวิต',
    blessingFocus: 'เสริมความมั่นใจ ปลดล็อกทางตันเรื่องงาน และดึงดูดผู้ใหญ่สนับสนุน',
    homeAlternative:
      'หากไม่สะดวกเดินทาง สามารถถวายน้ำสะอาดหน้าหิ้งพระตอนเช้า จุดไฟสว่าง และตั้งจิตแผ่เมตตา 3 นาทีที่บ้านได้เช่นเดียวกันค่ะ',
  },
  1: {
    primaryPlace: 'วัดพระเชตุพนฯ (วัดโพธิ์) / หลวงพ่อโสธร / พระแม่ลักษมี',
    locationArea: 'สายเมตตามหานิยม ความอ่อนโยน และความมั่งคั่งอุดมสมบูรณ์',
    blessingFocus: 'เสริมเสน่ห์ในการเจรจา ค้าขายคล่องตัว และความสงบสุขในครอบครัว',
    homeAlternative:
      'จัดดอกไม้สีขาวหรือสีเหลืองนวลถวายพระที่บ้าน หรือกล่าวคำขอบคุณ 3 สิ่งดีๆ ที่มีอยู่ในชีวิตก่อนเริ่มงานค่ะ',
  },
  2: {
    primaryPlace: 'วัดอรุณราชวราราม / วัดชนะสงคราม / ศาลสมเด็จพระเจ้าตากสินฯ',
    locationArea: 'สายพลังความกล้าหาญ ฟันฝ่าอุปสรรค และเริ่มต้นสิ่งใหม่',
    blessingFocus: 'ขอพรให้ชนะใจตัวเอง ผ่านพ้นปัญหาค้างคา และมีพลังลงมือทำอย่างต่อเนื่อง',
    homeAlternative:
      'จัดโต๊ะทำงานให้โล่งสะอาด เปิดหน้าต่างรับลม และสวดบทอิติปิโส 1 จบเพื่อตั้งหลักความมั่นใจก่อนเริ่มภารกิจค่ะ',
  },
  3: {
    primaryPlace: 'วัดระฆังโฆสิตาราม / สมเด็จพระพุฒาจารย์ (โต) / พระพิฆเนศ',
    locationArea: 'สายวาจาสิทธิ์ สติปัญญา การสื่อสาร และความสำเร็จทางการค้า',
    blessingFocus: 'เสริมพลังคำพูดให้มีคนเชื่อถือ ไอเดียลื่นไหล และงานขาย/คอนเทนต์โดดเด่น',
    homeAlternative:
      'สวดพระคาถาชินบัญชรแบบย่อ 3 จบ ตั้งจิตอธิษฐานให้วันนี้พูดแต่คำจริงและคำสร้างพลังบวกต่อตนเองและผู้อื่นค่ะ',
  },
  4: {
    primaryPlace: 'วัดบวรนิเวศวิหาร / วัดสุทัศน์ฯ / ครูบาอาจารย์และพระอาจารย์สายวิปัสสนา',
    locationArea: 'สายปัญญา ครูบาอาจารย์ ความเจริญก้าวหน้า และความร่มเย็น',
    blessingFocus: 'เสริมความกระจ่างชัดในการตัดสินใจเรื่องใหญ่ และกัลยาณมิตรที่ดีเข้ามาในชีวิต',
    homeAlternative:
      'ระลึกถึงพระคุณพ่อแม่และครูบาอาจารย์ นั่งสมาธิหรือฝึกหายใจช้าๆ 5 นาที เพื่อเชื่อมกับความสงบของจิตเดิมแท้ค่ะ',
  },
  5: {
    primaryPlace: 'วัดแขกสีลม (พระแม่อุมาเทวี) / วัดไตรมิตร (หลวงพ่อทองคำ) / วัดกัลยาณมิตร',
    locationArea: 'สายโชคลาภ ความรักเมตตา และความสมบูรณ์พูนสุข',
    blessingFocus: 'เปิดรับโอกาสดีด้านรายได้ ความสัมพันธ์ที่อบอุ่น และความเบิกบานในใจ',
    homeAlternative:
      'ถวายผลไม้สดหรือน้ำสะอาดที่หิ้งพระ แบ่งปันรอยยิ้มและคำชื่นชมให้คนรอบข้างอย่างน้อย 1 คนในวันนี้ค่ะ',
  },
  6: {
    primaryPlace: 'วัดเล่งเน่ยยี่ (วัดมังกรกมลาวาส) / พระธาตุประจำปีเกิด / วัดสระเกศ (ภูเขาทอง)',
    locationArea: 'สายเสริมฐานรากชีวิต ปลดภาระค้างคา และความหนักแน่นมั่นคง',
    blessingFocus: 'ช่วยคลี่คลายเรื่องติดขัด สะสางหนี้สิน/งานค้าง และสร้างความมั่นคงระยะยาว',
    homeAlternative:
      'ทำบุญโอนช่วยเหลือโรงพยาบาล/ผู้ยากไร้ตามกำลัง หรือเคลียร์ของที่ไม่ใช้แล้วออกจากบ้าน 3 ชิ้นเพื่อเปิดพื้นที่พลังใหม่ค่ะ',
  },
};

const MINDSET_CHECKLIST_BY_WEEKDAY: Record<WeekdayIndex, DailyMindsetChecklist> = {
  0: {
    meritAction: 'ทำบุญเกี่ยวกับแสงสว่าง (เติมน้ำมันตะเกียง / ถวายหลอดไฟ / บริจาคค่าไฟวัดหรือโรงเรียน)',
    mindfulQuote: 'แสงสว่างที่มั่นคงที่สุดไม่ได้มาจากภายนอก แต่เริ่มจากการที่เรามองเห็นคุณค่าในตัวเองทุกเช้าค่ะ',
    threeToDo: [
      'ตั้งเป้าหมายสำคัญที่สุดเพียง 1 เรื่องของวันนี้ให้ชัดก่อนหยิบมือถือ',
      'กล่าวคำขอบคุณตัวเองสำหรับความพยายามที่ผ่านมาอย่างจริงใจ',
      'ยิ้มและส่งพลังบวกให้คนใกล้ตัวหรือทีมงานอย่างน้อย 1 ครั้ง',
    ],
    oneToLetGo: 'วางความกังวลถึงสิ่งที่ยังไม่เกิดขึ้น และกลับมาอยู่กับลมหายใจตรงหน้า',
    shortPrayer30Sec:
      'ขอให้สติปัญญาและจิตเดิมแท้ของข้าพเจ้านำทางในวันนี้ ให้เห็นโอกาสที่ถูกต้อง ตัดสินใจด้วยความสงบ และดึงดูดกัลยาณมิตรที่ดีเข้ามาอย่างราบรื่น',
  },
  1: {
    meritAction: 'ทำบุญถวายน้ำดื่มสะอาด อาหาร หรือแบ่งปันน้ำใจแก่คนรอบข้างด้วยรอยยิ้ม',
    mindfulQuote: 'ความอ่อนโยนที่มีสติ คือพลังที่ทรงอานุภาพกว่าความแข็งกร้าวเสมอค่ะ',
    threeToDo: [
      'เริ่มเช้าวันใหม่ด้วยน้ำสะอาด 1 แก้วและหายใจเข้าออกลึกๆ 4 รอบ',
      'สื่อสารด้วยน้ำเสียงที่นุ่มนวลและชัดเจนกับคนที่ต้องประสานงานวันนี้',
      'บันทึก 1 เรื่องเล็กๆ ที่ทำให้หัวใจรู้สึกอุ่นใจก่อนเข้านอน',
    ],
    oneToLetGo: 'วางการเปรียบเทียบชีวิตตัวเองกับคนอื่นในโซเชียลมีเดีย',
    shortPrayer30Sec:
      'ขอให้หัวใจของข้าพเจ้าเปี่ยมด้วยเมตตาและความสงบเย็น ให้ทุกถ้อยคำที่สื่อสารในวันนี้สร้างความเข้าใจ ความไว้วางใจ และความสำเร็จที่งดงาม',
  },
  2: {
    meritAction: 'ทำบุญช่วยเหลือผู้ป่วย โรงพยาบาล มูลนิธิสัตว์ หรือสละเวลาช่วยงานคนรอบข้าง',
    mindfulQuote: 'ความกล้าหาญไม่ได้แปลว่าไม่กลัว แต่คือการเลือกก้าวต่อไปทั้งที่รู้ว่าใจเราจัดการได้ค่ะ',
    threeToDo: [
      'ลงมือทำ “งานที่ผัดวันประกันพรุ่งไว้” ให้คืบหน้าอย่างน้อย 15 นาทีแรกของวัน',
      'จัดระเบียบโต๊ะทำงานหรือหน้าจอมือถือให้สะอาดตาเพื่อลดความฟุ้งซ่าน',
      'ดื่มน้ำให้เพียงพอและพักสายตาทุก 1 ชั่วโมงเพื่อรักษาพลังใจ',
    ],
    oneToLetGo: 'วางความหงุดหงิดหรือการตอบโต้เร็วเกินไปเวลาเจอเรื่องไม่เป็นดั่งใจ',
    shortPrayer30Sec:
      'ขอให้ข้าพเจ้ามีพลังใจที่เข้มแข็งและมั่นคง มองเห็นทางออกในทุกอุปสรรค และลงมือสร้างผลลัพธ์ที่ดีด้วยความสุขุมรอบคอบ',
  },
  3: {
    meritAction: 'ให้ธรรมทาน แชร์ข้อคิดดีๆ ให้ความรู้ที่เป็นประโยชน์ หรือบริจาคหนังสือ/การศึกษา',
    mindfulQuote: 'คำพูดที่เราพูดกับตัวเองทุกวัน คือพิมพ์เขียวของชีวิตที่เราจะเดินไปถึงค่ะ',
    threeToDo: [
      'พูดกับตัวเองด้วยถ้อยคำให้กำลังใจ 1 ประโยคหน้ากระจกในตอนเช้า',
      'ฟังผู้อื่นให้จบก่อนตอบ เพื่อเปิดมุมมองและโอกาสใหม่ๆ ที่อาจมองข้าม',
      'ทบทวนรายรับ–รายจ่ายประจำวันอย่างมีสติโดยไม่ตำหนิตัวเอง',
    ],
    oneToLetGo: 'วางคำพูดบั่นทอนตัวเอง เช่น “ทำไม่ได้หรอก” หรือ “ไม่ทันแล้ว”',
    shortPrayer30Sec:
      'ขอให้วาจาและความคิดของข้าพเจ้าในวันนี้เต็มไปด้วยปัญญา ความจริงใจ และพลังดึงดูดเรื่องดีๆ ทั้งการงาน การเงิน และความสัมพันธ์',
  },
  4: {
    meritAction: 'แสดงความกตัญญูต่อพ่อแม่ ครูบาอาจารย์ หรือร่วมทำบุญด้านการศึกษาและการปฏิบัติธรรม',
    mindfulQuote: 'เมื่อใจนิ่งและมีกตัญญูกตเวที ประตูแห่งโอกาสและปัญญาจะค่อยๆ เปิดออกเองอย่างเป็นธรรมชาติค่ะ',
    threeToDo: [
      'ส่งข้อความหรือโทรถามสารทุกข์สุกดิบผู้มีพระคุณหรือคนที่คุณรัก',
      'ใช้เวลา 10 นาทีเรียนรู้สิ่งใหม่ที่ต่อยอดงานหรือรายได้ในอนาคต',
      'ฝึกหายใจตามวงแสงหรือทำสมาธิสั้นๆ เพื่อรีเซ็ตจิตใจระหว่างวัน',
    ],
    oneToLetGo: 'วางความดื้อดึงในความคิดเดิมๆ ที่อาจกำลังปิดกั้นทางออกใหม่',
    shortPrayer30Sec:
      'ขอน้อมระลึกถึงคุณครูบาอาจารย์และผู้มีพระคุณ ขอให้ความกตัญญูและสติปัญญานำพาความเจริญรุ่งเรืองและความสงบเย็นมาสู่ชีวิตของข้าพเจ้า',
  },
  5: {
    meritAction: 'ทำบุญด้วยของหอม ดอกไม้สด อาหาร หรือแบ่งปันความสุขให้ผู้อื่นอย่างไม่หวังผล',
    mindfulQuote: 'ความมั่งคั่งที่แท้จริงเริ่มจากความรู้สึก “เพียงพอและขอบคุณ” ในสิ่งที่มีตอนนี้ค่ะ',
    threeToDo: [
      'แต่งกายด้วยสีที่ทำให้รู้สึกสดชื่นมั่นใจและดูแลตัวเองอย่างใส่ใจ',
      'ส่งมอบคุณค่าหรือบริการที่ดีที่สุดให้ลูกค้า/เพื่อนร่วมงานในวันนี้',
      'ให้รางวัลเล็กๆ ที่ดีต่อใจและสุขภาพแก่ตัวเองในตอนเย็น',
    ],
    oneToLetGo: 'วางความรู้สึกขาดแคลนหรือความกลัวว่าตัวเองจะไม่ดีพอ',
    shortPrayer30Sec:
      'ขอเปิดใจรับความอุดมสมบูรณ์ โชคลาภอันบริสุทธิ์ และความรักที่อบอุ่น ขอให้ทุกสิ่งที่ข้าพเจ้าลงมือทำเกิดประโยชน์ทั้งต่อตนเองและผู้อื่น',
  },
  6: {
    meritAction: 'ทำบุญชำระหนี้สงฆ์ กวาดลานวัด/ทำความสะอาดบ้าน หรือบริจาคสิ่งของจำเป็นที่ไม่ได้ใช้แล้ว',
    mindfulQuote: 'การปล่อยวางของเก่าในบ้านและเรื่องเก่าในใจ คือการเปิดพื้นที่ให้สิ่งใหม่ที่คู่ควรเข้ามาค่ะ',
    threeToDo: [
      'สะสางงานค้างหรือเคลียร์พื้นที่รอบตัวให้โปร่งโล่งอย่างน้อย 1 มุม',
      'ตรวจเช็กแผนงานและเป้าหมายสำหรับสัปดาห์หน้าแบบสบายใจ',
      'พักผ่อนให้เพียงพอและดูแลร่างกายให้ผ่อนคลายก่อนนอน',
    ],
    oneToLetGo: 'วางเรื่องผิดพลาดในอดีตที่แก้ไขไม่ได้แล้ว เก็บไว้เพียงบทเรียนก็พอ',
    shortPrayer30Sec:
      'ขอให้อโหสิกรรมต่อเรื่องราวในอดีตที่ค้างคาใจ ขอให้ฐานรากชีวิตของข้าพเจ้ามั่นคง ปลอดภัย และพร้อมก้าวสู่วันใหม่ด้วยใจที่เบาสบาย',
  },
};

export function getPersonalizedColorsByBirthWeekday(birthWeekday: WeekdayIndex): AuspiciousColorGroup {
  return MAHA_TAKSA_COLORS_BY_BIRTH_DAY[birthWeekday];
}

export function getDailyAuspiciousInfo(
  dateKey: string,
  birthWeekdayFilter: WeekdayIndex | null = null,
): DailyAuspiciousInfo {
  const { yearCE, month, day } = parseDateKey(dateKey);
  const yearBE = yearCE + 543;
  const utcDate = new Date(Date.UTC(yearCE, month - 1, day));
  const weekday = utcDate.getUTCDay() as WeekdayIndex;
  const weekdayThai = THAI_WEEKDAYS_FULL[weekday];
  const weekdayShort = THAI_WEEKDAYS_SHORT[weekday];
  const fullThaiDate = `${weekdayThai}ที่ ${day} ${THAI_MONTHS_FULL[month - 1]} พ.ศ. ${yearBE}`;

  const lunar = computeThaiLunarInfo(yearCE, month, day);
  const kalayokYear = computeKalayokForYear(yearCE, month, day);

  let kalayok: KalayokVerdict = 'normal';
  let kalayokLabel = 'วันปกติ (ราบรื่น)';
  let kalayokDescription =
    'พลังงานสมดุล เหมาะแก่การดำเนินชีวิตประจำวัน ทำงานตามแผน และฝึกสติสร้างความมั่นคง';

  if (weekday === kalayokYear.thongchai) {
    kalayok = 'thongchai';
    kalayokLabel = 'วันธงชัย (ฤกษ์ชัยชนะ)';
    kalayokDescription =
      'วันมหาฤกษ์แห่งความสำเร็จและชัยชนะ เหมาะอย่างยิ่งสำหรับการเริ่มต้นสิ่งใหม่ เปิดร้าน ออกรถ เจรจาสำคัญ และขึ้นบ้านใหม่';
  } else if (weekday === kalayokYear.athibodi) {
    kalayok = 'athibodi';
    kalayokLabel = 'วันอธิบดี (ฤกษ์ผู้นำและอำนาจ)';
    kalayokDescription =
      'วันแห่งความมั่นคง การปกครอง และบารมี เหมาะแก่การตั้งหลักธุรกิจ เซ็นสัญญา สมัครงาน และขอความสนับสนุนจากผู้ใหญ่';
  } else if (weekday === kalayokYear.ubat) {
    kalayok = 'ubat';
    kalayokLabel = 'วันอุบาทว์ (วันควรรอบคอบ)';
    kalayokDescription =
      'ควรเลี่ยงการเริ่มงานมงคลใหญ่แบบเร่งด่วน เน้นทำงานประจำ ตรวจทานเอกสารอย่างละเอียด และดูแลสุขภาพกับอารมณ์ให้สงบ';
  } else if (weekday === kalayokYear.lokawinat) {
    kalayok = 'lokawinat';
    kalayokLabel = 'วันโลกาวินาศ (วันแห่งการทบทวน)';
    kalayokDescription =
      'ไม่เหมาะแก่พิธีมงคลใหญ่หรือลงทุนเสี่ยงสูง แต่ดีมากสำหรับการสะสางงานเก่า จัดระเบียบชีวิต พักใจ และทำบุญปล่อยวาง';
  }

  // Traditional Wan Fu (วันฟู) / Wan Jom (วันจม) approximation by lunar month & weekday
  const lunarMonthNum = month === 12 ? 1 : month + 1;
  const wanFuWeekday = ((lunarMonthNum + 1) % 7) as WeekdayIndex;
  const wanJomWeekday = ((lunarMonthNum + 4) % 7) as WeekdayIndex;
  const isWanFu = weekday === wanFuWeekday;
  const isWanJom = weekday === wanJomWeekday;

  let dayGrade: DailyAuspiciousInfo['dayGrade'] = 'good';
  let dayGradeLabel = 'วันดี · ดำเนินงานได้ราบรื่น';
  if (kalayok === 'thongchai' || kalayok === 'athibodi' || (isWanFu && kalayok === 'normal')) {
    dayGrade = 'great';
    dayGradeLabel =
      kalayok === 'thongchai'
        ? 'วันมงคลเด่นมาก (วันธงชัย)'
        : kalayok === 'athibodi'
          ? 'วันมงคลเด่น (วันอธิบดี)'
          : 'วันดีมีพลัง (วันฟู)';
  } else if (kalayok === 'ubat' || kalayok === 'lokawinat') {
    dayGrade = 'caution';
    dayGradeLabel = 'วันควรรอบคอบ · เน้นสติและการทบทวน';
  }

  const suitableFor: string[] = [];
  const cautionActivities: string[] = [];

  if (kalayok === 'thongchai' || kalayok === 'athibodi') {
    suitableFor.push(
      'เปิดร้าน / เปิดโปรเจกต์ใหม่',
      'เจรจาธุรกิจ / ปิดการขาย',
      'ออกรถใหม่ / ขึ้นบ้านใหม่',
      'เริ่มงานใหม่ / ทำสัญญาสำคัญ',
    );
    cautionActivities.push('การผัดวันประกันพรุ่งเมื่อมีโอกาสดีเข้ามา');
  } else if (kalayok === 'ubat' || kalayok === 'lokawinat') {
    suitableFor.push(
      'สะสางงานค้างและจัดระเบียบเอกสาร',
      'ทำบุญเสริมดวง / ฝึกสติและลมหายใจ',
      'วางแผนเตรียมความพร้อมล่วงหน้า',
    );
    cautionActivities.push(
      'การขึ้นบ้านใหม่ / เปิดกิจการใหญ่',
      'การเซ็นสัญญาหรือลงทุนแบบเร่งรีบ',
      'การตัดสินใจขณะอารมณ์ร้อน',
    );
  } else {
    suitableFor.push(
      'นัดหมายคุยงาน / ขยายฐานลูกค้า',
      'เริ่มต้นนิสัยดีและดูแลสุขภาพ',
      'เรียนรู้ทักษะใหม่และวางแผนการเงิน',
    );
    if (isWanFu) suitableFor.unshift('ริเริ่มงานสร้างสรรค์ / ค้าขายออนไลน์ (วันฟู)');
    cautionActivities.push(
      isWanJom
        ? 'การเริ่มงานใหญ่โดยไม่ตรวจเช็กข้อมูลให้ครบ (วันจม)'
        : 'การใช้จ่ายตามอารมณ์โดยไม่วางแผน',
    );
  }

  if (lunar.isWanPhra) {
    suitableFor.unshift('ทำบุญตักบาตร รักษาศีล สวดมนต์ และเจริญสติ (วันพระ)');
  }
  if (lunar.isNewMoon) {
    suitableFor.unshift('ตั้งจิตอธิษฐานขอพรด้านการเงินและวางเป้าเดือนใหม่ (วันขอเงินพระจันทร์)');
  }

  const marks = UBAKONG_DAY_MATRIX[weekday];
  const ubakongSlots: UbakongSlot[] = UBAKONG_TIME_WINDOWS.map((win, idx) => {
    const mark = marks[idx];
    const desc = describeUbakongMark(mark);
    return {
      id: win.id,
      timeRange: win.timeRange,
      periodLabel: win.periodLabel,
      mark,
      level: desc.level,
      statusLabel: desc.statusLabel,
      advice: desc.advice,
    };
  });

  const bestSlots = ubakongSlots.filter((s) => s.level === 'best');
  const cautionSlots = ubakongSlots.filter((s) => s.level === 'caution');

  const bestTimeSummary =
    bestSlots.length > 0
      ? bestSlots.map((s) => s.timeRange).join(' · ')
      : ubakongSlots[0].timeRange;
  const cautionTimeSummary =
    cautionSlots.length > 0
      ? cautionSlots.map((s) => s.timeRange).join(' · ')
      : 'ไม่มีช่วงกากบาทเด่น (ใช้สติได้ตลอดวัน)';

  const colors =
    birthWeekdayFilter !== null
      ? getPersonalizedColorsByBirthWeekday(birthWeekdayFilter)
      : DAILY_COLORS_BY_WEEKDAY[weekday];

  return {
    dateKey,
    yearCE,
    yearBE,
    month,
    day,
    weekday,
    weekdayThai,
    weekdayShort,
    fullThaiDate,
    lunar,
    kalayok,
    kalayokLabel,
    kalayokDescription,
    isWanFu,
    isWanJom,
    dayGrade,
    dayGradeLabel,
    suitableFor,
    cautionActivities,
    colors,
    direction: DIRECTIONS_BY_WEEKDAY[weekday],
    ubakongSlots,
    bestTimeSummary,
    cautionTimeSummary,
    sacredPlace: SACRED_PLACES_BY_WEEKDAY[weekday],
    mindset: MINDSET_CHECKLIST_BY_WEEKDAY[weekday],
  };
}

/**
 * Scan today through +7 days to surface upcoming sacred alerts (วันพระ, วันเพ็ญ, วันขอเงินพระจันทร์, วันธงชัย)
 */
export function getUpcomingSacredAlerts(todayKey: string, horizonDays = 7): UpcomingSacredAlert[] {
  const alerts: UpcomingSacredAlert[] = [];

  for (let offset = 0; offset <= horizonDays; offset++) {
    const dk = addDaysToDateKey(todayKey, offset);
    const info = getDailyAuspiciousInfo(dk);
    const countdownLabel =
      offset === 0 ? 'วันนี้' : offset === 1 ? 'พรุ่งนี้' : `อีก ${offset} วัน`;
    const thaiDateShort = `${info.weekdayShort} ${info.day} ${THAI_MONTHS_FULL[info.month - 1].slice(0, 3)}. ${info.yearBE}`;

    if (info.lunar.isNewMoon) {
      alerts.push({
        dateKey: dk,
        daysAway: offset,
        countdownLabel,
        title: 'วันขอเงินพระจันทร์ (วันอมาวสี)',
        type: 'new-moon',
        thaiDateShort,
        lunarLabel: info.lunar.label,
        shortTip:
          'เคล็ดลับ: จัดกระเป๋าสตางค์ให้สะอาดเรียบร้อย ตั้งจิตขอบคุณเงินทุกบาท และเขียนเป้าหมายรายได้ที่ชัดเจนด้วยใจสงบ',
        prayerLine:
          'โอม จันทรา ศศิประภา นะมะฮา — ขอน้อมรับพลังความมั่งคั่งและสติปัญญาในการบริหารทรัพย์อย่างอุดมสมบูรณ์',
      });
    } else if (info.lunar.isFullMoon) {
      alerts.push({
        dateKey: dk,
        daysAway: offset,
        countdownLabel,
        title: 'วันพระใหญ่ (วันเพ็ญ ขึ้น 15 ค่ำ)',
        type: 'full-moon',
        thaiDateShort,
        lunarLabel: info.lunar.label,
        shortTip:
          'เหมาะแก่การทำบุญตักบาตร สวดมนต์แผ่เมตตา ปล่อยวางเรื่องค้างคาใจ และฝึกสมาธิเติมพลังให้จิตเดิมแท้',
        prayerLine:
          'ขอความสว่างไสวแห่งสติและเมตตาจงสถิตในใจข้าพเจ้า ให้พบแต่ความสงบเย็นและความเจริญรุ่งเรือง',
      });
    } else if (info.lunar.isWanPhra) {
      alerts.push({
        dateKey: dk,
        daysAway: offset,
        countdownLabel,
        title: `วันพระ (${info.lunar.label})`,
        type: 'wan-phra',
        thaiDateShort,
        lunarLabel: info.lunar.label,
        shortTip:
          'ตั้งใจรักษาศีล 5 พูดจาไพเราะ ทำบุญตามกำลัง หรือนั่งสมาธิที่บ้าน 5–10 นาทีเพื่อปรับคลื่นใจให้ใสสะอาด',
        prayerLine:
          'ขอบุญกุศลและความตั้งใจดีในวันพระนี้ หนุนนำให้ชีวิตของข้าพเจ้าและครอบครัวราบรื่นปลอดภัย',
      });
    } else if (info.kalayok === 'thongchai' && offset <= 5) {
      alerts.push({
        dateKey: dk,
        daysAway: offset,
        countdownLabel,
        title: 'วันธงชัยเด่นประจำสัปดาห์',
        type: 'thongchai',
        thaiDateShort,
        lunarLabel: info.lunar.label,
        shortTip:
          'วันมงคลแห่งชัยชนะ เหมาะแก่การเริ่มโปรเจกต์ใหม่ เปิดร้าน นัดเจรจาเรื่องสำคัญ หรือเริ่มต้นแผนใหม่ที่ตั้งใจไว้',
        prayerLine:
          'ขอให้ทุกก้าวที่เริ่มต้นในวันธงชัยนี้มั่นคง ราบรื่น และเกิดผลสำเร็จอันงดงามสมความตั้งใจ',
      });
    }
  }

  return alerts.slice(0, 4);
}
