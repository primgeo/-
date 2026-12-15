import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Persistent server-side store confined strictly inside /data
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'jitdermtae-store.json');
const SHARE_CARDS_DIR = path.resolve(DATA_DIR, 'share-cards');
const TTS_CACHE_DIR = path.resolve(DATA_DIR, 'tts-cache');
const TEACHER_LIFETIME_PHONE = '0858363555';

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata & speechConfig require v1beta)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

type TierId = 'free' | 'basic' | 'vip-monthly' | 'vip-yearly' | 'vip-lifetime';

function isVipTierId(tierId: TierId): boolean {
  return tierId === 'vip-monthly' || tierId === 'vip-yearly' || tierId === 'vip-lifetime';
}

function getFreePrivateQuotaForTier(tierId: TierId): number {
  if (tierId === 'vip-lifetime') return 3;
  if (tierId === 'vip-yearly') return 1;
  return 0;
}

interface StoredOrderItem {
  productId: string;
  title: string;
  category: 'ebook' | 'card-deck';
  price: number;
  quantity: number;
}

interface StoredOrder {
  orderCode: string;
  customerName: string;
  customerContact: string;
  customerEmail?: string;
  referredByCode?: string | null;
  paymentNote: string;
  slipImageDataUrl?: string;
  items: StoredOrderItem[];
  hasEbook: boolean;
  subtotal: number;
  vipDiscount: number;
  pointsUsed: number;
  pointsDiscount: number;
  finalTotal: number;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
}

interface StoredBooking {
  bookingRef: string;
  packageId: string;
  packageTitle: string;
  duration: string;
  customerName: string;
  customerContact: string;
  preferredDate: string;
  preferredSlot: string;
  topic: string;
  paymentNote?: string;
  slipImageDataUrl?: string;
  originalPrice: number;
  vipDiscount: number;
  pointsUsed: number;
  pointsDiscount: number;
  finalPrice: number;
  memberEmail?: string;
  usedFreeQuota?: boolean;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

interface StoredDayScheduleOverride {
  closed?: boolean;
  opened?: boolean;
  blockedSlots?: string[];
  customSlots?: string[];
  note?: string;
}

interface StoredBookingSchedule {
  bookingMode: 'open-by-default' | 'open-only';
  defaultSlots: string[];
  closedWeekdays: number[];
  dateOverrides: Record<string, StoredDayScheduleOverride>;
  updatedAt?: string;
}

interface StoredMember {
  memberId: string;
  name: string;
  email: string;
  contactChannel: string;
  tierId: TierId;
  registeredAt: string;
  referralCode: string | null;
  referredByCode: string | null;
  payoutBankName: string;
  payoutAccountName: string;
  payoutAccountNumber: string;
  taxId?: string;
  taxAddress?: string;
  notes: string;
  pinSalt?: string;
  pinHash?: string;
  pinVersion?: number;
  pinSetAt?: string;
  pinLockedAt?: string;
  pinResetRequestedAt?: string;
  pinLockReason?: string;
}

interface StoredMembershipPayment {
  paymentCode: string;
  memberId: string;
  memberName: string;
  memberEmail: string;
  memberContact: string;
  tierId: TierId;
  tierName: string;
  amount: number;
  referredByCode: string | null;
  paymentNote: string;
  slipImageDataUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt: string;
  approvedAt?: string;
}

interface StoredReferralCommission {
  id: string;
  referrerMemberId: string;
  referrerCode: string;
  referrerName: string;
  referredMemberId: string;
  referredMemberName: string;
  sourceType: 'membership' | 'order';
  sourceRef: string;
  paidAmount: number;
  commissionRate: number;
  commissionAmount: number;
  createdAt: string;
}

interface StoredReferralPayout {
  payoutId: string;
  referrerMemberId: string;
  referrerName: string;
  referrerCode: string;
  /** Gross commission settled (100%) */
  amount: number;
  grossAmount?: number;
  withholdingTaxRate?: number;
  withholdingTaxAmount?: number;
  netTransferAmount?: number;
  cutoffCycle?: string;
  bankFrom: string;
  recipientBankInfo: string;
  recipientTaxId?: string;
  recipientTaxAddress?: string;
  slipImageDataUrl: string;
  transferDate: string;
  note: string;
  createdAt: string;
}

interface StoredReferralPointReward {
  id: string;
  referrerMemberId: string;
  referrerCode: string;
  referredMemberId: string;
  referredMemberName: string;
  points: number;
  createdAt: string;
}

interface StoredTierWelcomeReward {
  id: string;
  memberId: string;
  tierId: TierId;
  points: number;
  createdAt: string;
}

interface StoredReview {
  id: string;
  authorName: string;
  roleOrContext: string;
  rating: number;
  comment: string;
  dateLabel: string;
  readingType: string;
  status: 'pending' | 'approved' | 'hidden';
  memberEmail?: string;
  clientToken?: string;
  pointsRewarded: boolean;
  rewardPoints: number;
  createdAt: string;
  approvedAt?: string;
}

interface StoredSiteStats {
  totalVisits: number;
  wheelSpins: number;
  cardDraws: number;
  guideReads: number;
  updatedAt: string;
}

interface StoredMindProgrammingOverride {
  keyword?: string;
  reflectionText?: string;
  affirmationText?: string;
  todayAction?: string;
  updatedAt: string;
}

interface ServerStoreData {
  adminAuthHash?: {
    salt: string;
    hash: string;
    claimedAt: string;
  };
  publicAppUrl?: string;
  lastReferralSeq?: number;
  siteStats?: StoredSiteStats;
  ebookLinks: Record<string, string>;
  bookingSchedule: StoredBookingSchedule;
  mindProgrammingOverrides?: Record<string, StoredMindProgrammingOverride>;
  orders: StoredOrder[];
  bookings: StoredBooking[];
  members: StoredMember[];
  membershipPayments: StoredMembershipPayment[];
  referralCommissions: StoredReferralCommission[];
  referralPayouts: StoredReferralPayout[];
  referralPointRewards: StoredReferralPointReward[];
  tierWelcomeRewards: StoredTierWelcomeReward[];
  reviews: StoredReview[];
}

const LEGACY_DEFAULT_BOOKING_SLOTS: string[] = [
  '10:00 – 11:30 น.',
  '13:30 – 15:00 น.',
  '16:00 – 17:30 น.',
  '19:30 – 21:00 น.',
];

const DEFAULT_BOOKING_SLOTS: string[] = [
  '10:00 – 11:30 น.',
  '11:30 – 13:00 น.',
  '13:00 – 14:30 น.',
  '14:30 – 16:00 น.',
  '16:00 – 17:30 น.',
  '17:30 – 19:00 น.',
  '19:00 – 20:30 น.',
  '20:30 – 22:00 น.',
  '22:00 – 23:30 น.',
];

function formatBookingSlotLabel(raw: string): string {
  const cleaned = raw.trim().slice(0, 60);
  const match = cleaned.match(
    /^(\d{1,2})[.:](\d{2})\s*[-–—]\s*(\d{1,2})[.:](\d{2})(?:\s*น\.?)?$/,
  );
  if (match) {
    const sh = Number(match[1]);
    const sm = Number(match[2]);
    const eh = Number(match[3]);
    const em = Number(match[4]);
    if (sh >= 0 && sh <= 23 && sm >= 0 && sm <= 59 && eh >= 0 && eh <= 24 && em >= 0 && em <= 59) {
      return `${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')} – ${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')} น.`;
    }
  }
  return cleaned;
}

function parseSlotStartMinutes(slotLabel: string): number | null {
  const match = slotLabel.trim().match(/^(\d{1,2})[.:](\d{2})/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function createDefaultBookingSchedule(): StoredBookingSchedule {
  return {
    bookingMode: 'open-by-default',
    defaultSlots: [...DEFAULT_BOOKING_SLOTS],
    closedWeekdays: [],
    dateOverrides: {},
  };
}

function normalizeBookingSchedule(raw: unknown): StoredBookingSchedule {
  const fallback = createDefaultBookingSchedule();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<StoredBookingSchedule>;
  const bookingMode = obj.bookingMode === 'open-only' ? 'open-only' : 'open-by-default';
  const rawDefaultSlots =
    Array.isArray(obj.defaultSlots) && obj.defaultSlots.length > 0
      ? Array.from(
          new Set(
            obj.defaultSlots
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .map((s) => formatBookingSlotLabel(s)),
          ),
        ).slice(0, 12)
      : [...DEFAULT_BOOKING_SLOTS];
  const isUntouchedLegacyDefault =
    !obj.updatedAt &&
    rawDefaultSlots.length === LEGACY_DEFAULT_BOOKING_SLOTS.length &&
    rawDefaultSlots.every((slot, idx) => slot === LEGACY_DEFAULT_BOOKING_SLOTS[idx]);
  const defaultSlots = isUntouchedLegacyDefault ? [...DEFAULT_BOOKING_SLOTS] : rawDefaultSlots;
  const closedWeekdays = Array.isArray(obj.closedWeekdays)
    ? Array.from(
        new Set(
          obj.closedWeekdays
            .map((d) => Number(d))
            .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6),
        ),
      )
    : [];
  const dateOverrides: Record<string, StoredDayScheduleOverride> = {};
  if (obj.dateOverrides && typeof obj.dateOverrides === 'object') {
    for (const [key, val] of Object.entries(obj.dateOverrides)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !val || typeof val !== 'object') continue;
      const v = val as StoredDayScheduleOverride;
      const cleanOverride: StoredDayScheduleOverride = {};
      if (v.closed === true) cleanOverride.closed = true;
      if (v.opened === true) cleanOverride.opened = true;
      if (Array.isArray(v.blockedSlots) && v.blockedSlots.length > 0) {
        cleanOverride.blockedSlots = Array.from(
          new Set(
            v.blockedSlots
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .map((s) => formatBookingSlotLabel(s)),
          ),
        ).slice(0, 12);
      }
      if (Array.isArray(v.customSlots) && v.customSlots.length > 0) {
        cleanOverride.customSlots = Array.from(
          new Set(
            v.customSlots
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .map((s) => formatBookingSlotLabel(s)),
          ),
        ).slice(0, 12);
      }
      if (typeof v.note === 'string' && v.note.trim().length > 0) {
        cleanOverride.note = v.note.trim().slice(0, 120);
      }
      if (Object.keys(cleanOverride).length > 0) {
        dateOverrides[key] = cleanOverride;
      }
    }
  }
  return {
    bookingMode,
    defaultSlots: defaultSlots.length > 0 ? defaultSlots : [...DEFAULT_BOOKING_SLOTS],
    closedWeekdays,
    dateOverrides,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
  };
}

const VALID_EBOOK_IDS = [
  'ebook-vol-1',
  'ebook-vol-2',
  'ebook-vol-3',
  'ebook-vol-4',
  'ebook-bundle-4',
  'ebook-gypsy-1',
  'ebook-gypsy-2',
  'ebook-gypsy-3',
  'ebook-jitdermtae-1',
  'ebook-jitdermtae-2',
  'ebook-jitdermtae-3',
] as const;

const EBOOK_TITLES: Record<string, string> = {
  'ebook-vol-1': 'Ebook เล่ม 1 หยุดนิ่ง…ฟังเสียงข้างใน',
  'ebook-vol-2': 'Ebook เล่ม 2 เปลี่ยนมุมมอง…ปลดล็อกความคิด',
  'ebook-vol-3': 'Ebook เล่ม 3 โอบกอดทุกความรู้สึก…ด้วยความเมตตา',
  'ebook-vol-4': 'Ebook เล่ม 4 ก้าวไปข้างหน้า…สร้างชีวิตที่ปรารถนา',
  'ebook-bundle-4': 'Ebook รวมเล่ม 24 วิธีแก้ปมปัญหาในใจ',
  'ebook-gypsy-1': 'Ebook ไพ่ยิปซี เล่ม 1 ชุดหลัก (Major Arcana)',
  'ebook-gypsy-2': 'Ebook ไพ่ยิปซี เล่ม 2 ชุดรอง (Minor Arcana)',
  'ebook-gypsy-3': 'Ebook ไพ่ยิปซี เล่ม 3 ไพ่บุคคล (Court Cards)',
  'ebook-jitdermtae-1': 'Ebook ไพ่จิตเดิมแท้ “ชุดพื้นฐานเริ่มต้น”',
  'ebook-jitdermtae-2': 'Ebook ไพ่จิตเดิมแท้ “ชุดเสริม 56 ใบ”',
  'ebook-jitdermtae-3': 'Ebook ไพ่จิตเดิมแท้ รวม 99 ใบ',
};

const DEFAULT_EBOOK_LINKS: Record<string, string> = {
  'ebook-vol-1': 'https://heyzine.com/flip-book/e5c35fc6c7.html',
  'ebook-vol-2': 'https://heyzine.com/flip-book/4cc0c63173.html',
  'ebook-vol-3': 'https://heyzine.com/flip-book/3254b53c63.html',
  'ebook-vol-4': 'https://heyzine.com/flip-book/801030946f.html',
  'ebook-bundle-4': '',
  'ebook-gypsy-1': 'https://anyflip.com/zpsiz/nrtp/',
  'ebook-gypsy-2': 'https://anyflip.com/zpsiz/ukib/',
  'ebook-gypsy-3': 'https://anyflip.com/zpsiz/sbbo/',
  'ebook-jitdermtae-1': 'https://online.anyflip.com/zpsiz/pqur/mobile/index.html',
  'ebook-jitdermtae-2': 'https://online.anyflip.com/zpsiz/wrnh/mobile/index.html',
  'ebook-jitdermtae-3': 'https://online.anyflip.com/zpsiz/wdqg/mobile/index.html',
};

// Server-authoritative membership pricing
const MEMBERSHIP_PLAN_PRICES: Record<TierId, { name: string; price: number }> = {
  free: { name: 'สมาชิกฟรี', price: 0 },
  basic: { name: 'สมาชิกพื้นฐาน', price: 99 },
  'vip-monthly': { name: 'สมาชิก VIP รายเดือน', price: 299 },
  'vip-yearly': { name: 'สมาชิก VIP รายปี', price: 2999 },
  'vip-lifetime': { name: 'สมาชิก VIP ตลอดชีพ', price: 9999 },
};

const INVITE_SIGNUP_BONUS_POINTS = 100;

const TIER_WELCOME_BONUS_POINTS: Record<TierId, number> = {
  free: 300,
  basic: 1000,
  'vip-monthly': 2000,
  'vip-yearly': 5000,
  'vip-lifetime': 5000,
};

const SEED_REVIEWS: StoredReview[] = [
  {
    id: 'rev-seed-1',
    authorName: 'คุณพิมพ์ชนก ว.',
    roleOrContext: 'พนักงานบริษัท · กรุงเทพฯ',
    rating: 5,
    comment:
      'ชอบคำทำนายของไพ่จิตเดิมแท้มากค่ะ อ่านแล้วไม่ได้รู้สึกกลัวหรือกังวล แต่เหมือนได้คุยกับเพื่อนที่เข้าใจและช่วยให้เรากลับมาทบทวนตัวเองได้อย่างสงบจริง ๆ',
    dateLabel: '2 วันที่แล้ว',
    readingType: 'ไพ่จิตเดิมแท้ 3 ใบ',
    status: 'approved',
    pointsRewarded: true,
    rewardPoints: 30,
    createdAt: '2026-01-10T08:00:00.000Z',
    approvedAt: '2026-01-10T08:05:00.000Z',
  },
  {
    id: 'rev-seed-2',
    authorName: 'คุณธนากร ร.',
    roleOrContext: 'เจ้าของธุรกิจส่วนตัว · เชียงใหม่',
    rating: 5,
    comment:
      'เปิดวงล้อเลขศาสตร์ตอนเช้าก่อนเริ่มงานเกือบทุกวันครับ ข้อคิดเรื่องการงานและการเงินตรงจังหวะชีวิตมาก ช่วยเตือนสติก่อนตัดสินใจเรื่องสำคัญได้ดีเลย',
    dateLabel: '5 วันที่แล้ว',
    readingType: 'วงล้อเลขศาสตร์ 0–99,00',
    status: 'approved',
    pointsRewarded: true,
    rewardPoints: 30,
    createdAt: '2026-01-08T08:00:00.000Z',
    approvedAt: '2026-01-08T08:05:00.000Z',
  },
  {
    id: 'rev-seed-3',
    authorName: 'คุณณัฐณิชา ส.',
    roleOrContext: 'นักออกแบบอิสระ · นนทบุรี',
    rating: 5,
    comment:
      'อ่าน Ebook เล่ม 1–2 แล้วน้ำตาซึมเลยค่ะ ภาษาของอาจารย์อบอุ่น อ่านเข้าใจง่าย และมีแบบฝึกหัดที่ช่วยให้วางเรื่องค้างใจที่แบกมานานลงได้จริง ๆ',
    dateLabel: '1 สัปดาห์ที่แล้ว',
    readingType: 'Ebook 24 วิธีแก้ปมในใจ',
    status: 'approved',
    pointsRewarded: true,
    rewardPoints: 30,
    createdAt: '2026-01-05T08:00:00.000Z',
    approvedAt: '2026-01-05T08:05:00.000Z',
  },
];

const PAYOUT_THRESHOLD_BAHT = 500;
const REFERRAL_RATE = 0.1;
const WITHHOLDING_TAX_RATE = 0.03;
const PAYOUT_DAY_OF_MONTH = 10;
const SCB_BANK_LABEL = 'ธนาคารไทยพาณิชย์ (SCB) 402-977-864-2 (วนีย์ณัท เจริญพันธ์)';

const THAI_MONTH_NAMES = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

function roundBaht(val: number): number {
  return Math.round(val * 100) / 100;
}

function getThailandDateParts(input: Date | string): { year: number; month: number; day: number } {
  const d = typeof input === 'string' ? new Date(input) : input;
  const ms = Number.isNaN(d.getTime()) ? Date.now() : d.getTime();
  // Shift to UTC+7 (Asia/Bangkok, no DST)
  const bkk = new Date(ms + 7 * 60 * 60 * 1000);
  return {
    year: bkk.getUTCFullYear(),
    month: bkk.getUTCMonth() + 1,
    day: bkk.getUTCDate(),
  };
}

function formatYearMonth(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function formatThaiMonthLabel(year: number, month: number): string {
  const thaiYear = year + 543;
  const label = THAI_MONTH_NAMES[Math.max(0, Math.min(11, month - 1))] || '';
  return `${label} ${thaiYear}`;
}

function getThailandYearMonth(isoDate: string): string {
  const { year, month } = getThailandDateParts(isoDate);
  return formatYearMonth(year, month);
}

function getPayoutScheduleInfo(now = new Date()) {
  const { year, month, day } = getThailandDateParts(now);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;

  const closedCycleMonth = formatYearMonth(prevYear, prevMonth);
  const currentMonth = formatYearMonth(year, month);
  const closedCycleLabel = formatThaiMonthLabel(prevYear, prevMonth);
  const currentMonthLabel = formatThaiMonthLabel(year, month);

  // If today is on/before the 10th, this month's 10th is the payout date for the closed cycle;
  // after the 10th, the next scheduled payout date is the 10th of next month (while any unpaid closed balance stays payable immediately).
  const nextPayoutDateLabel =
    day <= PAYOUT_DAY_OF_MONTH
      ? `${PAYOUT_DAY_OF_MONTH} ${currentMonthLabel}`
      : `${PAYOUT_DAY_OF_MONTH} ${formatThaiMonthLabel(nextYear, nextMonth)}`;

  return {
    cutoffRuleLabel: 'ตัดยอดทุกวันสิ้นเดือน · โอนจ่ายทุกวันที่ 10 ของเดือนถัดไป (ขั้นต่ำ 500 บาท · หัก ณ ที่จ่าย 3% · ทบยอดอัตโนมัติ)',
    payoutDayOfMonth: PAYOUT_DAY_OF_MONTH,
    whtRate: WITHHOLDING_TAX_RATE,
    thresholdBaht: PAYOUT_THRESHOLD_BAHT,
    closedCycleMonth,
    closedCycleLabel,
    currentMonth,
    currentMonthLabel,
    nextPayoutDateLabel,
  };
}

function normalizePayoutRecord(p: StoredReferralPayout) {
  const grossAmount = roundBaht(typeof p.grossAmount === 'number' ? p.grossAmount : p.amount);
  const withholdingTaxRate =
    typeof p.withholdingTaxRate === 'number' ? p.withholdingTaxRate : 0;
  const withholdingTaxAmount = roundBaht(
    typeof p.withholdingTaxAmount === 'number'
      ? p.withholdingTaxAmount
      : grossAmount * withholdingTaxRate,
  );
  const netTransferAmount = roundBaht(
    typeof p.netTransferAmount === 'number'
      ? p.netTransferAmount
      : grossAmount - withholdingTaxAmount,
  );
  return {
    ...p,
    amount: grossAmount,
    grossAmount,
    withholdingTaxRate,
    withholdingTaxAmount,
    netTransferAmount,
    cutoffCycle: p.cutoffCycle || (p.transferDate || p.createdAt).slice(0, 7),
    recipientTaxId: p.recipientTaxId || '',
    recipientTaxAddress: p.recipientTaxAddress || '',
  };
}

function ensureStorePathConfined(targetPath: string): void {
  const normalized = path.resolve(targetPath);
  if (!normalized.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
}

function normalizeSiteStats(raw: unknown): StoredSiteStats {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<StoredSiteStats>) : {};
  return {
    totalVisits: Math.max(0, Math.floor(Number(obj.totalVisits) || 0)),
    wheelSpins: Math.max(0, Math.floor(Number(obj.wheelSpins) || 0)),
    cardDraws: Math.max(0, Math.floor(Number(obj.cardDraws) || 0)),
    guideReads: Math.max(0, Math.floor(Number(obj.guideReads) || 0)),
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

function normalizeMindProgrammingOverrides(
  raw: unknown,
): Record<string, StoredMindProgrammingOverride> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, StoredMindProgrammingOverride> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id < 1 || id > 99 || !val || typeof val !== 'object') continue;
    const item = val as Partial<StoredMindProgrammingOverride>;
    const entry: StoredMindProgrammingOverride = {
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    };
    if (typeof item.keyword === 'string' && item.keyword.trim()) {
      entry.keyword = item.keyword.trim().slice(0, 120);
    }
    if (typeof item.reflectionText === 'string' && item.reflectionText.trim()) {
      entry.reflectionText = item.reflectionText.trim().slice(0, 1500);
    }
    if (typeof item.affirmationText === 'string' && item.affirmationText.trim()) {
      entry.affirmationText = item.affirmationText.trim().slice(0, 1500);
    }
    if (typeof item.todayAction === 'string' && item.todayAction.trim()) {
      entry.todayAction = item.todayAction.trim().slice(0, 1000);
    }
    if (entry.keyword || entry.reflectionText || entry.affirmationText || entry.todayAction) {
      result[String(id)] = entry;
    }
  }
  return result;
}

function ensureTeacherLifetimeMember(store: ServerStoreData): boolean {
  let changed = false;
  const teacherNorm = normalizeContactIdentifier(TEACHER_LIFETIME_PHONE);
  const existing = store.members.find(
    (m) => normalizeContactIdentifier(m.contactChannel) === teacherNorm,
  );
  if (existing) {
    if (existing.tierId !== 'vip-lifetime') {
      existing.tierId = 'vip-lifetime';
      changed = true;
    }
    if (!existing.referralCode) {
      existing.referralCode = generateUniqueReferralCode(store);
      changed = true;
    }
    if (!existing.name || existing.name === TEACHER_LIFETIME_PHONE) {
      existing.name = 'อาจารย์วนีย์ณัท เจริญพันธ์';
      changed = true;
    }
  } else {
    store.members.unshift({
      memberId: 'MEM-TEACHER-0858363555',
      name: 'อาจารย์วนีย์ณัท เจริญพันธ์',
      email: '',
      contactChannel: TEACHER_LIFETIME_PHONE,
      tierId: 'vip-lifetime',
      registeredAt: new Date().toISOString(),
      referralCode: generateUniqueReferralCode(store),
      referredByCode: null,
      payoutBankName: 'ธนาคารไทยพาณิชย์ (SCB)',
      payoutAccountName: 'วนีย์ณัท เจริญพันธ์',
      payoutAccountNumber: '',
      notes: 'สิทธิ์ VIP ตลอดชีพของอาจารย์วนีย์ณัท (เบอร์ 0858363555)',
    });
    changed = true;
  }
  return changed;
}

function loadStore(): ServerStoreData {
  ensureStorePathConfined(STORE_FILE);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      const initial: ServerStoreData = {
        publicAppUrl: '',
        lastReferralSeq: 0,
        siteStats: normalizeSiteStats(null),
        ebookLinks: { ...DEFAULT_EBOOK_LINKS },
        bookingSchedule: createDefaultBookingSchedule(),
        mindProgrammingOverrides: {},
        orders: [],
        bookings: [],
        members: [],
        membershipPayments: [],
        referralCommissions: [],
        referralPayouts: [],
        referralPointRewards: [],
        tierWelcomeRewards: [],
        reviews: [...SEED_REVIEWS],
      };
      ensureTeacherLifetimeMember(initial);
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerStoreData>;
    const savedLinks =
      parsed.ebookLinks && typeof parsed.ebookLinks === 'object' ? parsed.ebookLinks : {};
    const mergedEbookLinks: Record<string, string> = { ...DEFAULT_EBOOK_LINKS };
    for (const id of VALID_EBOOK_IDS) {
      if (typeof savedLinks[id] === 'string' && savedLinks[id].trim().length > 0) {
        mergedEbookLinks[id] = savedLinks[id].trim();
      }
    }
    const store: ServerStoreData = {
      adminAuthHash: parsed.adminAuthHash,
      publicAppUrl: typeof parsed.publicAppUrl === 'string' ? parsed.publicAppUrl : '',
      lastReferralSeq: Math.max(0, Math.floor(Number(parsed.lastReferralSeq) || 0)),
      siteStats: normalizeSiteStats(parsed.siteStats),
      ebookLinks: mergedEbookLinks,
      bookingSchedule: normalizeBookingSchedule(parsed.bookingSchedule),
      mindProgrammingOverrides: normalizeMindProgrammingOverrides(parsed.mindProgrammingOverrides),
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      members: Array.isArray(parsed.members) ? parsed.members : [],
      membershipPayments: Array.isArray(parsed.membershipPayments) ? parsed.membershipPayments : [],
      referralCommissions: Array.isArray(parsed.referralCommissions)
        ? parsed.referralCommissions
        : [],
      referralPayouts: Array.isArray(parsed.referralPayouts) ? parsed.referralPayouts : [],
      referralPointRewards: Array.isArray(parsed.referralPointRewards)
        ? parsed.referralPointRewards
        : [],
      tierWelcomeRewards: Array.isArray(parsed.tierWelcomeRewards) ? parsed.tierWelcomeRewards : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [...SEED_REVIEWS],
    };
    if (ensureTeacherLifetimeMember(store)) {
      fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
    }
    return store;
  } catch {
    const fallback: ServerStoreData = {
      publicAppUrl: '',
      lastReferralSeq: 0,
      siteStats: normalizeSiteStats(null),
      ebookLinks: { ...DEFAULT_EBOOK_LINKS },
      bookingSchedule: createDefaultBookingSchedule(),
      mindProgrammingOverrides: {},
      orders: [],
      bookings: [],
      members: [],
      membershipPayments: [],
      referralCommissions: [],
      referralPayouts: [],
      referralPointRewards: [],
      tierWelcomeRewards: [],
      reviews: [...SEED_REVIEWS],
    };
    ensureTeacherLifetimeMember(fallback);
    return fallback;
  }
}

function getThailandTodayDateKey(now = new Date()): string {
  const { year, month, day } = getThailandDateParts(now);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getThailandNowMinutes(now = new Date()): number {
  const bkk = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return bkk.getUTCHours() * 60 + bkk.getUTCMinutes();
}

function getWeekdayFromDateKey(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay();
}

function computeDayAvailability(
  dateKey: string,
  schedule: StoredBookingSchedule,
  bookings: StoredBooking[],
  todayKey: string,
  currentThailandMinutes = getThailandNowMinutes(),
) {
  const isPast = dateKey < todayKey;
  const isToday = dateKey === todayKey;
  const override = schedule.dateOverrides[dateKey];
  const weekday = getWeekdayFromDateKey(dateKey);

  let isDayOpen: boolean;
  if (override?.closed) {
    isDayOpen = false;
  } else if (override?.opened) {
    isDayOpen = true;
  } else if (schedule.bookingMode === 'open-only') {
    isDayOpen = false;
  } else {
    isDayOpen = !schedule.closedWeekdays.includes(weekday);
  }

  const slotList =
    override?.customSlots && override.customSlots.length > 0
      ? override.customSlots
      : schedule.defaultSlots;
  const blockedSet = new Set(override?.blockedSlots ?? []);

  const activeBookingsForDay = bookings.filter(
    (b) => b.preferredDate === dateKey && b.status !== 'cancelled',
  );

  const slots = slotList.map((slot) => {
    const matchedBooking = activeBookingsForDay.find(
      (b) => b.preferredSlot === slot || formatBookingSlotLabel(b.preferredSlot) === slot,
    );
    if (matchedBooking) {
      const isConfirmed =
        matchedBooking.status === 'confirmed' || matchedBooking.status === 'completed';
      return {
        slot,
        status: (isConfirmed ? 'booked' : 'pending_booked') as
          | 'available'
          | 'booked'
          | 'pending_booked'
          | 'closed',
        label: isConfirmed ? 'มีผู้จองแล้ว (ยืนยันคิวแล้ว)' : 'มีผู้จองแล้ว (รอตรวจสอบสลิป)',
      };
    }

    const slotStartMin = isToday ? parseSlotStartMinutes(slot) : null;
    const isSlotElapsedToday =
      isToday && slotStartMin !== null && currentThailandMinutes >= slotStartMin;

    if (isPast || isSlotElapsedToday || !isDayOpen || blockedSet.has(slot)) {
      return {
        slot,
        status: 'closed' as const,
        label:
          isPast || isSlotElapsedToday
            ? 'เลยเวลาแล้ว'
            : override?.note
              ? `ปิดรับจอง (${override.note})`
              : 'อาจารย์ปิดเวลานี้',
      };
    }

    return {
      slot,
      status: 'available' as const,
      label: 'ว่าง · จองได้',
    };
  });

  const availableCount = slots.filter((s) => s.status === 'available').length;
  const bookedCount = slots.filter(
    (s) => s.status === 'booked' || s.status === 'pending_booked',
  ).length;

  const defaultClosedNote =
    !isDayOpen && !override?.note
      ? schedule.bookingMode === 'open-only'
        ? 'ยังไม่เปิดรับจองวันนี้'
        : 'อาจารย์ปิดรับจองวันนี้'
      : '';

  return {
    dateKey,
    isDayOpen: !isPast && isDayOpen,
    isPast,
    note: override?.note || defaultClosedNote,
    availableCount,
    bookedCount,
    totalSlots: slots.length,
    slots,
  };
}

function buildBookingAvailabilityPayload(store: ServerStoreData, monthParam?: string) {
  const now = new Date();
  const todayDateKey = getThailandTodayDateKey(now);
  const currentThailandMinutes = getThailandNowMinutes(now);
  const schedule = store.bookingSchedule;
  const targetMonths = new Set<string>();

  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    targetMonths.add(monthParam);
  }
  const todayMonth = todayDateKey.slice(0, 7);
  targetMonths.add(todayMonth);

  // Also include next month so rolling dates always work smoothly
  const [ty, tm] = todayMonth.split('-').map(Number);
  const nextMonthY = tm === 12 ? ty + 1 : ty;
  const nextMonthM = tm === 12 ? 1 : tm + 1;
  targetMonths.add(`${nextMonthY}-${String(nextMonthM).padStart(2, '0')}`);

  const days: Record<string, ReturnType<typeof computeDayAvailability>> = {};
  for (const ym of targetMonths) {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m || m < 1 || m > 12) continue;
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days[dateKey] = computeDayAvailability(
        dateKey,
        schedule,
        store.bookings,
        todayDateKey,
        currentThailandMinutes,
      );
    }
  }

  return {
    todayDateKey,
    bookingMode: schedule.bookingMode,
    defaultSlots: schedule.defaultSlots,
    closedWeekdays: schedule.closedWeekdays,
    updatedAt: schedule.updatedAt,
    days,
  };
}

function saveStore(data: ServerStoreData): void {
  ensureStorePathConfined(STORE_FILE);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = path.resolve(DATA_DIR, `jitdermtae-store.${process.pid}.tmp`);
  ensureStorePathConfined(tmpFile);
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function normalizeEnvSecretValue(raw: string | undefined): string | null {
  if (!raw) return null;
  let val = raw.trim();
  if (
    val.length >= 2 &&
    ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))
  ) {
    val = val.slice(1, -1).trim();
  }
  val = val.normalize('NFC');
  return val.length > 0 ? val : null;
}

// Session signing secret (process.env.SESSION_SECRET -> HMAC of process.env.ADMIN_PASSCODE -> ephemeral cryptographic fallback)
// Purely in-memory; deterministic across Cloud Run instances when ADMIN_PASSCODE is configured in Secrets.
const SESSION_SECRET = (() => {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  const normalizedPass = normalizeEnvSecretValue(process.env.ADMIN_PASSCODE);
  if (normalizedPass) {
    return crypto
      .createHmac('sha256', 'jitdermtae-admin-session-key-v1')
      .update(normalizedPass, 'utf8')
      .digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
})();

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const revokedTokenIds = new Set<string>();

// In-memory rate limiter for admin login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < MAX_LOGIN_ATTEMPTS;
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
    loginAttempts.set(ip, entry);
  }
}

function clearLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

// In-memory rate limiter for member 6-digit PIN attempts (5 attempts / 15 minutes per IP + member)
const memberPinAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_MEMBER_PIN_ATTEMPTS = 5;
const MEMBER_PIN_WINDOW_MS = 15 * 60 * 1000;
const MEMBER_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getMemberPinRateKey(ip: string, memberId: string): string {
  return `${ip}:${memberId}`;
}

function getMemberPinRemainingAttempts(ip: string, memberId: string): number {
  const now = Date.now();
  const entry = memberPinAttempts.get(getMemberPinRateKey(ip, memberId));
  if (!entry || now > entry.resetAt) return MAX_MEMBER_PIN_ATTEMPTS;
  return Math.max(0, MAX_MEMBER_PIN_ATTEMPTS - entry.count);
}

function recordFailedMemberPin(ip: string, memberId: string): number {
  const now = Date.now();
  const key = getMemberPinRateKey(ip, memberId);
  const entry = memberPinAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    memberPinAttempts.set(key, { count: 1, resetAt: now + MEMBER_PIN_WINDOW_MS });
    return MAX_MEMBER_PIN_ATTEMPTS - 1;
  }
  entry.count += 1;
  memberPinAttempts.set(key, entry);
  return Math.max(0, MAX_MEMBER_PIN_ATTEMPTS - entry.count);
}

function clearMemberPinAttempts(ip: string, memberId: string): void {
  memberPinAttempts.delete(getMemberPinRateKey(ip, memberId));
}

function clearAllPinAttemptsForMember(memberId: string): void {
  const suffix = `:${memberId}`;
  for (const key of memberPinAttempts.keys()) {
    if (key.endsWith(suffix)) {
      memberPinAttempts.delete(key);
    }
  }
}

function isPinProtectedMember(member: StoredMember): boolean {
  return member.tierId !== 'free' || Boolean(member.pinHash && member.pinSalt);
}

function normalizePinCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  return /^\d{6}$/.test(cleaned) ? cleaned : null;
}

function maskMemberName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'สมาชิกจิตเดิมแท้';
  if (trimmed.length <= 2) return `${trimmed[0]}*`;
  return `${trimmed.slice(0, 2)}${'•'.repeat(Math.min(4, trimmed.length - 2))}${trimmed.slice(-1)}`;
}

function issueMemberToken(member: StoredMember): string {
  const expiresAt = Date.now() + MEMBER_TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      role: 'member',
      memberId: member.memberId,
      pv: member.pinVersion ?? 0,
      exp: expiresAt,
    }),
    'utf8',
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifyMemberTokenFromRequest(req: Request, member: StoredMember): boolean {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      memberId?: string;
      pv?: number;
      exp?: number;
    };
    if (decoded.role !== 'member' || decoded.memberId !== member.memberId) return false;
    if (typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return false;
    if ((decoded.pv ?? 0) !== (member.pinVersion ?? 0)) return false;
    return true;
  } catch {
    return false;
  }
}

function hashPasswordScrypt(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordScrypt(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function getEnvAdminPasscode(): string | null {
  return normalizeEnvSecretValue(process.env.ADMIN_PASSCODE);
}

function issueAdminToken(): { token: string; expiresAt: number } {
  const jti = crypto.randomBytes(16).toString('hex');
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', jti, exp: expiresAt }),
    'utf8',
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${signature}`, expiresAt };
}

function verifyAdminToken(token: string): { valid: boolean; jti?: string } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      jti?: string;
      exp?: number;
    };
    if (decoded.role !== 'admin' || typeof decoded.exp !== 'number' || !decoded.jti) {
      return { valid: false };
    }
    if (Date.now() > decoded.exp || revokedTokenIds.has(decoded.jti)) {
      return { valid: false };
    }
    return { valid: true, jti: decoded.jti };
  } catch {
    return { valid: false };
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบหลังบ้านอาจารย์ก่อนใช้งาน' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verification = verifyAdminToken(token);
  if (!verification.valid) {
    res.status(401).json({ error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    return;
  }
  next();
}

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizeImageDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  // Strictly accept jpeg, png, or webp base64 images up to ~2.5MB
  if (
    trimmed.length <= 2_600_000 &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().slice(0, 160);
}

function normalizeContactIdentifier(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().toLowerCase().slice(0, 160);
  if (!trimmed || trimmed === '-') return '';
  // Normalize phone numbers by removing spaces, dashes, and parentheses
  if (/^[\d\s\-+()]+$/.test(trimmed)) {
    return trimmed.replace(/[\s\-()]/g, '');
  }
  return trimmed.replace(/\s+/g, '');
}

function findMemberByIdentity(
  store: ServerStoreData,
  opts: { identifier?: string; email?: string; contactChannel?: string },
): StoredMember | undefined {
  const emailNorm = normalizeEmail(opts.email);
  const contactNorm = normalizeContactIdentifier(opts.contactChannel);
  const idRaw = typeof opts.identifier === 'string' ? opts.identifier.trim() : '';
  const idEmail = normalizeEmail(idRaw);
  const idContact = normalizeContactIdentifier(idRaw);
  const idUpper = idRaw.toUpperCase();

  if (emailNorm && emailNorm.includes('@')) {
    const byEmail = store.members.find((m) => m.email && m.email.toLowerCase() === emailNorm);
    if (byEmail) return byEmail;
  }
  if (contactNorm) {
    const byContact = store.members.find(
      (m) => normalizeContactIdentifier(m.contactChannel) === contactNorm,
    );
    if (byContact) return byContact;
  }
  if (idRaw) {
    if (idEmail.includes('@')) {
      const byIdEmail = store.members.find((m) => m.email && m.email.toLowerCase() === idEmail);
      if (byIdEmail) return byIdEmail;
    }
    if (idContact) {
      const byIdContact = store.members.find(
        (m) => normalizeContactIdentifier(m.contactChannel) === idContact,
      );
      if (byIdContact) return byIdContact;
    }
    const byCode = store.members.find(
      (m) =>
        m.memberId.toUpperCase() === idUpper ||
        (m.referralCode && m.referralCode.toUpperCase() === idUpper),
    );
    if (byCode) return byCode;
  }
  return undefined;
}

/**
 * Generates clean, easy-to-remember sequential referral codes: JDT0001, JDT0002, JDT0003...
 * Always keeps older JDT-XXXXXX codes valid for existing members.
 */
function generateUniqueReferralCode(store: ServerStoreData): string {
  let maxSeq = Math.max(0, Math.floor(Number(store.lastReferralSeq) || 0));
  for (const m of store.members) {
    if (!m.referralCode) continue;
    const match = m.referralCode.toUpperCase().match(/^JDT(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  let nextSeq = maxSeq + 1;
  while (true) {
    const candidate = `JDT${String(nextSeq).padStart(4, '0')}`;
    if (!store.members.some((m) => m.referralCode?.toUpperCase() === candidate)) {
      store.lastReferralSeq = nextSeq;
      return candidate;
    }
    nextSeq += 1;
  }
}

function buildPublicStatsPayload(store: ServerStoreData) {
  const stats = normalizeSiteStats(store.siteStats);
  const approvedReviews = store.reviews.filter((r) => (r.status ?? 'approved') === 'approved').length;
  return {
    totalVisits: stats.totalVisits,
    wheelSpins: stats.wheelSpins,
    cardDraws: stats.cardDraws,
    guideReads: stats.guideReads,
    totalReadings: stats.wheelSpins + stats.cardDraws,
    totalMembers: store.members.length,
    totalReviews: approvedReviews,
  };
}

function cleanTaxId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^\d-]/g, '').slice(0, 20);
}

const DAY_MS = 24 * 60 * 60 * 1000;

function computeVipRetentionStatus(member: StoredMember, store: ServerStoreData): {
  effectiveTierId: StoredMember['tierId'];
  lastVipPaidAt: string | null;
  vipExpiresAt: string | null;
  vipDaysRemaining: number | null;
  vipDaysSinceLastPayment: number;
  vipOverdueDays: number;
  vipRenewalStatus: 'none' | 'active' | 'lifetime' | 'paused';
  referralCodeActive: boolean;
} {
  if (!isVipTierId(member.tierId)) {
    return {
      effectiveTierId: member.tierId,
      lastVipPaidAt: null,
      vipExpiresAt: null,
      vipDaysRemaining: null,
      vipDaysSinceLastPayment: 0,
      vipOverdueDays: 0,
      vipRenewalStatus: 'none',
      referralCodeActive: false,
    };
  }

  const normalizedMemberEmail = (member.email || '').trim().toLowerCase();
  const normalizedMemberContact = normalizeContactIdentifier(member.contactChannel);
  const approvedVipPayments = store.membershipPayments
    .filter((p) => {
      if (p.status !== 'approved' || !isVipTierId(p.tierId)) return false;
      if (p.memberId && p.memberId === member.memberId) return true;
      if (normalizedMemberEmail && (p.memberEmail || '').trim().toLowerCase() === normalizedMemberEmail) {
        return true;
      }
      if (
        normalizedMemberContact &&
        normalizeContactIdentifier(p.memberContact) === normalizedMemberContact
      ) {
        return true;
      }
      return false;
    })
    .sort((a, b) => {
      const ta = new Date(a.approvedAt || a.createdAt).getTime();
      const tb = new Date(b.approvedAt || b.createdAt).getTime();
      return tb - ta;
    });

  const lastVipPaidAt =
    approvedVipPayments[0]?.approvedAt ||
    approvedVipPayments[0]?.createdAt ||
    member.registeredAt ||
    new Date().toISOString();

  const lastPaidMs = new Date(lastVipPaidAt).getTime();
  const vipDaysSinceLastPayment = Number.isFinite(lastPaidMs)
    ? Math.max(0, Math.floor((Date.now() - lastPaidMs) / DAY_MS))
    : 0;

  if (member.tierId === 'vip-lifetime') {
    return {
      effectiveTierId: 'vip-lifetime',
      lastVipPaidAt,
      vipExpiresAt: null,
      vipDaysRemaining: null,
      vipDaysSinceLastPayment,
      vipOverdueDays: 0,
      vipRenewalStatus: 'lifetime',
      referralCodeActive: Boolean(member.referralCode),
    };
  }

  const cycleDays = member.tierId === 'vip-yearly' ? 365 : 30;
  const vipExpiresAt = Number.isFinite(lastPaidMs)
    ? new Date(lastPaidMs + cycleDays * DAY_MS).toISOString()
    : null;
  const vipOverdueDays = Math.max(0, vipDaysSinceLastPayment - cycleDays);
  const vipDaysRemaining = Math.max(0, cycleDays - vipDaysSinceLastPayment);
  const isPaused = vipOverdueDays >= 1;

  return {
    effectiveTierId: isPaused ? 'free' : member.tierId,
    lastVipPaidAt,
    vipExpiresAt,
    vipDaysRemaining,
    vipDaysSinceLastPayment,
    vipOverdueDays,
    vipRenewalStatus: isPaused ? 'paused' : 'active',
    // Immediately pause 10% cash referral commission once past the billing cycle;
    // original referralCode and unpaidCommission balance remain safely preserved forever until renewed.
    referralCodeActive: Boolean(member.referralCode) && !isPaused,
  };
}

function computeMemberProfile(member: StoredMember, store: ServerStoreData) {
  const schedule = getPayoutScheduleInfo();
  const retention = computeVipRetentionStatus(member, store);
  const memberComms = store.referralCommissions.filter(
    (c) => c.referrerMemberId === member.memberId,
  );
  const earnedTotal = memberComms.reduce((sum, c) => sum + c.commissionAmount, 0);
  // Closed-cycle commissions: all commissions earned strictly BEFORE the current Thailand month (up through last month-end)
  const earnedUpToLastMonthEnd = memberComms
    .filter((c) => getThailandYearMonth(c.createdAt) < schedule.currentMonth)
    .reduce((sum, c) => sum + c.commissionAmount, 0);

  const paidGross = store.referralPayouts
    .filter((p) => p.referrerMemberId === member.memberId)
    .reduce((sum, p) => sum + (typeof p.grossAmount === 'number' ? p.grossAmount : p.amount), 0);

  const referredCount = member.referralCode
    ? store.members.filter((m) => m.referredByCode === member.referralCode).length
    : 0;

  const totalEarnedCommission = roundBaht(earnedTotal);
  const totalPaidCommission = roundBaht(paidGross);
  const unpaidCommission = Math.max(0, roundBaht(totalEarnedCommission - totalPaidCommission));

  // Unpaid balance from closed cycles (automatically includes prior <500 rollovers!)
  const closedCycleUnpaid = Math.min(
    unpaidCommission,
    Math.max(0, roundBaht(earnedUpToLastMonthEnd - totalPaidCommission)),
  );
  // Current month's accruing balance held to roll over into next month's 10th
  const currentMonthAccruing = Math.max(0, roundBaht(unpaidCommission - closedCycleUnpaid));

  const eligibleForCyclePayout = closedCycleUnpaid >= PAYOUT_THRESHOLD_BAHT;
  const eligibleForPayout = unpaidCommission >= PAYOUT_THRESHOLD_BAHT;

  const whtBase = closedCycleUnpaid > 0 ? closedCycleUnpaid : unpaidCommission;
  const estimatedWht3Percent = roundBaht(whtBase * WITHHOLDING_TAX_RATE);
  const estimatedNetTransfer = roundBaht(whtBase - estimatedWht3Percent);

  const memberPointRewards = store.referralPointRewards.filter(
    (r) => r.referrerMemberId === member.memberId,
  );
  const referralBonusPoints = memberPointRewards.reduce((sum, r) => sum + r.points, 0);

  const tierWelcomeBonusPoints = store.tierWelcomeRewards
    .filter((r) => r.memberId === member.memberId)
    .reduce((sum, r) => sum + r.points, 0);

  const reviewBonusPoints = store.reviews
    .filter(
      (rev) =>
        rev.memberEmail &&
        rev.memberEmail.toLowerCase() === member.email.toLowerCase() &&
        rev.pointsRewarded,
    )
    .reduce((sum, rev) => sum + (rev.rewardPoints || 30), 0);

  const freePrivateReadingTotal = getFreePrivateQuotaForTier(retention.effectiveTierId);
  const freePrivateReadingUsed = store.bookings.filter(
    (bk) =>
      bk.usedFreeQuota &&
      bk.status !== 'cancelled' &&
      bk.memberEmail &&
      bk.memberEmail.toLowerCase() === member.email.toLowerCase(),
  ).length;
  const freePrivateReadingRemaining = Math.max(
    0,
    freePrivateReadingTotal - freePrivateReadingUsed,
  );

  const { pinSalt: _pinSalt, pinHash: _pinHash, pinVersion: _pinVersion, ...safeMember } = member;
  const hasPin = Boolean(_pinHash && _pinSalt);

  return {
    ...safeMember,
    taxId: member.taxId || '',
    taxAddress: member.taxAddress || '',
    referredCount,
    totalEarnedCommission,
    totalPaidCommission,
    unpaidCommission,
    closedCycleUnpaid,
    currentMonthAccruing,
    eligibleForCyclePayout,
    eligibleForPayout,
    estimatedWht3Percent,
    estimatedNetTransfer,
    referralBonusPoints,
    referralPointRewardsCount: memberPointRewards.length,
    tierWelcomeBonusPoints,
    reviewBonusPoints,
    freePrivateReadingTotal,
    freePrivateReadingUsed,
    freePrivateReadingRemaining,
    hasPin,
    requiresPinProtection: isPinProtectedMember(member),
    pinLocked: Boolean(member.pinLockedAt),
    pinLockedAt: member.pinLockedAt ?? null,
    pinResetRequestedAt: member.pinResetRequestedAt ?? null,
    pinLockReason: member.pinLockReason || '',
    ...retention,
  };
}

function creditInviteSignupPointsIfEligible(
  store: ServerStoreData,
  params: {
    referredByCode: string | null | undefined;
    referredMemberId: string;
    referredMemberName: string;
  },
): void {
  const cleanCode = (params.referredByCode ?? '').trim().toUpperCase();
  if (!cleanCode) return;

  // Idempotent guard: each newly registered friend triggers +100 points at most once
  if (store.referralPointRewards.some((r) => r.referredMemberId === params.referredMemberId)) {
    return;
  }

  const referrer = store.members.find(
    (m) => m.referralCode && m.referralCode.toUpperCase() === cleanCode,
  );
  if (!referrer) return;
  if (referrer.memberId === params.referredMemberId) return; // Block self-referral
  // Note: Even if a VIP member is temporarily paused (downgraded to free), their preserved referral code still earns +100 invite points like any free member.

  store.referralPointRewards.unshift({
    id: `PTS-${crypto.randomInt(100000, 999999)}`,
    referrerMemberId: referrer.memberId,
    referrerCode: referrer.referralCode || cleanCode,
    referredMemberId: params.referredMemberId,
    referredMemberName: params.referredMemberName,
    points: INVITE_SIGNUP_BONUS_POINTS,
    createdAt: new Date().toISOString(),
  });
}

function creditReferralCommissionIfEligible(
  store: ServerStoreData,
  params: {
    referredByCode: string | null | undefined;
    referredMemberId: string;
    referredMemberName: string;
    sourceType: 'membership' | 'order';
    sourceRef: string;
    paidAmount: number;
  },
): void {
  const cleanCode = (params.referredByCode ?? '').trim().toUpperCase();
  if (!cleanCode || params.paidAmount <= 0) return;

  // Idempotent guard: never double-credit the same sourceRef
  if (store.referralCommissions.some((c) => c.sourceRef === params.sourceRef)) {
    return;
  }

  const referrer = store.members.find(
    (m) => m.referralCode && m.referralCode.toUpperCase() === cleanCode,
  );
  if (!referrer) return;
  if (referrer.memberId === params.referredMemberId) return; // Block self-referral
  if (!isVipTierId(referrer.tierId)) return; // Only VIP members (299+/mo) earn 10% cash commission
  const referrerRetention = computeVipRetentionStatus(referrer, store);
  if (!referrerRetention.referralCodeActive) return; // Paused immediately when VIP cycle expires without renewal

  const commissionAmount = Math.round(params.paidAmount * REFERRAL_RATE * 100) / 100;
  if (commissionAmount <= 0) return;

  store.referralCommissions.unshift({
    id: `COM-${crypto.randomInt(100000, 999999)}`,
    referrerMemberId: referrer.memberId,
    referrerCode: referrer.referralCode || cleanCode,
    referrerName: referrer.name,
    referredMemberId: params.referredMemberId,
    referredMemberName: params.referredMemberName,
    sourceType: params.sourceType,
    sourceRef: params.sourceRef,
    paidAmount: params.paidAmount,
    commissionRate: REFERRAL_RATE,
    commissionAmount,
    createdAt: new Date().toISOString(),
  });
}

function buildAdminDashboardStats(store: ServerStoreData) {
  const payoutSchedule = getPayoutScheduleInfo();
  const enrichedMembers = store.members.map((m) => computeMemberProfile(m, store));
  const normalizedPayouts = store.referralPayouts.map(normalizePayoutRecord);

  const memberCounts = {
    total: enrichedMembers.length,
    free: enrichedMembers.filter((m) => m.tierId === 'free').length,
    basic: enrichedMembers.filter((m) => m.tierId === 'basic').length,
    vipMonthly: enrichedMembers.filter((m) => m.tierId === 'vip-monthly').length,
    vipYearly: enrichedMembers.filter((m) => m.tierId === 'vip-yearly').length,
    vipLifetime: enrichedMembers.filter((m) => m.tierId === 'vip-lifetime').length,
    vipPaused: enrichedMembers.filter((m) => m.vipRenewalStatus === 'paused').length,
  };

  const approvedOrders = store.orders.filter((o) => o.status === 'approved');
  const approvedMemberships = store.membershipPayments.filter((p) => p.status === 'approved');
  const confirmedBookings = store.bookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'completed',
  );

  const ordersTotal = approvedOrders.reduce((s, o) => s + o.finalTotal, 0);
  const membershipsTotal = approvedMemberships.reduce((s, p) => s + p.amount, 0);
  const bookingsTotal = confirmedBookings.reduce((s, b) => s + b.finalPrice, 0);
  const grossIncome = roundBaht(ordersTotal + membershipsTotal + bookingsTotal);
  const payoutExpenses = roundBaht(normalizedPayouts.reduce((s, p) => s + p.grossAmount, 0));
  const totalWhtWithheld = roundBaht(
    normalizedPayouts.reduce((s, p) => s + p.withholdingTaxAmount, 0),
  );
  const totalNetPayoutsTransferred = roundBaht(
    normalizedPayouts.reduce((s, p) => s + p.netTransferAmount, 0),
  );
  const netIncome = roundBaht(grossIncome - payoutExpenses);

  // Build chronological accounting ledger for Thai tax & accountant reporting
  const accountingLedger: Array<{
    date: string;
    refCode: string;
    type: 'income' | 'expense';
    category: string;
    counterparty: string;
    contact: string;
    amount: number;
    grossAmount?: number;
    whtAmount?: number;
    netAmount?: number;
    cutoffCycle?: string;
    hasSlip: boolean;
    note: string;
  }> = [];

  for (const ord of approvedOrders) {
    accountingLedger.push({
      date: ord.approvedAt || ord.createdAt,
      refCode: ord.orderCode,
      type: 'income',
      category: ord.hasEbook ? 'ขาย Ebook / สินค้า' : 'ขายชุดไพ่ / สินค้า',
      counterparty: ord.customerName,
      contact: ord.customerContact,
      amount: ord.finalTotal,
      grossAmount: ord.finalTotal,
      whtAmount: 0,
      netAmount: ord.finalTotal,
      hasSlip: Boolean(ord.slipImageDataUrl),
      note: ord.items.map((i) => `${i.title} x${i.quantity}`).join(', '),
    });
  }

  for (const mp of approvedMemberships) {
    accountingLedger.push({
      date: mp.approvedAt || mp.createdAt,
      refCode: mp.paymentCode,
      type: 'income',
      category: `ค่าสมาชิก (${mp.tierName})`,
      counterparty: mp.memberName,
      contact: `${mp.memberEmail} / ${mp.memberContact}`,
      amount: mp.amount,
      grossAmount: mp.amount,
      whtAmount: 0,
      netAmount: mp.amount,
      hasSlip: Boolean(mp.slipImageDataUrl),
      note: mp.referredByCode ? `สมัครผ่านรหัสแนะนำ ${mp.referredByCode}` : 'สมัครสมาชิกโดยตรง',
    });
  }

  for (const bk of confirmedBookings) {
    accountingLedger.push({
      date: bk.createdAt,
      refCode: bk.bookingRef,
      type: 'income',
      category: 'ค่าครูดูดวงส่วนตัว',
      counterparty: bk.customerName,
      contact: bk.customerContact,
      amount: bk.finalPrice,
      grossAmount: bk.finalPrice,
      whtAmount: 0,
      netAmount: bk.finalPrice,
      hasSlip: Boolean(bk.slipImageDataUrl),
      note: `${bk.packageTitle} (นัด ${bk.preferredDate})`,
    });
  }

  for (const pay of normalizedPayouts) {
    accountingLedger.push({
      date: pay.transferDate || pay.createdAt,
      refCode: pay.payoutId,
      type: 'expense',
      category:
        pay.withholdingTaxAmount > 0
          ? 'จ่ายค่าแนะนำ 10% (หัก ณ ที่จ่าย 3%)'
          : 'จ่ายค่าแนะนำสมาชิก 10%',
      counterparty: `${pay.referrerName} (${pay.referrerCode})`,
      contact: pay.recipientBankInfo,
      amount: pay.grossAmount,
      grossAmount: pay.grossAmount,
      whtAmount: pay.withholdingTaxAmount,
      netAmount: pay.netTransferAmount,
      cutoffCycle: pay.cutoffCycle,
      hasSlip: Boolean(pay.slipImageDataUrl),
      note:
        pay.note ||
        `รอบ ${pay.cutoffCycle} · โอนสุทธิ ฿${pay.netTransferAmount.toFixed(2)} · หัก ณ ที่จ่าย ฿${pay.withholdingTaxAmount.toFixed(2)}`,
    });
  }

  accountingLedger.sort((a, b) => (a.date < b.date ? 1 : -1));

  // Monthly breakdown for tax summary (includes monthly WHT 3% withheld for PND.3 filing)
  const monthMap = new Map<
    string,
    {
      month: string;
      income: number;
      expenses: number;
      whtWithheld: number;
      net: number;
      transactions: number;
    }
  >();
  for (const row of accountingLedger) {
    const monthKey = row.date.slice(0, 7) || 'unknown';
    const curr = monthMap.get(monthKey) ?? {
      month: monthKey,
      income: 0,
      expenses: 0,
      whtWithheld: 0,
      net: 0,
      transactions: 0,
    };
    if (row.type === 'income') {
      curr.income = roundBaht(curr.income + row.amount);
    } else {
      curr.expenses = roundBaht(curr.expenses + row.amount);
      curr.whtWithheld = roundBaht(curr.whtWithheld + (row.whtAmount || 0));
    }
    curr.net = roundBaht(curr.income - curr.expenses);
    curr.transactions += 1;
    monthMap.set(monthKey, curr);
  }
  const monthlyBreakdown = Array.from(monthMap.values()).sort((a, b) =>
    a.month < b.month ? 1 : -1,
  );

  // Alert list: prioritize members with closedCycleUnpaid >= 500 (ready for the 10th), also include total unpaid >= 500
  const eligiblePayoutAlerts = enrichedMembers
    .filter((m) => (m.eligibleForCyclePayout || m.eligibleForPayout) && m.referralCode)
    .map((m) => ({
      memberId: m.memberId,
      name: m.name,
      email: m.email,
      contactChannel: m.contactChannel,
      referralCode: m.referralCode!,
      unpaidCommission: m.unpaidCommission,
      closedCycleUnpaid: m.closedCycleUnpaid,
      currentMonthAccruing: m.currentMonthAccruing,
      eligibleForCyclePayout: m.eligibleForCyclePayout,
      estimatedWht3Percent: m.estimatedWht3Percent,
      estimatedNetTransfer: m.estimatedNetTransfer,
      totalEarnedCommission: m.totalEarnedCommission,
      totalPaidCommission: m.totalPaidCommission,
      referredCount: m.referredCount,
      payoutBankName: m.payoutBankName,
      payoutAccountName: m.payoutAccountName,
      payoutAccountNumber: m.payoutAccountNumber,
      taxId: m.taxId,
      taxAddress: m.taxAddress,
    }))
    .sort((a, b) => {
      if (a.eligibleForCyclePayout !== b.eligibleForCyclePayout) {
        return a.eligibleForCyclePayout ? -1 : 1;
      }
      return b.unpaidCommission - a.unpaidCommission;
    });

  return {
    payoutSchedule,
    memberCounts,
    revenue: {
      ordersTotal,
      membershipsTotal,
      bookingsTotal,
      grossIncome,
      payoutExpenses,
      totalWhtWithheld,
      totalNetPayoutsTransferred,
      netIncome,
      monthlyBreakdown,
    },
    eligiblePayoutAlerts,
    members: enrichedMembers,
    membershipPayments: store.membershipPayments,
    commissions: store.referralCommissions,
    payouts: normalizedPayouts,
    accountingLedger,
  };
}

function csvSafeCell(value: unknown): string {
  const str = String(value ?? '');
  // Prevent CSV formula injection in Excel/Sheets
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function resolveDownloadsForOrder(
  order: StoredOrder,
  ebookLinks: Record<string, string>,
): Array<{ productId: string; title: string; downloadUrl: string }> {
  if (order.status !== 'approved') return [];
  const includedIds = new Set<string>();

  for (const item of order.items) {
    if (item.productId === 'ebook-bundle-4') {
      if (ebookLinks['ebook-bundle-4']) {
        includedIds.add('ebook-bundle-4');
      }
      includedIds.add('ebook-vol-1');
      includedIds.add('ebook-vol-2');
      includedIds.add('ebook-vol-3');
      includedIds.add('ebook-vol-4');
    } else if (item.productId === 'deck-gypsy-78') {
      includedIds.add('ebook-gypsy-1');
      includedIds.add('ebook-gypsy-2');
      includedIds.add('ebook-gypsy-3');
    } else if (item.productId === 'deck-jitdermtae-99') {
      includedIds.add('ebook-jitdermtae-1');
      includedIds.add('ebook-jitdermtae-2');
      includedIds.add('ebook-jitdermtae-3');
    } else if ((VALID_EBOOK_IDS as readonly string[]).includes(item.productId)) {
      includedIds.add(item.productId);
    }
  }

  return Array.from(includedIds).map((id) => ({
    productId: id,
    title: EBOOK_TITLES[id] || id,
    downloadUrl: ebookLinks[id] || '',
  }));
}

const ALLOWED_CORS_ORIGINS = new Set<string>([
  'https://jitdermtae.com',
  'https://www.jitdermtae.com',
  'https://jitdermtae.ai.studio',
]);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Strict origin-allowlisted CORS for /api so the static custom domain (jitdermtae.com)
  // talks seamlessly to this Express backend without exposing wildcard access.
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_CORS_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '5mb' }));

  // --- Admin Auth Endpoints ---
  app.get('/api/admin/status', (_req, res) => {
    const envPass = getEnvAdminPasscode();
    if (envPass) {
      res.json({ configured: true, source: 'env' });
      return;
    }
    const store = loadStore();
    if (store.adminAuthHash) {
      res.json({ configured: true, source: 'claimed' });
      return;
    }
    res.json({ configured: false, source: 'unconfigured' });
  });

  app.post('/api/admin/setup', (req, res) => {
    const envPass = getEnvAdminPasscode();
    if (envPass) {
      res.status(409).json({ error: 'ระบบตั้งค่ารหัสผ่านผ่าน Secrets ไว้แล้ว' });
      return;
    }
    const store = loadStore();
    if (store.adminAuthHash) {
      res.status(409).json({ error: 'ระบบได้ตั้งรหัสผ่านหลังบ้านไว้เรียบร้อยแล้ว' });
      return;
    }

    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const password = rawPassword.trim().normalize('NFC');
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'รหัสผ่านต้องมีความยาว 8–128 ตัวอักษร' });
      return;
    }

    const { salt, hash } = hashPasswordScrypt(password);
    store.adminAuthHash = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    saveStore(store);

    const { token, expiresAt } = issueAdminToken();
    res.status(201).json({ token, expiresAt });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'ลองใส่รหัสผ่านผิดหลายครั้ง กรุณารอสักครู่แล้วลองใหม่' });
      return;
    }

    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const normalizedRaw = rawPassword.normalize('NFC');
    const trimmedPassword = normalizedRaw.trim();
    if (!trimmedPassword) {
      res.status(400).json({ error: 'กรุณากรอกรหัสผ่าน' });
      return;
    }

    const envPass = getEnvAdminPasscode();
    let authenticated = false;

    if (envPass) {
      authenticated =
        timingSafeCompareStrings(normalizedRaw, envPass) ||
        (trimmedPassword !== normalizedRaw && timingSafeCompareStrings(trimmedPassword, envPass));
    } else {
      const store = loadStore();
      if (!store.adminAuthHash) {
        res.status(400).json({ error: 'ยังไม่ได้ตั้งรหัสผ่านหลังบ้านครั้งแรก' });
        return;
      }
      authenticated =
        verifyPasswordScrypt(
          normalizedRaw,
          store.adminAuthHash.salt,
          store.adminAuthHash.hash,
        ) ||
        (trimmedPassword !== normalizedRaw &&
          verifyPasswordScrypt(
            trimmedPassword,
            store.adminAuthHash.salt,
            store.adminAuthHash.hash,
          ));
    }

    if (!authenticated) {
      recordFailedLogin(ip);
      res.status(401).json({
        error:
          'รหัสผ่านไม่ถูกต้อง กรุณากดรูปตาเพื่อตรวจสอบตัวพิมพ์ใหญ่-เล็ก ภาษาแป้นพิมพ์ หรือตั้งค่า ADMIN_PASSCODE ใน Settings → Secrets ค่ะ',
      });
      return;
    }

    clearLoginAttempts(ip);
    const { token, expiresAt } = issueAdminToken();
    res.json({ token, expiresAt });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const verification = verifyAdminToken(authHeader.slice(7).trim());
      if (verification.valid && verification.jti) {
        revokedTokenIds.add(verification.jti);
      }
    }
    res.json({ ok: true });
  });

  // --- Public Member Registration, Profile & Referral Code Validation ---
  app.get('/api/referrals/validate', (req, res) => {
    const code = cleanText(req.query.code, 30).toUpperCase();
    if (!code) {
      res.json({ valid: false });
      return;
    }
    const store = loadStore();
    const referrer = store.members.find(
      (m) => m.referralCode && m.referralCode.toUpperCase() === code,
    );
    if (!referrer) {
      res.json({ valid: false });
      return;
    }
    const retention = computeVipRetentionStatus(referrer, store);
    // Original referral code is never permanently cancelled; only 10% VIP cash commission pauses until renewed.
    // Only expose first display name, never email/contact PII.
    res.json({
      valid: true,
      referrerName: referrer.name,
      vipPaused: retention.vipRenewalStatus === 'paused',
    });
  });

  // --- Public Live Usage & Community Stats ---
  app.get('/api/public-stats', (_req, res) => {
    const store = loadStore();
    res.json(buildPublicStatsPayload(store));
  });

  app.post('/api/public-stats/event', (req, res) => {
    const type = cleanText(req.body?.type, 20).toLowerCase();
    const store = loadStore();
    const stats = normalizeSiteStats(store.siteStats);
    if (type === 'visit') {
      stats.totalVisits += 1;
    } else if (type === 'wheel') {
      stats.wheelSpins += 1;
    } else if (type === 'card') {
      stats.cardDraws += 1;
    } else if (type === 'guide') {
      stats.guideReads += 1;
    } else {
      res.status(400).json({ error: 'ประเภทรายการสถิติไม่ถูกต้อง' });
      return;
    }
    stats.updatedAt = new Date().toISOString();
    store.siteStats = stats;
    saveStore(store);
    res.json(buildPublicStatsPayload(store));
  });

  app.post('/api/members/register', (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const name = cleanText(req.body?.name, 120);
    const contactChannel = cleanText(req.body?.contactChannel, 160);
    const rawRefCode = cleanText(req.body?.referredByCode, 30).toUpperCase();
    const payoutBankName = cleanText(req.body?.payoutBankName, 80);
    const payoutAccountName = cleanText(req.body?.payoutAccountName, 120);
    const payoutAccountNumber = cleanText(req.body?.payoutAccountNumber, 40);
    const taxId = cleanTaxId(req.body?.taxId);
    const taxAddress = cleanText(req.body?.taxAddress, 240);

    const hasValidEmail = Boolean(email && email.includes('@'));
    const hasValidContact = Boolean(normalizeContactIdentifier(contactChannel));

    if (!hasValidContact && !hasValidEmail) {
      res.status(400).json({ error: 'กรุณากรอกเบอร์โทรศัพท์ หรือ LINE ID ให้ถูกต้องค่ะ' });
      return;
    }

    const store = loadStore();
    let member = findMemberByIdentity(store, {
      email: hasValidEmail ? email : undefined,
      contactChannel: hasValidContact ? contactChannel : undefined,
    });

    // Validate referral code (any registered member can earn +100 invite points!)
    let validReferredByCode: string | null = null;
    if (rawRefCode) {
      const referrer = store.members.find(
        (m) => m.referralCode && m.referralCode.toUpperCase() === rawRefCode,
      );
      if (referrer && (!member || referrer.memberId !== member.memberId)) {
        validReferredByCode = referrer.referralCode;
      }
    }

    if (member) {
      // Prevent unauthenticated hijacking or overwriting of Basic 99+ / VIP / PIN-protected accounts
      if (isPinProtectedMember(member) && !verifyMemberTokenFromRequest(req, member)) {
        res.status(409).json({
          error:
            'เบอร์โทรหรือบัญชีนี้เป็นสมาชิกที่เปิดระบบรหัส PIN 6 หลักปกป้องอยู่ กรุณากดแท็บ “เข้าสู่ระบบ” และยืนยันด้วยรหัส PIN ค่ะ',
          requiresLogin: true,
        });
        return;
      }

      if (name) member.name = name;
      if (hasValidEmail) member.email = email;
      if (hasValidContact) member.contactChannel = contactChannel;
      if (!member.referralCode) {
        member.referralCode = generateUniqueReferralCode(store);
      }
      if (!member.referredByCode && validReferredByCode) {
        member.referredByCode = validReferredByCode;
      }
      if (payoutBankName) member.payoutBankName = payoutBankName;
      if (payoutAccountName) member.payoutAccountName = payoutAccountName;
      if (payoutAccountNumber) member.payoutAccountNumber = payoutAccountNumber;
      if (req.body?.taxId !== undefined) member.taxId = taxId;
      if (req.body?.taxAddress !== undefined) member.taxAddress = taxAddress;
    } else {
      member = {
        memberId: `MEM-${crypto.randomInt(100000, 999999)}`,
        name: name || (hasValidEmail ? email.split('@')[0] : contactChannel) || 'สมาชิกจิตเดิมแท้',
        email: hasValidEmail ? email : '',
        contactChannel: hasValidContact ? contactChannel : '-',
        tierId: 'free',
        registeredAt: new Date().toISOString(),
        referralCode: generateUniqueReferralCode(store),
        referredByCode: validReferredByCode,
        payoutBankName,
        payoutAccountName,
        payoutAccountNumber,
        taxId,
        taxAddress,
        notes: '',
      };
      store.members.unshift(member);
    }

    // Credit +100 invite points immediately (even for free member signups!) — idempotent per referred friend
    if (member.referredByCode) {
      creditInviteSignupPointsIfEligible(store, {
        referredByCode: member.referredByCode,
        referredMemberId: member.memberId,
        referredMemberName: member.name,
      });
    }

    saveStore(store);
    res.json({
      member: { ...computeMemberProfile(member, store), notes: '' },
      memberToken: issueMemberToken(member),
    });
  });

  app.post('/api/members/profile', (req, res) => {
    const identifier = cleanText(req.body?.identifier, 160);
    const email = normalizeEmail(req.body?.email);
    const contactChannel = cleanText(req.body?.contactChannel, 160);
    const rawPin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

    if (!identifier && !email && !contactChannel) {
      res.status(400).json({ error: 'กรุณากรอกเบอร์โทรศัพท์, LINE ID หรืออีเมลที่ใช้ลงทะเบียนค่ะ' });
      return;
    }
    const store = loadStore();
    const member = findMemberByIdentity(store, {
      identifier: identifier || email || contactChannel,
      email,
      contactChannel,
    });
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลสมาชิก กรุณาตรวจสอบเบอร์โทร / LINE ID หรือสมัครสมาชิกใหม่ค่ะ' });
      return;
    }
    if (!member.referralCode) {
      member.referralCode = generateUniqueReferralCode(store);
      saveStore(store);
    }

    // Basic 99+, VIP 299+, or any member who set a PIN must verify via active Bearer token or 6-digit PIN
    if (isPinProtectedMember(member)) {
      const hasValidSession = verifyMemberTokenFromRequest(req, member);
      if (!hasValidSession) {
        if (!member.pinHash || !member.pinSalt) {
          res.json({
            requiresPinSetup: true,
            tierId: member.tierId,
            maskedName: maskMemberName(member.name),
          });
          return;
        }

        if (member.pinLockedAt) {
          res.status(423).json({
            error:
              'บัญชีถูกล็อกเนื่องจากกรอกรหัส PIN ผิดติดกันเกินกำหนด ระบบได้แจ้งเตือนท่านอาจารย์แล้ว และจะปลดล็อกรีเซ็ต PIN ให้ภายใน 24 ชั่วโมงค่ะ',
            requiresPin: true,
            pinLocked: true,
            maskedName: maskMemberName(member.name),
          });
          return;
        }

        if (!rawPin) {
          res.json({
            requiresPin: true,
            tierId: member.tierId,
            maskedName: maskMemberName(member.name),
          });
          return;
        }

        const clientIp = req.ip || 'unknown';
        if (getMemberPinRemainingAttempts(clientIp, member.memberId) <= 0) {
          const nowIso = new Date().toISOString();
          member.pinLockedAt = member.pinLockedAt || nowIso;
          member.pinResetRequestedAt = member.pinResetRequestedAt || nowIso;
          member.pinLockReason = 'กรอกรหัส PIN ผิดติดกันเกินกำหนด (ครบ 5 ครั้ง)';
          saveStore(store);
          res.status(423).json({
            error:
              'บัญชีถูกล็อกเนื่องจากกรอกรหัส PIN ผิดติดกันเกินกำหนด ระบบได้แจ้งเตือนท่านอาจารย์แล้ว และจะปลดล็อกรีเซ็ต PIN ให้ภายใน 24 ชั่วโมงค่ะ',
            requiresPin: true,
            pinLocked: true,
            maskedName: maskMemberName(member.name),
          });
          return;
        }

        const cleanPin = normalizePinCode(rawPin);
        if (!cleanPin || !verifyPasswordScrypt(cleanPin, member.pinSalt, member.pinHash)) {
          const left = recordFailedMemberPin(clientIp, member.memberId);
          if (left <= 0) {
            const nowIso = new Date().toISOString();
            member.pinLockedAt = nowIso;
            member.pinResetRequestedAt = nowIso;
            member.pinLockReason = 'กรอกรหัส PIN ผิดติดกันเกินกำหนด (ครบ 5 ครั้ง)';
            saveStore(store);
            res.status(423).json({
              error:
                'บัญชีถูกล็อกเนื่องจากกรอกรหัส PIN ผิดติดกันครบ 5 ครั้ง ระบบได้แจ้งเตือนท่านอาจารย์แล้ว และจะปลดล็อกรีเซ็ต PIN ให้ภายใน 24 ชั่วโมงค่ะ',
              requiresPin: true,
              pinLocked: true,
              maskedName: maskMemberName(member.name),
            });
            return;
          }
          res.status(401).json({
            error: `รหัส PIN 6 หลักไม่ถูกต้องค่ะ (เหลือโอกาสอีก ${left} ครั้ง ก่อนระบบล็อกเพื่อแจ้งอาจารย์รีเซ็ตภายใน 24 ชม.)`,
            requiresPin: true,
            maskedName: maskMemberName(member.name),
          });
          return;
        }

        clearMemberPinAttempts(clientIp, member.memberId);
      }
    }

    res.json({
      member: { ...computeMemberProfile(member, store), notes: '' },
      memberToken: issueMemberToken(member),
    });
  });

  app.post('/api/members/pin/request-reset', (req, res) => {
    const identifier = cleanText(req.body?.identifier, 160);
    const email = normalizeEmail(req.body?.email);
    const contactChannel = cleanText(req.body?.contactChannel, 160);

    if (!identifier && !email && !contactChannel) {
      res.status(400).json({ error: 'กรุณาระบุเบอร์โทรศัพท์หรือบัญชีที่ต้องการขอรีเซ็ต PIN ค่ะ' });
      return;
    }

    const store = loadStore();
    const member = findMemberByIdentity(store, {
      identifier: identifier || email || contactChannel,
      email,
      contactChannel,
    });
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลสมาชิกนี้ในระบบค่ะ' });
      return;
    }

    const nowIso = new Date().toISOString();
    member.pinResetRequestedAt = nowIso;
    if (!member.pinLockReason) {
      member.pinLockReason = 'สมาชิกแจ้งลืมรหัส PIN ขอให้รีเซ็ตใหม่';
    }
    saveStore(store);

    res.json({
      ok: true,
      message:
        'ระบบได้แจ้งเตือนท่านอาจารย์เรียบร้อยแล้วค่ะ จะดำเนินการปลดล็อกและรีเซ็ต PIN ให้ภายใน 24 ชั่วโมง (หากเร่งด่วนทัก LINE @jitdermtae ได้เลยนะคะ)',
    });
  });

  app.post('/api/members/pin/setup', (req, res) => {
    const identifier = cleanText(req.body?.identifier, 160);
    const email = normalizeEmail(req.body?.email);
    const contactChannel = cleanText(req.body?.contactChannel, 160);
    const newPin = normalizePinCode(req.body?.pin);
    const currentPin = typeof req.body?.currentPin === 'string' ? req.body.currentPin.trim() : '';

    if (!identifier && !email && !contactChannel) {
      res.status(400).json({ error: 'ไม่พบข้อมูลบัญชีสมาชิกที่จะตั้งรหัส PIN ค่ะ' });
      return;
    }
    if (!newPin) {
      res.status(400).json({ error: 'กรุณากรอกรหัส PIN เป็นตัวเลข 6 หลักให้ครบถ้วนค่ะ' });
      return;
    }

    const store = loadStore();
    const member = findMemberByIdentity(store, {
      identifier: identifier || email || contactChannel,
      email,
      contactChannel,
    });
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลสมาชิกนี้ในระบบค่ะ' });
      return;
    }

    const clientIp = req.ip || 'unknown';
    const hasExistingPin = Boolean(member.pinHash && member.pinSalt);

    if (hasExistingPin) {
      // Changing an existing PIN requires both an active member session AND the current PIN
      if (!verifyMemberTokenFromRequest(req, member)) {
        res.status(401).json({ error: 'กรุณาเข้าสู่ระบบยืนยันตัวตนก่อนเปลี่ยนรหัส PIN ค่ะ' });
        return;
      }
      if (member.pinLockedAt || getMemberPinRemainingAttempts(clientIp, member.memberId) <= 0) {
        const nowIso = new Date().toISOString();
        member.pinLockedAt = member.pinLockedAt || nowIso;
        member.pinResetRequestedAt = member.pinResetRequestedAt || nowIso;
        member.pinLockReason = 'กรอกรหัส PIN เดิมผิดติดกันเกินกำหนด (ครบ 5 ครั้ง)';
        saveStore(store);
        res.status(423).json({
          error:
            'กรอกรหัส PIN เดิมผิดติดกันเกินกำหนด ระบบได้แจ้งเตือนท่านอาจารย์แล้ว และจะปลดล็อกรีเซ็ต PIN ให้ภายใน 24 ชั่วโมงค่ะ',
        });
        return;
      }
      const cleanCurrentPin = normalizePinCode(currentPin);
      if (
        !cleanCurrentPin ||
        !verifyPasswordScrypt(cleanCurrentPin, member.pinSalt!, member.pinHash!)
      ) {
        const left = recordFailedMemberPin(clientIp, member.memberId);
        if (left <= 0) {
          const nowIso = new Date().toISOString();
          member.pinLockedAt = nowIso;
          member.pinResetRequestedAt = nowIso;
          member.pinLockReason = 'กรอกรหัส PIN เดิมผิดติดกันเกินกำหนด (ครบ 5 ครั้ง)';
          saveStore(store);
          res.status(423).json({
            error:
              'กรอกรหัส PIN เดิมผิดครบ 5 ครั้ง ระบบได้แจ้งเตือนท่านอาจารย์แล้ว และจะปลดล็อกรีเซ็ต PIN ให้ภายใน 24 ชั่วโมงค่ะ',
          });
          return;
        }
        res.status(401).json({
          error: `รหัส PIN เดิมไม่ถูกต้องค่ะ (เหลือโอกาสอีก ${left} ครั้ง)`,
        });
        return;
      }
      clearMemberPinAttempts(clientIp, member.memberId);
    } else if (member.tierId === 'free' && !verifyMemberTokenFromRequest(req, member)) {
      res.status(401).json({ error: 'กรุณาเข้าสู่ระบบสมาชิกก่อนตั้งรหัส PIN ค่ะ' });
      return;
    }

    const { salt, hash } = hashPasswordScrypt(newPin);
    member.pinSalt = salt;
    member.pinHash = hash;
    member.pinVersion = (member.pinVersion ?? 0) + 1;
    member.pinSetAt = new Date().toISOString();
    member.pinLockedAt = undefined;
    member.pinResetRequestedAt = undefined;
    member.pinLockReason = undefined;
    saveStore(store);

    res.json({
      member: { ...computeMemberProfile(member, store), notes: '' },
      memberToken: issueMemberToken(member),
    });
  });

  // --- Public Paid Membership Submission (Basic 99 & VIP Plans: SCB Transfer + Slip) ---
  app.post('/api/membership-payments', (req, res) => {
    const tierId = req.body?.tierId as TierId;
    if (
      tierId !== 'basic' &&
      tierId !== 'vip-monthly' &&
      tierId !== 'vip-yearly' &&
      tierId !== 'vip-lifetime'
    ) {
      res.status(400).json({ error: 'กรุณาเลือกแพ็กเกจสมาชิกที่ถูกต้อง' });
      return;
    }

    const plan = MEMBERSHIP_PLAN_PRICES[tierId];
    const memberName = cleanText(req.body?.memberName, 120);
    const memberEmail = normalizeEmail(req.body?.memberEmail);
    const memberContact = cleanText(req.body?.memberContact, 160);
    const paymentNote = cleanText(req.body?.paymentNote, 300);
    const rawRefCode = cleanText(req.body?.referredByCode, 30).toUpperCase();
    const slipImageDataUrl = sanitizeImageDataUrl(req.body?.slipImageDataUrl);
    const payoutBankName = cleanText(req.body?.payoutBankName, 80);
    const payoutAccountName = cleanText(req.body?.payoutAccountName, 120);
    const payoutAccountNumber = cleanText(req.body?.payoutAccountNumber, 40);

    const isVipPlan = isVipTierId(tierId);

    if (!memberName || !memberContact) {
      res.status(400).json({ error: 'กรุณากรอกชื่อเล่นและเบอร์โทรศัพท์ หรือ LINE ID ให้ครบถ้วนค่ะ' });
      return;
    }

    if (isVipPlan && (!memberEmail || !memberEmail.includes('@'))) {
      res.status(400).json({
        error: 'สำหรับสมาชิก VIP กรุณากรอกชื่อ-นามสกุล อีเมล และช่องทางติดต่อให้ครบถ้วนค่ะ',
      });
      return;
    }

    if (
      isVipPlan &&
      (!payoutBankName || !payoutAccountName || !payoutAccountNumber)
    ) {
      res.status(400).json({
        error:
          'สำหรับสมาชิก VIP กรุณากรอกข้อมูลบัญชีธนาคารรับค่าแนะนำ 10% (ชื่อธนาคาร ชื่อบัญชี และเลขที่บัญชี) ให้ครบถ้วนค่ะ',
      });
      return;
    }

    const store = loadStore();
    const validEmail = memberEmail && memberEmail.includes('@') ? memberEmail : '';
    let member = findMemberByIdentity(store, {
      email: validEmail || undefined,
      contactChannel: memberContact,
    });

    let validRefCode: string | null = null;
    if (rawRefCode) {
      const referrer = store.members.find(
        (m) => m.referralCode && m.referralCode.toUpperCase() === rawRefCode,
      );
      if (referrer && (!member || referrer.memberId !== member.memberId)) {
        validRefCode = referrer.referralCode;
      }
    }

    if (member) {
      member.name = memberName;
      if (validEmail) member.email = validEmail;
      member.contactChannel = memberContact;
      if (!member.referralCode) member.referralCode = generateUniqueReferralCode(store);
      if (!member.referredByCode && validRefCode) member.referredByCode = validRefCode;
      if (payoutBankName) member.payoutBankName = payoutBankName;
      if (payoutAccountName) member.payoutAccountName = payoutAccountName;
      if (payoutAccountNumber) member.payoutAccountNumber = payoutAccountNumber;
    } else {
      member = {
        memberId: `MEM-${crypto.randomInt(100000, 999999)}`,
        name: memberName,
        email: validEmail,
        contactChannel: memberContact,
        tierId: 'free',
        registeredAt: new Date().toISOString(),
        referralCode: generateUniqueReferralCode(store),
        referredByCode: validRefCode,
        payoutBankName,
        payoutAccountName,
        payoutAccountNumber,
        notes: '',
      };
      store.members.unshift(member);
    }

    if (member.referredByCode) {
      creditInviteSignupPointsIfEligible(store, {
        referredByCode: member.referredByCode,
        referredMemberId: member.memberId,
        referredMemberName: member.name,
      });
    }

    const paymentCode = `JDT-MEM-${crypto.randomInt(100000, 999999)}`;
    const record: StoredMembershipPayment = {
      paymentCode,
      memberId: member.memberId,
      memberName: member.name,
      memberEmail: member.email || member.contactChannel,
      memberContact: member.contactChannel,
      tierId,
      tierName: plan.name,
      amount: plan.price,
      referredByCode: member.referredByCode || validRefCode,
      paymentNote,
      slipImageDataUrl,
      status: 'pending',
      adminNote: '',
      createdAt: new Date().toISOString(),
    };

    store.membershipPayments.unshift(record);
    saveStore(store);

    res.status(201).json({
      paymentCode: record.paymentCode,
      amount: record.amount,
      status: record.status,
      member: { ...computeMemberProfile(member, store), notes: '' },
    });
  });

  // --- Public Customer Order Submission & Exact-Code Lookup ---
  app.post('/api/orders', (req, res) => {
    const customerName = cleanText(req.body?.customerName, 120);
    const customerContact = cleanText(req.body?.customerContact, 160);
    const customerEmail = normalizeEmail(req.body?.customerEmail);
    const rawRefCode = cleanText(req.body?.referredByCode, 30).toUpperCase();
    const paymentNote = cleanText(req.body?.paymentNote, 300);
    const slipImageDataUrl = sanitizeImageDataUrl(req.body?.slipImageDataUrl);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!customerName || !customerContact || rawItems.length === 0) {
      res.status(400).json({ error: 'กรุณากรอกชื่อ ช่องทางติดต่อ และมีสินค้าอย่างน้อย 1 รายการ' });
      return;
    }

    const items: StoredOrderItem[] = [];
    for (const raw of rawItems.slice(0, 20)) {
      const productId = cleanText(raw?.productId, 60);
      const title = cleanText(raw?.title, 180);
      const category = raw?.category === 'card-deck' ? 'card-deck' : 'ebook';
      const price = Number(raw?.price);
      const quantity = Math.floor(Number(raw?.quantity));
      if (
        !productId ||
        !title ||
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isFinite(quantity) ||
        quantity < 1 ||
        quantity > 99
      ) {
        res.status(400).json({ error: 'ข้อมูลรายการสินค้าไม่ถูกต้อง' });
        return;
      }
      items.push({ productId, title, category, price, quantity });
    }

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const vipDiscount = Math.max(
      0,
      Math.min(subtotal, Math.round(Number(req.body?.vipDiscount) || 0)),
    );
    const pointsUsed = Math.max(0, Math.floor(Number(req.body?.pointsUsed) || 0));
    const pointsDiscount = Math.max(
      0,
      Math.min(subtotal - vipDiscount, Math.floor(pointsUsed / 100)),
    );
    const finalTotal = Math.max(0, subtotal - vipDiscount - pointsDiscount);
    const hasEbook = items.some(
      (i) =>
        i.category === 'ebook' ||
        i.productId === 'deck-gypsy-78' ||
        i.productId === 'deck-jitdermtae-99',
    );

    const now = new Date().toISOString();
    const orderCode = `JDT-ORD-${crypto.randomInt(100000, 999999)}`;

    const store = loadStore();
    const matchedMember = customerEmail
      ? store.members.find((m) => m.email === customerEmail)
      : undefined;

    const newOrder: StoredOrder = {
      orderCode,
      customerName,
      customerContact,
      customerEmail: customerEmail || undefined,
      referredByCode: matchedMember?.referredByCode || rawRefCode || null,
      paymentNote,
      slipImageDataUrl,
      items,
      hasEbook,
      subtotal,
      vipDiscount,
      pointsUsed,
      pointsDiscount,
      finalTotal,
      status: 'pending',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(newOrder);
    saveStore(store);

    res.status(201).json({
      orderCode: newOrder.orderCode,
      status: newOrder.status,
      hasEbook: newOrder.hasEbook,
      finalTotal: newOrder.finalTotal,
      createdAt: newOrder.createdAt,
    });
  });

  app.get('/api/orders/lookup', (req, res) => {
    const code = cleanText(req.query.code, 40).toUpperCase();
    if (!code || !/^JDT-ORD-\d{6}$/.test(code)) {
      res.status(400).json({ error: 'รูปแบบรหัสคำสั่งซื้อไม่ถูกต้อง (ตัวอย่าง: JDT-ORD-123456)' });
      return;
    }

    const store = loadStore();
    const order = store.orders.find((o) => o.orderCode === code);
    if (!order) {
      res.status(404).json({ error: 'ไม่พบรหัสคำสั่งซื้อนี้ในระบบ' });
      return;
    }

    res.json({
      orderCode: order.orderCode,
      customerName: order.customerName,
      status: order.status,
      adminNote: order.adminNote,
      hasEbook: order.hasEbook,
      items: order.items,
      finalTotal: order.finalTotal,
      createdAt: order.createdAt,
      approvedAt: order.approvedAt,
      downloads: resolveDownloadsForOrder(order, store.ebookLinks),
    });
  });

  // --- Public Config & Live Private Booking Availability ---
  app.get('/api/public-config', (_req, res) => {
    const store = loadStore();
    res.json({ publicAppUrl: store.publicAppUrl || 'https://jitdermtae.com' });
  });

  app.get('/api/booking-availability', (req, res) => {
    const month = cleanText(req.query.month, 10);
    const store = loadStore();
    res.json(buildBookingAvailabilityPayload(store, month || undefined));
  });

  // --- Public Private Reading Booking Submission (with live slot conflict check & slip upload) ---
  app.post('/api/bookings', (req, res) => {
    const packageId = cleanText(req.body?.packageId, 60);
    const packageTitle = cleanText(req.body?.packageTitle, 160);
    const duration = cleanText(req.body?.duration, 60);
    const customerName = cleanText(req.body?.customerName, 120);
    const customerContact = cleanText(req.body?.customerContact, 160);
    const preferredDate = cleanText(req.body?.preferredDate, 30);
    const preferredSlot = cleanText(req.body?.preferredSlot, 60);
    const topic = cleanText(req.body?.topic, 500);
    const paymentNote = cleanText(req.body?.paymentNote, 300);
    const slipImageDataUrl = sanitizeImageDataUrl(req.body?.slipImageDataUrl);
    const originalPrice = Math.max(0, Math.round(Number(req.body?.originalPrice) || 0));
    let vipDiscount = Math.max(
      0,
      Math.min(originalPrice, Math.round(Number(req.body?.vipDiscount) || 0)),
    );
    let pointsUsed = Math.max(0, Math.floor(Number(req.body?.pointsUsed) || 0));
    let pointsDiscount = Math.max(
      0,
      Math.min(originalPrice - vipDiscount, Math.floor(pointsUsed / 100)),
    );
    let finalPrice = Math.max(0, originalPrice - vipDiscount - pointsDiscount);
    const memberEmail = normalizeEmail(req.body?.memberEmail);
    const requestedFreeQuota = Boolean(req.body?.useFreeQuota);

    if (
      !packageId ||
      !packageTitle ||
      !customerName ||
      !customerContact ||
      !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ||
      !preferredSlot
    ) {
      res.status(400).json({ error: 'กรุณากรอกข้อมูลการจอง เลือกวันที่ และช่วงเวลาให้ครบถ้วน' });
      return;
    }

    const store = loadStore();
    const todayKey = getThailandTodayDateKey();
    if (preferredDate < todayKey) {
      res.status(400).json({ error: 'ไม่สามารถจองวันย้อนหลังได้ กรุณาเลือกวันปัจจุบันหรือวันถัดไปค่ะ' });
      return;
    }

    let usedFreeQuota = false;
    let updatedFreeQuota: { total: number; used: number; remaining: number } | undefined;

    if (requestedFreeQuota) {
      if (!memberEmail || !memberEmail.includes('@')) {
        res.status(400).json({
          error: 'กรุณาเข้าสู่ระบบสมาชิก VIP ก่อนใช้สิทธิ์ดูดวงส่วนตัวฟรีค่ะ',
        });
        return;
      }
      const matchedMember = store.members.find((m) => m.email === memberEmail);
      if (!matchedMember) {
        res.status(400).json({ error: 'ไม่พบบัญชีสมาชิกสำหรับใช้สิทธิ์ดูดวงส่วนตัวฟรีค่ะ' });
        return;
      }
      const totalQuota = getFreePrivateQuotaForTier(matchedMember.tierId);
      const usedCount = store.bookings.filter(
        (bk) =>
          bk.usedFreeQuota &&
          bk.status !== 'cancelled' &&
          bk.memberEmail &&
          bk.memberEmail.toLowerCase() === matchedMember.email.toLowerCase(),
      ).length;
      if (totalQuota <= 0 || usedCount >= totalQuota) {
        res.status(400).json({
          error:
            totalQuota <= 0
              ? 'แพ็กเกจสมาชิกปัจจุบันยังไม่มีสิทธิ์ดูดวงส่วนตัวฟรีค่ะ (สิทธิ์ฟรีสำหรับ VIP รายปี 1 ครั้ง และ VIP ตลอดชีพ 3 ครั้ง)'
              : `คุณใช้สิทธิ์ดูดวงส่วนตัวฟรีครบ ${totalQuota}/${totalQuota} ครั้งแล้วค่ะ`,
        });
        return;
      }
      usedFreeQuota = true;
      vipDiscount = originalPrice;
      pointsUsed = 0;
      pointsDiscount = 0;
      finalPrice = 0;
      updatedFreeQuota = {
        total: totalQuota,
        used: usedCount + 1,
        remaining: Math.max(0, totalQuota - (usedCount + 1)),
      };
    }

    const normalizedPreferredSlot = formatBookingSlotLabel(preferredSlot);
    const dayInfo = computeDayAvailability(
      preferredDate,
      store.bookingSchedule,
      store.bookings,
      todayKey,
      getThailandNowMinutes(),
    );
    const targetSlot = dayInfo.slots.find(
      (s) => s.slot === preferredSlot || s.slot === normalizedPreferredSlot,
    );
    if (!targetSlot) {
      res.status(409).json({ error: 'ไม่พบช่วงเวลานี้ในตารางเปิดรับจอง กรุณาเลือกเวลาใหม่ค่ะ' });
      return;
    }
    if (targetSlot.status === 'booked' || targetSlot.status === 'pending_booked') {
      res.status(409).json({
        error: `ช่วงเวลา ${targetSlot.slot} ของวันที่ ${preferredDate} มีผู้จองแล้วค่ะ กรุณาเลือกช่วงเวลาอื่น`,
      });
      return;
    }
    if (targetSlot.status !== 'available') {
      res.status(409).json({
        error:
          targetSlot.label === 'เลยเวลาแล้ว'
            ? 'ช่วงเวลานี้เลยเวลาเริ่มต้นแล้วค่ะ กรุณาเลือกช่วงเวลาถัดไปหรือวันอื่น'
            : dayInfo.note
              ? `วันหรือเวลานี้ปิดรับจอง (${dayInfo.note}) กรุณาเลือกวันหรือช่วงเวลาอื่นค่ะ`
              : 'วันหรือช่วงเวลานี้อาจารย์ปิดรับจองค่ะ กรุณาเลือกวันหรือช่วงเวลาอื่น',
      });
      return;
    }

    const bookingRef = `JDT-BK-${crypto.randomInt(100000, 999999)}`;
    const record: StoredBooking = {
      bookingRef,
      packageId,
      packageTitle,
      duration,
      customerName,
      customerContact,
      preferredDate,
      preferredSlot: targetSlot.slot,
      topic,
      paymentNote: usedFreeQuota
        ? paymentNote || 'ใช้สิทธิ์ดูดวงส่วนตัวฟรีสำหรับสมาชิก VIP'
        : paymentNote || undefined,
      slipImageDataUrl,
      originalPrice,
      vipDiscount,
      pointsUsed,
      pointsDiscount,
      finalPrice,
      memberEmail: memberEmail || undefined,
      usedFreeQuota,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    store.bookings.unshift(record);
    saveStore(store);

    res.status(201).json({
      bookingRef: record.bookingRef,
      finalPrice: record.finalPrice,
      preferredDate: record.preferredDate,
      preferredSlot: record.preferredSlot,
      usedFreeQuota: Boolean(record.usedFreeQuota),
      freePrivateReadingTotal: updatedFreeQuota?.total,
      freePrivateReadingUsed: updatedFreeQuota?.used,
      freePrivateReadingRemaining: updatedFreeQuota?.remaining,
    });
  });

  // --- Protected Teacher Back-Office Endpoints ---
  app.get('/api/admin/dashboard-stats', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json(buildAdminDashboardStats(store));
  });

  app.patch('/api/admin/members/:memberId/notes', requireAdmin, (req, res) => {
    const memberId = cleanText(req.params.memberId, 40).toUpperCase();
    const notes = cleanText(req.body?.notes, 600);
    const store = loadStore();
    const member = store.members.find((m) => m.memberId === memberId);
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลสมาชิกนี้' });
      return;
    }
    member.notes = notes;
    saveStore(store);
    res.json({ member: computeMemberProfile(member, store) });
  });

  app.post('/api/admin/members/:memberId/reset-pin', requireAdmin, (req, res) => {
    const memberId = cleanText(req.params.memberId, 40).toUpperCase();
    const store = loadStore();
    const member = store.members.find((m) => m.memberId === memberId);
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลสมาชิกนี้' });
      return;
    }
    member.pinSalt = undefined;
    member.pinHash = undefined;
    member.pinSetAt = undefined;
    member.pinLockedAt = undefined;
    member.pinResetRequestedAt = undefined;
    member.pinLockReason = undefined;
    member.pinVersion = (member.pinVersion ?? 0) + 1;
    clearAllPinAttemptsForMember(member.memberId);
    saveStore(store);
    res.json({ member: computeMemberProfile(member, store) });
  });

  app.patch('/api/admin/membership-payments/:paymentCode/status', requireAdmin, (req, res) => {
    const paymentCode = cleanText(req.params.paymentCode, 40).toUpperCase();
    const status = req.body?.status;
    const adminNote = cleanText(req.body?.adminNote, 300);

    if (status !== 'pending' && status !== 'approved' && status !== 'rejected') {
      res.status(400).json({ error: 'สถานะการชำระเงินสมาชิกไม่ถูกต้อง' });
      return;
    }

    const store = loadStore();
    const payment = store.membershipPayments.find((p) => p.paymentCode === paymentCode);
    if (!payment) {
      res.status(404).json({ error: 'ไม่พบรายการสมัครสมาชิกนี้' });
      return;
    }

    const now = new Date().toISOString();
    payment.status = status;
    payment.adminNote = adminNote;

    if (status === 'approved') {
      payment.approvedAt = now;
      const member = store.members.find((m) => m.memberId === payment.memberId);
      if (member) {
        member.tierId = payment.tierId;
        if (!member.referralCode) {
          member.referralCode = generateUniqueReferralCode(store);
        }
        // Grant one-time tier welcome bonus points (Basic 1000, VIP Mo 2000, VIP Yr 5000, VIP Lifetime 5000)
        const welcomePts = TIER_WELCOME_BONUS_POINTS[payment.tierId] || 0;
        if (
          welcomePts > 0 &&
          payment.tierId !== 'free' &&
          !store.tierWelcomeRewards.some(
            (r) => r.memberId === member.memberId && r.tierId === payment.tierId,
          )
        ) {
          store.tierWelcomeRewards.unshift({
            id: `TWB-${crypto.randomInt(100000, 999999)}`,
            memberId: member.memberId,
            tierId: payment.tierId,
            points: welcomePts,
            createdAt: now,
          });
        }
        creditReferralCommissionIfEligible(store, {
          referredByCode: payment.referredByCode || member.referredByCode,
          referredMemberId: member.memberId,
          referredMemberName: member.name,
          sourceType: 'membership',
          sourceRef: payment.paymentCode,
          paidAmount: payment.amount,
        });
      }
    } else {
      delete payment.approvedAt;
      if (status === 'rejected') {
        const member = store.members.find((m) => m.memberId === payment.memberId);
        if (member) {
          const otherApproved = store.membershipPayments.find(
            (p) =>
              p.memberId === member.memberId &&
              p.paymentCode !== payment.paymentCode &&
              p.status === 'approved',
          );
          member.tierId = otherApproved ? otherApproved.tierId : 'free';
        }
      }
    }

    saveStore(store);
    res.json({ payment, stats: buildAdminDashboardStats(store) });
  });

  app.post('/api/admin/payouts', requireAdmin, (req, res) => {
    const referrerMemberId = cleanText(req.body?.referrerMemberId, 40).toUpperCase();
    const rawGross = req.body?.grossAmount ?? req.body?.amount;
    const grossAmount = roundBaht(Number(rawGross) || 0);
    // Server-authoritative 3% WHT calculation (default enabled unless explicitly false)
    const applyWithholdingTax = req.body?.applyWithholdingTax !== false;
    const withholdingTaxRate = applyWithholdingTax ? WITHHOLDING_TAX_RATE : 0;
    const withholdingTaxAmount = roundBaht(grossAmount * withholdingTaxRate);
    const netTransferAmount = roundBaht(grossAmount - withholdingTaxAmount);

    const schedule = getPayoutScheduleInfo();
    const rawCycle = cleanText(req.body?.cutoffCycle, 20);
    const cutoffCycle = /^\d{4}-\d{2}$/.test(rawCycle) ? rawCycle : schedule.closedCycleMonth;

    const recipientBankInfo = cleanText(req.body?.recipientBankInfo, 220);
    const recipientTaxId = cleanTaxId(req.body?.recipientTaxId);
    const recipientTaxAddress = cleanText(req.body?.recipientTaxAddress, 240);
    const transferDate = cleanText(req.body?.transferDate, 40) || new Date().toISOString().slice(0, 10);
    const note = cleanText(req.body?.note, 300);
    const slipImageDataUrl = sanitizeImageDataUrl(req.body?.slipImageDataUrl);

    if (!referrerMemberId || !Number.isFinite(grossAmount) || grossAmount <= 0) {
      res.status(400).json({ error: 'กรุณาระบุสมาชิกและยอดค่าแนะนำก่อนหักที่ถูกต้อง' });
      return;
    }
    if (!recipientBankInfo) {
      res.status(400).json({ error: 'กรุณาระบุข้อมูลบัญชีปลายทางของผู้รับเงิน' });
      return;
    }
    if (!slipImageDataUrl) {
      res.status(400).json({ error: 'กรุณาแนบภาพสลิปยืนยันการโอนเงิน (JPEG/PNG/WEBP)' });
      return;
    }

    const store = loadStore();
    const member = store.members.find((m) => m.memberId === referrerMemberId);
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลผู้รับค่าแนะนำ' });
      return;
    }

    const profile = computeMemberProfile(member, store);
    if (grossAmount > profile.unpaidCommission + 0.01) {
      res.status(400).json({
        error: `ยอดค่าแนะนำก่อนหักเกินยอดค้างจ่ายปัจจุบัน (ค้างจ่ายทั้งหมด ฿${profile.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })})`,
      });
      return;
    }

    // Persist tax ID/address back to member profile if teacher updated it during payout
    if (recipientTaxId) member.taxId = recipientTaxId;
    if (recipientTaxAddress) member.taxAddress = recipientTaxAddress;

    const payout: StoredReferralPayout = {
      payoutId: `JDT-PAY-${crypto.randomInt(100000, 999999)}`,
      referrerMemberId: member.memberId,
      referrerName: member.name,
      referrerCode: member.referralCode || '-',
      amount: grossAmount,
      grossAmount,
      withholdingTaxRate,
      withholdingTaxAmount,
      netTransferAmount,
      cutoffCycle,
      bankFrom: SCB_BANK_LABEL,
      recipientBankInfo,
      recipientTaxId: recipientTaxId || member.taxId || '',
      recipientTaxAddress: recipientTaxAddress || member.taxAddress || '',
      slipImageDataUrl,
      transferDate,
      note,
      createdAt: new Date().toISOString(),
    };

    store.referralPayouts.unshift(payout);
    saveStore(store);

    res.status(201).json({ payout: normalizePayoutRecord(payout), stats: buildAdminDashboardStats(store) });
  });

  app.get('/api/admin/accounting/export.csv', requireAdmin, (_req, res) => {
    const store = loadStore();
    const stats = buildAdminDashboardStats(store);
    const headers = [
      'วันที่',
      'รหัสอ้างอิง',
      'ประเภท',
      'หมวดรายการ',
      'รอบตัดยอด',
      'คู่ค้า/ลูกค้า',
      'ช่องทางติดต่อ/บัญชี',
      'รายรับ (บาท)',
      'รายจ่ายก่อนหักภาษี (บาท)',
      'ภาษีหัก ณ ที่จ่าย 3% (บาท)',
      'ยอดโอนสุทธิ (บาท)',
      'มีสลิปแนบ',
      'หมายเหตุ',
    ];
    const rows = stats.accountingLedger.map((r) => [
      r.date.slice(0, 10),
      r.refCode,
      r.type === 'income' ? 'รายรับ' : 'รายจ่าย',
      r.category,
      r.cutoffCycle || '-',
      r.counterparty,
      r.contact,
      r.type === 'income' ? r.amount.toFixed(2) : '0.00',
      r.type === 'expense' ? (r.grossAmount ?? r.amount).toFixed(2) : '0.00',
      r.type === 'expense' ? (r.whtAmount ?? 0).toFixed(2) : '0.00',
      r.type === 'expense' ? (r.netAmount ?? r.amount).toFixed(2) : r.amount.toFixed(2),
      r.hasSlip ? 'มีสลิป' : '-',
      r.note,
    ]);
    const csv =
      '\uFEFF' +
      [headers, ...rows].map((cols) => cols.map(csvSafeCell).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="jitdermtae-tax-accounting-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  });

  // Dedicated Thai PND.3 / 50-Tawi Withholding Tax (3%) Export CSV
  app.get('/api/admin/wht/export.csv', requireAdmin, (_req, res) => {
    const store = loadStore();
    const stats = buildAdminDashboardStats(store);
    const headers = [
      'วันที่โอนจ่าย',
      'รหัสใบจ่าย',
      'รอบตัดยอด (ปี-เดือน)',
      'ชื่อผู้รับเงิน (ผู้แนะนำ)',
      'รหัสแนะนำ',
      'เลขบัตรประชาชน/ผู้เสียภาษี',
      'ที่อยู่ (สำหรับออก 50 ทวิ)',
      'บัญชีปลายทาง',
      'ยอดค่าแนะนำก่อนหัก 100% (บาท)',
      'อัตราหัก ณ ที่จ่าย (%)',
      'ภาษีหัก ณ ที่จ่าย นำส่ง ภ.ง.ด.3 (บาท)',
      'ยอดโอนสุทธิจาก SCB (บาท)',
      'มีสลิปแนบ',
      'หมายเหตุ',
    ];
    const rows = stats.payouts.map((p) => [
      p.transferDate.slice(0, 10),
      p.payoutId,
      p.cutoffCycle,
      p.referrerName,
      p.referrerCode,
      p.recipientTaxId || '-',
      p.recipientTaxAddress || '-',
      p.recipientBankInfo,
      p.grossAmount.toFixed(2),
      `${Math.round(p.withholdingTaxRate * 100)}%`,
      p.withholdingTaxAmount.toFixed(2),
      p.netTransferAmount.toFixed(2),
      p.slipImageDataUrl ? 'มีสลิป' : '-',
      p.note || '-',
    ]);
    const csv =
      '\uFEFF' +
      [headers, ...rows].map((cols) => cols.map(csvSafeCell).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="jitdermtae-wht-3pct-pnd3-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  });

  app.get('/api/admin/members/export.csv', requireAdmin, (_req, res) => {
    const store = loadStore();
    const stats = buildAdminDashboardStats(store);
    const headers = [
      'รหัสสมาชิก',
      'ชื่อ',
      'อีเมล',
      'ช่องทางติดต่อ',
      'ระดับสมาชิก',
      'วันที่สมัคร',
      'รหัสแนะนำส่วนตัว',
      'สมัครผ่านรหัส',
      'จำนวนเพื่อนที่แนะนำ',
      'ค่าแนะนำสะสมทั้งหมด',
      'โอนแล้ว',
      'คงเหลือรอโอน',
      'บัญชีรับโอน',
      'บันทึก CRM อาจารย์',
    ];
    const rows = stats.members.map((m) => [
      m.memberId,
      m.name,
      m.email,
      m.contactChannel,
      MEMBERSHIP_PLAN_PRICES[m.tierId].name,
      m.registeredAt.slice(0, 10),
      m.referralCode || '-',
      m.referredByCode || '-',
      m.referredCount,
      m.totalEarnedCommission.toFixed(2),
      m.totalPaidCommission.toFixed(2),
      m.unpaidCommission.toFixed(2),
      [m.payoutBankName, m.payoutAccountNumber, m.payoutAccountName].filter(Boolean).join(' ') ||
        '-',
      m.notes || '-',
    ]);
    const csv =
      '\uFEFF' +
      [headers, ...rows].map((cols) => cols.map(csvSafeCell).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="jitdermtae-members-crm-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ orders: store.orders });
  });

  app.patch('/api/admin/orders/:orderCode/status', requireAdmin, (req, res) => {
    const orderCode = cleanText(req.params.orderCode, 40).toUpperCase();
    const status = req.body?.status;
    const adminNote = cleanText(req.body?.adminNote, 300);

    if (status !== 'pending' && status !== 'approved' && status !== 'rejected') {
      res.status(400).json({ error: 'สถานะคำสั่งซื้อไม่ถูกต้อง' });
      return;
    }

    const store = loadStore();
    const target = store.orders.find((o) => o.orderCode === orderCode);
    if (!target) {
      res.status(404).json({ error: 'ไม่พบคำสั่งซื้อนี้' });
      return;
    }

    const now = new Date().toISOString();
    target.status = status;
    target.adminNote = adminNote;
    target.updatedAt = now;
    if (status === 'approved') {
      target.approvedAt = now;
      if (target.referredByCode) {
        const buyerMember = target.customerEmail
          ? store.members.find((m) => m.email === target.customerEmail)
          : undefined;
        creditReferralCommissionIfEligible(store, {
          referredByCode: target.referredByCode,
          referredMemberId: buyerMember?.memberId || target.orderCode,
          referredMemberName: target.customerName,
          sourceType: 'order',
          sourceRef: target.orderCode,
          paidAmount: target.finalTotal,
        });
      }
    } else {
      delete target.approvedAt;
    }
    saveStore(store);

    res.json({ order: target });
  });

  app.get('/api/admin/ebook-links', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ ebookLinks: store.ebookLinks });
  });

  app.put('/api/admin/ebook-links', requireAdmin, (req, res) => {
    const rawLinks = req.body?.ebookLinks;
    if (!rawLinks || typeof rawLinks !== 'object') {
      res.status(400).json({ error: 'ข้อมูลลิงก์ Ebook ไม่ถูกต้อง' });
      return;
    }

    const sanitized: Record<string, string> = {};
    for (const id of VALID_EBOOK_IDS) {
      const val = (rawLinks as Record<string, unknown>)[id];
      if (val === undefined || val === null || val === '') {
        sanitized[id] = '';
        continue;
      }
      const cleanUrl = sanitizeHttpUrl(val);
      if (cleanUrl === null) {
        res.status(400).json({
          error: `ลิงก์ของ ${EBOOK_TITLES[id]} ต้องขึ้นต้นด้วย https:// หรือ http:// เท่านั้น`,
        });
        return;
      }
      sanitized[id] = cleanUrl;
    }

    const store = loadStore();
    store.ebookLinks = sanitized;
    saveStore(store);
    res.json({ ebookLinks: store.ebookLinks });
  });

  app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ bookings: store.bookings });
  });

  app.get('/api/admin/booking-schedule', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({
      schedule: store.bookingSchedule,
      todayDateKey: getThailandTodayDateKey(),
    });
  });

  app.put('/api/admin/booking-schedule', requireAdmin, (req, res) => {
    const rawSchedule = req.body?.schedule;
    if (!rawSchedule || typeof rawSchedule !== 'object') {
      res.status(400).json({ error: 'ข้อมูลตารางเวลาไม่ถูกต้อง' });
      return;
    }

    const normalized = normalizeBookingSchedule(rawSchedule);
    normalized.updatedAt = new Date().toISOString();

    const store = loadStore();
    store.bookingSchedule = normalized;
    saveStore(store);

    res.json({
      schedule: store.bookingSchedule,
      todayDateKey: getThailandTodayDateKey(),
    });
  });

  app.get('/api/admin/public-config', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ publicAppUrl: store.publicAppUrl || '' });
  });

  app.put('/api/admin/public-config', requireAdmin, (req, res) => {
    const rawUrl = req.body?.publicAppUrl;
    if (rawUrl === undefined || rawUrl === null || String(rawUrl).trim() === '') {
      const store = loadStore();
      store.publicAppUrl = '';
      saveStore(store);
      res.json({ publicAppUrl: '' });
      return;
    }

    const cleanUrl = sanitizeHttpUrl(rawUrl);
    if (!cleanUrl) {
      res.status(400).json({ error: 'ลิงก์แอปสาธารณะต้องขึ้นต้นด้วย https:// หรือ http:// เท่านั้น' });
      return;
    }

    const store = loadStore();
    store.publicAppUrl = cleanUrl.replace(/\/+$/, '');
    saveStore(store);
    res.json({ publicAppUrl: store.publicAppUrl });
  });

  app.patch('/api/admin/bookings/:bookingRef/status', requireAdmin, (req, res) => {
    const bookingRef = cleanText(req.params.bookingRef, 40).toUpperCase();
    const status = req.body?.status;
    if (
      status !== 'pending' &&
      status !== 'confirmed' &&
      status !== 'completed' &&
      status !== 'cancelled'
    ) {
      res.status(400).json({ error: 'สถานะการจองไม่ถูกต้อง' });
      return;
    }

    const store = loadStore();
    const target = store.bookings.find((b) => b.bookingRef === bookingRef);
    if (!target) {
      res.status(404).json({ error: 'ไม่พบรายการจองนี้' });
      return;
    }

    target.status = status;
    saveStore(store);
    res.json({ booking: target });
  });

  // --- Public & Teacher-Moderated Community Reviews ---
  app.get('/api/reviews', (req, res) => {
    const clientToken = cleanText(req.query.clientToken, 80);
    const email = normalizeEmail(req.query.email);
    const store = loadStore();

    const publicReviews = store.reviews
      .filter((r) => r.status === 'approved')
      .map((r) => ({
        id: r.id,
        authorName: r.authorName,
        roleOrContext: r.roleOrContext,
        rating: r.rating,
        comment: r.comment,
        dateLabel: r.dateLabel,
        readingType: r.readingType,
        status: r.status,
        createdAt: r.createdAt,
        approvedAt: r.approvedAt,
      }));

    const myReviews =
      clientToken || email
        ? store.reviews
            .filter(
              (r) =>
                (clientToken && r.clientToken === clientToken) ||
                (email && r.memberEmail && r.memberEmail.toLowerCase() === email),
            )
            .map((r) => ({
              id: r.id,
              authorName: r.authorName,
              readingType: r.readingType,
              status: r.status,
              pointsRewarded: r.pointsRewarded,
              rewardPoints: r.rewardPoints,
              dateLabel: r.dateLabel,
              comment: r.comment,
              rating: r.rating,
              roleOrContext: r.roleOrContext,
            }))
        : [];

    res.json({ reviews: publicReviews, myReviews });
  });

  app.post('/api/reviews', (req, res) => {
    const authorName = cleanText(req.body?.authorName, 100);
    const roleOrContext = cleanText(req.body?.roleOrContext, 120) || 'สมาชิกชุมชนจิตเดิมแท้';
    const readingType = cleanText(req.body?.readingType, 80) || 'ไพ่จิตเดิมแท้ 99 ใบ';
    const comment = cleanText(req.body?.comment, 1000);
    const rating = Math.max(1, Math.min(5, Math.round(Number(req.body?.rating) || 5)));
    const memberEmail = normalizeEmail(req.body?.memberEmail);
    const clientToken = cleanText(req.body?.clientToken, 80);

    if (!authorName || comment.length < 10) {
      res.status(400).json({ error: 'กรุณากรอกชื่อและเล่าประสบการณ์อย่างน้อย 10 ตัวอักษร' });
      return;
    }

    const store = loadStore();
    const matchedMember = memberEmail
      ? store.members.find((m) => m.email === memberEmail)
      : undefined;
    const isVipMember = matchedMember ? isVipTierId(matchedMember.tierId) : false;

    const now = new Date();
    const dateLabel = now.toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: '2-digit',
    });

    const newReview: StoredReview = {
      id: `REV-${crypto.randomInt(100000, 999999)}`,
      authorName,
      roleOrContext,
      rating,
      comment,
      dateLabel,
      readingType,
      status: 'pending',
      memberEmail: memberEmail || undefined,
      clientToken: clientToken || undefined,
      pointsRewarded: false,
      rewardPoints: isVipMember ? 60 : 30,
      createdAt: now.toISOString(),
    };

    store.reviews.unshift(newReview);
    saveStore(store);

    res.status(201).json({
      review: {
        id: newReview.id,
        authorName: newReview.authorName,
        roleOrContext: newReview.roleOrContext,
        rating: newReview.rating,
        comment: newReview.comment,
        dateLabel: newReview.dateLabel,
        readingType: newReview.readingType,
        status: newReview.status,
        pointsRewarded: newReview.pointsRewarded,
        rewardPoints: newReview.rewardPoints,
        createdAt: newReview.createdAt,
      },
    });
  });

  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ reviews: store.reviews });
  });

  app.patch('/api/admin/reviews/:reviewId/status', requireAdmin, (req, res) => {
    const reviewId = cleanText(req.params.reviewId, 40);
    const status = req.body?.status;
    if (status !== 'pending' && status !== 'approved' && status !== 'hidden') {
      res.status(400).json({ error: 'สถานะรีวิวไม่ถูกต้อง' });
      return;
    }

    const store = loadStore();
    const target = store.reviews.find((r) => r.id === reviewId);
    if (!target) {
      res.status(404).json({ error: 'ไม่พบรีวิวนี้ในระบบ' });
      return;
    }

    target.status = status;
    if (status === 'approved') {
      target.approvedAt = new Date().toISOString();
      if (!target.pointsRewarded) {
        // Check if author is currently VIP to honor x2 points
        const authorMember = target.memberEmail
          ? store.members.find((m) => m.email === target.memberEmail)
          : undefined;
        target.rewardPoints = authorMember && isVipTierId(authorMember.tierId) ? 60 : 30;
        target.pointsRewarded = true;
      }
    }

    saveStore(store);
    res.json({ review: target });
  });

  app.delete('/api/admin/reviews/:reviewId', requireAdmin, (req, res) => {
    const reviewId = cleanText(req.params.reviewId, 40);
    const store = loadStore();
    const before = store.reviews.length;
    store.reviews = store.reviews.filter((r) => r.id !== reviewId);
    if (store.reviews.length === before) {
      res.status(404).json({ error: 'ไม่พบรีวิวนี้ในระบบ' });
      return;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Share Card Image Snapshot & Rich Open Graph Card Preview Routes ---
  const escapeHtml = (input: string): string =>
    input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const findPublicOracleCardImage = (cardId: number): string | null => {
    if (!Number.isInteger(cardId) || cardId < 1 || cardId > 99) return null;
    const prefix = `${String(cardId).padStart(2, '0')}.jpg_`;
    const candidateDirs = [
      path.resolve(__dirname, 'public', 'assets', 'aistudio'),
      path.resolve(__dirname, 'dist', 'assets', 'aistudio'),
    ];
    for (const dir of candidateDirs) {
      if (!fs.existsSync(dir)) continue;
      try {
        const match = fs.readdirSync(dir).find((name) => name.startsWith(prefix));
        if (match) {
          const full = path.resolve(dir, match);
          if (full.startsWith(dir + path.sep)) return full;
        }
      } catch {
        // Ignore directory read errors
      }
    }
    return null;
  };

  const resolvePublicOriginForReq = (req: Request): string => {
    const store = loadStore();
    if (store.publicAppUrl && /^https?:\/\//i.test(store.publicAppUrl)) {
      return store.publicAppUrl.replace(/\/+$/, '');
    }
    const protoHeader = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
    const proto = protoHeader || req.protocol || 'https';
    const host = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() || req.get('host') || '';
    if (!host) return '';
    return `${proto}://${host}`;
  };

  app.post('/api/share-card-snapshot', (req, res) => {
    const cardId = Math.floor(Number(req.body?.cardId));
    const cardTitle = cleanText(req.body?.cardTitle, 140);
    const quote = cleanText(req.body?.quote, 360);
    const refCode = cleanText(req.body?.refCode, 32).toUpperCase();
    const imageDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl.trim() : '';

    if (!Number.isInteger(cardId) || cardId < 1 || cardId > 99) {
      res.status(400).json({ error: 'หมายเลขไพ่ไม่ถูกต้อง' });
      return;
    }

    const match = /^data:image\/(jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl);
    if (!match) {
      res.status(400).json({ error: 'รูปแบบไฟล์ภาพไม่ถูกต้อง' });
      return;
    }

    const imageBuffer = Buffer.from(match[2], 'base64');
    if (imageBuffer.length < 1000 || imageBuffer.length > 1_500_000) {
      res.status(400).json({ error: 'ขนาดไฟล์ภาพเกินกำหนด' });
      return;
    }

    try {
      if (!fs.existsSync(SHARE_CARDS_DIR)) {
        fs.mkdirSync(SHARE_CARDS_DIR, { recursive: true });
      }

      const token = crypto
        .createHash('sha256')
        .update(`${cardId}|${cardTitle}|${quote}|${refCode}`)
        .update(imageBuffer.subarray(0, Math.min(4096, imageBuffer.length)))
        .digest('hex')
        .slice(0, 12);

      const imgPath = path.resolve(SHARE_CARDS_DIR, `${token}.jpg`);
      const metaPath = path.resolve(SHARE_CARDS_DIR, `${token}.json`);
      if (!imgPath.startsWith(SHARE_CARDS_DIR + path.sep) || !metaPath.startsWith(SHARE_CARDS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid path' });
        return;
      }

      fs.writeFileSync(imgPath, imageBuffer);
      fs.writeFileSync(
        metaPath,
        JSON.stringify({
          token,
          cardId,
          cardTitle: cardTitle || `ไพ่จิตเดิมแท้ ใบที่ ${cardId}`,
          quote: quote || 'ความสงบและความสุขที่แท้จริงเริ่มต้นได้จากใจเราเอง',
          refCode: refCode || '',
          createdAt: new Date().toISOString(),
        }),
        'utf-8',
      );

      // Prune oldest snapshots if directory exceeds 260 pairs
      const jsonFiles = fs
        .readdirSync(SHARE_CARDS_DIR)
        .filter((f) => f.endsWith('.json'))
        .map((f) => {
          const full = path.resolve(SHARE_CARDS_DIR, f);
          const stat = fs.statSync(full);
          return { name: f, mtimeMs: stat.mtimeMs };
        })
        .sort((a, b) => b.mtimeMs - a.mtimeMs);

      if (jsonFiles.length > 260) {
        for (const old of jsonFiles.slice(240)) {
          const oldToken = old.name.replace(/\.json$/, '');
          try {
            fs.unlinkSync(path.resolve(SHARE_CARDS_DIR, `${oldToken}.json`));
            fs.unlinkSync(path.resolve(SHARE_CARDS_DIR, `${oldToken}.jpg`));
          } catch {
            // Ignore cleanup errors
          }
        }
      }

      res.json({
        token,
        sharePath: `/share/card/${token}`,
        imagePath: `/api/share-card-image/${token}.jpg`,
      });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถบันทึกภาพสำหรับแชร์ได้' });
    }
  });

  app.get('/api/share-card-image/:tokenFile', (req, res) => {
    const raw = String(req.params.tokenFile || '');
    const cleanToken = raw.replace(/\.(jpg|jpeg|png)$/i, '');

    const cardMatch = /^card-(\d{1,2})$/.exec(cleanToken);
    if (cardMatch) {
      const cardId = Number(cardMatch[1]);
      const publicImg = findPublicOracleCardImage(cardId);
      if (!publicImg) {
        res.status(404).end();
        return;
      }
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.sendFile(publicImg);
      return;
    }

    if (!/^[a-f0-9]{12}$/.test(cleanToken)) {
      res.status(400).end();
      return;
    }

    const imgPath = path.resolve(SHARE_CARDS_DIR, `${cleanToken}.jpg`);
    if (!imgPath.startsWith(SHARE_CARDS_DIR + path.sep) || !fs.existsSync(imgPath)) {
      res.status(404).end();
      return;
    }

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.sendFile(imgPath);
  });

  app.get('/share/card/:token', (req, res) => {
    const rawToken = String(req.params.token || '').trim();
    const refParam = cleanText(req.query.ref, 32).toUpperCase();
    const origin = resolvePublicOriginForReq(req);

    let cardId = 1;
    let cardTitle = 'ไพ่จิตเดิมแท้ (JITDERMTAE)';
    let quote = 'ข้อคิดพลังบวกจากไพ่จิตเดิมแท้ 99 ใบ · www.jitdermtae.com #ไพ่จิตเดิมแท้ #อาจารย์วนีย์ณัท';
    let imageUrl = '';
    let effectiveRef = refParam;

    const cardMatch = /^card-(\d{1,2})$/.exec(rawToken);
    if (cardMatch) {
      cardId = Number(cardMatch[1]);
      cardTitle = `ไพ่จิตเดิมแท้ ใบที่ ${cardId} — จิตเดิมแท้ (JITDERMTAE)`;
      imageUrl = `${origin}/api/share-card-image/card-${cardId}.jpg`;
    } else if (/^[a-f0-9]{12}$/.test(rawToken)) {
      const metaPath = path.resolve(SHARE_CARDS_DIR, `${rawToken}.json`);
      if (metaPath.startsWith(SHARE_CARDS_DIR + path.sep) && fs.existsSync(metaPath)) {
        try {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as {
            cardId?: number;
            cardTitle?: string;
            quote?: string;
            refCode?: string;
          };
          cardId = Number(meta.cardId) || 1;
          cardTitle = meta.cardTitle || cardTitle;
          quote = meta.quote || quote;
          if (!effectiveRef && meta.refCode) effectiveRef = meta.refCode;
          imageUrl = `${origin}/api/share-card-image/${rawToken}.jpg`;
        } catch {
          imageUrl = `${origin}/api/share-card-image/card-1.jpg`;
        }
      } else {
        imageUrl = `${origin}/api/share-card-image/card-1.jpg`;
      }
    } else {
      res.redirect(302, '/');
      return;
    }

    const appTargetUrl = effectiveRef
      ? `/?ref=${encodeURIComponent(effectiveRef)}#single-card`
      : '/#single-card';
    const canonicalUrl = `${origin}/share/card/${encodeURIComponent(rawToken)}${effectiveRef ? `?ref=${encodeURIComponent(effectiveRef)}` : ''}`;
    const safeTitle = escapeHtml(cardTitle);
    const safeDesc = escapeHtml(`“${quote}” · www.jitdermtae.com #ไพ่จิตเดิมแท้ #อาจารย์วนีย์ณัท`);
    const safeImageUrl = escapeHtml(imageUrl);
    const safeCanonical = escapeHtml(canonicalUrl);
    const safeAppTarget = escapeHtml(appTargetUrl);

    const ua = String(req.headers['user-agent'] || '');
    const isSocialCrawler =
      /facebookexternalhit|Facebot|Line|Linespider|Twitterbot|Discordbot|Slackbot|WhatsApp|TelegramBot|LinkedInBot|Googlebot|Bingbot/i.test(
        ua,
      );

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(`<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="จิตเดิมแท้ (JITDERMTAE)" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:url" content="${safeCanonical}" />
  <meta property="og:image" content="${safeImageUrl}" />
  <meta property="og:image:secure_url" content="${safeImageUrl}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1080" />
  <meta property="og:image:height" content="1350" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${safeImageUrl}" />
  <style>
    body { margin: 0; font-family: "Noto Sans Thai", system-ui, sans-serif; background: linear-gradient(135deg, #4b2482, #323c9c, #1f7d8f); color: #fff; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { max-width: 420px; width: 100%; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.28); border-radius: 24px; padding: 20px; text-align: center; backdrop-filter: blur(8px); }
    img { width: 100%; border-radius: 16px; display: block; box-shadow: 0 12px 30px rgba(0,0,0,0.35); }
    .btn { display: inline-block; margin-top: 16px; background: linear-gradient(105deg, #b041bd, #5846b4, #2c96a6); color: #fff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 14px; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <img src="${safeImageUrl}" alt="${safeTitle}" />
    <a class="btn" href="${safeAppTarget}">เปิดแอปจิตเดิมแท้เพื่อเปิดไพ่ของคุณ ✨</a>
  </div>
  ${isSocialCrawler ? '' : `<script>window.setTimeout(function(){ window.location.replace(${JSON.stringify(appTargetUrl)}); }, 900);</script>`}
</body>
</html>`);
  });

  // --- Mind Programming (99 Cards) Overrides & Server-Side Gemini Thai TTS ---
  app.get('/api/mind-programming/overrides', (_req, res) => {
    const store = loadStore();
    res.json({ overrides: store.mindProgrammingOverrides ?? {} });
  });

  app.put('/api/admin/mind-programming/cards/:cardId', requireAdmin, (req, res) => {
    const cardId = Number(req.params.cardId);
    if (!Number.isInteger(cardId) || cardId < 1 || cardId > 99) {
      res.status(400).json({ error: 'หมายเลขชุดข้อความไม่ถูกต้อง (ต้องอยู่ระหว่าง 1–99)' });
      return;
    }

    const keyword = cleanText(req.body?.keyword, 120);
    const reflectionText = cleanText(req.body?.reflectionText, 1500);
    const affirmationText = cleanText(req.body?.affirmationText, 1500);
    const todayAction = cleanText(req.body?.todayAction, 1000);

    if (!keyword && !reflectionText && !affirmationText && !todayAction) {
      res.status(400).json({ error: 'กรุณาระบุข้อความอย่างน้อย 1 ช่องก่อนบันทึกค่ะ' });
      return;
    }

    const store = loadStore();
    const overrides = { ...(store.mindProgrammingOverrides ?? {}) };
    const nextOverride: StoredMindProgrammingOverride = {
      updatedAt: new Date().toISOString(),
    };
    if (keyword) nextOverride.keyword = keyword;
    if (reflectionText) nextOverride.reflectionText = reflectionText;
    if (affirmationText) nextOverride.affirmationText = affirmationText;
    if (todayAction) nextOverride.todayAction = todayAction;

    overrides[String(cardId)] = nextOverride;
    store.mindProgrammingOverrides = overrides;
    saveStore(store);

    res.json({ cardId, override: nextOverride, overrides });
  });

  app.delete('/api/admin/mind-programming/cards/:cardId', requireAdmin, (req, res) => {
    const cardId = Number(req.params.cardId);
    if (!Number.isInteger(cardId) || cardId < 1 || cardId > 99) {
      res.status(400).json({ error: 'หมายเลขชุดข้อความไม่ถูกต้อง (ต้องอยู่ระหว่าง 1–99)' });
      return;
    }
    const store = loadStore();
    const overrides = { ...(store.mindProgrammingOverrides ?? {}) };
    delete overrides[String(cardId)];
    store.mindProgrammingOverrides = overrides;
    saveStore(store);
    res.json({ cardId, overrides });
  });

  const handleThaiTtsRequest = async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const cleanedText = rawText.replace(/\s+/g, ' ').slice(0, 2800);
    if (!cleanedText) {
      res.status(400).json({ error: 'ไม่พบข้อความสำหรับสร้างเสียงอ่านค่ะ' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'ระบบเสียงอ่านอัตโนมัติบนเซิร์ฟเวอร์ยังไม่พร้อมใช้งาน',
        fallbackToBrowser: true,
      });
      return;
    }

    try {
      if (!fs.existsSync(TTS_CACHE_DIR)) {
        fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
      }

      const hash = crypto.createHash('sha256').update(`kore-th-v1:${cleanedText}`).digest('hex');
      const cacheFile = path.resolve(TTS_CACHE_DIR, `${hash}.wav`);
      if (!cacheFile.startsWith(TTS_CACHE_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid cache path' });
        return;
      }

      if (fs.existsSync(cacheFile)) {
        const cachedWav = fs.readFileSync(cacheFile);
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(cachedWav);
        return;
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanedText,
                speechMetadata: {
                  style:
                    'Warm, calm, reassuring female Thai mindfulness teacher reading aloud clearly with gentle positive energy and natural pauses',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({
          error: 'ไม่สามารถสร้างไฟล์เสียงอ่านได้ในขณะนี้ กรุณาลองใหม่อีกครั้งค่ะ',
          fallbackToBrowser: true,
        });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      try {
        fs.writeFileSync(cacheFile, wavBuffer);
      } catch {
        // Ignore cache write errors; still serve generated WAV
      }

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      console.error('Gemini TTS error:', err);
      res.status(502).json({
        error: 'เกิดข้อผิดพลาดในการสร้างเสียงอ่าน กรุณาลองใหม่อีกครั้งค่ะ',
        fallbackToBrowser: true,
      });
    }
  };

  app.post('/api/tts', handleThaiTtsRequest);
  app.post('/api/mind-programming/tts', handleThaiTtsRequest);

  // --- Vite Dev Middleware or Production Static Files ---
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jitdermtae server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
