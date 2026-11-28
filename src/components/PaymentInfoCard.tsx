import React, { useState } from 'react';
import { Building2, Check, Copy, QrCode } from 'lucide-react';
import { PAYMENT_ACCOUNT_INFO } from '../data/assets';

interface PaymentInfoCardProps {
  amount?: number;
  compact?: boolean;
}

export const PaymentInfoCard: React.FC<PaymentInfoCardProps> = ({
  amount,
  compact = false,
}) => {
  const [copiedKey, setCopiedKey] = useState<'account' | 'promptpay' | null>(null);

  const handleCopy = (key: 'account' | 'promptpay', value: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => undefined);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  return (
    <div className="rounded-xl border border-[#DFD2F7] bg-white p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2 border-b border-[#EFEAF9] pb-2.5">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#4C1D95]" />
          <span className="text-xs font-bold text-[#241442]">
            ช่องทางการชำระเงิน ({PAYMENT_ACCOUNT_INFO.bankName})
          </span>
        </div>
        {typeof amount === 'number' && amount > 0 && (
          <span className="font-display text-sm font-bold tabular-nums text-[#4C1D95]">
            ฿{amount.toLocaleString('th-TH')}
          </span>
        )}
      </div>

      <div
        className={`mt-3 flex gap-3.5 ${
          compact ? 'flex-col sm:flex-row sm:items-center' : 'flex-col sm:flex-row sm:items-start'
        }`}
      >
        {/* Official SCB PromptPay QR Image */}
        <div className="flex shrink-0 flex-col items-center">
          <div
            className={`overflow-hidden rounded-xl border border-[#E5DDF5] bg-white shadow-xs ${
              compact ? 'w-28' : 'w-36'
            }`}
          >
            <img
              src={PAYMENT_ACCOUNT_INFO.qrImageUrl}
              alt="คิวอาร์โค้ดพร้อมเพย์ ธนาคารไทยพาณิชย์ วนีย์ณัท เจริญพันธ์"
              className="h-auto w-full object-contain"
            />
          </div>
          <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#6D28D9]">
            <QrCode className="h-3 w-3" /> สแกนพร้อมเพย์ SCB
          </span>
        </div>

        {/* Account Details + One-Click Copy */}
        <div className="flex-1 space-y-2 text-xs text-[#3B2A5A]">
          <div>
            <p className="text-[11px] text-[#645382]">ธนาคาร</p>
            <p className="font-semibold text-[#241442]">{PAYMENT_ACCOUNT_INFO.bankName}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#645382]">ชื่อบัญชี</p>
            <p className="font-semibold text-[#241442]">{PAYMENT_ACCOUNT_INFO.accountName}</p>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#EAE2F8] bg-[#FAF8FF] px-2.5 py-1.5">
            <div>
              <p className="text-[10px] text-[#645382]">เลขที่บัญชี</p>
              <p className="font-display text-sm font-bold tabular-nums text-[#241442]">
                {PAYMENT_ACCOUNT_INFO.accountNumberFormatted}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('account', PAYMENT_ACCOUNT_INFO.accountNumber)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#DDD2F4] bg-white px-2 text-[11px] font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
            >
              {copiedKey === 'account' ? (
                <>
                  <Check className="h-3 w-3 text-[#1E6B3C]" />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>คัดลอก</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#EAE2F8] bg-[#FAF8FF] px-2.5 py-1.5">
            <div>
              <p className="text-[10px] text-[#645382]">พร้อมเพย์ (PromptPay)</p>
              <p className="font-display text-sm font-bold tabular-nums text-[#4C1D95]">
                {PAYMENT_ACCOUNT_INFO.promptPayFormatted}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('promptpay', PAYMENT_ACCOUNT_INFO.promptPayNumber)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#DDD2F4] bg-white px-2 text-[11px] font-semibold text-[#4C1D95] hover:bg-[#F3EEFC]"
            >
              {copiedKey === 'promptpay' ? (
                <>
                  <Check className="h-3 w-3 text-[#1E6B3C]" />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>คัดลอก</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
