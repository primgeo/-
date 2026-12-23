/**
 * STRICT DATA SEPARATION CONTRACT:
 * 1. NumerologyEntry is EXCLUSIVELY for the 0–99 and 00 Wheel / Siam-Si system.
 * 2. OracleCard is EXCLUSIVELY for the 99 Jitdermtae Oracle Cards (1-Card & 3-Card modes).
 * These two domains must NEVER share records or mix readings.
 */

export interface NumerologyEntry {
  /** Strictly "00" or "0" through "99" */
  code: string;
  /** Distinct numerology archetype title */
  title: string;
  /** Core philosophical keyword */
  keyword: string;
  /** Symbolic energy / rhythm */
  energyTone: string;
  /** ภาพรวม / การงาน */
  overviewAndWork: string;
  /** การเงิน */
  finance: string;
  /** ความรัก */
  love: string;
  /** สุขภาพ */
  health: string;
  /** Optional external/internal link label for this numerology number */
  linkLabel?: string;
  /** Optional external/internal link URL for this numerology number */
  linkUrl?: string;
}

export type ThreeCardCategory =
  | 'study'
  | 'work'
  | 'finance'
  | 'love'
  | 'health'
  | 'advice';

export interface OracleCardReadings {
  /** การเรียน (optional override — defaults to work/achievement energy when omitted) */
  study?: string;
  /** การงาน */
  work: string;
  /** การเงิน */
  finance: string;
  /** ความรัก */
  love: string;
  /** สุขภาพ */
  health: string;
  /** คำแนะนำ */
  advice: string;
  /** Legacy optional field */
  unseen?: string;
}

export interface OracleCard {
  /** Strictly integer 1 through 99 */
  id: number;
  /** ชื่อไพ่ภาษาไทย */
  thaiName: string;
  /** ชื่อไพ่ภาษาอังกฤษ */
  englishName: string;
  /** อารมณ์ของภาพ */
  mood: string;
  /** ความหมายการ์ด */
  cardMeaning: string;
  /** รายละเอียดภาพ */
  visualDescription: string;
  /** Optional external/uploaded image URL */
  imageUrl?: string;
  /** Optional link button label specific to this card */
  linkLabel?: string;
  /** Optional link URL specific to this card */
  linkUrl?: string;
  /** Artistic motif key for built-in collector visual rendering */
  motif:
    | 'lotus'
    | 'moon'
    | 'sun'
    | 'water'
    | 'mountain'
    | 'lantern'
    | 'mirror'
    | 'tree'
    | 'path';
  /** Accent tint index for built-in artwork variety */
  paletteIndex: number;
  /** Specific readings strictly belonging to this card */
  readings: OracleCardReadings;
}

export interface ProductItem {
  id: string;
  category: 'ebook' | 'card-deck';
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  price: number;
  originalPrice?: number;
  coverVariant: number;
  imageUrl: string;
  tagLabel?: string;
  copyrightNotice?: string;
  contactCallbackNotice?: string;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
}

export interface PrivatePackage {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  method: string;
  price: number;
  includes: string[];
  recommended?: boolean;
}

export interface MembershipTier {
  id: 'free' | 'basic' | 'vip-monthly' | 'vip-yearly' | 'vip-lifetime';
  name: string;
  priceLabel: string;
  originalPriceLabel?: string;
  promoHighlight?: string;
  billingCycle: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export type ReviewModerationStatus = 'pending' | 'approved' | 'hidden';

export interface ReviewItem {
  id: string;
  authorName: string;
  roleOrContext: string;
  rating: number;
  comment: string;
  dateLabel: string;
  readingType: string;
  status?: ReviewModerationStatus;
  memberEmail?: string;
  clientToken?: string;
  pointsRewarded?: boolean;
  rewardPoints?: number;
  createdAt?: string;
  approvedAt?: string;
  highlights?: string[];
}

export interface MissionItem {
  id: 'checkin' | 'share' | 'review' | 'invite';
  title: string;
  description: string;
  points: number;
  completed: boolean;
}

export type DataSourceMode = 'builtin' | 'json-url' | 'google-sheets' | 'supabase';

export interface DataSourceConfig {
  mode: DataSourceMode;
  numerologyUrl: string;
  oracleCardsUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseNumerologyTable: string;
  supabaseCardsTable: string;
  lastSyncedAt?: string;
}

export type CustomIconKey =
  | 'compass'
  | 'layers'
  | 'book'
  | 'sparkles'
  | 'heart'
  | 'message'
  | 'globe'
  | 'video'
  | 'shopping'
  | 'phone'
  | 'mail'
  | 'star';

export interface CustomLinkItem {
  id: string;
  label: string;
  subtitle: string;
  url: string;
  icon: CustomIconKey;
}

export type SiteImageSlot = 'logo' | 'hero' | 'cardBack' | 'ebookCover' | 'shopDeck';

export interface SiteCustomization {
  brandThai: string;
  brandEn: string;
  slogan: string;
  heroEyebrow: string;
  heroTitle: string;
  heroParagraph1: string;
  heroParagraph2: string;
  heroQuote: string;
  heroQuoteAuthor: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  contactLineLabel: string;
  contactLineUrl: string;
  contactEmail: string;
  contactHours: string;
  /** Toggle visibility of navigation items & page sections */
  visibleSections: {
    wheel: boolean;
    singleCard: boolean;
    threeCards: boolean;
    missions: boolean;
    ebooks: boolean;
    cardShop: boolean;
    privateReading: boolean;
    membership: boolean;
    reviews: boolean;
  };
  /** Toggle header and UI icons */
  uiIcons: {
    showPointsInHeader: boolean;
    showCartInHeader: boolean;
    showAuthInHeader: boolean;
    showCardSectionIcons: boolean;
    showShortcutIcons: boolean;
  };
  /** User-editable shortcut cards below Hero (can add / remove / change icon & link) */
  shortcutLinks: CustomLinkItem[];
  /** User-editable external social / channel link icons in Contact section */
  socialLinks: CustomLinkItem[];
}

export interface PointsTransaction {
  id: string;
  type: 'earn' | 'spend';
  amount: number;
  balanceAfter: number;
  title: string;
  detail: string;
  timestampLabel: string;
}

export type OrderStatus = 'pending' | 'approved' | 'rejected';

export interface OrderItemSummary {
  productId: string;
  title: string;
  category: 'ebook' | 'card-deck';
  price: number;
  quantity: number;
}

export interface EbookOrderRecord {
  orderCode: string;
  customerName: string;
  customerContact: string;
  customerEmail?: string;
  referredByCode?: string | null;
  paymentNote: string;
  slipImageDataUrl?: string;
  items: OrderItemSummary[];
  hasEbook: boolean;
  subtotal: number;
  vipDiscount: number;
  pointsUsed: number;
  pointsDiscount: number;
  finalTotal: number;
  status: OrderStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
}

export interface OrderLookupResult {
  orderCode: string;
  customerName: string;
  status: OrderStatus;
  adminNote: string;
  hasEbook: boolean;
  items: OrderItemSummary[];
  finalTotal: number;
  createdAt: string;
  approvedAt?: string;
  downloads: Array<{
    productId: string;
    title: string;
    downloadUrl: string;
  }>;
}

export interface PrivateBookingRecord {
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
  /** Server-populated strictly for admin or confirmed booking owners */
  privateContactLink?: string;
  privateContactLineId?: string;
  privateContactMessage?: string;
}

export interface ClientBookingStatusItem {
  bookingRef: string;
  packageId: string;
  packageTitle: string;
  duration: string;
  customerName: string;
  preferredDate: string;
  preferredSlot: string;
  finalPrice: number;
  usedFreeQuota?: boolean;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  /** Strictly unlocked by server ONLY when status === 'confirmed' */
  privateContactLink?: string;
  privateContactLineId?: string;
  privateContactMessage?: string;
}

export interface DayScheduleOverride {
  closed?: boolean;
  opened?: boolean;
  blockedSlots?: string[];
  customSlots?: string[];
  note?: string;
}

export interface BookingScheduleConfig {
  bookingMode: 'open-by-default' | 'open-only';
  defaultSlots: string[];
  closedWeekdays: number[];
  dateOverrides: Record<string, DayScheduleOverride>;
  updatedAt?: string;
}

export type SlotAvailabilityStatus = 'available' | 'booked' | 'pending_booked' | 'closed';

export interface BookingAvailabilitySlot {
  slot: string;
  status: SlotAvailabilityStatus;
  label: string;
}

export interface BookingAvailabilityDay {
  dateKey: string;
  isDayOpen: boolean;
  isPast: boolean;
  note: string;
  availableCount: number;
  bookedCount: number;
  totalSlots: number;
  slots: BookingAvailabilitySlot[];
}

export interface BookingAvailabilityResponse {
  todayDateKey: string;
  bookingMode: 'open-by-default' | 'open-only';
  defaultSlots: string[];
  closedWeekdays: number[];
  updatedAt?: string;
  days: Record<string, BookingAvailabilityDay>;
}

export interface MemberProfile {
  memberId: string;
  name: string;
  email: string;
  contactChannel: string;
  tierId: MembershipTier['id'];
  registeredAt: string;
  referralCode: string | null;
  referredByCode: string | null;
  payoutBankName: string;
  payoutAccountName: string;
  payoutAccountNumber: string;
  taxId?: string;
  taxAddress?: string;
  notes: string;
  referredCount: number;
  totalEarnedCommission: number;
  totalPaidCommission: number;
  unpaidCommission: number;
  /** Unpaid commission closed at the end of the previous month (includes prior <500 rollovers) */
  closedCycleUnpaid: number;
  /** Commission earned during the current calendar month (automatically held to roll over to next month's 10th) */
  currentMonthAccruing: number;
  /** True when closedCycleUnpaid >= 500 THB (ready to pay on the 10th) */
  eligibleForCyclePayout: boolean;
  /** True when total unpaidCommission >= 500 THB */
  eligibleForPayout: boolean;
  /** Estimated 3% WHT on the payable balance */
  estimatedWht3Percent: number;
  /** Estimated 97% net cash to transfer after 3% WHT */
  estimatedNetTransfer: number;
  /** Total +100-point invite bonuses credited on server when referred friends register (including free tier) */
  referralBonusPoints?: number;
  /** Number of friends who triggered +100 invite point rewards */
  referralPointRewardsCount?: number;
  /** Total one-time tier welcome bonus points granted upon paid tier approval (Basic 1000, VIP Mo 2000, VIP Yr 5000) */
  tierWelcomeBonusPoints?: number;
  /** Total review mission points granted once teacher approves member's reviews */
  reviewBonusPoints?: number;
  /** Free private consultation quota based on VIP tier (VIP Yearly: 1, VIP Lifetime: 3) */
  freePrivateReadingTotal?: number;
  /** Number of free private consultation quotas already used (non-cancelled bookings) */
  freePrivateReadingUsed?: number;
  /** Remaining free private consultation quotas available to book */
  freePrivateReadingRemaining?: number;
  /** Effective tier currently active for site features (drops to 'free' while a monthly/yearly VIP is paused) */
  effectiveTierId?: MembershipTier['id'];
  /** Latest approved VIP payment ISO date (or registration date fallback for VIP) */
  lastVipPaidAt?: string | null;
  /** ISO date when the current VIP billing cycle ends (null for non-VIP or lifetime) */
  vipExpiresAt?: string | null;
  /** Days remaining in the active VIP billing cycle (0 when overdue, null for non-VIP or lifetime) */
  vipDaysRemaining?: number | null;
  /** Number of days elapsed since last approved VIP payment */
  vipDaysSinceLastPayment?: number;
  /** Number of overdue days past the VIP billing cycle (30d monthly / 365d yearly) */
  vipOverdueDays?: number;
  /** Retention status for VIP membership & 10% referral eligibility ('paused' immediately once overdue > 0 days; never permanently cancelled) */
  vipRenewalStatus?: 'none' | 'active' | 'lifetime' | 'paused';
  /** True when VIP 10% cash referral commission privilege is actively enabled */
  referralCodeActive?: boolean;
  /** True when the member has configured a 6-digit security PIN */
  hasPin?: boolean;
  /** True when the account requires 6-digit PIN verification on login (Basic 99+, VIP 299+, or opt-in PIN) */
  requiresPinProtection?: boolean;
  /** True when the member's PIN is locked due to repeated wrong attempts */
  pinLocked?: boolean;
  /** ISO timestamp when the member's PIN was locked */
  pinLockedAt?: string | null;
  /** ISO timestamp when the member triggered or requested a PIN reset (teacher 24h alert) */
  pinResetRequestedAt?: string | null;
  /** Reason displayed to the teacher in the backoffice PIN alert */
  pinLockReason?: string;
}

export interface MembershipPaymentRecord {
  paymentCode: string;
  memberId: string;
  memberName: string;
  memberEmail: string;
  memberContact: string;
  tierId: MembershipTier['id'];
  tierName: string;
  amount: number;
  referredByCode: string | null;
  paymentNote: string;
  slipImageDataUrl?: string;
  status: OrderStatus;
  adminNote: string;
  createdAt: string;
  approvedAt?: string;
}

export interface ReferralCommissionRecord {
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

export interface ReferralPayoutRecord {
  payoutId: string;
  referrerMemberId: string;
  referrerName: string;
  referrerCode: string;
  /** Gross commission settled (100%, backward-compatible alias of grossAmount) */
  amount: number;
  /** Gross commission before withholding tax (100%) */
  grossAmount: number;
  /** Withholding tax rate applied (0.03 for 3% or 0) */
  withholdingTaxRate: number;
  /** Tax withheld to remit via PND.3 (3%) */
  withholdingTaxAmount: number;
  /** Net cash transferred from SCB to referrer (97%) */
  netTransferAmount: number;
  /** Cutoff cycle YYYY-MM (e.g. 2026-10 paid on 10 Nov 2026) */
  cutoffCycle: string;
  bankFrom: string;
  recipientBankInfo: string;
  recipientTaxId?: string;
  recipientTaxAddress?: string;
  slipImageDataUrl: string;
  transferDate: string;
  note: string;
  createdAt: string;
}

export interface AccountingLedgerRow {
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
}

export interface PayoutScheduleInfo {
  cutoffRuleLabel: string;
  payoutDayOfMonth: number;
  whtRate: number;
  thresholdBaht: number;
  closedCycleMonth: string;
  closedCycleLabel: string;
  currentMonth: string;
  currentMonthLabel: string;
  nextPayoutDateLabel: string;
}

export interface AdminDashboardStats {
  payerInfo?: {
    name: string;
    type: 'individual' | 'company';
    taxId: string;
  };
  payoutSchedule: PayoutScheduleInfo;
  memberCounts: {
    total: number;
    free: number;
    basic: number;
    vipMonthly: number;
    vipYearly: number;
    vipLifetime: number;
    vipPaused?: number;
  };
  revenue: {
    ordersTotal: number;
    membershipsTotal: number;
    bookingsTotal: number;
    grossIncome: number;
    payoutExpenses: number;
    totalWhtWithheld: number;
    totalNetPayoutsTransferred: number;
    netIncome: number;
    monthlyBreakdown: Array<{
      month: string;
      income: number;
      expenses: number;
      whtWithheld: number;
      net: number;
      transactions: number;
    }>;
  };
  eligiblePayoutAlerts: Array<{
    memberId: string;
    name: string;
    email: string;
    contactChannel: string;
    referralCode: string;
    unpaidCommission: number;
    closedCycleUnpaid: number;
    currentMonthAccruing: number;
    eligibleForCyclePayout: boolean;
    estimatedWht3Percent: number;
    estimatedNetTransfer: number;
    totalEarnedCommission: number;
    totalPaidCommission: number;
    referredCount: number;
    payoutBankName: string;
    payoutAccountName: string;
    payoutAccountNumber: string;
    taxId?: string;
    taxAddress?: string;
  }>;
  members: MemberProfile[];
  membershipPayments: MembershipPaymentRecord[];
  commissions: ReferralCommissionRecord[];
  payouts: ReferralPayoutRecord[];
  accountingLedger: AccountingLedgerRow[];
}

export type AnnouncementCategory =
  | 'highlight'
  | 'auspicious'
  | 'mindset'
  | 'news'
  | 'event';

export interface TeacherAnnouncement {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: AnnouncementCategory;
  authorName: string;
  pinned: boolean;
  published: boolean;
  eventDate?: string;
  ctaTarget?: string;
  ctaLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export type MemberInboxCategory = 'booking' | 'order' | 'membership' | 'usage' | 'general';

export interface MemberInboxMessage {
  id: string;
  category: MemberInboxCategory;
  title: string;
  body: string;
  refCode?: string;
  senderName: string;
  isBroadcast?: boolean;
  highlight?: boolean;
  /** Validated https:// link (e.g., confirmed teacher private LINE link) */
  actionUrl?: string;
  actionLabel?: string;
  /** Optional internal section target (e.g., 'private-reading', 'ebooks') */
  navTarget?: string;
  navLabel?: string;
  /** Optional text convenient to copy (e.g., confirmed booking LINE message) */
  copyText?: string;
  isRead: boolean;
  createdAt: string;
}
