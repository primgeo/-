import 'dotenv/config';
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

type TierId = 'free' | 'basic' | 'vip-monthly' | 'vip-yearly' | 'vip-lifetime';

function isVipTierId(tierId: TierId): boolean {
  return tierId === 'vip-monthly' || tierId === 'vip-yearly' || tierId === 'vip-lifetime';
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
  originalPrice: number;
  vipDiscount: number;
  pointsUsed: number;
  pointsDiscount: number;
  finalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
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

interface ServerStoreData {
  adminAuthHash?: {
    salt: string;
    hash: string;
    claimedAt: string;
  };
  ebookLinks: Record<string, string>;
  orders: StoredOrder[];
  bookings: StoredBooking[];
  members: StoredMember[];
  membershipPayments: StoredMembershipPayment[];
  referralCommissions: StoredReferralCommission[];
  referralPayouts: StoredReferralPayout[];
  referralPointRewards: StoredReferralPointReward[];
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

function loadStore(): ServerStoreData {
  ensureStorePathConfined(STORE_FILE);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      const initial: ServerStoreData = {
        ebookLinks: { ...DEFAULT_EBOOK_LINKS },
        orders: [],
        bookings: [],
        members: [],
        membershipPayments: [],
        referralCommissions: [],
        referralPayouts: [],
        referralPointRewards: [],
      };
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
    return {
      adminAuthHash: parsed.adminAuthHash,
      ebookLinks: mergedEbookLinks,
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
    };
  } catch {
    return {
      ebookLinks: { ...DEFAULT_EBOOK_LINKS },
      orders: [],
      bookings: [],
      members: [],
      membershipPayments: [],
      referralCommissions: [],
      referralPayouts: [],
      referralPointRewards: [],
    };
  }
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

// Session signing secret (process.env with ephemeral cryptographic fallback)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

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
  const val = process.env.ADMIN_PASSCODE?.trim();
  return val && val.length > 0 ? val : null;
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

function generateUniqueReferralCode(store: ServerStoreData): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars[crypto.randomInt(0, chars.length)];
    }
    const candidate = `JDT-${suffix}`;
    if (!store.members.some((m) => m.referralCode === candidate)) {
      return candidate;
    }
  }
  return `JDT-${crypto.randomInt(100000, 999999)}`;
}

function cleanTaxId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^\d-]/g, '').slice(0, 20);
}

function computeMemberProfile(member: StoredMember, store: ServerStoreData) {
  const schedule = getPayoutScheduleInfo();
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

  return {
    ...member,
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
      hasSlip: false,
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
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

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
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

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'กรุณากรอกรหัสผ่าน' });
      return;
    }

    const envPass = getEnvAdminPasscode();
    let authenticated = false;

    if (envPass) {
      authenticated = timingSafeCompareStrings(password, envPass);
    } else {
      const store = loadStore();
      if (!store.adminAuthHash) {
        res.status(400).json({ error: 'ยังไม่ได้ตั้งรหัสผ่านหลังบ้านครั้งแรก' });
        return;
      }
      authenticated = verifyPasswordScrypt(
        password,
        store.adminAuthHash.salt,
        store.adminAuthHash.hash,
      );
    }

    if (!authenticated) {
      recordFailedLogin(ip);
      res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' });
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
    // Only expose first display name, never email/contact PII
    res.json({ valid: true, referrerName: referrer.name });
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

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'กรุณากรอกอีเมลให้ถูกต้อง' });
      return;
    }

    const store = loadStore();
    let member = store.members.find((m) => m.email === email);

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
      if (name) member.name = name;
      if (contactChannel) member.contactChannel = contactChannel;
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
        name: name || email.split('@')[0] || 'สมาชิกจิตเดิมแท้',
        email,
        contactChannel: contactChannel || '-',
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
    res.json({ member: { ...computeMemberProfile(member, store), notes: '' } });
  });

  app.post('/api/members/profile', (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'กรุณาระบุอีเมลสมาชิก' });
      return;
    }
    const store = loadStore();
    const member = store.members.find((m) => m.email === email);
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลสมาชิก' });
      return;
    }
    if (!member.referralCode) {
      member.referralCode = generateUniqueReferralCode(store);
      saveStore(store);
    }
    res.json({ member: { ...computeMemberProfile(member, store), notes: '' } });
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

    if (!memberName || !memberEmail || !memberEmail.includes('@') || !memberContact) {
      res.status(400).json({ error: 'กรุณากรอกชื่อ อีเมล และช่องทางติดต่อ (LINE ID / เบอร์โทร)' });
      return;
    }

    const store = loadStore();
    let member = store.members.find((m) => m.email === memberEmail);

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
        email: memberEmail,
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
      memberEmail: member.email,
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

  // --- Public Private Reading Booking Submission ---
  app.post('/api/bookings', (req, res) => {
    const packageId = cleanText(req.body?.packageId, 60);
    const packageTitle = cleanText(req.body?.packageTitle, 160);
    const duration = cleanText(req.body?.duration, 60);
    const customerName = cleanText(req.body?.customerName, 120);
    const customerContact = cleanText(req.body?.customerContact, 160);
    const preferredDate = cleanText(req.body?.preferredDate, 30);
    const preferredSlot = cleanText(req.body?.preferredSlot, 60);
    const topic = cleanText(req.body?.topic, 500);
    const originalPrice = Math.max(0, Math.round(Number(req.body?.originalPrice) || 0));
    const vipDiscount = Math.max(
      0,
      Math.min(originalPrice, Math.round(Number(req.body?.vipDiscount) || 0)),
    );
    const pointsUsed = Math.max(0, Math.floor(Number(req.body?.pointsUsed) || 0));
    const pointsDiscount = Math.max(
      0,
      Math.min(originalPrice - vipDiscount, Math.floor(pointsUsed / 100)),
    );
    const finalPrice = Math.max(0, originalPrice - vipDiscount - pointsDiscount);

    if (!packageId || !packageTitle || !customerName || !customerContact || !preferredDate) {
      res.status(400).json({ error: 'กรุณากรอกข้อมูลการจองให้ครบถ้วน' });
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
      preferredSlot,
      topic,
      originalPrice,
      vipDiscount,
      pointsUsed,
      pointsDiscount,
      finalPrice,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const store = loadStore();
    store.bookings.unshift(record);
    saveStore(store);

    res.status(201).json({ bookingRef: record.bookingRef, finalPrice: record.finalPrice });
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
