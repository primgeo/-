import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  KeyRound,
  Lock,
  LogOut,
  PauseCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  buildReferralShareUrl,
  copyTextReliably,
  normalizeReferralCodeInput,
} from '../services/shareLink';
import { MemberProfile } from '../types/jitdermtae';

interface PendingPinPrompt {
  identifier: string;
  stage: 'verify' | 'setup';
  maskedName?: string;
  pinLocked?: boolean;
}

interface AuthModalProps {
  isOpen: boolean;
  member: MemberProfile | null;
  memberToken: string | null;
  pendingPinPrompt?: PendingPinPrompt | null;
  membershipLabel: string;
  points: number;
  capturedRefCode: string;
  promptNotice?: string | null;
  onClose: () => void;
  onRenewVip?: () => void;
  onMemberAuthenticated: (
    member: MemberProfile,
    isNewLogin: boolean,
    memberToken?: string,
  ) => void;
  onRefreshMember: (email: string) => Promise<void>;
  onLogout: () => void;
  onOpenLegalTerms?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  member,
  memberToken,
  pendingPinPrompt = null,
  membershipLabel,
  points,
  capturedRefCode,
  promptNotice = null,
  onClose,
  onRenewVip,
  onMemberAuthenticated,
  onRefreshMember,
  onLogout,
  onOpenLegalTerms,
}) => {
  const [loginStage, setLoginStage] = useState<'identifier' | 'pin-verify' | 'pin-setup'>(
    'identifier',
  );
  const [pinMaskedName, setPinMaskedName] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const lockedLinkRefCode = capturedRefCode.trim().toUpperCase();
  const isRefLockedByLink = Boolean(lockedLinkRefCode);
  const [refInput, setRefInput] = useState(lockedLinkRefCode);
  const [showRefField, setShowRefField] = useState(isRefLockedByLink);
  const [acceptedTerms18, setAcceptedTerms18] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinLocked, setPinLocked] = useState(false);
  const [resetRequestBusy, setResetRequestBusy] = useState(false);
  const [resetRequestMsg, setResetRequestMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // In-account PIN setup / change state
  const [showAccountPinForm, setShowAccountPinForm] = useState(false);
  const [accountCurrentPin, setAccountCurrentPin] = useState('');
  const [accountNewPin, setAccountNewPin] = useState('');
  const [accountConfirmPin, setAccountConfirmPin] = useState('');
  const [accountPinError, setAccountPinError] = useState('');
  const [accountPinSuccess, setAccountPinSuccess] = useState('');
  const [accountPinBusy, setAccountPinBusy] = useState(false);

  // Payout bank details for paid referrers (Basic 99 / VIP 999 / VIP 6,999)
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [taxId, setTaxId] = useState('');
  const [taxAddress, setTaxAddress] = useState('');
  const [acceptedBankPdpa, setAcceptedBankPdpa] = useState(false);
  const [bankError, setBankError] = useState('');
  const [bankSavedMsg, setBankSavedMsg] = useState('');
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (lockedLinkRefCode) {
      setRefInput(lockedLinkRefCode);
      setShowRefField(true);
    }
  }, [lockedLinkRefCode]);

  useEffect(() => {
    if (member) {
      setBankName(member.payoutBankName || '');
      setAccountName(member.payoutAccountName || '');
      setAccountNumber(member.payoutAccountNumber || '');
      setTaxId(member.taxId || '');
      setTaxAddress(member.taxAddress || '');
    }
  }, [member]);

  useEffect(() => {
    if (isOpen && !member && pendingPinPrompt) {
      setPhoneInput(pendingPinPrompt.identifier);
      setPinMaskedName(pendingPinPrompt.maskedName || '');
      setPinLocked(Boolean(pendingPinPrompt.pinLocked));
      setLoginStage(pendingPinPrompt.stage === 'setup' ? 'pin-setup' : 'pin-verify');
      setPinInput('');
      setConfirmPinInput('');
      setResetRequestMsg('');
      setError('');
    }
  }, [isOpen, member, pendingPinPrompt]);

  if (!isOpen) return null;

  const resetPinStep = () => {
    setLoginStage('identifier');
    setPinInput('');
    setConfirmPinInput('');
    setPinMaskedName('');
    setPinLocked(false);
    setResetRequestMsg('');
    setError('');
  };

  const handleRequestPinReset = async () => {
    const cleanedLoginId = phoneInput.trim();
    if (!cleanedLoginId) return;
    setResetRequestBusy(true);
    setError('');
    setResetRequestMsg('');
    try {
      const isLoginEmail = cleanedLoginId.includes('@');
      const res = await fetch('/api/members/pin/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: cleanedLoginId,
          email: isLoginEmail ? cleanedLoginId.toLowerCase() : undefined,
          contactChannel: !isLoginEmail ? cleanedLoginId : undefined,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'ไม่สามารถส่งคำขอรีเซ็ต PIN ได้ กรุณาลองใหม่ค่ะ');
        return;
      }
      setResetRequestMsg(
        data.message ||
          'ระบบได้แจ้งเตือนท่านอาจารย์แล้วค่ะ จะปลดล็อกและรีเซ็ต PIN ให้ภายใน 24 ชั่วโมง',
      );
    } catch {
      setError('ไม่สามารถเชื่อมต่อระบบแจ้งเตือนอาจารย์ได้ กรุณาลองใหม่ค่ะ');
    } finally {
      setResetRequestBusy(false);
    }
  };

  const handleDigitsOnly = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanedLoginId = phoneInput.trim();

    if (!cleanedLoginId) {
      setError('กรุณากรอกเบอร์โทรศัพท์เพื่อเข้าสู่ระบบค่ะ');
      return;
    }

    const isLoginEmail = cleanedLoginId.includes('@');
    const digitsOnly = cleanedLoginId.replace(/\D/g, '');
    // Validate phone number if user typed numbers (allow legacy email / @LINE ID for existing accounts)
    if (!isLoginEmail && !cleanedLoginId.startsWith('@') && digitsOnly.length < 9) {
      setError('กรุณากรอกเบอร์โทรศัพท์ให้ครบถ้วน (เช่น 081-234-5678) ค่ะ');
      return;
    }

    if (loginStage === 'identifier' && !acceptedTerms18) {
      setError('กรุณาติ๊กยืนยันอายุ 18 ปีขึ้นไป และยอมรับนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ก่อนเข้าสู่ระบบค่ะ');
      return;
    }

    if (loginStage === 'pin-verify' && !/^\d{6}$/.test(pinInput)) {
      setError('กรุณากรอกรหัส PIN ตัวเลข 6 หลักให้ครบถ้วนค่ะ');
      return;
    }
    if (loginStage === 'pin-setup') {
      if (!/^\d{6}$/.test(pinInput)) {
        setError('กรุณาตั้งรหัส PIN เป็นตัวเลข 6 หลักค่ะ');
        return;
      }
      if (pinInput !== confirmPinInput) {
        setError('รหัส PIN ทั้ง 2 ช่องไม่ตรงกัน กรุณากรอกใหม่อีกครั้งค่ะ');
        return;
      }
    }

    const normalizedIdentifier =
      !isLoginEmail && !cleanedLoginId.startsWith('@') && digitsOnly.length >= 9
        ? digitsOnly
        : cleanedLoginId;

    setBusy(true);
    try {
      // Step 2B: First-time 6-digit PIN setup for Basic 99+ / VIP members
      if (loginStage === 'pin-setup') {
        const setupRes = await fetch('/api/members/pin/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: normalizedIdentifier,
            email: isLoginEmail ? normalizedIdentifier.toLowerCase() : undefined,
            contactChannel: !isLoginEmail ? normalizedIdentifier : undefined,
            pin: pinInput,
          }),
        });
        const setupData = (await setupRes.json()) as {
          member?: MemberProfile;
          memberToken?: string;
          error?: string;
        };
        if (!setupRes.ok || !setupData.member) {
          setError(setupData.error || 'ไม่สามารถตั้งรหัส PIN ได้ กรุณาลองใหม่ค่ะ');
          return;
        }
        onMemberAuthenticated(setupData.member, member === null, setupData.memberToken);
        setPhoneInput('');
        resetPinStep();
        onClose();
        return;
      }

      // Unified phone login: check existing account first; if not found, register Free member instantly!
      const res = await fetch('/api/members/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: normalizedIdentifier,
          email: isLoginEmail ? normalizedIdentifier.toLowerCase() : undefined,
          contactChannel: !isLoginEmail ? normalizedIdentifier : undefined,
          pin: loginStage === 'pin-verify' ? pinInput : undefined,
        }),
      });

      let data = (await res.json()) as {
        member?: MemberProfile;
        memberToken?: string;
        requiresPin?: boolean;
        requiresPinSetup?: boolean;
        pinLocked?: boolean;
        maskedName?: string;
        error?: string;
      };

      // Server asks for 6-digit PIN verification or first-time setup (Basic 99+ / VIP 299+ / opt-in PIN)
      if (data.requiresPin || data.requiresPinSetup) {
        setPinMaskedName(data.maskedName || '');
        setPinLocked(Boolean(data.pinLocked));
        setLoginStage(data.requiresPinSetup ? 'pin-setup' : 'pin-verify');
        if (!res.ok && data.error) {
          setError(data.error);
        }
        return;
      }

      // New phone number -> auto-register Free Member immediately with zero extra required fields!
      if (res.status === 404 && loginStage === 'identifier') {
        const regRes = await fetch('/api/members/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: isLoginEmail ? normalizedIdentifier.split('@')[0] : normalizedIdentifier,
            email: isLoginEmail ? normalizedIdentifier.toLowerCase() : '',
            contactChannel: isLoginEmail ? '-' : normalizedIdentifier,
            referredByCode: normalizeReferralCodeInput(lockedLinkRefCode || refInput),
          }),
        });
        data = (await regRes.json()) as {
          member?: MemberProfile;
          memberToken?: string;
          error?: string;
        };
        if (!regRes.ok || !data.member) {
          setError(data.error || 'ไม่สามารถเข้าสู่ระบบได้');
          return;
        }
      } else if (!res.ok || !data.member) {
        setError(data.error || 'ไม่สามารถเข้าสู่ระบบได้');
        return;
      }

      onMemberAuthenticated(data.member, member === null, data.memberToken);
      setPhoneInput('');
      resetPinStep();
      onClose();
    } catch {
      setError('ไม่สามารถเชื่อมต่อระบบสมาชิกได้ กรุณาลองใหม่');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAccountPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    setAccountPinError('');
    setAccountPinSuccess('');

    if (member.hasPin && !/^\d{6}$/.test(accountCurrentPin)) {
      setAccountPinError('กรุณากรอกรหัส PIN เดิม 6 หลักให้ครบค่ะ');
      return;
    }
    if (!/^\d{6}$/.test(accountNewPin)) {
      setAccountPinError('กรุณากรอกรหัส PIN ใหม่เป็นตัวเลข 6 หลักค่ะ');
      return;
    }
    if (accountNewPin !== accountConfirmPin) {
      setAccountPinError('รหัส PIN ใหม่ทั้ง 2 ช่องไม่ตรงกันค่ะ');
      return;
    }

    setAccountPinBusy(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (memberToken) {
        headers.Authorization = `Bearer ${memberToken}`;
      }
      const res = await fetch('/api/members/pin/setup', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          identifier: member.email || member.contactChannel,
          email: member.email || undefined,
          contactChannel: member.contactChannel !== '-' ? member.contactChannel : undefined,
          currentPin: member.hasPin ? accountCurrentPin : undefined,
          pin: accountNewPin,
        }),
      });
      const data = (await res.json()) as {
        member?: MemberProfile;
        memberToken?: string;
        error?: string;
      };
      if (!res.ok || !data.member) {
        setAccountPinError(data.error || 'ไม่สามารถบันทึกรหัส PIN ได้');
        return;
      }
      onMemberAuthenticated(data.member, false, data.memberToken);
      setAccountCurrentPin('');
      setAccountNewPin('');
      setAccountConfirmPin('');
      setShowAccountPinForm(false);
      setAccountPinSuccess('บันทึกรหัส PIN 6 หลักเรียบร้อยแล้วค่ะ บัญชีของคุณได้รับการปกป้องแล้ว');
    } catch {
      setAccountPinError('ไม่สามารถเชื่อมต่อระบบเพื่อบันทึกรหัส PIN ได้');
    } finally {
      setAccountPinBusy(false);
    }
  };

  const handleSaveBankInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    setBankSavedMsg('');
    setBankError('');
    if (!acceptedBankPdpa) {
      setBankError(
        'กรุณาติ๊กยืนยันอายุ 20 ปีขึ้นไป และยินยอมให้จัดเก็บข้อมูลบัญชีธนาคาร/ภาษีตามนโยบาย PDPA ก่อนบันทึกค่ะ',
      );
      return;
    }
    setBusy(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (memberToken) {
        headers.Authorization = `Bearer ${memberToken}`;
      }
      const res = await fetch('/api/members/register', {
        method: 'POST',
        headers,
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
      const data = (await res.json()) as { member?: MemberProfile; memberToken?: string };
      if (res.ok && data.member) {
        onMemberAuthenticated(data.member, false, data.memberToken);
        setBankSavedMsg('บันทึกบัญชีธนาคารรับโอนค่าแนะนำ 10% เรียบร้อยแล้วค่ะ');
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
            {member ? 'บัญชีสมาชิก & รหัสชวนเพื่อน' : 'เข้าสู่ระบบ / สมัครสมาชิกฟรีด้วยเบอร์โทร'}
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
                  เพียงเข้าสู่ระบบด้วยบัญชีเดิมนี้และต่ออายุ <strong>สมาชิกพื้นฐาน 99 บ. หรือ VIP 999 บ.</strong> เมื่ออาจารย์อนุมัติ รหัสเดิม สิทธิ์สมาชิก และยอดสะสมเดิมจะกลับมาใช้งานต่อได้ทันทีค่ะ
                </p>
                {onRenewVip && (
                  <button
                    type="button"
                    onClick={onRenewVip}
                    className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#D97706] px-3 text-xs font-semibold text-white hover:bg-[#B45309]"
                  >
                    ต่ออายุสมาชิก (99 / 999 / 6,999 บ.) เพื่อใช้รหัสเดิมต่อ
                  </button>
                )}
              </div>
            )}

            {/* Prominent Personal Referral Code Card (Extra-Highlighted for Active Paid Members) */}
            {member.referralCode && (
              <div
                className={`rounded-2xl border-2 p-4 space-y-3 ${
                  member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                    ? 'border-[#E6C15A] bg-gradient-to-br from-[#241457] via-[#3E1F82] to-[#174A5A] text-white shadow-md'
                    : 'border-[#DFD2F7] bg-white text-[#241442]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Share2
                      className={`h-4 w-4 ${
                        member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                          ? 'text-[#FFE89E]'
                          : 'text-[#6D28D9]'
                      }`}
                    />
                    <span>
                      {member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                        ? 'บัตรรหัสสมาชิกผู้แนะนำของคุณ (รับค่าแนะนำ 10% + 100 แต้ม)'
                        : 'ชวนเพื่อนติดตั้งแอป รับ +100 แต้ม (แม้สมัครฟรี)'}
                    </span>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                        ? 'bg-[#FFE89E]/20 text-[#FFE89E]'
                        : 'bg-[#E9F9EF] text-[#1E6B3C]'
                    }`}
                  >
                    ได้แล้ว +{(member.referralBonusPoints ?? 0).toLocaleString('th-TH')} แต้ม
                  </span>
                </div>

                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3.5 ${
                    member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                      ? 'border border-[#FFE89E]/45 bg-white/12'
                      : 'border border-[#EAE2F8] bg-[#FAF8FF]'
                  }`}
                >
                  <div>
                    <p
                      className={`text-[11px] font-semibold ${
                        member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                          ? 'text-[#E7DCFF]'
                          : 'text-[#645382]'
                      }`}
                    >
                      รหัสแนะนำส่วนตัวของคุณ (บอกเพื่อนหรือส่งลิงก์ได้ทันที)
                    </p>
                    <p
                      className={`mt-0.5 font-display font-extrabold tracking-[0.16em] tabular-nums ${
                        member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                          ? 'text-2xl text-[#FFE89E] sm:text-3xl'
                          : 'text-xl text-[#4C1D95]'
                      }`}
                    >
                      {member.referralCode}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy('code', member.referralCode!)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                        member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                          ? 'bg-white text-[#241457] hover:bg-[#F5F0FF]'
                          : 'border border-[#DDD2F4] bg-white text-[#4C1D95] hover:bg-[#F3EEFC]'
                      }`}
                    >
                      {copiedType === 'code' ? (
                        <Check className="h-3.5 w-3.5 text-[#1E6B3C]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedType === 'code' ? 'คัดลอกแล้ว ✓' : 'คัดลอกรหัส'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('link', shareUrl)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3 text-xs font-bold text-[#241442] hover:bg-[#EAB62B]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{copiedType === 'link' ? 'คัดลอกลิงก์แล้ว ✓' : 'คัดลอกลิงก์ติดรหัส'}</span>
                    </button>
                  </div>
                </div>

                <p
                  className={`text-xs leading-relaxed ${
                    member.tierId !== 'free' && member.vipRenewalStatus !== 'paused'
                      ? 'text-[#EFE8FF]'
                      : 'text-[#59487A]'
                  }`}
                >
                  เมื่อเพื่อนเปิดแอปผ่านลิงก์ของคุณ ระบบจะ<strong>ผูกติดรหัส {member.referralCode} ให้อัตโนมัติ (ไม่สามารถลบออกได้)</strong> พร้อมรับ <strong>+100 แต้ม</strong> เมื่อเพื่อนลงทะเบียน (สำเร็จแล้ว{' '}
                  <strong className="tabular-nums">{member.referralPointRewardsCount ?? 0} คน</strong>)
                </p>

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

            {/* Referral 10% Commission Box (Basic 99+ / VIP 999 / VIP 6,999) */}
            <div className="rounded-xl border border-[#DFD2F7] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#241442]">
                  <Gift className="h-4 w-4 text-[#6D28D9]" />
                  <span>โปรแกรมแนะนำเพื่อนรับค่าแนะนำ 10% (พื้นฐาน 99 / VIP)</span>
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
                    สมาชิก VIP
                  </span>
                ) : null}
              </div>

              {(member.tierId === 'basic' ||
                member.tierId === 'vip-monthly' ||
                member.tierId === 'vip-yearly' ||
                member.tierId === 'vip-lifetime') &&
              member.referralCode ? (
                <>
                  {member.vipRenewalStatus === 'paused' ? (
                    <p className="text-xs leading-relaxed text-[#92400E]">
                      ขณะนี้สิทธิ์รับค่าแนะนำ <strong>10%</strong> กำลัง <strong>พักชั่วคราว</strong> เนื่องจากครบรอบอายุสมาชิกแล้ว · ยอดเดิม{' '}
                      <strong className="tabular-nums">
                        ฿{member.unpaidCommission.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </strong>{' '}
                      และรหัสเดิม <strong>{member.referralCode}</strong> ยังถูกเก็บไว้อย่างปลอดภัย เมื่อกลับมาต่ออายุสมาชิก (พื้นฐาน 99 / VIP 999 / รายปี 6,999 บ.) ด้วยบัญชีเดิมจะเปิดรับค่าแนะนำ 10% ต่อได้ทันทีค่ะ
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-[#59487A]">
                      ใช้รหัสส่วนตัวด้านบนรับค่าแนะนำ <strong>10%</strong> · <strong>ตัดยอดทุกวันสิ้นเดือน</strong> และโอนจ่ายทุก <strong>วันที่ 10 ของเดือนถัดไป</strong> เมื่อยอดครบ <strong>500 บาท</strong> (จ่ายในนามบุคคลธรรมดา วนีย์ณัท เจริญพันธ์ โอนเต็มจำนวน 100% ไม่มีหักภาษี ณ ที่จ่าย · ผู้รับเงินยื่นภาษีประจำปี ภ.ง.ด.90 เองตามกฎหมาย · ยอดไม่ครบ 500 บ. ทบรอบถัดไปอัตโนมัติ)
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
                      จ่ายในนามบุคคลธรรมดา (วนีย์ณัท เจริญพันธ์) · ไม่หักภาษี ณ ที่จ่าย · ยอดโอนสุทธิเข้าบัญชี (100%) ={' '}
                      <strong className="tabular-nums text-[#1E6B3C]">
                        ฿{(member.closedCycleUnpaid ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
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
                        ยอดปิดรอบสิ้นเดือนถึง 500 บาทแล้ว! เตรียมรับโอนเต็มจำนวน 100% รอบวันที่ 10 นี้ค่ะ
                      </p>
                    ) : member.eligibleForPayout ? (
                      <p className="mt-1.5 text-xs font-medium text-[#5B21B6]">
                        ยอดสะสมเดือนนี้ถึง 500 บาทแล้ว ระบบจะตัดยอดสิ้นเดือนและโอนในวันที่ 10 ของเดือนถัดไปค่ะ
                      </p>
                    ) : null}
                  </div>

                  {/* Payout Bank Account Info Form */}
                  <form
                    onSubmit={handleSaveBankInfo}
                    className="space-y-2 border-t border-[#EFEAF9] pt-3"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#3B1F6B]">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>บัญชีธนาคารรับโอนค่าแนะนำ 10% (โอนเต็มจำนวน 100%)</span>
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
                        value={taxAddress}
                        onChange={(e) => setTaxAddress(e.target.value)}
                        placeholder="ที่อยู่ติดต่อสำหรับบันทึกหลังบ้าน (ไม่บังคับ)"
                        className="h-9 rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-xs text-[#241442]"
                      />
                    </div>
                    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#E5DDF5] bg-[#FAF8FF] p-2.5 text-[11px] leading-relaxed text-[#3B2A5A]">
                      <input
                        type="checkbox"
                        checked={acceptedBankPdpa}
                        onChange={(e) => {
                          setAcceptedBankPdpa(e.target.checked);
                          if (e.target.checked) setBankError('');
                        }}
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#4C1D95]"
                      />
                      <span>
                        ยืนยันว่าข้าพเจ้ามีอายุ <strong>20 ปีบริบูรณ์ขึ้นไป</strong> และยินยอมให้จัดเก็บข้อมูลบัญชีธนาคาร/ข้อมูลติดต่อเพื่อโอนค่าแนะนำ 10% และจัดทำบัญชีหลังบ้านตาม{' '}
                        <button
                          type="button"
                          onClick={onOpenLegalTerms}
                          className="font-bold text-[#4C1D95] underline hover:text-[#241442]"
                        >
                          นโยบายความเป็นส่วนตัว (PDPA) &amp; ข้อตกลงการใช้งาน
                        </button>
                      </span>
                    </label>
                    {bankError && (
                      <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                        {bankError}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busy || !acceptedBankPdpa}
                        className="h-9 shrink-0 rounded-lg bg-[#4C1D95] px-4 text-xs font-semibold text-white hover:bg-[#3B1578] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        บันทึกข้อมูลบัญชีรับโอน
                      </button>
                    </div>
                    {bankSavedMsg && (
                      <p className="text-xs font-medium text-[#1E6B3C]">{bankSavedMsg}</p>
                    )}
                  </form>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-[#59487A]">
                  สมัครและได้รับการยืนยัน <strong>สมาชิกพื้นฐาน (99 บ./เดือน) หรือ VIP (999 บ./เดือน · 6,999 บ./ปี)</strong> เพื่อปลดล็อกสิทธิ์รับค่าแนะนำ <strong>10%</strong> + ส่วนลดสินค้า/ดูดวง <strong>10%</strong> + แต้มภารกิจ <strong>x2 เท่า</strong> (ตัดยอดสิ้นเดือน โอนเต็ม 100% ทุกวันที่ 10 เมื่อครบ 500 บ. ในนามบุคคลธรรมดา วนีย์ณัท เจริญพันธ์)
                </p>
              )}
            </div>

            {/* Account Security: 6-Digit PIN Management (Mandatory for Basic 99+ & VIP, Optional for Free) */}
            <div className="rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#241442]">
                  <ShieldCheck className="h-4 w-4 text-[#0F6E7A]" />
                  <span>ความปลอดภัยบัญชี (รหัส PIN 6 หลัก)</span>
                </div>
                {member.hasPin ? (
                  <span className="rounded-md bg-[#E9F9EF] px-2 py-0.5 text-[11px] font-semibold text-[#1E6B3C]">
                    เปิดล็อก PIN แล้ว
                  </span>
                ) : member.tierId !== 'free' ? (
                  <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                    แนะนำให้ตั้ง PIN 6 หลักทันที
                  </span>
                ) : (
                  <span className="rounded-md bg-[#F3EEFC] px-2 py-0.5 text-[11px] font-semibold text-[#59487A]">
                    ยังไม่ตั้ง PIN (ตั้งฟรีได้)
                  </span>
                )}
              </div>

              <p className="text-xs leading-relaxed text-[#59487A]">
                {member.hasPin
                  ? 'บัญชีของคุณได้รับการปกป้องด้วยรหัส PIN ส่วนตัว 6 หลัก ผู้อื่นไม่สามารถนำเบอร์โทรไปแอบอ้างเข้าใช้งานแทนได้ค่ะ'
                  : 'ตั้งรหัส PIN ตัวเลข 6 หลักส่วนตัว (ฟรี 0 บาท) เพื่อป้องกันผู้อื่นนำเบอร์โทรไปเข้าใช้งานสิทธิ์สมาชิกหรือดูยอดสะสมแทนคุณ'}
              </p>

              {accountPinSuccess && (
                <p className="rounded-lg bg-[#E9F9EF] px-3 py-2 text-xs font-semibold text-[#1E6B3C]">
                  {accountPinSuccess}
                </p>
              )}

              {!showAccountPinForm ? (
                <button
                  type="button"
                  onClick={() => {
                    setAccountPinError('');
                    setAccountPinSuccess('');
                    setShowAccountPinForm(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CFC0EE] bg-white px-3.5 text-xs font-bold text-[#4C1D95] hover:bg-[#F3EEFC]"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>{member.hasPin ? 'เปลี่ยนรหัส PIN 6 หลัก' : 'ตั้งรหัส PIN 6 หลักตอนนี้'}</span>
                </button>
              ) : (
                <form
                  onSubmit={handleSaveAccountPin}
                  className="space-y-2.5 rounded-xl border border-[#DFD2F7] bg-white p-3.5"
                >
                  {member.hasPin && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#3B1F6B]">
                        รหัส PIN เดิม (6 หลัก) *
                      </label>
                      <input
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={6}
                        value={accountCurrentPin}
                        onChange={(e) => setAccountCurrentPin(handleDigitsOnly(e.target.value))}
                        placeholder="••••••"
                        className="mt-1 h-10 w-full rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-center font-display text-base font-bold tracking-[0.4em] text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#3B1F6B]">
                        รหัส PIN ใหม่ (6 หลัก) *
                      </label>
                      <input
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={6}
                        value={accountNewPin}
                        onChange={(e) => setAccountNewPin(handleDigitsOnly(e.target.value))}
                        placeholder="••••••"
                        className="mt-1 h-10 w-full rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-center font-display text-base font-bold tracking-[0.4em] text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#3B1F6B]">
                        ยืนยัน PIN ใหม่อีกครั้ง *
                      </label>
                      <input
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={6}
                        value={accountConfirmPin}
                        onChange={(e) => setAccountConfirmPin(handleDigitsOnly(e.target.value))}
                        placeholder="••••••"
                        className="mt-1 h-10 w-full rounded-lg border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-center font-display text-base font-bold tracking-[0.4em] text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPin((s) => !s)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#59487A] hover:text-[#241442]"
                    >
                      {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{showPin ? 'ซ่อนตัวเลข' : 'แสดงตัวเลข'}</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAccountPinForm(false);
                          setAccountPinError('');
                        }}
                        className="h-9 rounded-lg px-3 text-xs font-semibold text-[#59487A] hover:bg-[#F3EEFC]"
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="submit"
                        disabled={accountPinBusy}
                        className="h-9 rounded-lg bg-[#0F6E7A] px-4 text-xs font-bold text-white hover:bg-[#0B5560] disabled:opacity-60"
                      >
                        {accountPinBusy ? 'กำลังบันทึก...' : 'บันทึกรหัส PIN'}
                      </button>
                    </div>
                  </div>
                  {accountPinError && (
                    <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                      {accountPinError}
                    </p>
                  )}
                </form>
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
            {promptNotice ? (
              <div className="rounded-xl border border-[#C6E8EC] bg-[#EFFAFB] p-3.5 text-xs leading-relaxed text-[#155E6B]">
                <p className="font-bold text-[#114B55]">
                  ล็อกอินง่ายๆ ด้วยเบอร์โทรศัพท์ (ไม่ต้องกรอกข้อมูลเยอะ · ไม่ต้องจำรหัสผ่าน)
                </p>
                <p className="mt-1">{promptNotice}</p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E6DCF7] bg-[#FAF7FF] p-3.5 text-xs leading-relaxed text-[#4C3D7A]">
                <p className="font-bold text-[#3B1578]">
                  สมาชิกฟรีล็อกอินด้วยเบอร์โทรศัพท์ · ใช้งานฟรีได้ 7 วันหลังลงทะเบียน
                </p>
                <p className="mt-1">
                  รับแต้มต้อนรับทันที <strong>300 แต้ม</strong> · เขย่าเซียมซีฟรีวันละ 3 ครั้ง (7 วัน) + เปิดไพ่จิตเดิมแท้ 1 ใบฟรีวันละ 1 ครั้ง (7 วัน) ค่ะ
                </p>
              </div>
            )}

            {loginStage === 'identifier' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#3B1F6B]">
                    เบอร์โทรศัพท์ *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoFocus
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="เช่น 081-234-5678"
                    className="mt-1.5 h-12 w-full rounded-xl border-2 border-[#D4C7F4] bg-[#FAF8FF] px-4 text-base font-semibold text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#645382]">
                    หากยังไม่เคยสมัคร ระบบจะเปิดบัญชีสมาชิกฟรีให้อัตโนมัติทันที · สมาชิก 99 บ. / VIP จะมีขั้นตอนกรอกรหัส PIN 6 หลักถัดไปค่ะ
                  </p>
                </div>

                {isRefLockedByLink ? (
                  <div className="rounded-xl border border-[#C8B5F2] bg-[#F5F0FF] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#3B1F6B]">
                        <Lock className="h-3.5 w-3.5 text-[#6D28D9]" />
                        <span>รหัสผู้แนะนำ (ผูกติดจากลิงก์แชร์)</span>
                      </label>
                      <span className="text-[11px] font-semibold text-[#5B21B6]">
                        ล็อกอัตโนมัติ
                      </span>
                    </div>
                    <input
                      type="text"
                      value={lockedLinkRefCode}
                      readOnly
                      aria-readonly="true"
                      className="mt-1.5 h-10 w-full cursor-not-allowed rounded-lg border border-[#D4C5F5] bg-white/80 px-3.5 font-display text-sm font-extrabold tracking-wider uppercase text-[#3B1578] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[#59487A]">
                      คุณเปิดแอปผ่านลิงก์แนะนำของรหัส <strong>{lockedLinkRefCode}</strong> ระบบผูกสิทธิ์ให้อัตโนมัติและไม่สามารถลบหรือแก้ไขได้ค่ะ
                    </p>
                  </div>
                ) : showRefField ? (
                  <div>
                    <label className="block text-xs font-medium text-[#3B1F6B]">
                      รหัสผู้แนะนำจากเพื่อน (ตัวเลข · ไม่บังคับ)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={refInput}
                      onChange={(e) => setRefInput(e.target.value.trim().toUpperCase())}
                      placeholder="กรอกรหัสตัวเลข เช่น 0001 หรือ 23, 599 (ถ้ามี)"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm uppercase text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[#645382]">
                      พิมพ์เฉพาะตัวเลขได้เลย เช่น พิมพ์ 23 ระบบจะเข้าใจตรงกันว่าเป็นรหัส 0023 ค่ะ
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowRefField(true)}
                    className="text-xs font-semibold text-[#6D28D9] underline hover:text-[#4C1D95]"
                  >
                    + มีรหัสผู้แนะนำจากเพื่อน? (กดเพื่อกรอกเพิ่มเติม)
                  </button>
                )}

                {/* Age 18+ & PDPA / Disclaimer Consent Checkbox */}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] p-3 text-[11px] leading-relaxed text-[#3B2A5A]">
                  <input
                    type="checkbox"
                    checked={acceptedTerms18}
                    onChange={(e) => setAcceptedTerms18(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#4C1D95]"
                  />
                  <span>
                    ข้าพเจ้ายืนยันว่ามีอายุ <strong>18 ปีขึ้นไป</strong> และยินยอมให้จัดเก็บข้อมูลตาม{' '}
                    {onOpenLegalTerms ? (
                      <button
                        type="button"
                        onClick={onOpenLegalTerms}
                        className="font-bold text-[#4C1D95] underline hover:text-[#6D28D9]"
                      >
                        นโยบายความเป็นส่วนตัว (PDPA) และข้อตกลงการใช้งาน
                      </button>
                    ) : (
                      <strong>นโยบายความเป็นส่วนตัว (PDPA) และข้อตกลงการใช้งาน</strong>
                    )}{' '}
                    พร้อมรับทราบว่าคำทำนายและข้อความโค้ชชิ่งเป็นแนวทางปรัชญาและจิตวิทยาเพื่อพัฒนาตนเอง (วิจารณญาณส่วนบุคคล)
                  </span>
                </label>
              </div>
            ) : loginStage === 'pin-verify' ? (
              <div className="space-y-3.5 rounded-xl border-2 border-[#D4C7F4] bg-[#FAF8FF] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4C1D95] text-[#FFE89E]">
                      <Lock className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#241442]">
                        ยืนยันตัวตนด้วยรหัส PIN 6 หลัก
                      </p>
                      <p className="text-[11px] text-[#59487A]">
                        บัญชี: <strong>{pinMaskedName || phoneInput}</strong> ({phoneInput})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetPinStep}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#5B21B6] hover:bg-white"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>เปลี่ยนเบอร์</span>
                  </button>
                </div>

                {pinLocked ? (
                  <div className="space-y-2.5 rounded-xl border-2 border-[#F5B7B1] bg-[#FFF5F5] p-3.5 text-xs leading-relaxed text-[#7F1D1D]">
                    <p className="font-extrabold text-[#991B1B]">
                      บัญชีถูกล็อกชั่วคราว · ระบบปลดล็อกรีเซ็ต PIN ภายใน 24 ชั่วโมง
                    </p>
                    <p>
                      เนื่องจากมีการกรอกรหัส PIN ผิดติดกันเกินกำหนด ระบบได้ส่งการแจ้งเตือนถึงท่านอาจารย์ในระบบหลังบ้านเรียบร้อยแล้ว เพื่อดำเนินการปลดล็อกและรีเซ็ต PIN ให้คุณภายใน <strong>24 ชั่วโมง</strong> ค่ะ
                    </p>
                    <a
                      href="https://lin.ee/5DMZK1r"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F6E7A] px-3.5 text-xs font-bold text-white hover:bg-[#0B5560]"
                    >
                      <span>ทัก LINE @jitdermtae แจ้งอาจารย์ปลดล็อกด่วน</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-[#3B1F6B]">
                          กรอกรหัส PIN ส่วนตัว 6 หลัก *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowPin((s) => !s)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#59487A] hover:text-[#241442]"
                        >
                          {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          <span>{showPin ? 'ซ่อน' : 'แสดงตัวเลข'}</span>
                        </button>
                      </div>
                      <input
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        autoFocus
                        value={pinInput}
                        onChange={(e) => setPinInput(handleDigitsOnly(e.target.value))}
                        placeholder="••••••"
                        className="mt-1.5 h-12 w-full rounded-xl border-2 border-[#C8B9EE] bg-white px-4 text-center font-display text-xl font-extrabold tracking-[0.45em] text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                      />
                    </div>

                    {resetRequestMsg && (
                      <div className="rounded-lg border border-[#B7E4C7] bg-[#ECFDF3] px-3 py-2 text-[11px] font-semibold leading-relaxed text-[#14532D]">
                        {resetRequestMsg}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[#59487A]">
                      <button
                        type="button"
                        disabled={resetRequestBusy}
                        onClick={handleRequestPinReset}
                        className="font-bold text-[#7A1FA2] underline hover:text-[#5B21B6] disabled:opacity-60"
                      >
                        {resetRequestBusy
                          ? 'กำลังส่งแจ้งเตือนอาจารย์...'
                          : 'ลืมรหัส PIN? กดแจ้งอาจารย์ขอรีเซ็ตภายใน 24 ชม.'}
                      </button>
                      <a
                        href="https://lin.ee/5DMZK1r"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0F6E7A] underline"
                      >
                        ทัก LINE @jitdermtae
                      </a>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3.5 rounded-xl border-2 border-[#7ED0D8] bg-[#ECF9FA] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F6E7A] text-[#FFE89E]">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#0E3F47]">
                        ตั้งรหัส PIN ส่วนตัว 6 หลัก (ครั้งแรกครั้งเดียว)
                      </p>
                      <p className="text-[11px] text-[#1D5B65]">
                        บัญชีสมาชิก: <strong>{pinMaskedName || phoneInput}</strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetPinStep}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F6E7A] hover:bg-white"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>เปลี่ยนเบอร์</span>
                  </button>
                </div>

                <p className="text-[11px] leading-relaxed text-[#144B54]">
                  เพื่อความปลอดภัยของสิทธิ์สมาชิก 99 บาท / VIP และยอดสะสมของคุณ กรุณาตั้งรหัสตัวเลข 6 หลักที่จำง่าย (ใช้งานฟรี ไม่มีค่าใช้จ่าย SMS) เพื่อป้องกันผู้อื่นนำเบอร์โทรไปเข้าใช้งานแทนค่ะ
                </p>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#0E3F47]">
                      ตั้งรหัส PIN 6 หลัก *
                    </label>
                    <input
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      autoFocus
                      value={pinInput}
                      onChange={(e) => setPinInput(handleDigitsOnly(e.target.value))}
                      placeholder="••••••"
                      className="mt-1 h-11 w-full rounded-xl border-2 border-[#8AD3DC] bg-white px-3 text-center font-display text-lg font-extrabold tracking-[0.4em] text-[#113940] focus:border-[#0F6E7A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#0E3F47]">
                      ยืนยัน PIN อีกครั้ง *
                    </label>
                    <input
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      value={confirmPinInput}
                      onChange={(e) => setConfirmPinInput(handleDigitsOnly(e.target.value))}
                      placeholder="••••••"
                      className="mt-1 h-11 w-full rounded-xl border-2 border-[#8AD3DC] bg-white px-3 text-center font-display text-lg font-extrabold tracking-[0.4em] text-[#113940] focus:border-[#0F6E7A] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F6E7A] hover:underline"
                >
                  {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showPin ? 'ซ่อนตัวเลข PIN' : 'แสดงตัวเลข PIN'}</span>
                </button>
              </div>
            )}

            {error && (
              <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                {error}
              </p>
            )}

            {!(loginStage === 'pin-verify' && pinLocked) && (
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#4C1D95] text-sm font-bold text-white shadow-xs hover:bg-[#3B1578] disabled:opacity-60"
              >
                {busy
                  ? 'กำลังดำเนินการ...'
                  : loginStage === 'pin-verify'
                    ? 'ยืนยันรหัส PIN และเข้าสู่ระบบ'
                    : loginStage === 'pin-setup'
                      ? 'บันทึกรหัส PIN 6 หลัก และเข้าสู่ระบบ'
                      : 'เข้าสู่ระบบ / สมัครฟรีด้วยเบอร์โทร'}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};

