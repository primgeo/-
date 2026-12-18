import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, Info, X } from 'lucide-react';
import { PointsTransaction } from '../types/jitdermtae';

interface PointsHistoryModalProps {
  isOpen: boolean;
  points: number;
  membershipLabel: string;
  transactions: PointsTransaction[];
  onClose: () => void;
}

export const PointsHistoryModal: React.FC<PointsHistoryModalProps> = ({
  isOpen,
  points,
  membershipLabel,
  transactions,
  onClose,
}) => {
  if (!isOpen) return null;

  const redeemableBaht = Math.floor(points / 100);
  const remainderPoints = points % 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="แต้มสะสมและประวัติการใช้งาน"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0D30]/60 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#DFD2F7] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAE2F8] bg-[#3B1F6B] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/12 text-[#F8DC88]">
              <Coins className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                แต้มสะสม &amp; ประวัติการใช้แต้ม
              </h2>
              <p className="text-xs text-[#E3D4FA]">{membershipLabel}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่างแต้มสะสม"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Balance Card */}
          <div className="rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#6D28D9]">แต้มสะสมคงเหลือปัจจุบัน</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold tabular-nums text-[#241442]">
                    {points.toLocaleString('th-TH')}
                  </span>
                  <span className="text-sm font-medium text-[#59487A]">แต้ม</span>
                </div>
              </div>
              <div className="rounded-xl border border-[#E5DDF5] bg-white px-4 py-2.5 text-right">
                <p className="text-[11px] text-[#645382]">มูลค่าส่วนลดที่ใช้ได้ตอนนี้</p>
                <p className="font-display text-xl font-bold tabular-nums text-[#4C1D95]">
                  ฿{redeemableBaht.toLocaleString('th-TH')}
                </p>
                {remainderPoints > 0 && (
                  <p className="text-[10px] text-[#7D6C9E]">
                    (สะสมอีก {100 - remainderPoints} แต้ม ครบเพิ่มอีก 1 บาท)
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Official Points Rules */}
          <div className="rounded-2xl border border-[#EAE2F8] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#3B1F6B]">
              <Info className="h-4 w-4 text-[#6D28D9]" />
              <span>กติกาการใช้งาน &amp; การใช้แต้มสะสมจิตเดิมแท้</span>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#4E3E6E]">
              <li>
                • <strong>สมาชิกฟรี (ล็อกอินด้วยเบอร์โทรศัพท์):</strong> ใช้งานสิทธิ์ระดับสมาชิกฟรีได้ <strong>7 วันหลังลงทะเบียน</strong> รับแต้มต้อนรับ <strong>300 แต้ม</strong> เขย่าเซียมซีเลขศาสตร์ฟรี <strong>วันละ 3 ครั้ง (7 วัน)</strong> และเปิดไพ่ 1 ใบฟรีวันละ 1 ครั้ง (7 วัน)
              </li>
              <li>
                • <strong>100 แต้ม เท่ากับ 1 บาท</strong> สามารถนำมาใช้เป็นส่วนลดเพิ่มเติมในการจองดูดวงส่วนตัว หรือสั่งซื้อสินค้า (Ebook และชุดไพ่)
              </li>
              <li>
                • <strong>ใช้แต้มเขย่าเซียมซีเลขศาสตร์เพิ่ม:</strong> เมื่อสิทธิ์ฟรีประจำวันหมด ใช้ <strong>30 แต้ม / 1 ครั้ง</strong>
              </li>
              <li>
                • <strong>ใช้แต้มเปิดไพ่จิตเดิมแท้ 1 ใบเพิ่ม:</strong> เมื่อสิทธิ์ประจำวันหมดหรือครบ 7 วัน ใช้ <strong>50 แต้ม / 1 ครั้ง</strong>
              </li>
              <li>
                • <strong>ใช้แต้มเปิดไพ่จิตเดิมแท้ 3 ใบเพิ่ม:</strong> เมื่อสิทธิ์ประจำวันหมดหรือครบ 7 วัน ใช้ <strong>100 แต้ม / 1 ครั้ง</strong>
              </li>
              <li>
                • <strong>ชวนเพื่อนติดตั้งแอป &amp; ลงทะเบียน (แม้สมัครฟรี):</strong> รับ <strong>+100 แต้ม</strong> อัตโนมัติภายใน 3–5 นาที
              </li>
              <li>• แต้มสะสม<strong>ไม่สามารถแลกเปลี่ยนหรือถอนเป็นเงินสดได้</strong></li>
              <li>
                • หลังจากนำแต้มไปใช้เป็นส่วนลดหรือแลกสิทธิ์ในกิจกรรม แต้มสะสมจะลดลงจากยอดคงเหลือตามจริงทันที
              </li>
            </ul>

            <div className="mt-4 border-t border-[#EAE2F8] pt-3.5">
              <p className="text-sm font-bold text-[#3B1F6B]">
                สรุปสิทธิ์สมาชิกแต่ละระดับ:
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#4E3E6E]">
                <li>• <strong>สมาชิกฟรี (ใช้งานได้ 7 วันหลังลงทะเบียน):</strong> ล็อกอินด้วยเบอร์โทร · รับ 300 แต้ม · เขย่าเซียมซี 3 ครั้ง/วัน (7 วัน) · ไพ่ 1 ใบฟรี 7 วัน · ทดลองวงแสงลมหายใจ 3 ครั้ง · คลังความรู้บทนำ+บทที่ 1</li>
                <li>• <strong>พื้นฐาน (99 บ./เดือน):</strong> รับ 1,000 แต้ม · ส่วนลด 10% · ค่าแนะนำ 10% · แต้ม x2 · เซียมซีไม่จำกัด · ไพ่ 1 ใบทุกวัน (หมวดหลัก) · ทดลองไพ่ 3 ใบ 7 วัน · วงแสง 7 ครั้ง · คลังความรู้ 11 บท</li>
                <li>• <strong>VIP รายเดือน (999 บ./เดือน):</strong> รับ 2,000 แต้ม · ฟรี Ebook เล่ม 1 · ดูดวง “ยิปซีโค้ช” ฟรี 1 ครั้ง (45–60 นาที) · ปลดล็อกทุกการดูดวง (1/3 ใบเจาะจงคำถาม) + วงแสง 99 ชุดไม่จำกัด · ส่วนลด 10% · แต้ม x2 · ค่าแนะนำ 10%</li>
                <li>• <strong>VIP รายปี (6,999 บ./ปี):</strong> รับ 5,000 แต้ม · ฟรี Ebook ครบชุดเล่ม 1–4 · ดูดวง “ยิปซีโค้ช” ฟรีเดือนละ 1 ครั้ง นาน 1 ปี (45–60 นาที) · ปลดล็อกครบตลอดปี · ส่วนลด 10% · แต้ม x2 · ค่าแนะนำ 10%</li>
              </ul>
            </div>
          </div>

          {/* Transaction History */}
          <div>
            <h3 className="text-sm font-bold text-[#241442]">
              ประวัติการได้รับและการใช้แต้ม ({transactions.length} รายการ)
            </h3>

            {transactions.length === 0 ? (
              <p className="mt-3 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4 text-center text-xs text-[#645382]">
                ยังไม่มีประวัติการใช้แต้ม
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {transactions.map((tx) => {
                  const isEarn = tx.type === 'earn';
                  return (
                    <div
                      key={tx.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] px-4 py-3"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            isEarn
                              ? 'bg-[#E9F9EF] text-[#1E6B3C]'
                              : 'bg-[#FEF2F2] text-[#B91C1C]'
                          }`}
                        >
                          {isEarn ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#241442]">{tx.title}</p>
                          <p className="text-xs text-[#59487A]">{tx.detail}</p>
                          <p className="mt-0.5 text-[11px] text-[#8A7AA8]">{tx.timestampLabel}</p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`font-display text-sm font-bold tabular-nums ${
                            isEarn ? 'text-[#1E6B3C]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {isEarn ? '+' : '-'}
                          {tx.amount.toLocaleString('th-TH')} แต้ม
                        </p>
                        <p className="text-[11px] tabular-nums text-[#6E5C91]">
                          คงเหลือ {tx.balanceAfter.toLocaleString('th-TH')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
