import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  Coins,
  Copy,
  Crown,
  HeartHandshake,
  Home,
  MessageCircleHeart,
  Share2,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { SiteCustomization } from '../types/jitdermtae';
import { AppZoneId } from './AppZoneHub';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  siteConfig: SiteCustomization;
  logoUrl?: string;
  points: number;
  cartCount: number;
  userName: string | null;
  membershipLabel: string;
  paidReferralCode?: string | null;
  activeZone?: AppZoneId;
  activeSection: string;
  canGoBack: boolean;
  previousSectionLabel: string | null;
  onGoBack: () => void;
  onNavigate: (sectionId: string) => void;
  onShareReferral: () => void;
  onQuickCopyReferralCode?: (code: string) => void;
  inboxUnreadCount?: number;
  isTeacherOwner?: boolean;
  teacherPendingCount?: number;
  onOpenInbox?: () => void;
  onOpenTeacherInbox?: () => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenPointsHistory: () => void;
  onOpenAdminBackoffice: () => void;
}

type ShortcutTone = 'orchid' | 'amethyst' | 'indigo' | 'teal' | 'amber';

interface ShortcutItem {
  id: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  tone: ShortcutTone;
  action: () => void;
  isActive?: boolean;
}

const TONE_STYLES: Record<
  ShortcutTone,
  {
    idleIcon: string;
    activeWrap: string;
    hoverWrap: string;
  }
> = {
  orchid: {
    idleIcon: 'bg-[#F8E2F5] text-[#9D174D]',
    activeWrap: 'border-[#B8329F] bg-[#FDF2FA] text-[#7D156B] shadow-xs',
    hoverWrap: 'hover:border-[#DF9DD4] hover:bg-[#FFF7FD]',
  },
  amethyst: {
    idleIcon: 'bg-[#EFE8FC] text-[#5B21B6]',
    activeWrap: 'border-[#6D28D9] bg-[#F3EEFD] text-[#3B1578] shadow-xs',
    hoverWrap: 'hover:border-[#B9A4EB] hover:bg-[#F8F5FE]',
  },
  indigo: {
    idleIcon: 'bg-[#E9EDFD] text-[#3242AD]',
    activeWrap: 'border-[#3E4EB8] bg-[#EEF1FE] text-[#28348A] shadow-xs',
    hoverWrap: 'hover:border-[#A4B0ED] hover:bg-[#F5F7FF]',
  },
  teal: {
    idleIcon: 'bg-[#E1F5F8] text-[#0F766E]',
    activeWrap: 'border-[#0E7490] bg-[#E8F8FA] text-[#0E525C] shadow-xs',
    hoverWrap: 'hover:border-[#8FD4DD] hover:bg-[#F1FAFB]',
  },
  amber: {
    idleIcon: 'bg-[#FEF3C7] text-[#B45309]',
    activeWrap: 'border-[#D97706] bg-[#FFFBEB] text-[#78350F] shadow-xs',
    hoverWrap: 'hover:border-[#F3CA68] hover:bg-[#FFFDF2]',
  },
};

export const Navbar: React.FC<NavbarProps> = ({
  siteConfig,
  logoUrl,
  points,
  cartCount,
  userName,
  paidReferralCode = null,
  activeZone = 'home',
  activeSection,
  canGoBack,
  previousSectionLabel,
  onGoBack,
  onNavigate,
  onShareReferral,
  onQuickCopyReferralCode,
  inboxUnreadCount = 0,
  isTeacherOwner = false,
  teacherPendingCount = 0,
  onOpenInbox,
  onOpenTeacherInbox,
  onOpenCart,
  onOpenAuth,
  onOpenPointsHistory,
  onOpenAdminBackoffice,
}) => {
  const [copiedNavCode, setCopiedNavCode] = useState(false);
  // Secret 6-tap counter strictly on the English "JITDERMTAE" label
  const secretTapCountRef = useRef<number>(0);
  const secretTapTimerRef = useRef<number | null>(null);

  const handleSecretBrandTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (secretTapTimerRef.current !== null) {
      window.clearTimeout(secretTapTimerRef.current);
    }
    secretTapCountRef.current += 1;

    if (secretTapCountRef.current >= 6) {
      secretTapCountRef.current = 0;
      secretTapTimerRef.current = null;
      onOpenAdminBackoffice();
      return;
    }

    secretTapTimerRef.current = window.setTimeout(() => {
      secretTapCountRef.current = 0;
      secretTapTimerRef.current = null;
    }, 3500);
  };

  // Streamlined 4-Zone Mobile App Shortcut Bar
  const hasDivinationZone =
    siteConfig.visibleSections.wheel ||
    siteConfig.visibleSections.singleCard ||
    siteConfig.visibleSections.threeCards ||
    siteConfig.visibleSections.privateReading;
  const hasMembershipZone =
    siteConfig.visibleSections.missions ||
    siteConfig.visibleSections.membership ||
    siteConfig.visibleSections.reviews;

  const shortcuts: ShortcutItem[] = [
    {
      id: 'home',
      label: 'หน้าหลัก',
      icon: Home,
      tone: 'indigo',
      isActive: activeZone === 'home',
      action: () => onNavigate('home'),
    },
    ...(hasDivinationZone
      ? [
          {
            id: 'zone-divination',
            label: 'ดูดวง & พยากรณ์',
            icon: Sparkles,
            tone: 'amethyst' as ShortcutTone,
            isActive: activeZone === 'divination',
            action: () => onNavigate('zone-divination'),
          },
        ]
      : []),
    {
      id: 'zone-coaching',
      label: 'โค้ชชิ่ง & ปลดล็อกใจ',
      icon: HeartHandshake,
      tone: 'orchid',
      isActive: activeZone === 'coaching',
      action: () => onNavigate('zone-coaching'),
    },
    ...(hasMembershipZone
      ? [
          {
            id: 'zone-membership',
            label: 'สมาชิก & กติกา',
            icon: Crown,
            tone: 'amber' as ShortcutTone,
            isActive: activeZone === 'membership',
            action: () => onNavigate('zone-membership'),
          },
        ]
      : []),
    {
      id: 'zone-knowledge',
      label: 'ความรู้ & ร้านค้า',
      icon: BookOpen,
      tone: 'teal',
      isActive: activeZone === 'knowledge',
      action: () => onNavigate('zone-knowledge'),
    },
    {
      id: 'share-link',
      label: 'แชร์รับค่าแนะนำ',
      icon: Share2,
      tone: 'orchid',
      action: onShareReferral,
    },
    {
      id: 'contact',
      label: 'ติดต่ออาจารย์',
      icon: MessageCircleHeart,
      tone: 'indigo',
      isActive: activeSection === 'contact',
      action: () => onNavigate('contact'),
    },
  ];

  return (
    <header className="border-b border-[#D2CBEF] bg-white/95 shadow-xs backdrop-blur-md">
      {/* Prismatic Top Accent Strip matching reference palette */}
      <div className="prism-accent-bar h-[3px] w-full" aria-hidden="true" />

      {/* Top Row: Brand Identity (with unobstructed JITDERMTAE tap target) + Inbox/Alert + Cart + Auth */}
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-2.5 py-2 sm:gap-3 sm:px-6">
        {/* Left: Circular Logo + Stacked 2-Line Mobile Brand Title so JITDERMTAE is NEVER overlapped */}
        <div className="flex shrink-0 items-center gap-2 text-left sm:gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label={`กลับหน้าแรก ${siteConfig.brandThai}`}
            className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#CFC7EE] bg-white shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5846B4] sm:h-10 sm:w-10"
          >
            <img
              src={logoUrl || BRAND_ASSETS.logoEmblem}
              alt={`โลโก้ ${siteConfig.brandThai}`}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover object-center ${
                logoUrl ? '' : 'scale-[1.92]'
              }`}
            />
          </button>
          <div className="min-w-0">
            <div className="flex flex-col leading-tight sm:flex-row sm:items-baseline sm:gap-1.5 whitespace-nowrap">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="text-left font-display text-sm font-bold leading-tight tracking-tight text-[#1F1947] sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5846B4]"
              >
                {siteConfig.brandThai}
              </button>
              <button
                type="button"
                onClick={handleSecretBrandTap}
                aria-label={siteConfig.brandEn}
                className="select-none text-left font-serif-en text-[11px] font-bold leading-tight tracking-wider text-[#5846B4] py-0.5 pr-1 active:opacity-70 cursor-pointer sm:py-0 sm:pr-0 sm:text-sm sm:font-semibold"
              >
                {siteConfig.brandEn}
              </button>
            </div>
            <p className="hidden truncate text-[11px] text-[#5E558B] sm:block">
              {siteConfig.slogan}
            </p>
          </div>
        </div>

        {/* Right: Quick Install + Paid Referral Code Chip (md+) + Points + Cart + Inbox + Auth */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <PWAInstallButton />

          {paidReferralCode && (
            <button
              type="button"
              onClick={() => {
                onQuickCopyReferralCode?.(paidReferralCode);
                setCopiedNavCode(true);
                window.setTimeout(() => setCopiedNavCode(false), 2000);
              }}
              title="แตะเพื่อคัดลอกรหัสแนะนำส่วนตัวของคุณ (รับค่าแนะนำ 10%)"
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#E4BA47] bg-gradient-to-r from-[#26145A] to-[#4A1D96] px-2.5 text-xs font-extrabold tracking-wider text-[#FFE89E] shadow-xs transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0 sm:px-3"
            >
              <Crown className="h-3.5 w-3.5 shrink-0 text-[#FFE89E]" />
              <span className="hidden lg:inline text-[11px] font-semibold text-[#EADFFF]">รหัสคุณ:</span>
              <span className="font-display tabular-nums">{paidReferralCode}</span>
              {copiedNavCode ? (
                <Check className="h-3.5 w-3.5 text-[#7CF0B0]" />
              ) : (
                <Copy className="h-3 w-3 text-[#FFE89E]/90" />
              )}
            </button>
          )}

          {siteConfig.uiIcons.showPointsInHeader && (
            <button
              type="button"
              onClick={onOpenPointsHistory}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#CBE7EC] bg-[#EEF9FA] px-3 text-sm font-semibold text-[#185B68] transition-colors hover:border-[#2E98A6] hover:bg-[#DFF3F6] whitespace-nowrap shrink-0"
              title="ดูแต้มสะสม กติกา และประวัติการใช้งาน"
            >
              <Coins className="h-4 w-4 text-[#248999]" />
              <span className="tabular-nums">{points.toLocaleString('th-TH')}</span>
              <span className="text-xs font-medium text-[#367885]">แต้ม</span>
            </button>
          )}

          {siteConfig.uiIcons.showCartInHeader && (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="เปิดตะกร้าสินค้า"
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D8D3F0] bg-[#F7F5FD] px-2 text-xs font-semibold text-[#2A225A] transition-colors hover:border-[#5846B4] hover:bg-[#EFEBFD] whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3 sm:text-sm"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#5846B4] sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">ตะกร้า</span>
              {cartCount > 0 && (
                <span className="tabular-nums text-[#A83BB6]">({cartCount})</span>
              )}
            </button>
          )}

          {isTeacherOwner && (
            <button
              type="button"
              onClick={onOpenTeacherInbox ?? onOpenAdminBackoffice}
              aria-label={
                teacherPendingCount > 0
                  ? `กล่องแจ้งเตือนอาจารย์: มีรายการจากสมาชิกรอดำเนินการ ${teacherPendingCount} รายการ`
                  : 'กล่องแจ้งเตือนอาจารย์: เคลียร์งานครบแล้ว'
              }
              title={
                teacherPendingCount > 0
                  ? 'เฉพาะอาจารย์ (0858363555): แตะเปิดกล่องแจ้งเตือนดูรายละเอียดงานที่รออนุมัติ'
                  : 'เฉพาะอาจารย์ (0858363555): เคลียร์งานอนุมัติครบแล้ว แตะเปิดกล่องแจ้งเตือน'
              }
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border-2 px-2.5 text-xs font-extrabold shadow-sm transition-transform hover:scale-[1.03] whitespace-nowrap shrink-0 sm:px-3 cursor-pointer ${
                teacherPendingCount > 0
                  ? 'animate-teacher-red-blink border-[#FDE047] bg-[#DC2626] text-white'
                  : 'border-[#F5C542] bg-[#3B1F6B] text-[#FEF08A] hover:bg-[#4C1D95]'
              }`}
            >
              {teacherPendingCount > 0 ? (
                <>
                  <Bell className="h-3.5 w-3.5 text-[#FEF08A] animate-bounce shrink-0" />
                  <span>กล่องอาจารย์</span>
                  <span className="inline-flex min-w-[20px] h-[20px] items-center justify-center rounded-full bg-[#FEF08A] px-1 text-[11px] font-extrabold text-[#991B1B] tabular-nums">
                    {teacherPendingCount > 99 ? '99+' : teacherPendingCount}
                  </span>
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5 text-[#6EE7B7] shrink-0" />
                  <span>กล่องอาจารย์</span>
                </>
              )}
            </button>
          )}

          {!isTeacherOwner && onOpenInbox && (
            <button
              type="button"
              onClick={onOpenInbox}
              aria-label={`เปิดกล่องข้อความและแจ้งเตือน${inboxUnreadCount > 0 ? ` (${inboxUnreadCount} ข้อความใหม่)` : ''}`}
              title="กล่องข้อความ & แจ้งเตือน (คิวดูดวง · คำสั่งซื้อ · ข้อความจากอาจารย์)"
              className={`relative inline-flex h-9 items-center gap-1 rounded-xl border-2 px-2 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3 sm:text-sm cursor-pointer ${
                inboxUnreadCount > 0
                  ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46] shadow-xs hover:bg-[#D1FAE5]'
                  : 'border-[#D8D3F0] bg-[#F7F5FD] text-[#2A225A] hover:border-[#5846B4] hover:bg-[#EFEBFD]'
              }`}
            >
              <Bell
                className={`h-4 w-4 shrink-0 ${
                  inboxUnreadCount > 0 ? 'text-[#059669] animate-bounce' : 'text-[#5846B4]'
                }`}
              />
              <span className={inboxUnreadCount > 0 ? 'inline' : 'hidden md:inline'}>ข้อความ</span>
              {inboxUnreadCount > 0 && (
                <span className="inline-flex min-w-[19px] h-[19px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-extrabold text-white tabular-nums animate-pulse">
                  {inboxUnreadCount > 9 ? '9+' : inboxUnreadCount}
                </span>
              )}
            </button>
          )}

          {siteConfig.uiIcons.showAuthInHeader && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="prism-gradient-btn inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-white shadow-xs transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-4 sm:text-sm"
            >
              <User className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="max-w-[64px] truncate sm:max-w-[140px]">
                {userName ? userName : 'เข้าสู่ระบบ'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Top Shortcut Icon Bar with Back-to-Previous-Menu Button */}
      <div className="border-t border-[#E1DCF5] bg-gradient-to-r from-[#F7ECFD] via-[#EEF0FD] to-[#E6F6F9]">
        <div className="mx-auto flex max-w-[1440px] items-center gap-1.5 px-2.5 py-1.5 sm:px-6">
          {/* Pinned Back-to-Previous-Menu Button */}
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            title={
              canGoBack && previousSectionLabel
                ? `ย้อนกลับไป: ${previousSectionLabel}`
                : 'ย้อนกลับเมนูล่าสุด'
            }
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition-all duration-150 whitespace-nowrap ${
              canGoBack
                ? 'border-[#C9BFE8] bg-white text-[#2E2563] shadow-2xs hover:border-[#2E98A6] hover:bg-[#E8F7F9] hover:text-[#175C68]'
                : 'border-[#E6E3F4] bg-white/65 text-[#9B94BE] cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>ย้อนกลับ</span>
          </button>

          <span className="h-5 w-px shrink-0 bg-[#CFC9EC]" aria-hidden="true" />

          {/* Streamlined Compact Icon Shortcuts */}
          <nav
            aria-label="ทางลัดเข้าใช้บริการ"
            className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
          >
            {siteConfig.uiIcons.showPointsInHeader && (
              <button
                type="button"
                onClick={onOpenPointsHistory}
                className="inline-flex sm:hidden h-9 shrink-0 items-center gap-1 rounded-xl border border-[#CBE7EC] bg-[#EEF9FA] px-2.5 text-xs font-bold text-[#185B68] whitespace-nowrap"
                title="ดูแต้มสะสม กติกา และประวัติการใช้งาน"
              >
                <Coins className="h-3.5 w-3.5 text-[#248999]" />
                <span className="tabular-nums">{points.toLocaleString('th-TH')}</span>
                <span className="text-[11px] font-medium text-[#367885]">แต้ม</span>
              </button>
            )}
            {shortcuts.map((item) => {
              const Icon = item.icon;
              const style = TONE_STYLES[item.tone];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  className={`group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap ${
                    item.isActive
                      ? style.activeWrap
                      : `border-[#DDD8F2] bg-white/92 text-[#2A225A] ${style.hoverWrap}`
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-110 ${style.idleIcon}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
