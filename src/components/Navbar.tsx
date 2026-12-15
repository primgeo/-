import React, { useRef } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarHeart,
  Coins,
  Crown,
  GraduationCap,
  Heart,
  Home,
  Layers,
  MessageCircleHeart,
  RotateCw,
  ScrollText,
  Share2,
  ShoppingBag,
  Sparkles,
  Store,
  User,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { SiteCustomization } from '../types/jitdermtae';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  siteConfig: SiteCustomization;
  logoUrl?: string;
  points: number;
  cartCount: number;
  userName: string | null;
  membershipLabel: string;
  activeSection: string;
  canGoBack: boolean;
  previousSectionLabel: string | null;
  onGoBack: () => void;
  onNavigate: (sectionId: string) => void;
  onShareReferral: () => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenPointsHistory: () => void;
  onOpenAdminBackoffice: () => void;
}

type ShortcutTone = 'orchid' | 'amethyst' | 'indigo' | 'teal';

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
    idleIcon: 'bg-[#F6E4FA] text-[#9E2FAD]',
    activeWrap: 'border-[#B847C4] bg-[#FAF0FC] text-[#7D248A] shadow-xs',
    hoverWrap: 'hover:border-[#D99EE3] hover:bg-[#FCF5FE]',
  },
  amethyst: {
    idleIcon: 'bg-[#EFE8FC] text-[#5834A4]',
    activeWrap: 'border-[#6A45BA] bg-[#F3EEFD] text-[#45248A] shadow-xs',
    hoverWrap: 'hover:border-[#B9A4EB] hover:bg-[#F8F5FE]',
  },
  indigo: {
    idleIcon: 'bg-[#E9EDFD] text-[#3242AD]',
    activeWrap: 'border-[#3E4EB8] bg-[#EEF1FE] text-[#28348A] shadow-xs',
    hoverWrap: 'hover:border-[#A4B0ED] hover:bg-[#F5F7FF]',
  },
  teal: {
    idleIcon: 'bg-[#E1F5F8] text-[#1E7E8E]',
    activeWrap: 'border-[#2E98A6] bg-[#E8F8FA] text-[#175C68] shadow-xs',
    hoverWrap: 'hover:border-[#8FD4DD] hover:bg-[#F1FAFB]',
  },
};

export const Navbar: React.FC<NavbarProps> = ({
  siteConfig,
  logoUrl,
  points,
  cartCount,
  userName,
  activeSection,
  canGoBack,
  previousSectionLabel,
  onGoBack,
  onNavigate,
  onShareReferral,
  onOpenCart,
  onOpenAuth,
  onOpenPointsHistory,
  onOpenAdminBackoffice,
}) => {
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

  // Streamlined compact top shortcuts (removed duplicate Points, Cart, plus Ebook, Reviews, Missions)
  const shortcuts: ShortcutItem[] = [
    {
      id: 'home',
      label: 'หน้าหลัก',
      icon: Home,
      tone: 'amethyst',
      isActive: activeSection === 'home',
      action: () => onNavigate('home'),
    },
    ...(siteConfig.visibleSections.wheel
      ? [
          {
            id: 'wheel',
            label: 'หมุนวงล้อ',
            icon: RotateCw,
            tone: 'teal' as ShortcutTone,
            isActive: activeSection === 'wheel',
            action: () => onNavigate('wheel'),
          },
        ]
      : []),
    ...(siteConfig.visibleSections.singleCard
      ? [
          {
            id: 'single-card',
            label: 'ไพ่ 1 ใบ',
            icon: Sparkles,
            tone: 'orchid' as ShortcutTone,
            isActive: activeSection === 'single-card',
            action: () => onNavigate('single-card'),
          },
        ]
      : []),
    ...(siteConfig.visibleSections.threeCards
      ? [
          {
            id: 'three-cards',
            label: 'ไพ่ 3 ใบ',
            icon: Layers,
            tone: 'indigo' as ShortcutTone,
            isActive: activeSection === 'three-cards',
            action: () => onNavigate('three-cards'),
          },
        ]
      : []),
    {
      id: 'mind-programming',
      label: 'เซียมซีจิตเดิมแท้',
      icon: Heart,
      tone: 'teal',
      isActive: activeSection === 'mind-programming',
      action: () => onNavigate('mind-programming'),
    },
    {
      id: 'knowledge-guide',
      label: 'คลังความรู้ 2027',
      icon: BookOpen,
      tone: 'amethyst',
      isActive: activeSection === 'knowledge-guide',
      action: () => onNavigate('knowledge-guide'),
    },
    ...(siteConfig.visibleSections.missions
      ? [
          {
            id: 'points-rules',
            label: 'กติกา',
            icon: ScrollText,
            tone: 'indigo' as ShortcutTone,
            isActive: activeSection === 'points-rules',
            action: () => onNavigate('points-rules'),
          },
        ]
      : []),
    {
      id: 'share-link',
      label: 'แชร์รับค่าแนะนำ',
      icon: Share2,
      tone: 'orchid',
      action: onShareReferral,
    },
    ...(siteConfig.visibleSections.membership
      ? [
          {
            id: 'membership',
            label: 'สมาชิก',
            icon: Crown,
            tone: 'amethyst' as ShortcutTone,
            isActive: activeSection === 'membership',
            action: () => onNavigate('membership'),
          },
        ]
      : []),
    ...(siteConfig.visibleSections.cardShop
      ? [
          {
            id: 'card-shop',
            label: 'ร้านค้า',
            icon: Store,
            tone: 'teal' as ShortcutTone,
            isActive: activeSection === 'card-shop',
            action: () => onNavigate('card-shop'),
          },
        ]
      : []),
    ...(siteConfig.visibleSections.privateReading
      ? [
          {
            id: 'private-reading',
            label: 'ดูดวงส่วนตัว',
            icon: CalendarHeart,
            tone: 'indigo' as ShortcutTone,
            isActive: activeSection === 'private-reading',
            action: () => onNavigate('private-reading'),
          },
        ]
      : []),
    {
      id: 'coaching-courses',
      label: 'คอร์ส & โค้ชชิ่ง',
      icon: GraduationCap,
      tone: 'orchid',
      isActive: activeSection === 'coaching-courses',
      action: () => onNavigate('coaching-courses'),
    },
    {
      id: 'about-teacher',
      label: 'ประวัติอาจารย์',
      icon: Award,
      tone: 'amethyst',
      isActive: activeSection === 'about-teacher',
      action: () => onNavigate('about-teacher'),
    },
    {
      id: 'contact',
      label: 'ติดต่ออาจารย์',
      icon: MessageCircleHeart,
      tone: 'teal',
      isActive: activeSection === 'contact',
      action: () => onNavigate('contact'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#D2CBEF] bg-white/95 shadow-xs backdrop-blur-md">
      {/* Prismatic Top Accent Strip matching reference palette */}
      <div className="prism-accent-bar h-[3px] w-full" aria-hidden="true" />

      {/* Top Row: Brand Identity + Points + Cart + Auth */}
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-3 py-2 sm:px-6">
        {/* Left: Circular Logo + Brand Title */}
        <div className="flex min-w-0 items-center gap-2.5 text-left">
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
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="font-display text-base font-bold tracking-tight text-[#1F1947] sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5846B4]"
              >
                {siteConfig.brandThai}
              </button>
              <span
                onClick={handleSecretBrandTap}
                className="select-none font-serif-en text-xs font-semibold tracking-wider text-[#5846B4] sm:text-sm"
              >
                {siteConfig.brandEn}
              </span>
            </div>
            <p className="hidden truncate text-[11px] text-[#5E558B] sm:block">
              {siteConfig.slogan}
            </p>
          </div>
        </div>

        {/* Right: Quick Install + Points + Cart + Auth */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PWAInstallButton />

          {siteConfig.uiIcons.showPointsInHeader && (
            <button
              type="button"
              onClick={onOpenPointsHistory}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#CBE7EC] bg-[#EEF9FA] px-2.5 text-xs font-semibold text-[#185B68] transition-colors hover:border-[#2E98A6] hover:bg-[#DFF3F6] whitespace-nowrap shrink-0 sm:px-3 sm:text-sm"
              title="ดูแต้มสะสม กติกา และประวัติการใช้งาน"
            >
              <Coins className="h-3.5 w-3.5 text-[#248999] sm:h-4 sm:w-4" />
              <span className="tabular-nums">{points.toLocaleString('th-TH')}</span>
              <span className="hidden sm:inline text-xs font-medium text-[#367885]">แต้ม</span>
            </button>
          )}

          {siteConfig.uiIcons.showCartInHeader && (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="เปิดตะกร้าสินค้า"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D8D3F0] bg-[#F7F5FD] px-2.5 text-xs font-semibold text-[#2A225A] transition-colors hover:border-[#5846B4] hover:bg-[#EFEBFD] whitespace-nowrap shrink-0 sm:px-3 sm:text-sm"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#5846B4] sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">ตะกร้า</span>
              {cartCount > 0 && (
                <span className="tabular-nums text-[#A83BB6]">({cartCount})</span>
              )}
            </button>
          )}

          {siteConfig.uiIcons.showAuthInHeader && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="prism-gradient-btn inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-white shadow-xs transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="max-w-[90px] truncate sm:max-w-[140px]">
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
            {shortcuts.map((item) => {
              const Icon = item.icon;
              const style = TONE_STYLES[item.tone];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  className={`group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap ${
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
