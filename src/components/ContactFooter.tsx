import React, { useState } from 'react';
import { ExternalLink, Mail, MessageCircle, Send } from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { SiteCustomization } from '../types/jitdermtae';
import { DynamicIcon } from './DynamicIcon';
import { FORTUNE_DISCLAIMER_TEXT } from './LegalTermsModal';

interface ContactFooterProps {
  siteConfig: SiteCustomization;
  logoUrl?: string;
  onNavigate: (sectionId: string) => void;
  onOpenLegalTerms?: () => void;
}

export const ContactFooter: React.FC<ContactFooterProps> = ({
  siteConfig,
  logoUrl,
  onNavigate,
  onOpenLegalTerms,
}) => {
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderContact.trim() || !message.trim()) {
      setErr('กรุณากรอกชื่อ ช่องทางติดต่อกลับ และข้อความของคุณ');
      return;
    }
    setErr('');
    setSent(true);
    setSenderName('');
    setSenderContact('');
    setMessage('');
    window.setTimeout(() => setSent(false), 5000);
  };

  return (
    <footer id="contact" className="prism-section-backdrop-alt scroll-mt-28">
      {/* Contact Section */}
      <div className="border-b border-[#CFC9EC] py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left: Teacher Contact Info & Dynamic Social Link Icons */}
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-[#248999]">ติดต่ออาจารย์และทีมงาน</p>
              <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
                ติดต่อ{siteConfig.brandThai} ({siteConfig.brandEn})
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#4B4376]">
                สอบถามตารางดูดวงส่วนตัว สั่งซื้อชุดไพ่และ Ebook หรือขอคำแนะนำเพิ่มเติมเกี่ยวกับการฝึกสติและพัฒนาจิตใจ
              </p>

              <div className="mt-7 space-y-4 text-sm text-[#3B2A5A]">
                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#5B21B6]" />
                  <div>
                    <p className="font-semibold text-[#241442]">LINE Official Account</p>
                    <p className="text-[#59487A]">
                      <a
                        href={sanitizeLinkUrl(siteConfig.contactLineUrl) || 'https://lin.ee/5DMZK1r'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#06A647] underline-offset-2 hover:underline"
                      >
                        <span>{siteConfig.contactLineLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>{' '}
                      <span>({siteConfig.contactHours})</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#5B21B6]" />
                  <div>
                    <p className="font-semibold text-[#241442]">อีเมลติดต่อ</p>
                    <a
                      href={`mailto:${siteConfig.contactEmail}`}
                      className="font-medium text-[#3948B3] underline-offset-2 hover:underline"
                    >
                      {siteConfig.contactEmail}
                    </a>
                  </div>
                </div>
              </div>

              {/* Dynamic User-Configurable External Link Icons */}
              {siteConfig.socialLinks.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2.5">
                  {siteConfig.socialLinks.map((link) => {
                    const safeHref = sanitizeLinkUrl(link.url);
                    if (!safeHref) return null;
                    const isAnchor = safeHref.startsWith('#');
                    return (
                      <a
                        key={link.id}
                        href={safeHref}
                        target={isAnchor ? undefined : '_blank'}
                        rel={isAnchor ? undefined : 'noopener noreferrer'}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] px-3.5 py-2 text-xs font-semibold text-[#3B1F6B] transition-colors hover:border-[#B69CE9] hover:bg-[#F3EEFC]"
                      >
                        <DynamicIcon icon={link.icon} className="h-4 w-4 text-[#5B21B6]" />
                        <span>{link.label}</span>
                        {!isAnchor && <ExternalLink className="h-3 w-3 text-[#7C3AED]" />}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Direct Message Form */}
            <form
              onSubmit={handleContactSubmit}
              className="rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-6 sm:p-8 lg:col-span-7"
            >
              <h3 className="text-lg font-bold text-[#241442]">ฝากข้อความถึงอาจารย์</h3>
              <p className="mt-1 text-xs text-[#645382]">
                ส่งคำถามเบื้องต้นหรือแจ้งเรื่องที่ต้องการปรึกษา ทีมงานจะติดต่อกลับโดยเร็วที่สุด
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">ชื่อของคุณ *</label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="กรอกชื่อ-นามสกุล หรือชื่อเล่น"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-white px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    LINE ID / เบอร์โทร / อีเมล *
                  </label>
                  <input
                    type="text"
                    value={senderContact}
                    onChange={(e) => setSenderContact(e.target.value)}
                    placeholder="ช่องทางให้ทีมงานติดต่อกลับ"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-white px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-[#3B1F6B]">ข้อความ *</label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="พิมพ์เรื่องที่ต้องการสอบถามอาจารย์หรือทีมงาน..."
                  className="mt-1.5 w-full rounded-xl border border-[#DDD2F4] bg-white p-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                />
              </div>

              {err && (
                <p className="mt-3 text-xs font-medium text-[#B91C1C]" role="alert">
                  {err}
                </p>
              )}

              {sent && (
                <p className="mt-3 text-xs font-semibold text-[#1E6B3C]">
                  ส่งข้อความถึงอาจารย์เรียบร้อยแล้ว ขอบคุณที่ติดต่อ{siteConfig.brandThai}
                </p>
              )}

              <div className="mt-5">
                <button
                  type="submit"
                  className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white transition-transform hover:scale-[1.01]"
                >
                  <Send className="h-4 w-4" />
                  <span>ส่งข้อความ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Legal Disclaimer Strip */}
      <div className="border-b border-[#DDD5F2] bg-[#F7F4FE]/80">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-[11px] leading-relaxed text-[#59487A] sm:px-6">
          <p>{FORTUNE_DISCLAIMER_TEXT}</p>
          {onOpenLegalTerms && (
            <button
              type="button"
              onClick={onOpenLegalTerms}
              className="shrink-0 font-bold text-[#4C1D95] underline underline-offset-2 hover:text-[#6D28D9]"
            >
              ข้อตกลงการใช้งาน · PDPA · นโยบายคืนเงิน
            </button>
          )}
        </div>
      </div>

      {/* Quiet Footer Bar */}
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-7 text-xs text-[#645382] sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 overflow-hidden rounded-full border border-[#D7C5F5] bg-white">
            <img
              src={logoUrl || BRAND_ASSETS.logoEmblem}
              alt={siteConfig.brandThai}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover object-center ${
                logoUrl ? '' : 'scale-[1.92]'
              }`}
            />
          </div>
          <span className="font-medium text-[#241442]">
            {siteConfig.brandThai} ({siteConfig.brandEn})
          </span>
          <span aria-hidden="true">·</span>
          <span>{siteConfig.slogan}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {siteConfig.visibleSections.wheel && (
            <button type="button" onClick={() => onNavigate('wheel')} className="hover:text-[#4C1D95]">
              เซียมซี 0–99,00
            </button>
          )}
          {siteConfig.visibleSections.singleCard && (
            <button
              type="button"
              onClick={() => onNavigate('single-card')}
              className="hover:text-[#4C1D95]"
            >
              ไพ่ 1 ใบ
            </button>
          )}
          {siteConfig.visibleSections.threeCards && (
            <button
              type="button"
              onClick={() => onNavigate('three-cards')}
              className="hover:text-[#4C1D95]"
            >
              ไพ่ 3 ใบ
            </button>
          )}
          {siteConfig.visibleSections.ebooks && (
            <button type="button" onClick={() => onNavigate('ebooks')} className="hover:text-[#4C1D95]">
              Ebook 24 วิธี
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('coaching-courses')}
            className="hover:text-[#4C1D95]"
          >
            คอร์ส & โค้ชชิ่ง
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about-teacher')}
            className="hover:text-[#4C1D95]"
          >
            ประวัติอาจารย์
          </button>
          {onOpenLegalTerms && (
            <button
              type="button"
              onClick={onOpenLegalTerms}
              className="font-semibold text-[#4C1D95] hover:underline"
            >
              เงื่อนไข & PDPA
            </button>
          )}
          <span className="text-[#8E7EAD]">© 2026 {siteConfig.brandEn}</span>
        </div>
      </div>
    </footer>
  );
};
