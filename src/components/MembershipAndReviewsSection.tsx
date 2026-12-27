import React, { useEffect, useState } from 'react';
import { Check, Clock, Gift, Lock, Share2, Sparkles, Star, Upload, X } from 'lucide-react';
import { MEMBERSHIP_TIERS } from '../data/catalogData';
import { readFileAsDataUrl } from '../services/imageStore';
import { MemberProfile, MembershipTier, ReviewItem } from '../types/jitdermtae';
import { PaymentInfoCard } from './PaymentInfoCard';
import { normalizeReferralCodeInput } from '../services/shareLink';
import { DIGITAL_NO_REFUND_TEXT } from './LegalTermsModal';
import { VerifiedReviewsShowcase } from './VerifiedReviewsShowcase';
import { YouTubeReviewCard } from './YouTubeReviewCard';

interface MembershipAndReviewsSectionProps {
  currentTierId: MembershipTier['id'];
  member: MemberProfile | null;
  capturedRefCode: string;
  reviews: ReviewItem[];
  myPendingReviews?: ReviewItem[];
  preselectedReadingType?: string;
  showMembership?: boolean;
  showReviews?: boolean;
  onSelectMembership: (tier: MembershipTier) => void;
  onMembershipPaymentSubmitted: (
    tier: MembershipTier,
    paymentCode: string,
    updatedMember: MemberProfile,
  ) => void;
  onRefreshMembershipStatus?: () => Promise<void> | void;
  onSubmitReview: (
    review: Omit<ReviewItem, 'id' | 'dateLabel'>,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onOpenShareSamples?: () => void;
  onOpenLegalTerms?: () => void;
}

const TIER_NUMERIC_PRICES: Record<MembershipTier['id'], number> = {
  free: 0,
  basic: 99,
  'vip-monthly': 999,
  'vip-yearly': 6999,
  'vip-lifetime': 6999,
};

export const MembershipAndReviewsSection: React.FC<MembershipAndReviewsSectionProps> = ({
  currentTierId,
  member,
  capturedRefCode,
  reviews,
  myPendingReviews = [],
  preselectedReadingType,
  showMembership = true,
  showReviews = true,
  onSelectMembership,
  onMembershipPaymentSubmitted,
  onRefreshMembershipStatus,
  onSubmitReview,
  onOpenShareSamples,
  onOpenLegalTerms,
}) => {
  // Paid Membership Upgrade Modal state (Basic 99 / VIP 999 / VIP 6,999)
  const [payingTier, setPayingTier] = useState<MembershipTier | null>(null);
  const [vipName, setVipName] = useState('');
  const [vipEmail, setVipEmail] = useState('');
  const [vipContact, setVipContact] = useState('');
  const lockedRefCode = (member?.referredByCode || capturedRefCode || '').trim().toUpperCase();
  const isRefLocked = Boolean(lockedRefCode);
  const [vipRefCode, setVipRefCode] = useState(lockedRefCode);
  const [vipPayoutBankName, setVipPayoutBankName] = useState('');
  const [vipPayoutAccountName, setVipPayoutAccountName] = useState('');
  const [vipPayoutAccountNumber, setVipPayoutAccountNumber] = useState('');
  const [vipPaymentNote, setVipPaymentNote] = useState('');
  const [vipSlipDataUrl, setVipSlipDataUrl] = useState('');
  const [acceptedAge20, setAcceptedAge20] = useState(false);
  const [acceptedNoRefundAndPdpa, setAcceptedNoRefundAndPdpa] = useState(false);
  const [vipError, setVipError] = useState('');
  const [vipBusy, setVipBusy] = useState(false);
  const [vipSubmittedCode, setVipSubmittedCode] = useState<string | null>(null);

  const isPaidReferralTier =
    payingTier?.id === 'basic' ||
    payingTier?.id === 'vip-monthly' ||
    payingTier?.id === 'vip-yearly' ||
    payingTier?.id === 'vip-lifetime';

  useEffect(() => {
    if (member) {
      setVipName((prev) => prev || member.name);
      setVipEmail((prev) => prev || member.email);
      setVipContact((prev) => prev || (member.contactChannel !== '-' ? member.contactChannel : ''));
      setVipPayoutBankName((prev) => prev || member.payoutBankName || '');
      setVipPayoutAccountName((prev) => prev || member.payoutAccountName || '');
      setVipPayoutAccountNumber((prev) => prev || member.payoutAccountNumber || '');
      if (member.referredByCode) setVipRefCode(member.referredByCode.trim().toUpperCase());
      setAuthorName((prev) => prev || member.name);
    }
  }, [member]);

  useEffect(() => {
    if (lockedRefCode) {
      setVipRefCode(lockedRefCode);
    }
  }, [lockedRefCode]);

  const [authorName, setAuthorName] = useState('');
  const [roleOrContext, setRoleOrContext] = useState('');
  const [readingType, setReadingType] = useState('ไพ่จิตเดิมแท้ 1 ใบ');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (preselectedReadingType) {
      setReadingType(preselectedReadingType);
    }
  }, [preselectedReadingType]);

  const handleTierButtonClick = (tier: MembershipTier) => {
    if (tier.id === 'free') {
      onSelectMembership(tier);
      return;
    }
    setPayingTier(tier);
    setVipError('');
    setVipSubmittedCode(null);
    setVipSlipDataUrl('');
    setAcceptedAge20(false);
    setAcceptedNoRefundAndPdpa(false);
  };

  const handleSlipFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setVipError('กรุณาเลือกไฟล์ภาพสลิปขนาดไม่เกิน 2MB');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setVipSlipDataUrl(dataUrl);
      setVipError('');
    } catch {
      setVipError('ไม่สามารถอ่านไฟล์ภาพสลิปได้');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitVipPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingTier) return;
    setVipError('');

    const phoneDigits = vipContact.replace(/\D/g, '');
    if (!vipName.trim() || phoneDigits.length < 9) {
      setVipError('กรุณากรอกชื่อ-นามสกุลจริง และเบอร์โทรศัพท์ให้ครบถ้วน (อย่างน้อย 9 หลัก) ค่ะ');
      return;
    }

    const trimmedEmail = vipEmail.trim();
    if (trimmedEmail && !trimmedEmail.includes('@')) {
      setVipError('รูปแบบอีเมลไม่ถูกต้อง (หากไม่มีอีเมลสามารถเว้นว่างไว้ได้เลยค่ะ)');
      return;
    }

    if (
      isPaidReferralTier &&
      (!vipPayoutBankName.trim() ||
        !vipPayoutAccountName.trim() ||
        !vipPayoutAccountNumber.trim())
    ) {
      setVipError(
        'กรุณากรอกข้อมูลบัญชีรับโอนค่าแนะนำ 10% (ชื่อธนาคาร ชื่อบัญชี และเลขที่บัญชี) ให้ครบถ้วนสำหรับข้อมูลหลังบ้านค่ะ',
      );
      return;
    }

    if (!acceptedAge20) {
      setVipError('กรุณาติ๊กยืนยันว่าคุณมีอายุ 20 ปีบริบูรณ์ขึ้นไปเพื่อสมัครสมาชิกรายเดือน/รายปีและเข้าร่วมรับค่าแนะนำ 10% ค่ะ');
      return;
    }

    if (!acceptedNoRefundAndPdpa) {
      setVipError('กรุณาติ๊กยอมรับนโยบายไม่คืนเงินสินค้าดิจิทัล ข้อจำกัดความรับผิดชอบ และ PDPA ก่อนยืนยันค่ะ');
      return;
    }

    setVipBusy(true);
    try {
      const res = await fetch('/api/membership-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: payingTier.id,
          memberName: vipName.trim(),
          memberEmail: trimmedEmail ? trimmedEmail.toLowerCase() : '',
          memberContact: phoneDigits,
          referredByCode: normalizeReferralCodeInput(lockedRefCode || vipRefCode),
          payoutBankName: isPaidReferralTier ? vipPayoutBankName.trim() : '',
          payoutAccountName: isPaidReferralTier ? vipPayoutAccountName.trim() : '',
          payoutAccountNumber: isPaidReferralTier ? vipPayoutAccountNumber.trim() : '',
          paymentNote: vipPaymentNote.trim(),
          slipImageDataUrl: vipSlipDataUrl || undefined,
        }),
      });
      const data = (await res.json()) as {
        paymentCode?: string;
        member?: MemberProfile;
        error?: string;
      };
      if (!res.ok || !data.paymentCode || !data.member) {
        setVipError(data.error || 'ไม่สามารถส่งคำขอสมัครสมาชิกได้');
        return;
      }

      setVipSubmittedCode(data.paymentCode);
      onMembershipPaymentSubmitted(payingTier, data.paymentCode, data.member);
    } catch {
      setVipError('ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setVipBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || comment.trim().length < 10) {
      setErrorMsg('กรุณากรอกชื่อและเล่าประสบการณ์อย่างน้อย 10 ตัวอักษร');
      return;
    }

    setErrorMsg('');
    setReviewSubmitting(true);
    try {
      const result = await onSubmitReview({
        authorName: authorName.trim(),
        roleOrContext: roleOrContext.trim() || 'สมาชิกชุมชนจิตเดิมแท้',
        rating,
        comment: comment.trim(),
        readingType,
      });
      if (!result.ok) {
        setErrorMsg(result.error || 'ไม่สามารถส่งรีวิวได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      if (!member?.name) setAuthorName('');
      setRoleOrContext('');
      setComment('');
      setRating(5);
      setSubmittedNotice(true);
      window.setTimeout(() => setSubmittedNotice(false), 7000);
    } catch {
      setErrorMsg('ไม่สามารถส่งรีวิวได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <>
      {/* เลือกสมาชิกที่เหมาะกับคุณ */}
      {showMembership && (
      <section id="membership" className="theme-vip scroll-mt-28 border-b-2 border-[#CFAEEB] py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#A83BB6]">
              ร่วมเดินทางพัฒนาใจอย่างต่อเนื่อง · ยกเลิกหรือปรับระดับได้ทุกเมื่อ
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
              เลือกสมาชิกที่เหมาะกับคุณ
            </h2>
            <p className="mt-2 text-base text-[#4B4376]">
              เริ่มใช้งานได้ฟรี 7 วัน หรือเลือก <strong>สมาชิกพื้นฐาน โปรเปิดตัวแอป ลงทะเบียนรับสิทธิ์จ่ายเพียง 99 บ./เดือน นาน 3 เดือน จากนั้นปรับเป็นราคาปกติ 299 บ./เดือน เท่านั้น</strong>, <strong>VIP รายเดือน ราคาพิเศษ 999 บ./เดือน (จากราคาปกติ 3,500 บ.)</strong> และ <strong>VIP รายปี จากราคาปกติ 11,988 ราคาพิเศษเพียง 6,999 บาท ต่อปี เท่านั้น</strong> — ทุกแผนที่ชำระเงินรับส่วนลด 10% แต้มภารกิจ x2 และรหัสแนะนำเพื่อนรับค่าแนะนำ 10% เท่ากันทุกแผน
            </p>
          </div>

          {member?.vipRenewalStatus === 'paused' && (
            <div className="mt-6 rounded-2xl border border-[#F3D999] bg-[#FFFBEB] p-4 sm:p-5 text-xs leading-relaxed text-[#78350F]">
              <p className="text-sm font-bold text-[#92400E]">
                บัญชีของคุณ ({member.name}) กำลังอยู่ในสถานะ “พักสิทธิ์สมาชิกชั่วคราว”
              </p>
              <p className="mt-1">
                รหัสแนะนำเดิม <strong className="text-[#4C1D95]">{member.referralCode || '-'}</strong> และยอดค่าแนะนำเดิม{' '}
                <strong className="tabular-nums text-[#92400E]">
                  ฿{member.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                </strong>{' '}
                ยังเก็บไว้ครบในบัญชีเดิมนี้ค่ะ · กดปุ่มต่ออายุ <strong>สมาชิกพื้นฐาน (99 บ./เดือน 3 เดือนแรก · ปกติ 299 บ.) / VIP รายเดือน (ราคาพิเศษ 999 บ. ปกติ 3,500 บ.) / VIP รายปี (ราคาพิเศษ 6,999 บ./ปี จากปกติ 11,988 บ.)</strong> ด้านล่าง ข้อมูลเดิมจะถูกดึงให้อัตโนมัติ และเมื่ออาจารย์อนุมัติ สิทธิ์ + ค่าแนะนำ 10% + ยอดเดิมจะกลับมาเปิดใช้ต่อทันทีค่ะ
              </p>
            </div>
          )}

          <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {MEMBERSHIP_TIERS.map((tier) => {
              const isCurrent = currentTierId === tier.id;
              return (
                <article
                  key={tier.id}
                  className={`flex flex-col justify-between rounded-2xl border p-6 ${
                    tier.highlighted
                      ? 'prism-dark-surface border-[#8FD4DD]/40 text-white shadow-md'
                      : 'border-[#DCD7F2] bg-[#F8F6FE] text-[#1F1947]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={
                          tier.highlighted
                            ? 'font-semibold text-[#F8DC88]'
                            : 'font-semibold text-[#6D28D9]'
                        }
                      >
                        {tier.highlighted ? 'คุ้มค่าที่สุด' : 'ระดับสมาชิก'}
                      </span>
                      {isCurrent && (
                        <span
                          className={
                            tier.highlighted ? 'text-white/90 font-medium' : 'text-[#4C1D95] font-medium'
                          }
                        >
                          แผนปัจจุบัน
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-xl font-bold">{tier.name}</h3>
                    <div className="mt-3">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span
                          className={`font-display text-3xl font-bold tabular-nums ${
                            tier.highlighted ? 'text-[#F8DC88]' : 'text-[#241442]'
                          }`}
                        >
                          {tier.priceLabel}
                        </span>
                        {tier.originalPriceLabel && (
                          <span
                            className={`text-base font-semibold line-through tabular-nums ${
                              tier.highlighted ? 'text-white/60' : 'text-[#8B7BA8]'
                            }`}
                          >
                            {tier.originalPriceLabel}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 text-xs ${
                          tier.highlighted ? 'text-white/80' : 'text-[#645382]'
                        }`}
                      >
                        {tier.billingCycle}
                      </p>
                      {tier.promoHighlight && (
                        <p
                          className={`mt-2 rounded-xl border px-3 py-2 text-xs font-bold leading-snug ${
                            tier.highlighted
                              ? 'border-[#F8DC88]/60 bg-[#F8DC88]/15 text-[#FEF08A]'
                              : 'border-[#F3D58D] bg-[#FFFBEB] text-[#92400E]'
                          }`}
                        >
                          {tier.promoHighlight}
                        </p>
                      )}
                    </div>

                    <p
                      className={`mt-3 text-sm leading-relaxed ${
                        tier.highlighted ? 'text-white/85' : 'text-[#59487A]'
                      }`}
                    >
                      {tier.description}
                    </p>

                    <ul className="mt-5 space-y-2.5 border-t border-current/10 pt-5 text-sm">
                      {tier.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              tier.highlighted ? 'text-[#F8DC88]' : 'text-[#5B21B6]'
                            }`}
                          />
                          <span className={tier.highlighted ? 'text-white/90' : 'text-[#3B2A5A]'}>
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTierButtonClick(tier)}
                    disabled={isCurrent}
                    className={`mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl text-sm font-semibold transition-all disabled:cursor-default ${
                      isCurrent
                        ? tier.highlighted
                          ? 'bg-white/20 text-white'
                          : 'border border-[#CFC9EC] bg-white text-[#5E558B]'
                        : tier.highlighted
                          ? 'bg-[#E8F8FA] text-[#175561] hover:bg-white'
                          : 'prism-gradient-btn text-white'
                    }`}
                  >
                    {isCurrent
                      ? 'กำลังใช้งานแพ็กเกจนี้'
                      : member?.vipRenewalStatus === 'paused' && tier.id !== 'free'
                        ? `ต่ออายุ${tier.name} (ใช้รหัสเดิมต่อ)`
                        : `สมัคร${tier.name}`}
                  </button>
                </article>
              );
            })}
          </div>

          {/* Invite +100 Points & 10% Referral Affiliate Program Info Strip */}
          <div
            id="referral-program"
            className="scroll-mt-28 mt-8 rounded-2xl border border-[#BFE2E8] bg-gradient-to-r from-[#FAF5FE] via-[#F5F7FF] to-[#ECF9FB] p-5 sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="prism-dark-surface flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#FCE8A6]">
                  <Gift className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-[#1F1947]">
                    ชวนเพื่อนรับ +100 แต้มทันที (ทุกแผน) · และรับค่าแนะนำ 10% + ส่วนลด 10% + แต้ม x2 (พื้นฐาน 99 / VIP 999 / VIP 6,999)
                  </h3>
                  <p className="text-xs leading-relaxed text-[#4B4376]">
                    • <strong>สมาชิกทุกระดับ (รวมสมาชิกฟรี):</strong> แชร์ลิงก์หรือรหัสแนะนำส่วนตัวให้เพื่อน เมื่อเพื่อนติดตั้งแอปและลงทะเบียน (แม้สมัครสมาชิกฟรี) ระบบจะเพิ่ม <strong>+100 แต้มอัตโนมัติภายใน 3–5 นาที</strong>
                  </p>
                  <p className="text-xs leading-relaxed text-[#4B4376]">
                    • <strong>สมาชิกพื้นฐาน (โปรเปิดตัว 99 บ./เดือน นาน 3 เดือน · ปกติ 299 บ./เดือน) · VIP รายเดือน (ราคาพิเศษ 999 บ./เดือน จากปกติ 3,500 บ.) · VIP รายปี (จากราคาปกติ 11,988 ราคาพิเศษเพียง 6,999 บ./ปี เท่านั้น):</strong> รับส่วนลดสินค้า/Ebook/ดูดวงส่วนตัว <strong>10%</strong> + แต้มภารกิจรายวัน <strong>x2 เท่า</strong> + ค่าแนะนำ <strong>10%</strong> เท่ากันทุกแผน · <strong>ตัดยอดทุกวันสิ้นเดือน และโอนจ่ายทุกวันที่ 10 ของเดือนถัดไป</strong> เมื่อยอดสะสมครบ <strong>500 บาท</strong> (จ่ายในนามบุคคลธรรมดา วนีย์ณัท เจริญพันธ์ โอนจ่ายเต็มจำนวน 100% ไม่มีหักภาษี ณ ที่จ่าย · ผู้รับเงินยื่นภาษีประจำปี ภ.ง.ด.90 เองตามกฎหมาย · ยอดไม่ครบ 500 บ. ทบรอบถัดไปอัตโนมัติ)
                  </p>
                  <p className="text-xs leading-relaxed text-[#4B4376]">
                    • <strong>เงื่อนไขอายุ &amp; การพักสิทธิ์:</strong> ผู้สมัครสมาชิกชำระเงินและเข้าร่วมรับค่าแนะนำ 10% ต้องมีอายุ <strong>20 ปีบริบูรณ์ขึ้นไป</strong> · กรณีหยุดต่ออายุในรอบถัดไป ระบบจะพักสิทธิ์รับค่าแนะนำ 10% ชั่วคราวแต่ <strong>เก็บยอดสะสมและรหัสแนะนำเดิมไว้ครบตลอด</strong> เมื่อต่ออายุด้วยบัญชีเดิมจะใช้งานต่อได้ทันทีค่ะ
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Paid VIP Payment Modal with SCB QR & Slip Upload */}
        {payingTier && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`ชำระเงินสมัคร${payingTier.name}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0D30]/60 p-4 backdrop-blur-xs"
          >
            <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DFD2F7] bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-[#EFEAF9] pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#6D28D9]">
                    {payingTier.id === 'basic' ? 'สมัครสมาชิกพื้นฐาน จิตเดิมแท้' : 'สมัครสมาชิก VIP จิตเดิมแท้'}
                  </p>
                  <h3 className="mt-0.5 text-lg font-bold text-[#241442]">
                    {payingTier.name} — {payingTier.priceLabel}
                    {payingTier.originalPriceLabel && (
                      <span className="ml-2 text-sm font-semibold text-[#8B7BA8] line-through">
                        {payingTier.originalPriceLabel}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-[#645382]">{payingTier.billingCycle}</p>
                  {payingTier.promoHighlight && (
                    <p className="mt-1.5 text-xs font-bold text-[#92400E]">
                      {payingTier.promoHighlight}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="ปิดหน้าต่าง"
                  onClick={() => setPayingTier(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#59487A] hover:bg-[#F3EEFC]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {vipSubmittedCode ? (
                <div className="py-5 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1FBF4] text-[#1E6B3C]">
                    <Check className="h-6 w-6" />
                  </div>
                  <h4 className="mt-3.5 text-lg font-bold text-[#241442]">
                    ส่งหลักฐานการสมัครสมาชิกเรียบร้อยแล้วค่ะ
                  </h4>
                  <p className="mt-1 text-sm text-[#59487A]">
                    รหัสอ้างอิง:{' '}
                    <span className="font-bold tabular-nums text-[#4C1D95]">
                      {vipSubmittedCode}
                    </span>
                  </p>

                  <div className="mt-4 space-y-2 rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] p-4 text-left text-xs leading-relaxed text-[#3B2A5A]">
                    <p className="font-bold text-[#241442]">
                      ขั้นตอนรับสิทธิ์ทันทีหลังอาจารย์อนุมัติ:
                    </p>
                    <p>
                      1. ระบบแจ้งเตือนรายการโอนและภาพสลิปไปที่ <strong>หลังบ้านของอาจารย์เรียบร้อยแล้ว</strong>
                    </p>
                    <p>
                      2. เมื่ออาจารย์กดยืนยันในระบบหลังบ้าน สิทธิ์{' '}
                      <strong>
                        {payingTier.id === 'basic'
                          ? 'สมาชิกพื้นฐาน โปรเปิดตัว ฿99/เดือน นาน 3 เดือน จากนั้นปรับเป็นราคาปกติ ฿299/เดือน เท่านั้น (ส่วนลด 10% + รหัสแนะนำ 10% + แต้ม x2 + พลังมงคลวันนี้ & ปฏิทิน 100 ปี + เซียมซีไม่จำกัด + คู่มือ 2027 ครบ 11 บท + โบนัส 1,000 แต้ม)'
                          : `${payingTier.name} (ส่วนลด 10% + รหัสแนะนำ 10% + แต้ม x2 + สิทธิ์ VIP ครบทุกฟีเจอร์)`}
                      </strong>{' '}
                      จะเปิดใช้งานให้อัตโนมัติทันทีค่ะ
                    </p>
                    <p>
                      3. <strong>กรุณากดรีเฟรชหน้าเว็บใหม่</strong> หรือเข้าสู่ระบบอีกครั้งด้วยเบอร์โทร/LINE ที่ลงทะเบียน เพื่อเปิดอ่านคู่มือ 2027 ครบ 11 บทและใช้งานสิทธิ์ได้ทันที
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {onRefreshMembershipStatus && (
                      <button
                        type="button"
                        onClick={() => void onRefreshMembershipStatus()}
                        className="h-10 rounded-xl bg-[#4C1D95] px-4 text-xs font-bold text-white hover:bg-[#3B1578]"
                      >
                        รีเฟรชตรวจสอบสิทธิ์ทันที
                      </button>
                    )}
                    <a
                      href={`https://line.me/R/share?text=${encodeURIComponent(
                        `แจ้งอาจารย์วนีย์ณัทค่ะ สมัคร${payingTier.name} รหัสอ้างอิง ${vipSubmittedCode} (${vipContact.trim() || vipEmail.trim().toLowerCase()}) รบกวนช่วยตรวจสอบเปิดสิทธิ์ให้ด้วยนะคะ`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-[#06C755] px-4 text-xs font-bold text-white hover:bg-[#05B14B]"
                    >
                      หากยังไม่ได้รับสิทธิ์ · แจ้งอาจารย์ทาง LINE
                    </a>
                    <button
                      type="button"
                      onClick={() => setPayingTier(null)}
                      className="h-10 rounded-xl border border-[#DDD2F4] bg-white px-4 text-xs font-semibold text-[#59487A] hover:bg-[#F7F4FE]"
                    >
                      ปิดหน้าต่าง
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitVipPayment} className="mt-4 space-y-4">
                  <PaymentInfoCard amount={TIER_NUMERIC_PRICES[payingTier.id]} compact />

                  {/* Full Member Details for Back-Office (Phone Required; Email Optional) */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#3B1F6B]">
                        ชื่อ-นามสกุลจริง *
                      </label>
                      <input
                        type="text"
                        value={vipName}
                        onChange={(e) => setVipName(e.target.value)}
                        placeholder="ชื่อ-นามสกุลสำหรับบันทึกข้อมูลสมาชิก"
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3B1F6B]">
                        เบอร์โทรศัพท์ (ใช้ยืนยันตัวตนและเข้าระบบ) *
                      </label>
                      <input
                        type="tel"
                        inputMode="tel"
                        value={vipContact}
                        onChange={(e) => setVipContact(e.target.value)}
                        placeholder="เช่น 081-234-5678"
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#3B1F6B]">
                        อีเมล (ไม่บังคับ · สำหรับรับเอกสารหรือข้อมูลสำคัญ)
                      </label>
                      <input
                        type="email"
                        value={vipEmail}
                        onChange={(e) => setVipEmail(e.target.value)}
                        placeholder="name@example.com (ไม่มีเว้นว่างได้ค่ะ)"
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                    </div>
                    <div>
                      <label className="flex items-center justify-between gap-1 text-xs font-medium text-[#3B1F6B]">
                        <span className="inline-flex items-center gap-1">
                          {isRefLocked && <Lock className="h-3.5 w-3.5 text-[#6D28D9]" />}
                          <span>
                            {isRefLocked
                              ? 'รหัสผู้แนะนำ (ผูกติดจากลิงก์แชร์)'
                              : 'รหัสผู้แนะนำจากเพื่อน (ตัวเลข · เว้นว่างได้)'}
                          </span>
                        </span>
                        {isRefLocked && (
                          <span className="text-[10px] font-bold text-[#6D28D9]">ล็อกอัตโนมัติ</span>
                        )}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={isRefLocked ? lockedRefCode : vipRefCode}
                        readOnly={isRefLocked}
                        aria-readonly={isRefLocked || undefined}
                        onChange={(e) => {
                          if (isRefLocked) return;
                          setVipRefCode(e.target.value.trim().toUpperCase());
                        }}
                        placeholder={isRefLocked ? lockedRefCode : 'เช่น 0001 หรือ 23, 599 (กรอกเพิ่มได้)'}
                        className={`mt-1 h-10 w-full rounded-xl border px-3 text-xs uppercase ${
                          isRefLocked
                            ? 'cursor-not-allowed border-[#C8B5F2] bg-[#F3EEFC] font-display font-bold tracking-wider text-[#3B1578]'
                            : 'border-[#DDD2F4] bg-[#FAF8FF] text-[#241442]'
                        }`}
                      />
                      {isRefLocked ? (
                        <p className="mt-1 text-[10px] text-[#5B4B80]">
                          ผูกติดอัตโนมัติจากลิงก์แนะนำ/บัญชีของคุณ ไม่สามารถลบหรือแก้ไขได้ค่ะ
                        </p>
                      ) : (
                        <p className="mt-1 text-[10px] text-[#5B4B80]">
                          พิมพ์เฉพาะตัวเลขได้ เช่น พิมพ์ 23 ระบบจะจับคู่เป็น 0023 ให้อัตโนมัติค่ะ
                        </p>
                      )}
                    </div>
                  </div>

                  {isPaidReferralTier && (
                    <div className="rounded-xl border border-[#CFC5EF] bg-[#F7F4FE] p-3.5 space-y-3">
                      <div>
                        <p className="text-xs font-bold text-[#3B1F6B]">
                          บัญชีรับโอนค่าแนะนำ 10% ของคุณ (บันทึกข้อมูลหลังบ้านสำหรับทุกแผน 99 / 999 / 6,999) *
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#5B4B80]">
                          จ่ายในนามบุคคลธรรมดา (วนีย์ณัท เจริญพันธ์) โอนเต็มจำนวน 100% ทุกวันที่ 10 ของเดือนถัดไป เมื่อยอดสะสมครบ 500 บาท
                        </p>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-[#3B1F6B]">
                            ชื่อธนาคาร *
                          </label>
                          <input
                            type="text"
                            required
                            value={vipPayoutBankName}
                            onChange={(e) => setVipPayoutBankName(e.target.value)}
                            placeholder="เช่น กสิกรไทย / ไทยพาณิชย์ / กรุงไทย"
                            className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#3B1F6B]">
                            เลขที่บัญชี *
                          </label>
                          <input
                            type="text"
                            required
                            value={vipPayoutAccountNumber}
                            onChange={(e) => setVipPayoutAccountNumber(e.target.value)}
                            placeholder="เช่น 123-4-56789-0"
                            className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs tabular-nums text-[#241442]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#3B1F6B]">
                          ชื่อบัญชีผู้รับโอน (ตรงกับสมุดบัญชี) *
                        </label>
                        <input
                          type="text"
                          required
                          value={vipPayoutAccountName}
                          onChange={(e) => setVipPayoutAccountName(e.target.value)}
                          placeholder="ชื่อ-นามสกุล เจ้าของบัญชีธนาคาร"
                          className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#3B1F6B]">
                        วัน-เวลาที่โอน / หมายเหตุ
                      </label>
                      <input
                        type="text"
                        value={vipPaymentNote}
                        onChange={(e) => setVipPaymentNote(e.target.value)}
                        placeholder="เช่น โอนแล้ว 14:20 น."
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3B1F6B]">
                        แนบสลิปโอนเงิน (แนะนำ เพื่ออนุมัติเปิดสิทธิ์รวดเร็ว)
                      </label>
                      <label className="mt-1 flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#BFA8EC] bg-[#FAF8FF] px-3 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{vipSlipDataUrl ? 'แนบสลิปแล้ว ✓' : 'เลือกภาพสลิป'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleSlipFile}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Legal Consent Checkboxes: 20+ Age & Digital No-Refund + PDPA */}
                  <div className="space-y-2 rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] p-3.5 text-[11px] leading-relaxed text-[#3B2A5A]">
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={acceptedAge20}
                        onChange={(e) => setAcceptedAge20(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#4C1D95]"
                      />
                      <span>
                        ข้าพเจ้ายืนยันว่ามีอายุ <strong>20 ปีบริบูรณ์ขึ้นไป</strong> ในการสมัครสมาชิกแบบชำระเงินและเข้าร่วมโปรแกรมแนะนำเพื่อนรับค่าแนะนำ 10% (จ่ายในนามบุคคลธรรมดา วนีย์ณัท เจริญพันธ์ โอนเต็มจำนวน 100% โดยผู้รับเงินรับผิดชอบการยื่นภาษีประจำปี ภ.ง.ด.90 เองตามกฎหมาย)
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={acceptedNoRefundAndPdpa}
                        onChange={(e) => setAcceptedNoRefundAndPdpa(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#4C1D95]"
                      />
                      <span>
                        ข้าพเจ้ายอมรับ <strong>{DIGITAL_NO_REFUND_TEXT}</strong> รวมถึงข้อจำกัดความรับผิดชอบและ{' '}
                        {onOpenLegalTerms ? (
                          <button
                            type="button"
                            onClick={onOpenLegalTerms}
                            className="font-bold text-[#4C1D95] underline hover:text-[#6D28D9]"
                          >
                            นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)
                          </button>
                        ) : (
                          <strong>นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)</strong>
                        )}
                      </span>
                    </label>
                  </div>

                  {vipError && (
                    <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                      {vipError}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPayingTier(null)}
                      className="h-11 rounded-xl border border-[#DDD2F4] px-4 text-xs font-semibold text-[#59487A]"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={vipBusy}
                      className="h-11 rounded-xl bg-[#F5C542] px-5 text-sm font-semibold text-[#241442] hover:bg-[#EAB62B] disabled:opacity-60"
                    >
                      {vipBusy
                        ? 'กำลังส่งข้อมูล...'
                        : payingTier.id === 'basic'
                          ? 'แจ้งชำระเงินสมัครสมาชิกพื้นฐาน (฿99)'
                          : `แจ้งชำระเงินสมัคร${payingTier.name}`}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </section>
      )}

      {/* รีวิวจากชุมชนจิตเดิมแท้ */}
      {showReviews && (
      <section id="reviews" className="theme-vip scroll-mt-28 border-b-2 border-[#D4B8EE] py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#248999]">
                เสียงสะท้อนจากผู้ใช้งานจริง · เขียนรีวิวเพื่อรับภารกิจ +30 แต้ม
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
                รีวิวจากชุมชนจิตเดิมแท้
              </h2>
              <p className="mt-2 text-base text-[#4B4376]">
                แบ่งปันประสบการณ์หลังการเปิดไพ่ เขย่าเซียมซีเลขศาสตร์ หรืออ่าน Ebook เพื่อเป็นแรงบันดาลใจให้เพื่อนร่วมทาง
              </p>
            </div>

            {onOpenShareSamples && (
              <button
                type="button"
                onClick={onOpenShareSamples}
                className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white shadow-sm transition-transform hover:scale-[1.01] whitespace-nowrap shrink-0 sm:text-sm"
              >
                <Sparkles className="h-4 w-4 text-[#FCE8A6]" />
                <span>ดูตัวอย่างการ์ดแชร์คำทำนาย (3 แบบ)</span>
                <Share2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="mt-7">
            <YouTubeReviewCard
              eyebrow="วิดีโอแนะนำ & รีวิวไพ่จิตเดิมแท้จากอาจารย์วนีย์ณัท"
              title="ชมวิดีโอรีวิวไพ่จิตเดิมแท้ 99 ใบ (ความยาว 5 นาที)"
              description="รับชมหน้าไพ่จริง โทนสีเอกลักษณ์ และความตั้งใจในการออกแบบสำรับไพ่จิตเดิมแท้ พร้อมอ่านเสียงสะท้อนจากผู้ใช้งานจริงด้านล่างค่ะ"
            />
          </div>

          {/* Curated Anonymized 5-Star Private Consultation Reviews Showcase */}
          <VerifiedReviewsShowcase />

          <div className="mt-9 grid items-start gap-8 lg:grid-cols-12">
            {/* Left: Interactive Review Submission Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="rounded-2xl border border-[#E5DDF5] bg-white p-6 sm:p-7 lg:col-span-5"
            >
              <h3 className="text-lg font-bold text-[#241442]">เล่าประสบการณ์ของคุณ</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#645382]">
                แบ่งปันความรู้สึกจริงหลังใช้งานเพื่อเป็นกำลังใจให้เพื่อนร่วมทาง · รับ{' '}
                <strong className="text-[#248999]">+30 แต้ม (พื้นฐาน 99 / VIP +60 แต้ม)</strong>
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    ชื่อที่ต้องการแสดง *
                  </label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="เช่น คุณกานดา ส."
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3B1F6B]">
                      อาชีพ / จังหวัด (ไม่บังคับ)
                    </label>
                    <input
                      type="text"
                      value={roleOrContext}
                      onChange={(e) => setRoleOrContext(e.target.value)}
                      placeholder="เช่น พนักงานบริษัท · นนทบุรี"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3B1F6B]">
                      บริการที่ใช้งาน
                    </label>
                    <select
                      value={readingType}
                      onChange={(e) => setReadingType(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    >
                      <option>เซียมซีเลขศาสตร์ 0–99,00</option>
                      <option>ไพ่จิตเดิมแท้ 1 ใบ</option>
                      <option>ไพ่จิตเดิมแท้ 3 ใบ</option>
                      <option>Ebook 24 วิธีแก้ปมในใจ</option>
                      <option>ดูดวงส่วนตัวกับอาจารย์</option>
                    </select>
                  </div>
                </div>

                {/* Star Rating Picker */}
                <div>
                  <span className="block text-xs font-medium text-[#3B1F6B]">
                    ความพึงพอใจ ({rating} จาก 5 ดาว)
                  </span>
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        aria-label={`ให้ ${starVal} ดาว`}
                        onClick={() => setRating(starVal)}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#EAE2F8] bg-[#FAF8FF] transition-colors hover:border-[#EAB308]"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            starVal <= rating
                              ? 'fill-[#F5C542] text-[#D99B00]'
                              : 'text-[#C6B8E2]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    ประสบการณ์และความประทับใจ *
                  </label>
                  <textarea
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="เล่ามุมมองหรือความสบายใจที่คุณได้รับจากการใช้งานจิตเดิมแท้..."
                    className="mt-1.5 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                    {errorMsg}
                  </p>
                )}

                {submittedNotice && (
                  <p className="rounded-xl border border-[#CBE7D5] bg-[#E9F9EF] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#1E6B3C]">
                    ขอบคุณสำหรับรีวิวค่ะ! ระบบได้รับรีวิวของคุณเรียบร้อยแล้ว และจะอัปเดตเข้าระบบพร้อมเพิ่มแต้มสะสมให้ค่ะ
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="prism-gradient-btn inline-flex h-11 w-full items-center justify-center rounded-xl px-5 text-sm font-semibold text-white transition-transform hover:scale-[1.01] disabled:opacity-60"
                >
                  {reviewSubmitting ? 'กำลังส่งรีวิว...' : 'ส่งรีวิว'}
                </button>
              </div>
            </form>

            {/* Right: Reviews List */}
            <div className="space-y-4 lg:col-span-7">
              {myPendingReviews.length > 0 && (
                <div className="space-y-3">
                  {myPendingReviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="rounded-2xl border border-[#F3D999] bg-[#FFFDF5] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-display text-sm font-bold text-[#241442]">
                              {rev.authorName}
                            </h4>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EEFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B21B6]">
                              <Clock className="h-3 w-3" />
                              ส่งรีวิวแล้ว · กำลังอัปเดตเข้าระบบ
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#645382]">
                            {rev.roleOrContext} · {rev.readingType} · {rev.dateLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((idx) => (
                            <Star
                              key={idx}
                              className={`h-3.5 w-3.5 ${
                                idx <= rev.rating
                                  ? 'fill-[#F5C542] text-[#D99B00]'
                                  : 'text-[#DED5F2]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#473866]">
                        “{rev.comment}”
                      </p>
                    </article>
                  ))}
                </div>
              )}

              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-[#E5DDF5] bg-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-semibold text-[#241442]">
                        {rev.authorName}
                      </h4>
                      <p className="text-xs text-[#645382]">
                        {rev.roleOrContext} · {rev.readingType} · {rev.dateLabel}
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`คะแนน ${rev.rating} ดาว`}
                    >
                      {[1, 2, 3, 4, 5].map((idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx <= rev.rating
                              ? 'fill-[#F5C542] text-[#D99B00]'
                              : 'text-[#DED5F2]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#473866]">
                    “{rev.comment}”
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}
    </>
  );
};
