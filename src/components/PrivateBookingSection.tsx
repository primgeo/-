import React, { useState } from 'react';
import { Calendar, Check, Clock, Coins, PhoneCall, X } from 'lucide-react';
import { PRIVATE_PACKAGES } from '../data/catalogData';
import { MembershipTier, PrivatePackage } from '../types/jitdermtae';
import { PaymentInfoCard } from './PaymentInfoCard';

interface PrivateBookingSectionProps {
  availablePoints: number;
  membershipTierId: MembershipTier['id'];
  onBookingConfirmed: (
    pkg: PrivatePackage,
    customerName: string,
    pointsUsed: number,
    finalPrice: number,
    bookingRef: string,
  ) => void;
}

export const PrivateBookingSection: React.FC<PrivateBookingSectionProps> = ({
  availablePoints,
  membershipTierId,
  onBookingConfirmed,
}) => {
  const [selectedPkg, setSelectedPkg] = useState<PrivatePackage | null>(null);
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('10:00 – 11:30 น.');
  const [topic, setTopic] = useState('');
  const [usePoints, setUsePoints] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedInfo, setConfirmedInfo] = useState<{
    ref: string;
    finalPrice: number;
  } | null>(null);

  const vipRate =
    membershipTierId === 'vip-lifetime'
      ? 0.3
      : membershipTierId === 'vip-yearly'
        ? 0.2
        : membershipTierId === 'vip-monthly'
          ? 0.1
          : 0;

  const openModal = (pkg: PrivatePackage) => {
    setSelectedPkg(pkg);
    setFormError('');
    setConfirmedInfo(null);
    setUsePoints(false);
  };

  const closeModal = () => {
    setSelectedPkg(null);
    setFormError('');
    setUsePoints(false);
  };

  const modalVipDiscount = selectedPkg ? Math.round(selectedPkg.price * vipRate) : 0;
  const modalAfterVip = selectedPkg ? Math.max(0, selectedPkg.price - modalVipDiscount) : 0;
  const maxRedeemablePoints = Math.min(
    Math.floor(availablePoints / 100) * 100,
    modalAfterVip * 100,
  );
  const modalPointsDiscount = usePoints ? Math.floor(maxRedeemablePoints / 100) : 0;
  const modalFinalPrice = Math.max(0, modalAfterVip - modalPointsDiscount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    if (!name.trim() || !contactInfo.trim() || !preferredDate) {
      setFormError('กรุณากรอกชื่อ ช่องทางติดต่อ (เบอร์โทร หรือ LINE ID) และวันที่สะดวก');
      return;
    }

    setSubmitting(true);
    setFormError('');
    const pointsUsed = usePoints ? maxRedeemablePoints : 0;

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: selectedPkg.id,
          packageTitle: selectedPkg.title,
          duration: selectedPkg.duration,
          customerName: name.trim(),
          customerContact: contactInfo.trim(),
          preferredDate,
          preferredSlot,
          topic: topic.trim(),
          originalPrice: selectedPkg.price,
          vipDiscount: modalVipDiscount,
          pointsUsed,
        }),
      });
      const data = (await res.json()) as {
        bookingRef?: string;
        finalPrice?: number;
        error?: string;
      };
      if (!res.ok || !data.bookingRef) {
        setFormError(data.error || 'ไม่สามารถส่งคำขอจองคิวได้ กรุณาลองใหม่');
        return;
      }

      const finalPaid = data.finalPrice ?? modalFinalPrice;
      setConfirmedInfo({ ref: data.bookingRef, finalPrice: finalPaid });
      onBookingConfirmed(selectedPkg, name.trim(), pointsUsed, finalPaid, data.bookingRef);
      setName('');
      setContactInfo('');
      setPreferredDate('');
      setTopic('');
      setUsePoints(false);
    } catch {
      setFormError('ไม่สามารถเชื่อมต่อระบบจองคิวได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="private-reading" className="prism-section-backdrop scroll-mt-28 border-b border-[#CFC9EC] py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#3948B3]">
            สนทนาแบบส่วนตัว 1 ต่อ 1 · เก็บความลับทุกประเด็นอย่างเคร่งครัด
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
            ดูดวงส่วนตัว กับอาจารย์
          </h2>
          <p className="mt-2 text-base text-[#4B4376]">
            พื้นที่ปลอดภัยสำหรับการพูดคุยเจาะลึกสถานการณ์ชีวิต พร้อมแนวทางปรับมุมมองใจให้กลับมาสงบและชัดเจน (สามารถใช้แต้มสะสม 100 แต้ม = 1 บาท เป็นส่วนลดเพิ่มเติมได้)
          </p>
        </div>

        <div className="mt-9 grid gap-6 lg:grid-cols-3">
          {PRIVATE_PACKAGES.map((pkg) => (
            <article
              key={pkg.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-7 ${
                pkg.recommended
                  ? 'prism-dark-surface border-[#8FD4DD]/40 text-white shadow-md'
                  : 'border-[#DCD7F2] bg-white text-[#1F1947]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={
                      pkg.recommended ? 'font-medium text-[#F8DC88]' : 'font-medium text-[#6D28D9]'
                    }
                  >
                    {pkg.recommended ? 'แพ็กเกจแนะนำ' : 'นัดหมายส่วนตัว'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 tabular-nums ${
                      pkg.recommended ? 'text-white/80' : 'text-[#645382]'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {pkg.duration}
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-bold leading-snug">{pkg.title}</h3>
                <p
                  className={`mt-2 text-sm leading-relaxed ${
                    pkg.recommended ? 'text-white/85' : 'text-[#59487A]'
                  }`}
                >
                  {pkg.subtitle}
                </p>

                <div
                  className={`mt-5 flex items-center gap-2 border-y py-3 text-xs ${
                    pkg.recommended
                      ? 'border-white/15 text-white/85'
                      : 'border-[#EFEAF9] text-[#59487A]'
                  }`}
                >
                  <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                  <span>{pkg.method}</span>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm">
                  {pkg.includes.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          pkg.recommended ? 'text-[#F8DC88]' : 'text-[#5B21B6]'
                        }`}
                      />
                      <span className={pkg.recommended ? 'text-white/90' : 'text-[#3B2A5A]'}>
                        {inc}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-current/10">
                <div className="flex items-baseline justify-between">
                  <span
                    className={`text-xs ${pkg.recommended ? 'text-white/75' : 'text-[#645382]'}`}
                  >
                    ค่าครู / ต่อครั้ง
                  </span>
                  <span
                    className={`font-display text-2xl font-bold tabular-nums ${
                      pkg.recommended ? 'text-[#F8DC88]' : 'text-[#241442]'
                    }`}
                  >
                    ฿{pkg.price.toLocaleString('th-TH')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openModal(pkg)}
                  className={`mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all ${
                    pkg.recommended
                      ? 'bg-[#E8F8FA] text-[#175561] hover:bg-white'
                      : 'prism-gradient-btn text-white'
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  <span>จองคิวดูดวงส่วนตัว</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Private Booking Modal */}
      {selectedPkg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0D30]/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DFD2F7] bg-white p-6 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-[#EFEAF9] pb-4">
              <div>
                <p className="text-xs font-medium text-[#6D28D9]">จองคิวดูดวงส่วนตัวกับอาจารย์</p>
                <h3 id="booking-modal-title" className="mt-1 text-lg font-bold text-[#241442]">
                  {selectedPkg.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#645382]">
                  {selectedPkg.duration} · ค่าครูปกติ ฿{selectedPkg.price.toLocaleString('th-TH')}
                </p>
              </div>
              <button
                type="button"
                aria-label="ปิดหน้าต่าง"
                onClick={closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#59487A] hover:bg-[#F3EEFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmedInfo ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1FBF4] text-[#1E6B3C]">
                  <Check className="h-6 w-6" />
                </div>
                <h4 className="mt-4 text-lg font-bold text-[#241442]">
                  ส่งคำขอจองคิวเรียบร้อยแล้ว
                </h4>
                <p className="mt-1 text-sm text-[#59487A]">
                  รหัสอ้างอิงการจอง:{' '}
                  <span className="font-semibold tabular-nums text-[#4C1D95]">
                    {confirmedInfo.ref}
                  </span>
                </p>
                <p className="mt-1 text-xs font-semibold tabular-nums text-[#241442]">
                  ยอดค่าครูสุทธิ: ฿{confirmedInfo.finalPrice.toLocaleString('th-TH')}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#645382]">
                  สามารถโอนค่าครูผ่านบัญชีธนาคารไทยพาณิชย์หรือสแกน QR พร้อมเพย์ด้านล่าง แล้วแจ้งรหัสจอง{' '}
                  <strong className="text-[#4C1D95]">{confirmedInfo.ref}</strong> ทาง LINE เพื่อให้ทีมงานยืนยันตารางเวลา
                </p>
                <div className="mt-4 text-left">
                  <PaymentInfoCard amount={confirmedInfo.finalPrice} compact />
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-[#4C1D95] px-6 text-sm font-semibold text-white hover:bg-[#3B1578]"
                >
                  กลับสู่หน้าหลัก
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    ชื่อ-นามสกุล หรือ ชื่อเล่น *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น คุณพลอยใส"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    เบอร์โทรศัพท์ หรือ LINE ID *
                  </label>
                  <input
                    type="text"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="เช่น 08x-xxx-xxxx หรือ @lineid"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3B1F6B]">
                      วันที่สะดวก *
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3B1F6B]">
                      ช่วงเวลาที่สะดวก
                    </label>
                    <select
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    >
                      <option>10:00 – 11:30 น.</option>
                      <option>13:30 – 15:00 น.</option>
                      <option>16:00 – 17:30 น.</option>
                      <option>19:30 – 21:00 น.</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3B1F6B]">
                    หัวข้อที่อยากปรึกษาเพิ่มเติม (ไม่บังคับ)
                  </label>
                  <textarea
                    rows={3}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="เช่น การตัดสินใจเปลี่ยนงาน ความสัมพันธ์ หรือวันเดือนปีเกิดและเวลาเกิด"
                    className="mt-1.5 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Points Redemption (100 points = 1 baht) & VIP Summary */}
                <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4 space-y-2.5">
                  {maxRedeemablePoints >= 100 && (
                    <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#241442]">
                        <input
                          type="checkbox"
                          checked={usePoints}
                          onChange={(e) => setUsePoints(e.target.checked)}
                          className="h-4 w-4 accent-[#4C1D95]"
                        />
                        <Coins className="h-3.5 w-3.5 text-[#C28A00]" />
                        ใช้แต้มสะสม {maxRedeemablePoints.toLocaleString('th-TH')} แต้ม (100 แต้ม = 1 บาท)
                      </span>
                      <span className="font-semibold tabular-nums text-[#1E6B3C]">
                        -฿{Math.floor(maxRedeemablePoints / 100).toLocaleString('th-TH')}
                      </span>
                    </label>
                  )}

                  <div className="space-y-1 border-t border-[#E5DDF5] pt-2 text-xs">
                    <div className="flex justify-between text-[#59487A]">
                      <span>ค่าครูปกติ</span>
                      <span className="tabular-nums">฿{selectedPkg.price.toLocaleString('th-TH')}</span>
                    </div>
                    {modalVipDiscount > 0 && (
                      <div className="flex justify-between text-[#6D28D9]">
                        <span>ส่วนลดสมาชิก VIP ({Math.round(vipRate * 100)}%)</span>
                        <span className="tabular-nums">-฿{modalVipDiscount.toLocaleString('th-TH')}</span>
                      </div>
                    )}
                    {modalPointsDiscount > 0 && (
                      <div className="flex justify-between text-[#1E6B3C]">
                        <span>ส่วนลดแต้มสะสม</span>
                        <span className="tabular-nums">-฿{modalPointsDiscount.toLocaleString('th-TH')}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 text-sm font-bold text-[#241442]">
                      <span>ยอดค่าครูสุทธิ</span>
                      <span className="tabular-nums text-[#4C1D95]">
                        ฿{modalFinalPrice.toLocaleString('th-TH')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* SCB Bank & PromptPay QR Payment Info */}
                <PaymentInfoCard amount={modalFinalPrice} compact />

                {formError && (
                  <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="h-11 rounded-xl border border-[#DDD2F4] px-4 text-sm font-medium text-[#59487A] hover:bg-[#FAF8FF]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 rounded-xl bg-[#F5C542] px-6 text-sm font-semibold text-[#241442] hover:bg-[#EAB62B] disabled:opacity-60"
                  >
                    {submitting ? 'กำลังส่งคำขอ...' : 'ยืนยันการจองคิว'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

