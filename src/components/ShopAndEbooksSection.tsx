import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Download,
  PhoneCall,
  Search,
  ShieldCheck,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { CARD_SHOP_PRODUCTS, EBOOK_PRODUCTS } from '../data/catalogData';
import { MembershipTier, OrderLookupResult, ProductItem } from '../types/jitdermtae';
import { YouTubeReviewCard } from './YouTubeReviewCard';

interface ShopAndEbooksSectionProps {
  onAddToCart: (product: ProductItem) => void;
  ebookCoverUrl?: string;
  shopDeckUrl?: string;
  showEbooks?: boolean;
  showCardShop?: boolean;
  recentOrderCodes?: string[];
  membershipTierId?: MembershipTier['id'];
}

export const ShopAndEbooksSection: React.FC<ShopAndEbooksSectionProps> = ({
  onAddToCart,
  ebookCoverUrl,
  shopDeckUrl,
  showEbooks = true,
  showCardShop = true,
  recentOrderCodes = [],
  membershipTierId = 'free',
}) => {
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderLookupResult | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const handleLookup = async (codeToCheck: string) => {
    const clean = codeToCheck.trim().toUpperCase();
    if (!clean) return;
    setLookupCode(clean);
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await fetch(`/api/orders/lookup?code=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as OrderLookupResult & { error?: string };
      if (!res.ok) {
        setLookupError(data.error || 'ไม่พบรหัสคำสั่งซื้อนี้');
        return;
      }
      setLookupResult(data);
    } catch {
      setLookupError('ไม่สามารถตรวจสอบสิทธิ์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <>
      {/* Ebook 24 วิธีแก้ปมปัญหาในใจ */}
      {showEbooks && (
        <section id="ebooks" className="prism-section-backdrop scroll-mt-28 border-b border-[#CFC9EC] py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#248999]">
                ห้องสมุดพัฒนาตนเอง · โดย อาจารย์วนีย์ณัท จิตเดิมแท้
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
                Ebook 24 วิธีแก้ปมปัญหาในใจ
              </h2>
              <p className="mt-2 text-base text-[#4B4376]">
                ถ่ายทอดแนวคิดปรัชญาและจิตวิทยาการดูแลใจอย่างเป็นขั้นตอน ครบทั้งเล่ม 1–4 และชุดรวมเล่มสมบูรณ์
              </p>
            </div>

            <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {EBOOK_PRODUCTS.map((item) => {
                const isBundle = item.id === 'ebook-bundle-4';
                const resolvedCover = ebookCoverUrl || item.imageUrl;
                const includedByVip =
                  (membershipTierId === 'vip-yearly' && item.id === 'ebook-vol-1') ||
                  (membershipTierId === 'vip-lifetime' && item.id !== 'ebook-bundle-4');
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-white ${
                      isBundle ? 'border-[#2E98A6] shadow-sm' : 'border-[#DCD7F2]'
                    }`}
                  >
                    {/* Portrait Book Cover Showcase (Vertical Aspect Ratio — Uncropped & Clean) */}
                    <div className="flex items-center justify-center border-b border-[#ECEAF8] bg-gradient-to-br from-[#FAF3FE] via-[#F2F3FD] to-[#EAF8FA] px-6 py-6">
                      <div className="aspect-[3/4] w-48 overflow-hidden rounded-xl border border-[#DFD2F7] bg-white shadow-md sm:w-52">
                        <img
                          src={resolvedCover}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#6D28D9]">
                            {item.tagLabel} · จิตเดิมแท้ Ebook
                          </p>
                          {includedByVip && (
                            <span className="text-[11px] font-semibold text-[#1E6B3C]">
                              ฟรีในสิทธิ์ VIP
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-lg font-bold leading-snug text-[#241442]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-[#5B21B6]">
                          {item.subtitle}
                        </p>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#59487A]">
                          {item.description}
                        </p>

                        <ul className="mt-4 space-y-1.5 text-xs text-[#473866]">
                          {item.highlights.map((hl) => (
                            <li key={hl} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B21B6]" />
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#EFEAF9] pt-4">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-display text-xl font-bold tabular-nums text-[#241442]">
                              ฿{item.price.toLocaleString('th-TH')}
                            </span>
                            {item.originalPrice && (
                              <span className="text-xs tabular-nums text-[#8A7AA8] line-through">
                                ฿{item.originalPrice.toLocaleString('th-TH')}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#6E5C91]">ไฟล์ Ebook (PDF)</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddToCart(item)}
                          className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                            isBundle
                              ? 'prism-gradient-btn text-white shadow-xs'
                              : 'border border-[#2E98A6] bg-[#E8F8FA] text-[#185B68] hover:bg-[#D5F2F6]'
                          }`}
                        >
                          <ShoppingBag className="h-4 w-4" />
                          <span>ใส่ตะกร้า</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Customer Ebook Approval Status & Download Lookup */}
            <div className="mt-10 rounded-2xl border border-[#DFD2F7] bg-white p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#241442]">
                    ตรวจสอบสิทธิ์และดาวน์โหลด Ebook ของฉัน
                  </h3>
                  <p className="mt-1 text-xs text-[#59487A]">
                    หลังสั่งซื้อ Ebook และอาจารย์อนุมัติสิทธิ์ในระบบแล้ว กรอกรหัสคำสั่งซื้อ (เช่น JDT-ORD-123456) เพื่อดาวน์โหลดไฟล์ทันที
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleLookup(lookupCode);
                  }}
                  className="flex w-full max-w-md gap-2"
                >
                  <input
                    type="text"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder="กรอกรหัสคำสั่งซื้อ JDT-ORD-xxxxxx"
                    className="h-10 flex-1 rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 text-xs font-semibold text-white hover:bg-[#3B1578] disabled:opacity-60 whitespace-nowrap"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>{lookupLoading ? 'กำลังตรวจ...' : 'เช็คสิทธิ์'}</span>
                  </button>
                </form>
              </div>

              {recentOrderCodes.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#645382]">คำสั่งซื้อล่าสุดของคุณ:</span>
                  {recentOrderCodes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleLookup(code)}
                      className="rounded-lg border border-[#DFD2F7] bg-[#FAF8FF] px-2.5 py-1 font-semibold tabular-nums text-[#4C1D95] hover:bg-[#F3EEFC]"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}

              {lookupError && (
                <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
                  {lookupError}
                </p>
              )}

              {lookupResult && (
                <div className="mt-4 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#241442]">
                        คำสั่งซื้อ {lookupResult.orderCode} · คุณ{lookupResult.customerName}
                      </p>
                      {lookupResult.adminNote && (
                        <p className="mt-0.5 text-xs text-[#5B21B6]">
                          ข้อความจากอาจารย์: {lookupResult.adminNote}
                        </p>
                      )}
                    </div>

                    {lookupResult.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
                        <Clock className="h-3.5 w-3.5" /> รออาจารย์ตรวจสอบและอนุมัติ
                      </span>
                    )}
                    {lookupResult.status === 'approved' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#E9F9EF] px-3 py-1 text-xs font-semibold text-[#1E6B3C]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> อนุมัติแล้ว — พร้อมดาวน์โหลด
                      </span>
                    )}
                    {lookupResult.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#B91C1C]">
                        <XCircle className="h-3.5 w-3.5" /> ไม่ได้รับการอนุมัติ
                      </span>
                    )}
                  </div>

                  {lookupResult.status === 'approved' && lookupResult.downloads.length > 0 && (
                    <div className="mt-3.5 space-y-2 border-t border-[#E5DDF5] pt-3.5">
                      {lookupResult.downloads.map((dl) => (
                        <div
                          key={dl.productId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5DDF5] bg-white px-3.5 py-2.5"
                        >
                          <span className="text-xs font-semibold text-[#241442]">{dl.title}</span>
                          {/^https?:\/\//i.test(dl.downloadUrl.trim()) ? (
                            <a
                              href={dl.downloadUrl.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>ดาวน์โหลด Ebook</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-[#645382]">
                              เปิดสิทธิ์แล้ว (รออาจารย์แนบลิงก์ไฟล์ในระบบหลังบ้าน หรือทัก LINE รับไฟล์)
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ร้านค้าไพ่ */}
      {showCardShop && (
        <section id="card-shop" className="prism-section-backdrop-alt scroll-mt-28 border-b border-[#CFC9EC] py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#A83BB6]">
                สำรับไพ่คุณภาพงานพิมพ์สะสม · จัดส่งฟรีทั่วประเทศพร้อม Ebook และสิทธิ์เรียนส่วนตัว Online
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
                ร้านค้า ไพ่ยิปซี และ ไพ่จิตเดิมแท้
              </h2>
              <p className="mt-2 text-base text-[#4B4376]">
                เลือกชุดไพ่จริงพร้อม Ebook ครบชุดและคอร์สสอนส่วนตัวทาง Online แบบเสียง 3–4 ครั้ง (นัดวันเวลาที่สะดวกทางไลน์แอด @jitdermtae)
              </p>
            </div>

            <div className="mt-7">
              <YouTubeReviewCard />
            </div>

            <div className="mt-9 grid gap-8 lg:grid-cols-2">
              {CARD_SHOP_PRODUCTS.map((deck) => {
                const isFlagship = deck.id === 'deck-jitdermtae-99';
                const resolvedImage = shopDeckUrl || deck.imageUrl;
                return (
                  <article
                    key={deck.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-[#FAF8FF] sm:flex-row ${
                      isFlagship ? 'border-[#CBB8EE]' : 'border-[#E5DDF5]'
                    }`}
                  >
                    {/* Vertical Card Back Product Preview — Uncropped Portrait */}
                    <div className="flex shrink-0 items-center justify-center border-b border-[#E5DDF5] bg-[#F3EEFC] p-6 sm:w-56 sm:border-r sm:border-b-0">
                      <div className="aspect-[3/4] w-44 overflow-hidden rounded-2xl border border-[#DFD2F7] bg-[#1E1038] shadow-md sm:w-full">
                        <img
                          src={resolvedImage}
                          alt={deck.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                    </div>

                    {/* Product Details & Price */}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <p className="text-xs font-semibold text-[#6D28D9]">
                          {deck.tagLabel}
                        </p>
                        <h3 className="mt-1 text-xl font-bold text-[#241442]">
                          {deck.title}
                        </h3>
                        {deck.copyrightNotice && (
                          <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#D4B5F4] bg-[#F5ECFE] px-3 py-1.5 text-xs font-bold text-[#7A23A8]">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>{deck.copyrightNotice}</span>
                          </div>
                        )}
                        <p className="mt-2 text-sm font-medium leading-relaxed text-[#3B1F6B]">
                          {deck.subtitle}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-[#59487A]">
                          {deck.description}
                        </p>

                        <ul className="mt-4 space-y-2 text-sm text-[#3B2A5A]">
                          {deck.highlights.map((hl) => (
                            <li key={hl} className="flex items-start gap-2.5">
                              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#5B21B6]" />
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>

                        {deck.contactCallbackNotice && (
                          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F3D999] bg-[#FFFBEB] px-3.5 py-2.5 text-xs leading-relaxed text-[#78350F]">
                            <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                            <span>{deck.contactCallbackNotice}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DDF5] pt-5">
                        <div>
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-display text-2xl font-bold tabular-nums text-[#241442]">
                              ฿{deck.price.toLocaleString('th-TH')}
                            </span>
                            {deck.originalPrice && (
                              <span className="text-sm tabular-nums text-[#8A7AA8] line-through">
                                ฿{deck.originalPrice.toLocaleString('th-TH')}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#645382]">จัดส่งฟรีทั่วประเทศ</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddToCart(deck)}
                          className={`inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                            isFlagship
                              ? 'prism-gradient-btn text-white shadow-sm'
                              : 'border border-[#2E98A6] bg-[#E8F8FA] text-[#185B68] hover:bg-[#D5F2F6]'
                          }`}
                        >
                          <ShoppingBag className="h-4 w-4" />
                          <span>ใส่ตะกร้า</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
};
