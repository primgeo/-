import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Gift,
  Link2,
  Share2,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import {
  buildFacebookShareHref,
  buildLineShareHref,
  buildReferralShareUrl,
  copyTextReliably,
  getConfiguredPublicAppUrl,
  isRunningInDevPreview,
} from '../services/shareLink';

interface ShareReferralModalProps {
  isOpen: boolean;
  brandThai: string;
  referralCode?: string | null;
  isVip: boolean;
  isVipPaused?: boolean;
  savedUnpaidCommission?: number;
  onClose: () => void;
  onOpenAuth: () => void;
}

export const ShareReferralModal: React.FC<ShareReferralModalProps> = ({
  isOpen,
  brandThai,
  referralCode,
  isVip,
  isVipPaused = false,
  savedUnpaidCommission = 0,
  onClose,
  onOpenAuth,
}) => {
  const [copiedTarget, setCopiedTarget] = useState<'url' | 'code' | 'message' | null>(null);
  const [nativeShareFeedback, setNativeShareFeedback] = useState<string | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const shareUrl = isOpen ? buildReferralShareUrl(referralCode) : '';
  const inDevPreview = isOpen ? isRunningInDevPreview() && !getConfiguredPublicAppUrl() : false;

  const shareMessage = referralCode
    ? `${brandThai} — ชวนมาเปิดไพ่จิตเดิมแท้ 99 ใบ และเขย่าเซียมซีเลขศาสตร์ 0–99,00 ใช้รหัสแนะนำ ${referralCode} เพื่อรับสิทธิพิเศษไปด้วยกัน\n${shareUrl}`
    : `${brandThai} — ชวนมาเปิดไพ่จิตเดิมแท้ 99 ใบ และเขย่าเซียมซีเลขศาสตร์ 0–99,00 ฟรี!\n${shareUrl}`;

  useEffect(() => {
    if (!isOpen) {
      setCopiedTarget(null);
      setNativeShareFeedback(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = async (target: 'url' | 'code' | 'message', text: string) => {
    const ok = await copyTextReliably(text);
    if (ok) {
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 2400);
    } else if (target === 'url' && urlInputRef.current) {
      urlInputRef.current.focus();
      urlInputRef.current.select();
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: brandThai,
        text: referralCode
          ? `ชวนมาเปิดไพ่จิตเดิมแท้ 99 ใบ และเขย่าเซียมซีเลขศาสตร์ ใช้รหัสแนะนำ ${referralCode}`
          : 'ชวนมาเปิดไพ่จิตเดิมแท้ 99 ใบ และเขย่าเซียมซีเลขศาสตร์ 0–99,00',
        url: shareUrl,
      });
      setNativeShareFeedback('แชร์ลิงก์เรียบร้อยแล้วค่ะ');
    } catch {
      // User dismissed or browser blocked native share inside iframe
    }
  };

  const lineShareHref = buildLineShareHref(shareMessage);
  const facebookShareHref = buildFacebookShareHref(shareUrl, shareMessage);

  const canUseNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="แชร์ลิงก์แอปและรับค่าแนะนำ"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18103D]/65 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#D4C5F5] bg-white shadow-2xl">
        {/* Header with Prismatic Accent */}
        <div className="prism-dark-surface relative rounded-t-2xl px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-[#F8D8FF]">
                <Gift className="h-3.5 w-3.5 text-[#7AE8E0]" />
                <span>แชร์ลิงก์เปิดใช้งานได้จริง · รับแต้ม &amp; ค่าแนะนำ</span>
              </div>
              <h2 className="mt-2 font-display text-lg font-bold tracking-tight">
                ลิงก์แชร์แอป {brandThai}
              </h2>
            </div>
            <button
              type="button"
              aria-label="ปิดหน้าต่าง"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-6">
          {/* Referral Code Status */}
          {referralCode ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCD2F7] bg-[#F6F3FD] px-4 py-3">
                <div>
                  <p className="text-[11px] font-medium text-[#524680]">
                    รหัสแนะนำส่วนตัวของคุณ{' '}
                    {isVip
                      ? '(รับค่าแนะนำ 10% + 100 แต้ม)'
                      : isVipPaused
                        ? '(พักสิทธิ์ชั่วคราว · ยังรับ +100 แต้ม/เพื่อน)'
                        : '(รับ +100 แต้ม/เพื่อน 1 คน)'}
                  </p>
                  <p className="font-display text-lg font-bold tracking-wider text-[#43329A]">
                    {referralCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('code', referralCode)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C9BCEF] bg-white px-3 text-xs font-semibold text-[#3B2E8A] hover:bg-[#EFEAFD]"
                >
                  {copiedTarget === 'code' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1B7A58]" />
                      <span>คัดลอกโค้ดแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>คัดลอกโค้ด</span>
                    </>
                  )}
                </button>
              </div>
              {isVipPaused && (
                <div className="rounded-xl border border-[#F3D999] bg-[#FFFBEB] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#78350F]">
                  <strong className="text-[#92400E]">สิทธิ์รับค่าแนะนำ 10% กำลังพักชั่วคราว</strong>{' '}
                  เนื่องจากสมาชิกครบกำหนดรอบแล้ว · รหัสเดิม <strong>{referralCode}</strong> และยอดสะสมเดิม{' '}
                  <strong className="tabular-nums">
                    ฿{savedUnpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </strong>{' '}
                  ยังเก็บไว้ครบ ต่ออายุสมาชิกพื้นฐาน 99 / VIP 999 / รายปี 6,999 ด้วยบัญชีเดิมเพื่อเปิดรับค่าแนะนำ 10% ต่อได้ทันทีค่ะ
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DFD2F7] bg-[#FAF6FF] px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#321F73]">
                  ยังไม่ได้ผูกโค้ดแนะนำส่วนตัวกับลิงก์นี้
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#574986]">
                  เข้าสู่ระบบหรือสมัครฟรีเพื่อแนบรหัสแนะนำส่วนตัวลงในลิงก์ รับ +100 แต้มเมื่อเพื่อนสมัคร และสิทธิ์รับค่าแนะนำ 10% สำหรับสมาชิกพื้นฐาน 99 / VIP
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#623DA8] px-3 text-xs font-semibold text-white hover:bg-[#4F2F90]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>รับรหัสส่วนตัว</span>
              </button>
            </div>
          )}

          {/* Shareable Public URL Box */}
          <div>
            <label
              htmlFor="jitdermtae-share-url-input"
              className="flex items-center gap-1.5 text-xs font-bold text-[#2D2064]"
            >
              <Link2 className="h-3.5 w-3.5 text-[#8A38B8]" />
              <span>ลิงก์สำหรับแชร์ให้เพื่อนเปิดเข้าใช้งาน</span>
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="jitdermtae-share-url-input"
                ref={urlInputRef}
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
                className="h-11 min-w-0 flex-1 rounded-xl border border-[#C9BCEF] bg-[#F7F4FE] px-3.5 text-xs font-medium text-[#241B52] select-all focus:border-[#623DA8] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleCopy('url', shareUrl)}
                className="prism-gradient-btn inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-sm"
              >
                {copiedTarget === 'url' ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>คัดลอกแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>คัดลอกลิงก์</span>
                  </>
                )}
              </button>
            </div>
            {copiedTarget === 'url' && (
              <p className="mt-1.5 text-xs font-semibold text-[#19785C]">
                คัดลอกลิงก์เรียบร้อยแล้ว สามารถวางส่งใน LINE, Facebook หรือแชตได้เลยค่ะ
              </p>
            )}
          </div>

          {/* Direct Share & Test Open Actions */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#C9BCEF] bg-[#F5F2FD] px-3 text-xs font-semibold text-[#312270] transition-colors hover:bg-[#EAE3FB]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#3947B2]" />
              <span>ทดสอบเปิดลิงก์</span>
            </a>

            <a
              href={lineShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#06C755] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#05B14B]"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>แชร์ทาง LINE</span>
            </a>

            <a
              href={facebookShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1465D1] sm:col-span-1"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>แชร์ Facebook</span>
            </a>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCopy('message', shareMessage)}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#D4C8F3] bg-white px-3 text-xs font-semibold text-[#423285] hover:bg-[#F6F2FE]"
            >
              {copiedTarget === 'message' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#19785C]" />
                  <span>คัดลอกข้อความพร้อมลิงก์แล้ว</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[#B444BE]" />
                  <span>คัดลอกข้อความชวนเพื่อน + ลิงก์</span>
                </>
              )}
            </button>

            {canUseNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#2E98A6]/40 bg-[#EBF8FA] px-3.5 text-xs font-semibold text-[#1D6B78] hover:bg-[#DCF2F5]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>แชร์ผ่านเครื่อง</span>
              </button>
            )}
          </div>

          {nativeShareFeedback && (
            <p className="text-center text-xs font-semibold text-[#19785C]">
              {nativeShareFeedback}
            </p>
          )}

          {inDevPreview && (
            <div className="rounded-xl border border-[#2E98A6]/30 bg-[#EEF9FA] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#245966]">
              <strong className="font-bold text-[#1A4B57]">หมายเหตุสำคัญก่อนส่งลิงก์ให้เพื่อน:</strong>{' '}
              ลิงก์ด้านบนถูกตั้งค่าเป็น <strong>ลิงก์สาธารณะ (Shared App URL)</strong> ให้โดยอัตโนมัติ เพื่อให้คนอื่นเปิดได้โดยไม่ต้องล็อกอินเข้าหน้าสร้างแอป หากเพิ่งปรับแก้โทนสีหรือเนื้อหา กรุณากดปุ่ม{' '}
              <strong>Share / Deploy</strong> มุมขวาบนของหน้า AI Studio เพื่อให้ลิงก์สาธารณะอัปเดตเป็นหน้าตาล่าสุดค่ะ
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
