import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { SiteCustomization } from '../types/jitdermtae';
import { DynamicIcon } from './DynamicIcon';

interface HeroPhilosophyProps {
  siteConfig: SiteCustomization;
  heroImageUrl?: string;
  hideShortcutCards?: boolean;
  onStartDivination: () => void;
  onContactTeacher: () => void;
  onJumpTo: (sectionId: string) => void;
}

const SHORTCUT_CARD_ACCENTS = [
  {
    eyebrow: 'text-[#A83BB6]',
    iconBg: 'bg-[#FAF0FC] text-[#A83BB6]',
    hover: 'hover:border-[#D68CE0] hover:bg-[#FDF8FE]',
    cta: 'text-[#962FA3]',
  },
  {
    eyebrow: 'text-[#3948B3]',
    iconBg: 'bg-[#EEF1FE] text-[#3948B3]',
    hover: 'hover:border-[#99A6EB] hover:bg-[#F7F8FF]',
    cta: 'text-[#3240A3]',
  },
  {
    eyebrow: 'text-[#248999]',
    iconBg: 'bg-[#E8F8FA] text-[#248999]',
    hover: 'hover:border-[#84D1DB] hover:bg-[#F3FBFC]',
    cta: 'text-[#1E7583]',
  },
];

export const HeroPhilosophy: React.FC<HeroPhilosophyProps> = ({
  siteConfig,
  heroImageUrl,
  hideShortcutCards = false,
  onStartDivination,
  onContactTeacher,
  onJumpTo,
}) => {
  return (
    <section id="home" className="prism-hero-backdrop scroll-mt-28 border-b border-[#DCD7F2]">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
        {/* Main 2-column Editorial Split */}
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Philosophy Narrative */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-semibold text-[#A83BB6]">
                {siteConfig.heroEyebrow}
              </p>

              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-[#1F1947] sm:text-4xl lg:text-[2.75rem]">
                {siteConfig.heroTitle}
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[#3F376A]">
                {siteConfig.heroParagraph1}
              </p>

              <p className="mt-3 text-base leading-relaxed text-[#3F376A]">
                {siteConfig.heroParagraph2}
              </p>

              {/* Highlighted Philosophy Quote Box */}
              <blockquote className="mt-7 rounded-2xl border border-[#D4D1EE] bg-white/90 px-6 py-5 shadow-xs backdrop-blur-xs">
                <p className="font-display text-lg font-medium leading-relaxed text-[#2D2463] sm:text-xl">
                  “{siteConfig.heroQuote}”
                </p>
                <footer className="mt-2 text-xs font-medium text-[#248999]">
                  {siteConfig.heroQuoteAuthor}
                </footer>
              </blockquote>
            </div>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartDivination}
                className="prism-gradient-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white shadow-md transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3948B3] whitespace-nowrap shrink-0"
              >
                <span>{siteConfig.primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onContactTeacher}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#EAF8FA] px-6 text-sm font-semibold text-[#185B68] transition-colors duration-150 hover:bg-[#D7F2F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E98A6] whitespace-nowrap shrink-0"
              >
                <span>{siteConfig.secondaryCtaLabel}</span>
              </button>
            </div>
          </div>

          {/* Right: Bespoke Serenity Illustration (or User Uploaded Hero Image) */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#CFCBEE] bg-[#EDEAF9] shadow-md">
              <img
                src={heroImageUrl || BRAND_ASSETS.heroInnerPeace}
                alt={`ภาพหลัก ${siteConfig.brandThai}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1F1947]/90 via-[#2D2568]/50 to-transparent px-6 pt-16 pb-5 text-white">
                <p className="font-display text-base font-medium">
                  พื้นที่พักใจและทบทวนทิศทางชีวิตอย่างมีสติ
                </p>
                <p className="mt-1 text-xs text-[#D5F2F6]">
                  แยกฐานข้อมูลชัดเจนระหว่าง เลขศาสตร์ 0–99,00 และ ไพ่จิตเดิมแท้ 99 ใบ
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Shortcut Cards (Harmonized with Orchid / Indigo / Teal palette) */}
        {!hideShortcutCards && siteConfig.shortcutLinks.length > 0 && (
          <div
            className={`mt-10 grid gap-4 ${
              siteConfig.shortcutLinks.length === 1
                ? 'md:grid-cols-1'
                : siteConfig.shortcutLinks.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-3'
            }`}
          >
            {siteConfig.shortcutLinks.map((item, idx) => {
              const safeUrl = sanitizeLinkUrl(item.url);
              const isExternal = safeUrl !== null && !safeUrl.startsWith('#');
              const sectionTarget = safeUrl?.startsWith('#') ? safeUrl.slice(1) : null;
              const accent = SHORTCUT_CARD_ACCENTS[idx % SHORTCUT_CARD_ACCENTS.length];

              const innerContent = (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-semibold tabular-nums ${accent.eyebrow}`}>
                        {String(idx + 1).padStart(2, '0')} · ทางลัดแนะนำ
                      </span>
                      {siteConfig.uiIcons.showShortcutIcons && (
                        <span className={`flex h-8 w-8 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-110 ${accent.iconBg}`}>
                          <DynamicIcon icon={item.icon} className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                    <h2 className="mt-3 text-lg font-semibold text-[#1F1947]">
                      {item.label}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4E467A]">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className={`mt-4 inline-flex items-center gap-1.5 text-sm font-semibold transition-transform group-hover:translate-x-0.5 ${accent.cta}`}>
                    <span>{isExternal ? 'เปิดลิงก์เชื่อมโยง' : 'ไปที่ส่วนนี้'}</span>
                    {isExternal ? (
                      <ExternalLink className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </span>
                </>
              );

              if (isExternal && safeUrl) {
                return (
                  <a
                    key={item.id}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group flex flex-col justify-between rounded-2xl border border-[#DDD9F2] bg-white/95 p-6 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 ${accent.hover}`}
                  >
                    {innerContent}
                  </a>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onJumpTo(sectionTarget || 'wheel')}
                  className={`group flex flex-col justify-between rounded-2xl border border-[#DDD9F2] bg-white/95 p-6 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 ${accent.hover}`}
                >
                  {innerContent}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
