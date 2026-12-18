import React, { useEffect } from 'react';
import { FileCheck2, Scale, ShieldCheck, X } from 'lucide-react';

interface LegalTermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandThai: string;
  contactLineLabel: string;
}

export const FORTUNE_DISCLAIMER_TEXT =
  'คำทำนายและข้อความโค้ชชิ่งเป็นแนวทางปรัชญาและจิตวิทยาเพื่อพัฒนาตนเอง เป็นวิจารณญาณส่วนบุคคล ไม่ใช่การรับประกันผลทางการเงินหรือการรักษาทางการแพทย์';

export const DIGITAL_NO_REFUND_TEXT =
  'สิทธิ์สมาชิกแอป คลังความรู้ และ Ebook เป็นสิทธิ์ดิจิทัล เมื่ออนุมัติเปิดใช้งานแล้วไม่สามารถขอคืนเงินได้ สำหรับคิวดูดวงส่วนตัวสามารถแจ้งเลื่อนคิวล่วงหน้าอย่างน้อย 24 ชั่วโมงผ่านไลน์แอด';

export const LegalTermsModal: React.FC<LegalTermsModalProps> = ({
  isOpen,
  onClose,
  brandThai,
  contactLineLabel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ข้อตกลงการใช้งาน นโยบายความเป็นส่วนตัว PDPA และคำชี้แจง"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#18103D]/60 p-3 backdrop-blur-[3px] sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-[#D4C7F4] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7D] px-5 py-4 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FFE89E]">
              <Scale className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-extrabold text-white sm:text-xl">
                นโยบายความเป็นส่วนตัว (PDPA) &amp; ข้อตกลงการใช้งาน
              </h2>
              <p className="truncate text-xs text-[#E5DCFA]">
                แอปพลิเคชัน {brandThai} (JITDERMTAE) · โดย อาจารย์วนีย์ณัท เจริญพันธ์
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างข้อตกลง"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Legal Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-[#2D2452] sm:px-6">
          {/* 1. Disclaimer */}
          <section className="rounded-2xl border border-[#E2DAF7] bg-[#FAF8FF] p-4">
            <h3 className="font-display text-base font-extrabold text-[#241457]">
              1. คำชี้แจงเรื่องคำทำนายและข้อความโค้ชชิ่ง (Disclaimer)
            </h3>
            <p className="mt-2 font-semibold text-[#3B1578]">
              “{FORTUNE_DISCLAIMER_TEXT}”
            </p>
            <p className="mt-1.5 text-xs text-[#554B80]">
              เนื้อหาทั้งหมดในเซียมซีเลขศาสตร์ ไพ่จิตเดิมแท้ วงแสงลมหายใจ คลังความรู้ และคอร์สพัฒนาตนเอง จัดทำขึ้นเพื่อส่งเสริมสติ มุมมองเชิงบวก และการทบทวนตนเอง ผู้ใช้งานโปรดใช้วิจารณญาณในการตัดสินใจเรื่องสำคัญในชีวิต
            </p>
          </section>

          {/* 2. Age Requirement */}
          <section className="rounded-2xl border border-[#E2DAF7] bg-white p-4">
            <h3 className="font-display text-base font-extrabold text-[#241457]">
              2. เงื่อนไขอายุผู้ใช้งาน (18+ / 20+)
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#3F3568] sm:text-sm">
              <li>
                • <strong>ผู้ใช้งานแอปทั่วไปและสมาชิกฟรี:</strong> กำหนดสำหรับผู้ที่มีอายุ{' '}
                <strong>18 ปีบริบูรณ์ขึ้นไป</strong> (หากอายุต่ำกว่า 18 ปี ควรได้รับความยินยอมและคำแนะนำจากผู้ปกครองก่อนใช้งาน)
              </li>
              <li>
                • <strong>ผู้สมัครสมาชิกแบบชำระเงิน สั่งซื้อสินค้า และผู้เข้าร่วมโปรแกรมรับค่าแนะนำ 10%:</strong>{' '}
                กำหนดเฉพาะผู้ที่มีอายุ <strong>20 ปีบริบูรณ์ขึ้นไป</strong> (บรรลุนิติภาวะตามประมวลกฎหมายแพ่งและพาณิชย์) เพื่อความสมบูรณ์ในการทำธุรกรรมและการรับเงินโอนเข้าบัญชีธนาคารของตนเอง
              </li>
            </ul>
          </section>

          {/* 3. Digital Content No-Refund & Private Reading Reschedule */}
          <section className="rounded-2xl border border-[#F2D383] bg-[#FFFDF4] p-4">
            <h3 className="font-display text-base font-extrabold text-[#78350F]">
              3. เงื่อนไขการชำระเงิน สิทธิ์ดิจิทัล และการเลื่อนคิวดูดวงส่วนตัว
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#5C2D0C] sm:text-sm">
              <li>
                • <strong>สิทธิ์สมาชิกแอปและสินค้าดิจิทัล (สมาชิกพื้นฐาน 99 / VIP รายเดือน 999 / VIP รายปี 6,999 / คลังความรู้ 2027 / Ebook):</strong>{' '}
                เมื่อทีมงานตรวจสอบยอดโอนและอนุมัติเปิดใช้งานสิทธิ์แล้ว <strong>ไม่สามารถขอคืนเงินหรือเปลี่ยนแปลงเป็นเงินสดได้ทุกกรณี</strong>
              </li>
              <li>
                • <strong>สินค้าจัดส่งจริง (ชุดไพ่):</strong> เมื่อจัดส่งแล้วขอสงวนสิทธิ์ไม่รับคืน ยกเว้นกรณีสินค้าชำรุดเสียหายจากการจัดส่ง โดยแจ้งพร้อมภาพ/วิดีโอแกะกล่องภายใน 7 วัน
              </li>
              <li>
                • <strong>กติกาการเลื่อนคิวดูดวงส่วนตัว 1 ต่อ 1:</strong> หากไม่สะดวกตามวัน-เวลาที่จองไว้ สามารถแจ้งขอเลื่อนคิวล่วงหน้าอย่างน้อย{' '}
                <strong>24 ชั่วโมง</strong> ผ่านไลน์แอด <strong>{contactLineLabel}</strong> (เลื่อนคิวได้ 1 ครั้งภายใน 30 วันนับจากวันนัดเดิม กรณีไม่มาตามนัดหรือไม่แจ้งล่วงหน้าตามกำหนด ขอสงวนสิทธิ์ถือว่าใช้สิทธิ์ครบถ้วนและไม่คืนเงิน)
              </li>
            </ul>
          </section>

          {/* 4. Affiliate 10% & Individual Payer Tax */}
          <section className="rounded-2xl border border-[#BFE6EA] bg-[#F4FBFD] p-4">
            <h3 className="font-display text-base font-extrabold text-[#0E525C]">
              4. เงื่อนไขโปรแกรมแนะนำเพื่อนรับค่าแนะนำ 10% และภาษี
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#194B54] sm:text-sm">
              <li>
                • เป็นระบบแนะนำเพื่อนแบบ <strong>ชั้นเดียว (1 ชั้น)</strong> เท่านั้น ไม่มีระบบสายงานหรือรับค่าแนะนำต่อหลายชั้น โดยสมาชิกพื้นฐาน (99 บ./เดือน), VIP รายเดือน (999 บ./เดือน) และ VIP รายปี (6,999 บ./ปี) ได้รับอัตรา <strong>ค่าแนะนำ 10% และส่วนลด 10% เท่ากันทุกแผน</strong>
              </li>
              <li>
                • ระบบตัดยอดทุกวันสิ้นเดือน และโอนจ่ายทุก <strong>วันที่ 10 ของเดือนถัดไป</strong> เมื่อมียอดสะสมครบ <strong>500 บาท</strong> (ยอดไม่ครบ 500 บาททบยอดไปรอบถัดไปโดยอัตโนมัติ)
              </li>
              <li>
                • <strong>สถานะผู้จ่ายเงินและภาษี:</strong> จ่ายในนามบุคคลธรรมดา (<strong>วนีย์ณัท เจริญพันธ์</strong>) โอนจ่ายเต็มจำนวน <strong>100% โดยไม่มีการหักภาษี ณ ที่จ่าย</strong> ทั้งนี้ผู้รับค่าแนะนำมีหน้าที่นำรายได้ไปยื่นแสดงรายการภาษีเงินได้บุคคลธรรมดาประจำปี (ภ.ง.ด.90) ด้วยตนเองตามที่กฎหมายกำหนด
              </li>
            </ul>
          </section>

          {/* 5. PDPA */}
          <section className="rounded-2xl border border-[#E2DAF7] bg-white p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#592A96]" />
              <h3 className="font-display text-base font-extrabold text-[#241457]">
                5. นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)
              </h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-[#3F3568] sm:text-sm">
              <li>
                • <strong>ข้อมูลที่จัดเก็บ:</strong> เบอร์โทรศัพท์ ชื่อ-นามสกุล อีเมล/LINE ID เลขที่บัญชีธนาคารรับโอนค่าแนะนำ เลขบัตรประชาชน/เลขประจำตัวผู้เสียภาษีและที่อยู่ (เฉพาะกรณีบันทึกเอกสารบัญชี/ภาษีตามที่กฎหมายกำหนด) หลักฐานการชำระเงิน และประวัติการสั่งซื้อ/จองคิว
              </li>
              <li>
                • <strong>วัตถุประสงค์และการรักษาความปลอดภัย:</strong> ใช้เพื่อยืนยันตัวตน เปิดสิทธิ์การใช้งานแอป จัดส่งสินค้า/Ebook นัดหมายดูดวงส่วนตัว โอนจ่ายค่าแนะนำ 10% และจัดทำเอกสารบัญชี/ภาษีหลังบ้านเท่านั้น ข้อมูลส่วนบุคคลจะถูกเก็บรักษาไว้เฉพาะในระบบหลังบ้านและไม่มีการจำหน่ายหรือเปิดเผยแก่บุคคลภายนอกโดยไม่ได้รับอนุญาต
              </li>
              <li>
                • <strong>สิทธิ์ของเจ้าของข้อมูล:</strong> ท่านสามารถขอตรวจสอบ แก้ไข หรือแจ้งลบข้อมูลส่วนบุคคลได้ตลอดเวลาผ่านไลน์แอด <strong>{contactLineLabel}</strong>
              </li>
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-[#EAE4F8] bg-[#FAF9FE] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7D] px-6 text-sm font-bold text-white shadow-xs transition-opacity hover:opacity-95"
          >
            <FileCheck2 className="h-4 w-4" />
            <span>รับทราบและปิดหน้าต่าง</span>
          </button>
        </div>
      </div>
    </div>
  );
};
