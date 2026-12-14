import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  Gift,
  LogOut,
  PauseCircle,
  RefreshCw,
  Share2,
  User,
  X,
} from 'lucide-react';
import { buildReferralShareUrl, copyTextReliably } from '../services/shareLink';
import { MemberProfile } from '../types/jitdermtae';

interface AuthModalProps {
  isOpen: boolean;
  member: MemberProfile | null;
  membershipLabel: string;
  points: number;
  capturedRefCode: string;
  promptNotice?: string | null;
  onClose: () => void;
  onRenewVip?: () => void;
  onMemberAuthenticated: (member: MemberProfile, isNewLogin: boolean) => void;
  onRefreshMember: (email: string) => Promise<void>;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  member,
  membershipLabel,
  points,
  capturedRefCode,
  promptNotice = null,
  onClose,
  onRenewVip,
  onMemberAuthenticated,
  onRefreshMember,
  onLogout,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [contactInput, setContactInput] = useState('');
  const [refInput, setRefInput] = useState(capturedRefCode);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Payout bank & 50-Tawi tax details for VIP referrers
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [taxId, setTaxId] = useState('');
  const [taxAddress, setTaxAddress] = useState('');
  const [bankSavedMsg, setBankSavedMsg] = useState('');
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (capturedRefCode && !refInput) {
      setRefInput(capturedRefCode);
    }
  }, [capturedRefCode, refInput]);

  useEffect(() => {
    if (member) {
      setBankName(member.payoutBankName || '');
      setAccountName(member.payoutAccountName || '');
      setAccountNumber(member.payoutAccountNumber || '');
      setTaxId(member.taxId || '');
      setTaxAddress(member.taxAddress || '');
    }
  }, [member]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanedContact = contactInput.trim();
    const cleanedLoginId = emailInput.trim();

    if (mode === 'register') {
      if (!nameInput.trim() || !cleanedContact) {
        setError('กรุณากรอกชื่อเล่น และเบอร์โทรศัพท์ หรือ LINE ID ให้ครบถ้วนค่ะ');
        return;
      }
    } else {
      if (!cleanedLoginId) {
        setError('กรุณากรอกเบอร์โทรศัพท์, LINE ID หรืออีเมลที่ใช้ลงทะเบียนค่ะ');
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = mode === 'login' ? '/api/members/profile' : '/api/members/register';
      const isLoginEmail = cleanedLoginId.includes('@');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'login'
            ? {
                identifier: cleanedLoginId,
                email: isLoginEmail ? cleanedLoginId.toLowerCase() : undefined,
                contactChannel: !isLoginEmail ? cleanedLoginId : undefined,
              }
            : {
                name: nameInput.trim(),
                contactChannel: cleanedContact,
                referredByCode: refInput.trim().toUpperCase(),
              },
        ),
      });

      let data = (await res.json()) as { member?: MemberProfile; error?: string };

      // If login identifier not yet registered, smoothly register so user isn't blocked
      if (mode === 'login' && res.status === 404) {
        const regRes = await fetch('/api/members/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: isLoginEmail ? cleanedLoginId.split('@')[0] : cleanedLoginId,
            email: isLoginEmail ? cleanedLoginId.toLowerCase() : '',
            contactChannel: isLoginEmail ? '-' : cleanedLoginId,
            referredByCode: refInput.trim().toUpperCase(),
          }),
        });
        data = (await regRes.json()) as { member?: MemberProfile; error?: string };
        if (!regRes.ok || !data.member) {
          setError(data.error || 'ไม่สามารถเข้าสู่ระบบได้');
          return;
        }
      } else if (!res.ok || !data.member) {
        setError(data.error || 'ไม่สามารถเข้าสู่ระบบได้');
        return;
      }

      onMemberAuthenticated(data.member, member === null);
      setNameInput('');
      setEmailInput('');
      setContactInput('');
      onClose();
    } catch {
      setError('ไม่สามารถเชื่อมต่อระบบสมาชิกได้ กรุณาลองใหม่');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBankInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    setBankSavedMsg('');
    setBusy(true);
    try {
      const res = await fetch('/api/members/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: member.email,
          name: member.name,
          contactChannel: member.contactChannel,
          payoutBankName: bankName.trim(),
          payoutAccountName: accountName.trim(),
          payoutAccountNumber: accountNumber.trim(),
          taxId: taxId.trim(),
          taxAddress: taxAddress.trim(),
        }),
      });
      const data = (await res.json()) as { member?: MemberProfile };
      if (res.ok && data.member) {
        onMemberAuthenticated(data.member, false);
        setBankSavedMsg('บันทึกบัญชีรับโอนและข้อมูลหัก ณ ที่จ่ายเรียบร้อยแล้ว');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (type: 'code' | 'link', text: string) => {
    const ok = await copyTextReliably(text);
    if (ok) {
      setCopiedType(type);
      window.setTimeout(() => setCopiedType((c) => (c === type ? null : c)), 2000);
    }
  };

  const shareUrl = member?.referralCode ? buildReferralShareUrl(member.referralCode) : '';

  const progressPct = member
    ? Math.min(100, Math.round((member.unpaidCommission / 500) * 100))
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="บัญชีสมาชิกจิตเดิมแท้"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0D30]/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DFD2F7] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EFEAF9] pb-4">
          <h2 className="font-display text-lg font-bold text-[#241442]">
            {member
              ? 'บัญชีสมาชิก & รหัสชวนเพื่อน'
              : mode === 'login'
                ? 'เข้าสู่ระบบสมาชิก'
                : 'สมัครสมาชิกใหม่'}
          </h2>
          <button
            type="button"
            aria-label="ปิดหน้าต่าง"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#59487A] hover:bg-[#F3EEFC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {member ? (
          <div className="mt-5 space-y-5">
            {/* Member Summary */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#4C1D95] text-white">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-display text-base font-bold text-[#241442]">{member.name}</p>
                  <p className="text-xs text-[#645382]">
                    {member.email && member.contactChannel && member.contactChannel !== '-'
                      ? `${member.contactChannel} · ${member.email}`
                      : member.contactChannel && member.contactChannel !== '-'
                        ? member.contactChannel
                        : member.email}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#4C1D95]">
                    {membershipLabel} · {points.toLocaleString('th-TH')} แต้มสะสม
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRefreshMember(member.email || member.contactChannel)}
                title="รีเฟรชสถานะสมาชิกและยอดค่าแนะนำ"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD2F4] bg-white text-[#4C1D95] hover:bg-[#F3EEFC]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Paused VIP Notice Banner (Immediate Pause + Preserved Code & Balance) */}
            {member.vipRenewalStatus === 'paused' && (
              <div className="rounded-xl border border-[#F3D999] bg-[#FFFBEB] p-4 space-y-2.5 text-xs text-[#78350F]">
                <div className="flex items-start gap-2.5">
                  <PauseCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                  <div className="space-y-1 leading-relaxed">
                    <p className="font-bold text-[#92400E]">
                      สถานะ: พักสิทธิ์สมาชิก VIP ชั่วคราว (เลยรอบแล้ว {member.vipOverdueDays ?? 1} วัน)
                    </p>
                    <p>
                      สิทธิ์การใช้งานหน้าเว็บ (เปิดไพ่/อ่านคู่มือ 2027) ปรับเป็น <strong>สมาชิกฟรีชั่วคราว</strong> และระบบพักการคำนวณ <strong>ค่าแนะนำ 10%</strong> ชั่วคราวจนกว่าจะต่ออายุค่ะ
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#F3D999] bg-white px-3 py-2">
                  <div>
                    <p className="text-[10px] text-[#92400E]">รหัสเดิม (ไม่ยกเลิก)</p>
                    <p className="font-display text-sm font-bold tracking-wider text-[#4C1D95]">
                      {member.referralCode || '-'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[#92400E]">ยอดค่าแนะนำเดิมที่เก็บไว้ครบ</p>
                    <p className="font-display text-sm font-bold tabular-nums text-[#B45309]">
                      ฿{member.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-[#78350F]">
                  เพียงเข้าสู่ระบบด้วยบัญชีเดิมนี้และต่ออายุ <strong>VIP 299 บาท</strong> เมื่ออาจารย์อนุมัติ รหัสเดิม สิทธิ์ VIP และยอดสะสมเดิมจะกลับมาใช้งานต่อได้ทันทีค่ะ
                </p>
                {onRenewVip && (
                  <button
                    type="button"
                    onClick={onRenewVip}
                    className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#D97706] px-3 text-xs font-semibold text-white hover:bg-[#B45309]"
                  >
                    ต่ออายุ VIP 299 เพื่อเปิดสิทธิ์และใช้รหัสเดิมต่อ
                  </button>
                )}
              </div>
            )}

            {/* Personal Referral Code & +100 Points Invite Reward (All Members) */}
            {member.referralCode && (
              <div className="rounded-xl border border-[#DFD2F7] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#241442]">
                    <Share2 className="h-4 w-4 text-[#6D28D9]" />
                    <span>ชวนเพื่อนติดตั้งแอป รับ +100 แต้ม (แม้สมัครฟรี)</span>
                  </div>
                  <span className="rounded-md bg-[#E9F9EF] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#1E6B3C]">
                    ได้แล้ว +{(member.referralBonusPoints ?? 0).toLocaleString('th-TH')} แต้ม
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#59487A]">
                  แชร์รหัสหรือลิงก์ของคุณให้เพื่อน เมื่อเพื่อนติดตั้งแอปและลงทะเบียน (แม้สมัครสมาชิกฟรี) ระบบจะส่ง <strong>+100 แต้มสะสมเข้าบัญชีของคุณอัตโนมัติภายใน 3–5 นาที</strong> (ชวนเพื่อนสำเร็จแล้ว{' '}
                  <strong className="tabular-nums text-[#4C1D95]">
                    {member.referralPointRewardsCount ?? 0} คน
                  </strong>
                  )
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] px-3.5 py-2.5">
                  <div>
                    <p className="text-[11px] text-[#645382]">รหัสชวนเพื่อนส่วนตัวของคุณ</p>
                    <p className="font-display text-lg font-bold tracking-wider text-[#4C1D95]">
                      {member.referralCode}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy('code', member.referralCode!)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                    >
                      {copiedType === 'code' ? (
                        <Check className="h-3.5 w-3.5 text-[#1E6B3C]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedType === 'code' ? 'คัดลอกแล้ว' : 'คัดลอกโค้ด'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('link', shareUrl)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#F5C542] px-2.5 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{copiedType === 'link' ? 'คัดลอกลิงก์แล้ว' : 'คัดลอกลิงก์'}</span>
                    </button>
                  </div>
                </div>

                {shareUrl && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      onClick={(e) => e.currentTarget.select()}
                      className="h-9 min-w-0 flex-1 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-2.5 text-[11px] text-[#3B2E8A] select-all"
                    />
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-[11px] font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>เปิดลิงก์</span>
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Referral 10% Commission Box (VIP 299+ only) */}
            <div className="rounded-xl border border-[#DFD2F7] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#241442]">
                  <Gift className="h-4 w-4 text-[#6D28D9]" />
                  <span>โปรแกรมแนะนำเพื่อนรับค่าแนะนำ 10% (VIP)</span>
                </div>
                {member.vipRenewalStatus === 'paused' ? (
                  <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                    พักสิทธิ์ชั่วคราว (เก็บยอดเดิมครบ)
                  </span>
                ) : member.vipRenewalStatus === 'active' ? (
                  <span className="rounded-md bg-[#E9F9EF] px-2 py-0.5 text-[11px] font-semibold text-[#1E6B3C]">
                    ใช้งานปกติ (เหลือ {member.vipDaysRemaining ?? 0} วัน)
                  </span>
                ) : member.vipRenewalStatus === 'lifetime' ? (
                  <span className="rounded-md bg-[#F3EEFC] px-2 py-0.5 text-[11px] font-semibold text-[#4C1D95]">
                    VIP ตลอดชีพ
                  </span>
                ) : null}
              </div>

              {(member.tierId === 'vip-monthly' ||
                member.tierId === 'vip-yearly' ||
                member.tierId === 'vip-lifetime') &&
              member.referralCode ? (
                <>
                  {member.vipRenewalStatus === 'paused' ? (
                    <p className="text-xs leading-relaxed text-[#92400E]">
                      ขณะนี้สิทธิ์รับค่าแนะนำ <strong>10%</strong> กำลัง <strong>พักชั่วคราว</strong> เนื่องจากครบรอบอายุสมาชิก VIP แล้ว · ยอดเดิม{' '}
                      <strong className="tabular-nums">
                        ฿{member.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </strong>{' '}
                      และรหัสเดิม <strong>{member.referralCode}</strong> ยังถูกเก็บไว้อย่างปลอดภัย เมื่อกลับมาต่ออายุ VIP 299 ด้วยบัญชีเดิมจะเปิดรับค่าแนะนำ 10% ต่อได้ทันทีค่ะ
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-[#59487A]">
                      ใช้รหัสส่วนตัวด้านบนรับค่าแนะนำ <strong>10%</strong> · <strong>ตัดยอดทุกวันสิ้นเดือน</strong> และโอนจ่ายทุก <strong>วันที่ 10 ของเดือนถัดไป</strong> เมื่อยอดครบ <strong>500 บาท</strong> (หักภาษี ณ ที่จ่าย 3% · ยอดยังไม่ครบหรือยอดระหว่างเดือนทบไปรอบถัดไปอัตโนมัติ)
                    </p>
                  )}

                  {/* Commission Stats Split by Cutoff Cycle + Rollover */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg border border-[#EAE2F8] bg-[#FAF8FF] p-2.5">
                      <p className="text-[10px] text-[#645382]">พร้อมจ่ายวันที่ 10</p>
                      <p className="font-display text-sm font-bold tabular-nums text-[#4C1D95]">
                        ฿{(member.closedCycleUnpaid ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#EAE2F8] bg-[#FAF8FF] p-2.5">
                      <p className="text-[10px] text-[#645382]">เดือนนี้ (ทบรอบหน้า)</p>
                      <p className="font-display text-sm font-bold tabular-nums text-[#241442]">
                        ฿{(member.currentMonthAccruing ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#EAE2F8] bg-[#FAF8FF] p-2.5">
                      <p className="text-[10px] text-[#645382]">รับโอนสะสมแล้ว</p>
                      <p className="font-display text-sm font-bold tabular-nums text-[#1E6B3C]">
                        ฿{member.totalPaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {(member.closedCycleUnpaid ?? 0) > 0 && (
                    <div className="rounded-lg border border-[#E5DDF5] bg-[#FAF8FF] px-3 py-2 text-[11px] text-[#473866]">
                      ประมาณการหัก ณ ที่จ่าย 3% ={' '}
                      <strong className="tabular-nums text-[#B45309]">
                        ฿{(member.estimatedWht3Percent ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </strong>{' '}
                      · ยอดโอนสุทธิเข้าบัญชี (97%) ={' '}
                      <strong className="tabular-nums text-[#1E6B3C]">
                        ฿{(member.estimatedNetTransfer ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                  )}

                  <div>
                    <div className="flex justify-between text-[11px] text-[#59487A]">
                      <span>ความคืบหน้าสู่ยอดขั้นต่ำ 500 บาท (แนะนำแล้ว {member.referredCount} คน)</span>
                      <span className="font-semibold tabular-nums">{progressPct}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#EFEAF9]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          member.eligibleForCyclePayout ? 'bg-[#1E6B3C]' : 'bg-[#6D28D9]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    {member.eligibleForCyclePayout ? (
                      <p className="mt-1.5 text-xs font-semibold text-[#1E6B3C]">
                        ยอดปิดรอบสิ้นเดือนถึง 500 บาทแล้ว! เตรียมรับโอนรอบวันที่ 10 นี้ค่ะ
                      </p>
                    ) : member.eligibleForPayout ? (
                      <p className="mt-1.5 text-xs font-medium text-[#5B21B6]">
                        ยอดสะสมเดือนนี้ถึง 500 บาทแล้ว ระบบจะตัดยอดสิ้นเดือนและโอนในวันที่ 10 ของเดือนถัดไปค่ะ
                      </p>
                    ) : null}
                  </div>

                  {/* Payout Bank Account & Optional 50-Tawi Tax Info Form */}
                  <form
                    onSubmit={handleSaveBankInfo}
                    className="space-y-2 border-t border-[#EFEAF9] pt-3"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#3B1F6B]">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>บัญชีรับโอน &amp; ข้อมูลสำหรับหนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ)</span>
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="ชื่อธนาคาร (เช่น กสิกรไทย / SCB)"
                        className="h-9 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="เลขที่บัญชี / พร้อมเพย์"
                        className="h-9 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="ชื่อบัญชีผู้รับเงิน"
                        className="h-9 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                      <input
                        type="text"
                        value={taxId}
                        onChange={(e) => setTaxId(e.target.value)}
                        placeholder="เลขบัตร ปชช. 13 หลัก (สำหรับ 50 ทวิ)"
                        className="h-9 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={taxAddress}
                        onChange={(e) => setTaxAddress(e.target.value)}
                        placeholder="ที่อยู่สำหรับออกใบหัก ณ ที่จ่าย 50 ทวิ (ไม่บังคับ)"
                        className="h-9 flex-1 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="h-9 shrink-0 rounded-lg bg-[#4C1D95] px-3.5 text-xs font-semibold text-white hover:bg-[#3B1578]"
                      >
                        บันทึกข้อมูล
                      </button>
                    </div>
                    {bankSavedMsg && (
                      <p className="text-xs font-medium text-[#1E6B3C]">{bankSavedMsg}</p>
                    )}
                  </form>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-[#59487A]">
                  สมัครและได้รับการยืนยัน <strong>สมาชิก VIP รายเดือน (299 บาท/เดือน) ขึ้นไป</strong> เพื่อปลดล็อกสิทธิ์รับค่าแนะนำ <strong>10%</strong> เพิ่มเติม ตัดยอดทุกสิ้นเดือน โอนจ่ายทุกวันที่ 10 ของเดือนถัดไปเมื่อครบ 500 บาท (หัก ณ ที่จ่าย 3% · ยอดระหว่างเดือนทบไปรอบถัดไปอัตโนมัติ)
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#DDD2F4] text-sm font-semibold text-[#59487A] hover:bg-[#FAF8FF]"
            >
              <LogOut className="h-4 w-4" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {promptNotice && (
              <div className="rounded-xl border border-[#C6E8EC] bg-[#EFFAFB] p-3.5 text-xs leading-relaxed text-[#155E6B]">
                <p className="font-bold text-[#114B55]">
                  ลงทะเบียนสมาชิกฟรี 10 วินาที (ไม่ต้องรอ OTP · ไม่ต้องจำรหัสผ่าน)
                </p>
                <p className="mt-1">{promptNotice}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F3EEFC] p-1">
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  mode === 'register' ? 'bg-white text-[#241442] shadow-xs' : 'text-[#59487A]'
                }`}
              >
                สมัครสมาชิกฟรี (ใหม่)
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  mode === 'login' ? 'bg-white text-[#241442] shadow-xs' : 'text-[#59487A]'
                }`}
              >
                เคยสมัครแล้ว · เข้าสู่ระบบ
              </button>
            </div>

            {mode === 'register' ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    ชื่อเล่น *
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="เช่น พี่นิด / คุณอริสา"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    เบอร์โทรศัพท์ หรือ LINE ID *
                  </label>
                  <input
                    type="text"
                    value={contactInput}
                    onChange={(e) => setContactInput(e.target.value)}
                    placeholder="เช่น 081-234-5678 หรือ LINE: @arisa"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#645382]">
                    ใช้สำหรับจดจำแต้มสะสมและเข้าสู่ระบบครั้งถัดไป (ไม่ต้องใส่อีเมลหรือรหัสผ่าน)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    รหัสผู้แนะนำจากเพื่อน (ถ้ามี)
                  </label>
                  <input
                    type="text"
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                    placeholder="เช่น JDT0001"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm uppercase text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#3B1F6B]">
                  เบอร์โทรศัพท์, LINE ID หรือ อีเมล ที่เคยลงทะเบียน *
                </label>
                <input
                  type="text"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="เช่น 081-234-5678 หรือ @arisa"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {error && (
              <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#4C1D95] text-sm font-semibold text-white hover:bg-[#3B1578] disabled:opacity-60"
            >
              {busy
                ? 'กำลังดำเนินการ...'
                : mode === 'login'
                  ? 'เข้าสู่ระบบสมาชิกทันที'
                  : 'ลงทะเบียนฟรี · เก็บแต้มและใช้งานต่อทันที'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

