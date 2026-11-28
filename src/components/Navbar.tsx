import React, { useRef, useState } from 'react';
import { Coins, Menu, ShoppingBag, User, X } from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { SiteCustomization } from '../types/jitdermtae';

interface NavbarProps {
  siteConfig: SiteCustomization;
  logoUrl?: string;
  points: number;
  cartCount: number;
  userName: string | null;
  membershipLabel: string;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenPointsHistory: () => void;
  onOpenAdminBackoffice: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  siteConfig,
  logoUrl,
  points,
  cartCount,
  userName,
  membershipLabel,
  activeSection,
  onNavigate,
  onOpenCart,
  onOpenAuth,
  onOpenPointsHistory,
  onOpenAdminBackoffice,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const navItems = [
    siteConfig.visibleSections.wheel && { id: 'wheel', label: 'วงล้อดวงรายวัน' },
    siteConfig.visibleSections.singleCard && { id: 'single-card', label: 'ไพ่ 1 ใบ' },
    siteConfig.visibleSections.threeCards && { id: 'three-cards', label: 'ไพ่ 3 ใบ' },
    siteConfig.visibleSections.ebooks && { id: 'ebooks', label: 'Ebook 24 วิธี' },
    siteConfig.visibleSections.cardShop && { id: 'card-shop', label: 'ร้านค้าไพ่' },
    siteConfig.visibleSections.privateReading && { id: 'private-reading', label: 'ดูดวงส่วนตัว' },
    siteConfig.visibleSections.membership && { id: 'membership', label: 'สมาชิก' },
    { id: 'contact', label: 'ติดต่อ' },
  ].filter(Boolean) as Array<{ id: string; label: string }>;

  const handleLinkClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7DFF7] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Circular Logo + Brand Title + Slogan */}
        <div className="flex shrink-0 items-center gap-3 text-left">
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            aria-label={`กลับหน้าแรก ${siteConfig.brandThai}`}
            className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[#D7C5F5] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B21B6]"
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
                onClick={() => handleLinkClick('home')}
                className="font-display text-base font-semibold tracking-tight text-[#241442] sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B21B6]"
              >
                {siteConfig.brandThai}
              </button>
              <span
                onClick={handleSecretBrandTap}
                className="select-none font-serif-en text-xs font-semibold tracking-wider text-[#6D28D9] sm:text-sm"
              >
                {siteConfig.brandEn}
              </span>
            </div>
            <p className="truncate text-[11px] text-[#645382]">
              {siteConfig.slogan}
            </p>
          </div>
        </div>

        {/* Center: Primary Navigation Links */}
        <nav aria-label="เมนูหลัก" className="hidden xl:flex items-center gap-5">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B21B6] ${
                  isActive ? 'text-[#4C1D95]' : 'text-[#524170] hover:text-[#241442]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute right-0 -bottom-[13px] left-0 h-0.5 bg-[#5B21B6]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Points History Icon + Cart + Auth + Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {siteConfig.uiIcons.showPointsInHeader && (
            <button
              type="button"
              onClick={onOpenPointsHistory}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#EAD99A] bg-[#FFFBEB] px-3 text-sm text-[#3B1F6B] transition-colors hover:border-[#D9A720] hover:bg-[#FEF3C7] whitespace-nowrap shrink-0"
              title="ดูแต้มสะสม กติกา และประวัติการใช้งาน"
              aria-label={`แต้มสะสม ${points.toLocaleString('th-TH')} แต้ม กดเพื่อดูประวัติการใช้แต้ม`}
            >
              <Coins className="h-4 w-4 text-[#C28A00]" />
              <span className="font-semibold tabular-nums">
                {points.toLocaleString('th-TH')}
              </span>
              <span className="hidden sm:inline text-xs text-[#645382]">แต้ม</span>
            </button>
          )}

          {siteConfig.uiIcons.showCartInHeader && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm font-medium text-[#241442] transition-colors duration-150 hover:border-[#BFA8EC] hover:bg-[#F3EEFC] whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-4 w-4 text-[#5B21B6]" />
              <span className="hidden sm:inline">ตะกร้า</span>
              {cartCount > 0 && (
                <span className="font-semibold tabular-nums text-[#5B21B6]">
                  ({cartCount})
                </span>
              )}
            </button>
          )}

          {siteConfig.uiIcons.showAuthInHeader && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden md:inline-flex h-10 items-center gap-2 rounded-lg bg-[#4C1D95] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#3B1578] whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4" />
              <span>{userName ? `${userName}` : 'เข้าสู่ระบบ'}</span>
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDD2F4] text-[#241442] transition-colors hover:bg-[#F3EEFC] xl:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Tablet / Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E7DFF7] bg-white px-4 py-4 shadow-sm xl:hidden">
          {siteConfig.uiIcons.showPointsInHeader && (
            <div className="mb-3 flex items-center justify-between border-b border-[#EFEAF9] pb-3 text-sm">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenPointsHistory();
                }}
                className="flex items-center gap-1.5 text-[#241442]"
              >
                <Coins className="h-4 w-4 text-[#C28A00]" />
                <span className="text-[#645382]">แต้มสะสม:</span>
                <span className="font-semibold tabular-nums text-[#4C1D95]">
                  {points.toLocaleString('th-TH')} แต้ม
                </span>
                <span className="text-xs text-[#6D28D9] underline">ดูประวัติ</span>
              </button>
              <span className="text-xs text-[#645382]">{membershipLabel}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#F3EEFC] text-[#4C1D95]'
                      : 'text-[#3B2A5A] hover:bg-[#FAF8FF]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {siteConfig.uiIcons.showAuthInHeader && (
            <div className="mt-3 border-t border-[#EFEAF9] pt-3 md:hidden">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4C1D95] px-4 py-2.5 text-sm font-medium text-white"
              >
                <User className="h-4 w-4" />
                <span>{userName ? `บัญชีของ ${userName}` : 'เข้าสู่ระบบ / สมัครสมาชิก'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

