import React, { useState } from 'react';
import { Check, Coins, Lock, Minus, PhoneCall, Plus, ShoppingBag, Trash2, Upload, X } from 'lucide-react';
import { readFileAsDataUrl } from '../services/imageStore';
import { normalizeReferralCodeInput } from '../services/shareLink';
import { CartItem, MemberProfile, MembershipTier } from '../types/jitdermtae';
import { PaymentInfoCard } from './PaymentInfoCard';
import { DIGITAL_NO_REFUND_TEXT } from './LegalTermsModal';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  availablePoints: number;
  membershipTierId: MembershipTier['id'];
  member: MemberProfile | null;
  memberToken?: string | null;
  capturedRefCode: string;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: (pointsUsed: number, finalAmount: number, orderCode: string) => void;
  onOpenLegalTerms?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  availablePoints,
  membershipTierId,
  member,
  memberToken = null,
  capturedRefCode,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onOpenLegalTerms,
}) => {
  const [usePointsDiscount, setUsePointsDiscount] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const lockedRefCode = (member?.referredByCode || capturedRefCode || '').trim().toUpperCase();
  const isRefLocked = Boolean(lockedRefCode);
  const [manualRefCode, setManualRefCode] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [slipDataUrl, setSlipDataUrl] = useState('');
  const [acceptedOrderTerms, setAcceptedOrderTerms] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<{
    orderCode: string;
    hasEbook: boolean;
    hasCardDeck: boolean;
    finalTotal: number;
  } | null>(null);

  if (!isOpen) return null;

  const hasCardDeck = items.some((item) => item.product.category === 'card-deck');
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  // Uniform 10% member discount for Basic 99, VIP Monthly 999, and VIP Yearly 6,999
  const vipRate = membershipTierId !== 'free' ? 0.1 : 0;
  const vipDiscount = Math.round(subtotal * vipRate);
  const afterVip = Math.max(0, subtotal - vipDiscount);

  // Official rule: 100 points = 1 baht
  const maxRedeemablePoints = Math.min(
    Math.floor(availablePoints / 100) * 100,
    afterVip * 100,
  );
  const pointsDiscount = usePointsDiscount ? Math.floor(maxRedeemablePoints / 100) : 0;
  const finalTotal = Math.max(0, afterVip - pointsDiscount);

  const handleSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setFormError('กรุณาเลือกภาพสลิปขนาดไม่เกิน 2MB');
      e.target.value = '';
      return;
    }
    try {
      const url = await readFileAsDataUrl(file);
      setSlipDataUrl(url);
      setFormError('');
    } catch {
      setFormError('ไม่สามารถอ่านไฟล์ภาพสลิปได้');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const resolvedName = customerName.trim() || member?.name || '';
    const resolvedContact =
      customerContact.trim() || (member?.contactChannel !== '-' ? member?.contactChannel || '' : '');

    if (!resolvedName || !resolvedContact) {
      setFormError('กรุณากรอกชื่อ และช่องทางติดต่อ (LINE ID / อีเมล / เบอร์โทร)');
      return;
    }

    if (!acceptedOrderTerms) {
      setFormError('กรุณาติ๊กยอมรับเงื่อนไขการสั่งซื้อสินค้าดิจิทัลไม่คืนเงิน และนโยบาย PDPA ก่อนยืนยันค่ะ');
      return;
    }

    setSubmitting(true);
    try {
      const pointsUsed = usePointsDiscount ? maxRedeemablePoints : 0;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (memberToken) {
        headers.Authorization = `Bearer ${memberToken}`;
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: resolvedName,
          customerContact: resolvedContact,
          customerEmail: member?.email || undefined,
          referredByCode: normalizeReferralCodeInput(lockedRefCode || manualRefCode) || undefined,
          paymentNote: paymentNote.trim(),
          slipImageDataUrl: slipDataUrl || undefined,
          items: items.map((it) => ({
            productId: it.product.id,
            title: it.product.title,
            category: it.product.category,
            price: it.product.price,
            quantity: it.quantity,
          })),
          vipDiscount,
          pointsUsed,
        }),
      });
      const data = (await res.json()) as {
        orderCode?: string;
        hasEbook?: boolean;
        finalTotal?: number;
        error?: string;
      };
      if (!res.ok || !data.orderCode) {
        setFormError(data.error || 'ไม่สามารถส่งคำสั่งซื้อได้ กรุณาลองใหม่');
        return;
      }

      onCheckout(pointsUsed, data.finalTotal ?? finalTotal, data.orderCode);
      setCompletedOrder({
        orderCode: data.orderCode,
        hasEbook: Boolean(data.hasEbook),
        hasCardDeck,
        finalTotal: data.finalTotal ?? finalTotal,
      });
      setUsePointsDiscount(false);
      setCustomerName('');
      setCustomerContact('');
      setPaymentNote('');
      setSlipDataUrl('');
      setAcceptedOrderTerms(false);
    } catch {
      setFormError('ไม่สามารถเชื่อมต่อระบบสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setCompletedOrder(null);
    setFormError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ตะกร้าสินค้าจิตเดิมแท้"
      className="fixed inset-0 z-50 flex justify-end bg-[#1A0D30]/55 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAE2F8] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#5B21B6]" />
            <h2 className="font-display text-lg font-bold text-[#241442]">ตะกร้าสินค้า</h2>
          </div>
          <button
            type="button"
            aria-label="ปิดตะกร้า"
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#59487A] hover:bg-[#F3EEFC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {completedOrder ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F1FBF4] text-[#1E6B3C]">
                <Check className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#241442]">
                ส่งคำสั่งซื้อเรียบร้อยแล้ว
              </h3>
              <div className="mt-3 rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] px-5 py-3">
                <p className="text-[11px] text-[#645382]">รหัสคำสั่งซื้อของคุณ</p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-[#4C1D95]">
                  {completedOrder.orderCode}
                </p>
                <p className="mt-1 text-xs text-[#59487A] tabular-nums">
                  ยอดชำระสุทธิ ฿{completedOrder.finalTotal.toLocaleString('th-TH')}
                </p>
              </div>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#59487A]">
                {completedOrder.hasCardDeck
                  ? 'ขอบคุณที่สั่งซื้อชุดไพ่พร้อมคอร์สเรียนส่วนตัวค่ะ ทีมงานจะติดต่อกลับตามเบอร์โทรศัพท์ หรือ LINE ID ที่คุณระบุไว้ เพื่อยืนยันที่อยู่จัดส่งฟรีและนัดวันเวลาเรียนส่วนตัวทาง LINE OA @jitdermtae ค่ะ'
                  : completedOrder.hasEbook
                    ? 'กรุณาเก็บหมายเลขคำสั่งซื้อนี้ไว้ เมื่ออาจารย์ตรวจสอบยอดโอนและกดอนุมัติในระบบหลังบ้านแล้ว คุณสามารถนำรหัสนี้มากดดาวน์โหลด Ebook ได้ทันทีในหมวด Ebook 24 วิธีค่ะ'
                    : 'ระบบได้บันทึกคำสั่งซื้อของคุณแล้ว ทีมงานจะติดต่อยืนยันการจัดส่งให้โดยเร็วที่สุดค่ะ'}
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-6 h-11 rounded-xl bg-[#4C1D95] px-6 text-sm font-semibold text-white hover:bg-[#3B1578]"
              >
                รับทราบและเลือกชมต่อ
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-[#C9B7EB]" />
              <p className="mt-3 text-base font-semibold text-[#241442]">
                ยังไม่มีสินค้าในตะกร้า
              </p>
              <p className="mt-1 text-sm text-[#645382]">
                เลือกชม Ebook 24 วิธีแก้ปมในใจ หรือชุดไพ่จิตเดิมแท้ 99 ใบได้เลย
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-3 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      referrerPolicy="no-referrer"
                      className="h-16 w-12 shrink-0 rounded-lg object-cover object-top"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xs font-semibold leading-snug text-[#241442]">
                          {product.title}
                        </h3>
                        <button
                          type="button"
                          aria-label={`ลบ ${product.title}`}
                          onClick={() => onRemoveItem(product.id)}
                          className="text-[#8A7AA8] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs tabular-nums text-[#5B21B6]">
                        ฿{product.price.toLocaleString('th-TH')}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="ลดจำนวน"
                          onClick={() => onUpdateQty(product.id, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D8CBF2] bg-white text-[#241442] hover:bg-[#F3EEFC]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="เพิ่มจำนวน"
                          onClick={() => onUpdateQty(product.id, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D8CBF2] bg-white text-[#241442] hover:bg-[#F3EEFC]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* SCB Bank Transfer + PromptPay QR Code */}
              <PaymentInfoCard amount={finalTotal} compact />

              {/* Prominent Callback Notice when ordering Card Deck + Private Course */}
              {hasCardDeck && (
                <div className="rounded-xl border border-[#F3D999] bg-[#FFFBEB] p-3.5 text-xs leading-relaxed text-[#78350F]">
                  <div className="flex items-start gap-2">
                    <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                    <div>
                      <p className="font-bold text-[#78350F]">
                        แจ้งลูกค้าที่สั่งซื้อชุดไพ่พร้อมคอร์สเรียนส่วนตัว
                      </p>
                      <p className="mt-0.5">
                        กรุณากรอก <strong>เบอร์โทรศัพท์ หรือ LINE ID</strong> ด้านล่างให้ชัดเจน เพื่อให้ทีมงานติดต่อกลับยืนยันที่อยู่จัดส่งฟรีทั่วประเทศ และนัดหมายวันเวลาเรียนส่วนตัวผ่าน LINE OA <strong>@jitdermtae</strong> ค่ะ
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Order Confirmation Form */}
              <form onSubmit={handleConfirmOrder} className="space-y-3 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
                <div className="space-y-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={member ? `ชื่อผู้สั่งซื้อ (${member.name})` : 'ชื่อ-นามสกุล หรือชื่อเล่น *'}
                    className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={customerContact}
                    onChange={(e) => setCustomerContact(e.target.value)}
                    placeholder={
                      hasCardDeck
                        ? 'เบอร์โทรศัพท์ หรือ LINE ID สำหรับติดต่อกลับนัดเรียน & จัดส่ง *'
                        : member && member.contactChannel !== '-'
                          ? `ช่องทางติดต่อ (${member.contactChannel})`
                          : 'LINE ID / อีเมล / เบอร์โทรสำหรับรับสิทธิ์ *'
                    }
                    className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      placeholder="เวลาที่โอน / หมายเหตุ"
                      className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                    />
                    <label className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-[#BFA8EC] bg-white px-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{slipDataUrl ? 'แนบสลิปแล้ว ✓' : 'แนบสลิปโอน'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleSlipUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {isRefLocked ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#C8B5F2] bg-[#F3EEFC] px-3 py-2 text-[11px] text-[#3B1578]">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Lock className="h-3.5 w-3.5 text-[#6D28D9]" />
                        <span>รหัสผู้แนะนำ (ผูกจากลิงก์แชร์):</span>
                      </span>
                      <span className="font-display font-extrabold tracking-wider">
                        {lockedRefCode}
                      </span>
                    </div>
                  ) : (
                    <input
                      type="text"
                      inputMode="numeric"
                      value={manualRefCode}
                      onChange={(e) => setManualRefCode(e.target.value.trim().toUpperCase())}
                      placeholder="รหัสผู้แนะนำเป็นตัวเลข เช่น 0001 หรือ 23 (เว้นว่างได้)"
                      className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs uppercase text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                    />
                  )}
                </div>

                {maxRedeemablePoints >= 100 && (
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#DFD2F7] bg-white px-3 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={usePointsDiscount}
                        onChange={(e) => setUsePointsDiscount(e.target.checked)}
                        className="h-4 w-4 accent-[#4C1D95]"
                      />
                      <div>
                        <span className="flex items-center gap-1 font-medium text-[#241442]">
                          <Coins className="h-3.5 w-3.5 text-[#C28A00]" />
                          ใช้แต้ม {maxRedeemablePoints.toLocaleString('th-TH')} แต้ม
                        </span>
                        <span className="text-[10px] text-[#6E5C91]">100 แต้ม = 1 บาท</span>
                      </div>
                    </div>
                    <span className="font-semibold tabular-nums text-[#5B21B6]">
                      -฿{Math.floor(maxRedeemablePoints / 100).toLocaleString('th-TH')}
                    </span>
                  </label>
                )}

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-[#59487A]">
                    <span>ยอดรวมสินค้า</span>
                    <span className="tabular-nums">฿{subtotal.toLocaleString('th-TH')}</span>
                  </div>
                  {vipDiscount > 0 && (
                    <div className="flex justify-between text-[#6D28D9]">
                      <span>ส่วนลดสมาชิก ({Math.round(vipRate * 100)}%)</span>
                      <span className="tabular-nums">-฿{vipDiscount.toLocaleString('th-TH')}</span>
                    </div>
                  )}
                  {pointsDiscount > 0 && (
                    <div className="flex justify-between text-[#1E6B3C]">
                      <span>ส่วนลดจากแต้มสะสม</span>
                      <span className="tabular-nums">-฿{pointsDiscount.toLocaleString('th-TH')}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E5DDF5] pt-2 text-base font-bold text-[#241442]">
                    <span>ยอดชำระสุทธิ</span>
                    <span className="tabular-nums text-[#4C1D95]">
                      ฿{finalTotal.toLocaleString('th-TH')}
                    </span>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#DFD2F7] bg-white p-2.5 text-[11px] leading-relaxed text-[#3B2A5A]">
                  <input
                    type="checkbox"
                    checked={acceptedOrderTerms}
                    onChange={(e) => setAcceptedOrderTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#4C1D95]"
                  />
                  <span>
                    รับทราบและยอมรับ <strong>{DIGITAL_NO_REFUND_TEXT}</strong> รวมถึง{' '}
                    {onOpenLegalTerms ? (
                      <button
                        type="button"
                        onClick={onOpenLegalTerms}
                        className="font-bold text-[#4C1D95] underline hover:text-[#6D28D9]"
                      >
                        ข้อตกลงการใช้งานและ PDPA
                      </button>
                    ) : (
                      <strong>ข้อตกลงการใช้งานและ PDPA</strong>
                    )}
                  </span>
                </label>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#F5C542] text-sm font-semibold text-[#241442] transition-colors hover:bg-[#EAB62B] disabled:opacity-60"
                >
                  {submitting ? 'กำลังบันทึกคำสั่งซื้อ...' : 'ยืนยันคำสั่งซื้อและแจ้งโอน'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};


