import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { SiteCustomization } from '../types/jitdermtae';
import { DynamicIcon } from './DynamicIcon';

interface HeroPhilosophyProps {
  siteConfig: SiteCustomization;
  heroImageUrl?: string;
  onStartDivination: () => void;
  onContactTeacher: () => void;
  onJumpTo: (sectionId: string) => void;
}

export const HeroPhilosophy: React.FC<HeroPhilosophyProps> = ({
  siteConfig,
  heroImageUrl,
  onStartDivination,
  onContactTeacher,
  onJumpTo,
}) => {
  return (
    <section id="home" className="border-b border-[#EAE2F8] bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
        {/* Main 2-column Editorial Split */}
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Philosophy Narrative */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-medium text-[#6D28D9]">
                {siteConfig.heroEyebrow}
              </p>

              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-[#241442] sm:text-4xl lg:text-[2.75rem]">
                {siteConfig.heroTitle}
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[#473866]">
                {siteConfig.heroParagraph1}
              </p>

              <p className="mt-3 text-base leading-relaxed text-[#473866]">
                {siteConfig.heroParagraph2}
              </p>

              {/* Highlighted Philosophy Quote Box */}
              <blockquote className="mt-7 rounded-2xl border border-[#DFD2F7] bg-[#F7F3FD] px-6 py-5">
                <p className="font-display text-lg font-medium leading-relaxed text-[#3B1F6B] sm:text-xl">
                  “{siteConfig.heroQuote}”
                </p>
                <footer className="mt-2 text-xs text-[#6E5C91]">
                  {siteConfig.heroQuoteAuthor}
                </footer>
              </blockquote>
            </div>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartDivination}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F5C542] px-6 text-sm font-semibold text-[#241442] transition-colors duration-150 hover:bg-[#EAB62B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C1D95] whitespace-nowrap shrink-0"
              >
                <span>{siteConfig.primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onContactTeacher}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#4C1D95] px-6 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#3B1578] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C1D95] whitespace-nowrap shrink-0"
              >
                <span>{siteConfig.secondaryCtaLabel}</span>
              </button>
            </div>
          </div>

          {/* Right: Bespoke Serenity Illustration (or User Uploaded Hero Image) */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#E7DFF7] bg-[#F5F0FC]">
              <img
                src={heroImageUrl || BRAND_ASSETS.heroInnerPeace}
                alt={`ภาพหลัก ${siteConfig.brandThai}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#241442]/85 via-[#241442]/40 to-transparent px-6 pt-16 pb-5 text-white">
                <p className="font-display text-base font-medium">
                  พื้นที่พักใจและทบทวนทิศทางชีวิตอย่างมีสติ
                </p>
                <p className="mt-1 text-xs text-white/85">
                  แยกฐานข้อมูลชัดเจนระหว่าง เลขศาสตร์ 0–99,00 และ ไพ่จิตเดิมแท้ 99 ใบ
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Shortcut Cards (User can add, remove, edit icons & links) */}
        {siteConfig.shortcutLinks.length > 0 && (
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

              const innerContent = (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#6D28D9] tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · ทางลัดแนะนำ
                      </span>
                      {siteConfig.uiIcons.showShortcutIcons && (
                        <DynamicIcon icon={item.icon} className="h-5 w-5 text-[#5B21B6]" />
                      )}
                    </div>
                    <h2 className="mt-3 text-lg font-semibold text-[#241442]">
                      {item.label}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5D4C7E]">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#4C1D95] transition-transform group-hover:translate-x-0.5">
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
                    className="group flex flex-col justify-between rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-6 text-left transition-colors duration-150 hover:border-[#B69CE9] hover:bg-[#F4EEFC]"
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
                  className="group flex flex-col justify-between rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-6 text-left transition-colors duration-150 hover:border-[#B69CE9] hover:bg-[#F4EEFC]"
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
