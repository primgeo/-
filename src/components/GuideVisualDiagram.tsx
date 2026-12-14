import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Layers,
  MessageCircle,
  Play,
  ShoppingBag,
  Sparkles,
  Tag,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { GuideIncomeScenario } from '../data/platformIncomeGuide2027';

interface ChapterVisualDiagramProps {
  chapterId: string;
  title: string;
  caption: string;
}

/**
 * Crisp, mobile-friendly Thai editorial visual diagrams & app screen mockups for every chapter.
 * Uses pure React/Tailwind visual blocks so Thai typography stays 100% razor-sharp on all devices.
 */
export const ChapterVisualDiagram: React.FC<ChapterVisualDiagramProps> = ({
  chapterId,
  title,
  caption,
}) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#D4C7F2] bg-gradient-to-br from-[#FAF6FF] via-white to-[#EEF9FB] p-4 sm:p-5">
      <div className="flex items-center gap-2 text-xs font-bold text-[#4C1D95] sm:text-sm">
        <Sparkles className="h-4 w-4 shrink-0 text-[#248999]" />
        <span>{title}</span>
      </div>

      <div className="mt-3.5">
        {chapterId === 'intro' && (
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                step: 'ขั้นที่ 1 · คัดเหลือ 1 แอป',
                badge: 'วันที่ 1–7',
                desc: 'ดูตาราง 9 แอป → เลือก 1 แอปที่ตรงนิสัยและเวลาจริง',
                tone: 'border-[#D9C7F5] bg-[#F6F1FE] text-[#3B1F6B]',
              },
              {
                step: 'ขั้นที่ 2 · โฟกัส 1 กลุ่มลูกค้า',
                badge: 'วันที่ 8–30',
                desc: 'ลงชิ้นงานต่อเนื่องให้คนจำได้ว่า “ช่องนี้ช่วยเรื่องนี้”',
                tone: 'border-[#C4E4EC] bg-[#EEF9FB] text-[#155E6B]',
              },
              {
                step: 'ขั้นที่ 3 · ทำซ้ำสิ่งที่ขายดี',
                badge: 'วันที่ 31–90',
                desc: 'เก็บยอดขายแรก → ทำซ้ำตัวที่ปัง → สร้างรายได้สม่ำเสมอ',
                tone: 'border-[#F0D990] bg-[#FFFBEB] text-[#7A5000]',
              },
            ].map((box) => (
              <div key={box.step} className={`rounded-xl border p-3.5 ${box.tone}`}>
                <span className="inline-block rounded-md bg-white/85 px-2 py-0.5 text-[11px] font-bold">
                  {box.badge}
                </span>
                <p className="mt-2 text-sm font-bold">{box.step}</p>
                <p className="mt-1 text-xs leading-relaxed opacity-90">{box.desc}</p>
              </div>
            ))}
          </div>
        )}

        {chapterId === 'ch-1' && (
          <div className="grid gap-4 md:grid-cols-12">
            {/* Mockup Phone Screen: TikTok Profile + Yellow Cart */}
            <div className="rounded-2xl border-2 border-[#31226B] bg-[#1A133B] p-3.5 text-white md:col-span-5">
              <div className="flex items-center justify-between text-[10px] text-white/70">
                <span>ตัวอย่างหน้าช่อง TikTok</span>
                <span className="rounded bg-[#F5C542] px-1.5 py-0.5 font-bold text-[#241442]">
                  เปิดตะกร้าแล้ว
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#A83BB6] to-[#248999] text-xs font-bold">
                  รีวิว
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#FCE8A6]">แม่บ้านสายรีวิวของดี</p>
                  <p className="text-[10px] text-white/80">รีวิวของใช้บ้านราคาหลักร้อย 🏠</p>
                </div>
              </div>
              <div className="mt-2.5 rounded-lg bg-white/10 p-2 text-[10px] leading-relaxed text-white/90">
                ลองใช้จริงทุกชิ้น อันไหนไม่ดีไม่แนะนำ
                <br />
                👇 กดพิกัดในตะกร้าด้านล่างได้เลย
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-[#F5C542]/20 px-2.5 py-1.5 text-[11px] font-bold text-[#FCE8A6]">
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>ตะกร้าสินค้า (นายหน้า Affiliate 0 บ.)</span>
              </div>
            </div>

            {/* 30-Second Viral Video Formula */}
            <div className="flex flex-col justify-between gap-2 md:col-span-7">
              <p className="text-xs font-bold text-[#241442]">
                สูตรโครงสร้างคลิป 30 วินาที (เล่าเหมือนคุยกับเพื่อน)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    time: '0–3 วินาทีแรก',
                    title: 'เปิดด้วยปัญหาจริง',
                    sample: '“ใครถูพื้นแล้วปวดหลังบ้าง?”',
                    bg: 'border-[#E8CCF2] bg-[#FCF4FE]',
                  },
                  {
                    time: '4–18 วินาที',
                    title: 'โชว์ตอนใช้งานจริง',
                    sample: 'ถ่ายสดๆ ให้เห็นคราบออกในรอบเดียว',
                    bg: 'border-[#CED5FA] bg-[#F3F5FF]',
                  },
                  {
                    time: '19–25 วินาที',
                    title: 'สรุปจุดเด่น 1–2 ข้อ',
                    sample: '“ไม่ต้องก้มบิดมือ ประหยัดเวลาครึ่งนึง”',
                    bg: 'border-[#BFE3EA] bg-[#EFFAFB]',
                  },
                  {
                    time: '26–30 วินาที',
                    title: 'ชี้ไปที่ตะกร้าเหลือง',
                    sample: '“ปักพิกัดร้านแท้ไว้ที่ตะกร้าซ้ายล่างนะคะ”',
                    bg: 'border-[#F0D990] bg-[#FFFBEB]',
                  },
                ].map((seg) => (
                  <div key={seg.time} className={`rounded-xl border p-2.5 ${seg.bg}`}>
                    <span className="text-[10px] font-bold text-[#5846B4]">{seg.time}</span>
                    <p className="text-xs font-bold text-[#1F1947]">{seg.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#4B4376]">{seg.sample}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {chapterId === 'ch-2' && (
          <div className="space-y-3">
            <p className="text-xs font-bold text-[#241442]">
              ตัวอย่างสูตรตั้งราคาขาย Shopee / Lazada แบบไม่ขาดทุน (กำไรชัวร์ทุกชิ้น)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl border border-[#DFD6F5] bg-[#F8F6FE] p-3 text-center">
                <p className="text-[11px] font-semibold text-[#594E82]">1. ต้นทุนร้านส่ง</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#241442]">฿120</p>
              </div>
              <div className="rounded-xl border border-[#F0D990] bg-[#FFFBEB] p-3 text-center">
                <p className="text-[11px] font-semibold text-[#7A5000]">2. ค่าธรรมเนียม ~12%</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#8A5A00]">+ ฿30</p>
              </div>
              <div className="rounded-xl border border-[#BFE3EA] bg-[#EFFAFB] p-3 text-center">
                <p className="text-[11px] font-semibold text-[#155E6B]">3. กำไรสุทธิที่ต้องการ</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#166534]">+ ฿69</p>
              </div>
              <div className="prism-dark-surface rounded-xl p-3 text-center text-white">
                <p className="text-[11px] font-semibold text-[#FCE8A6]">ราคาตั้งขายหน้าร้าน</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-white">= ฿219</p>
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE8EB] bg-white px-3.5 py-2.5 text-xs text-[#2E2563]">
              <strong>สูตรตั้งชื่อสินค้าติดค้นหา:</strong>{' '}
              <span className="text-[#4C1D95] font-semibold">[ชื่อสินค้า]</span> +{' '}
              <span className="text-[#1E7C8B] font-semibold">[วัสดุ/จุดเด่น]</span> +{' '}
              <span className="text-[#A83BB6] font-semibold">[ขนาด]</span> +{' '}
              <span className="text-[#8A5A00] font-semibold">[การใช้งาน]</span>
            </div>
          </div>
        )}

        {chapterId === 'ch-3' && (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#DFD6F5] bg-white p-3.5">
              <p className="text-xs font-bold text-[#241442]">สัดส่วนโพสต์เพจต่อสัปดาห์ (70 : 30)</p>
              <div className="mt-2.5 flex h-8 overflow-hidden rounded-lg text-xs font-bold text-white">
                <div className="flex w-[70%] items-center justify-center bg-[#3948B3]">
                  70% ความรู้ / เรื่องเล่า / รีวิว
                </div>
                <div className="flex w-[30%] items-center justify-center bg-[#A83BB6]">
                  30% ขาย
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[#594E82]">
                โพสต์ 5–7 ครั้ง/สัปดาห์ = ให้ประโยชน์ 4–5 โพสต์ + เสนอขาย 1–2 โพสต์
              </p>
            </div>
            <div className="rounded-xl border border-[#C6E8EC] bg-[#F2FAFB] p-3.5">
              <p className="text-xs font-bold text-[#155E6B]">สคริปต์ตอบแชท 4 ขั้นปิดการขาย</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#1F1947]">
                <span className="rounded-md bg-white px-2 py-1 shadow-2xs">1. ทักอบอุ่น</span>
                <ArrowRight className="h-3 w-3 text-[#248999]" />
                <span className="rounded-md bg-white px-2 py-1 shadow-2xs">2. ถามปัญหา</span>
                <ArrowRight className="h-3 w-3 text-[#248999]" />
                <span className="rounded-md bg-white px-2 py-1 shadow-2xs">3. แนะนำตัวเลือก</span>
                <ArrowRight className="h-3 w-3 text-[#248999]" />
                <span className="rounded-md bg-[#F5C542] px-2 py-1 text-[#241442]">4. สรุปยอด</span>
              </div>
            </div>
          </div>
        )}

        {chapterId === 'ch-4' && (
          <div className="grid gap-3 md:grid-cols-12">
            {/* YouTube Thumbnail Example */}
            <div className="rounded-xl bg-gradient-to-br from-[#2B1F63] to-[#1E6E7D] p-4 text-white md:col-span-6">
              <div className="flex items-center justify-between text-[10px] text-[#FCE8A6]">
                <span>ตัวอย่างปกคลิป YouTube ที่อ่านชัดใน 1 วินาที</span>
                <span className="rounded bg-black/50 px-1.5 py-0.5 text-white">10:24</span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F5C542] text-[#241442]">
                  <Play className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <p className="font-display text-base font-extrabold leading-tight text-[#FCE8A6]">
                    3 รุ่นงบ 1,500
                    <br />
                    <span className="text-white">รุ่นไหนคุ้มสุด?</span>
                  </p>
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-center space-y-2 md:col-span-6">
              <p className="text-xs font-bold text-[#241442]">1 ช่องทำเงินได้พร้อมกัน 3 ทาง:</p>
              <div className="space-y-1.5 text-xs text-[#342B5E]">
                <div className="rounded-lg bg-white px-3 py-1.5 font-semibold shadow-2xs">
                  1) ค่าโฆษณา YouTube (คลิปเก่าทำเงินต่อเนื่องเป็นปี)
                </div>
                <div className="rounded-lg bg-white px-3 py-1.5 font-semibold shadow-2xs">
                  2) ลิงก์ Affiliate สินค้าใต้คลิป (ทำได้ทันทีตั้งแต่คลิปแรก)
                </div>
                <div className="rounded-lg bg-white px-3 py-1.5 font-semibold shadow-2xs">
                  3) ขายสินค้า / E-book / บริการของตัวเอง
                </div>
              </div>
            </div>
          </div>
        )}

        {chapterId === 'ch-5' && (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#E6D6F5] bg-white p-3.5">
              <p className="text-xs font-bold text-[#4C1D95]">โครงสร้าง IG Bio 3 บรรทัดชัดเจน</p>
              <div className="mt-2 space-y-1 rounded-lg bg-[#FAF8FF] p-2.5 text-xs text-[#261E52]">
                <p><strong>บรรทัด 1 (คือใคร):</strong> แชร์ไอเดียแต่งบ้านมินิมอล 🏠</p>
                <p><strong>บรรทัด 2 (ช่วยใคร):</strong> คัดของใช้จริงงบประหยัด</p>
                <p><strong>บรรทัด 3 (สั่งทางไหน):</strong> 👇 พิกัด &amp; สั่งซื้อที่ LINE</p>
              </div>
            </div>
            <div className="rounded-xl border border-[#DFD6F5] bg-white p-3.5">
              <p className="text-xs font-bold text-[#248999]">ระบบจับคู่ Threads + Instagram</p>
              <div className="mt-2 space-y-1.5 text-xs text-[#342B5E]">
                <p>• <strong>Threads:</strong> เขียนเรื่องสั้น 3–5 บรรทัดดึงคนแปลกหน้า</p>
                <p>• <strong>IG Reels:</strong> คลิปก่อน–หลัง 15 วิ ดึงยอดเซฟและติดตาม</p>
                <p>• <strong>Highlight:</strong> เก็บ “รีวิวจริง ⭐” ปิดการขายในโปรไฟล์</p>
              </div>
            </div>
          </div>
        )}

        {chapterId === 'ch-6' && (
          <div className="grid gap-3 md:grid-cols-12">
            <div className="rounded-2xl border-2 border-[#06C755]/60 bg-white p-3.5 md:col-span-6">
              <p className="text-[11px] font-bold text-[#059A42]">ตัวอย่างหน้าจอ Rich Menu 4 ปุ่มใน LINE OA</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-center text-xs font-bold">
                <div className="rounded-lg bg-[#F3EEFC] px-2 py-3 text-[#4C1D95]">🛍️ ดูสินค้าขายดี</div>
                <div className="rounded-lg bg-[#FFF8DB] px-2 py-3 text-[#855200]">🎁 โปรเดือนนี้</div>
                <div className="rounded-lg bg-[#EBF9FB] px-2 py-3 text-[#155E6B]">⭐ รีวิวลูกค้า</div>
                <div className="rounded-lg bg-[#E9F9EF] px-2 py-3 text-[#166534]">💬 ทักแชทสั่งซื้อ</div>
              </div>
            </div>
            <div className="flex flex-col justify-center space-y-2 md:col-span-6">
              <p className="text-xs font-bold text-[#241442]">ระบบ Tag แยกกลุ่มส่งโปรตรงใจ:</p>
              <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] px-2.5 py-1.5 text-[#3730A3]">
                  <Tag className="h-3.5 w-3.5" /> ลูกค้าใหม่ (แจกโค้ดเปิดบิล)
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#E9F9EF] px-2.5 py-1.5 text-[#166534]">
                  <Tag className="h-3.5 w-3.5" /> ลูกค้าซื้อซ้ำ (ส่งของใหม่ก่อนใคร)
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF8E1] px-2.5 py-1.5 text-[#854D0E]">
                  <Tag className="h-3.5 w-3.5" /> เงียบเกิน 30 วัน (ส่งคูปองคิดถึง)
                </span>
              </div>
            </div>
          </div>
        )}

        {chapterId === 'ch-7' && (
          <div className="grid gap-2.5 sm:grid-cols-4">
            {[
              { num: '1', label: 'เลือกของที่ใช้จริง', sub: 'เช็กร้าน 4.6★ ขึ้นไป', icon: Check },
              { num: '2', label: 'รีวิวป้ายยา 4 จังหวะ', sub: 'ปัญหา→ใช้จริง→ผลลัพธ์', icon: Play },
              { num: '3', label: 'แปะลิงก์/ตะกร้า', sub: 'คอมเมนต์แรกหรือตะกร้าคลิป', icon: ShoppingBag },
              { num: '4', label: 'รับค่าคอมอัตโนมัติ', sub: 'ไม่ต้องแพ็ก ไม่ต้องส่งเอง', icon: TrendingUp },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="rounded-xl border border-[#DFD6F5] bg-white p-3 text-center">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-[#31226B] text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#1F1947]">{item.label}</p>
                  <p className="mt-0.5 text-[11px] text-[#594E82]">{item.sub}</p>
                </div>
              );
            })}
          </div>
        )}

        {chapterId === 'ch-8' && (
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[#DFD6F5] bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#4C1D95]">
                <MessageCircle className="h-4 w-4" />
                <span>1. ปัญหาที่คนถามซ้ำ</span>
              </div>
              <p className="mt-1 text-xs text-[#4B4376]">
                เลือก 1 เรื่องที่คุณเชี่ยวชาญกว่ามือใหม่ 1 ก้าว
              </p>
            </div>
            <div className="rounded-xl border border-[#F0D990] bg-[#FFFBEB] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#7A5000]">
                <BookOpen className="h-4 w-4" />
                <span>2. จัดทำไฟล์ครั้งเดียว</span>
              </div>
              <p className="mt-1 text-xs text-[#5C410C]">
                E-book 30 หน้า หรือเทมเพลต 1 ชุดใน Canva / Docs
              </p>
            </div>
            <div className="rounded-xl border border-[#BFE3EA] bg-[#EFFAFB] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#155E6B]">
                <Layers className="h-4 w-4" />
                <span>3. ขายซ้ำได้ไม่จำกัด</span>
              </div>
              <p className="mt-1 text-xs text-[#1E4F59]">
                ราคาเข้าถึงง่าย 199–499 บ. + ตัวอย่างอ่านฟรี 1 บท
              </p>
            </div>
          </div>
        )}

        {chapterId === 'ch-9' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E5DDF5] bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#64598A]">
                <Clock className="h-4 w-4" />
                <span>การทำงานแบบเดิม (ทำเอง 100%)</span>
              </div>
              <p className="mt-1.5 text-xs text-[#4B4376]">
                คิดสคริปต์ + พิมพ์ซับทีละคำ + ตัดต่อ = <strong>3–4 ชั่วโมง / 1 งาน</strong>
              </p>
            </div>
            <div className="rounded-xl border border-[#8CE0C5] bg-[#EDFCF6] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#146B4F]">
                <Zap className="h-4 w-4" />
                <span>สูตรฟรีแลนซ์ + AI (AI 70% + คุณตรวจ 30%)</span>
              </div>
              <p className="mt-1.5 text-xs text-[#165742]">
                AI ร่างโครง/ซับอัตโนมัติ + คุณตรวจแก้และคุมคุณภาพ = <strong>30 นาที / 1 งาน</strong>
              </p>
            </div>
          </div>
        )}

        {chapterId === 'final' && (
          <div className="grid gap-2 sm:grid-cols-5">
            {[
              { days: 'วันที่ 1–3', task: 'ตั้งบัญชี & เลือกสินค้า' },
              { days: 'วันที่ 4–7', task: 'ลงชุดแรก 3–5 ชิ้น' },
              { days: 'วันที่ 8–14', task: 'ทำทุกวัน & ตอบทุกแชท' },
              { days: 'วันที่ 15–21', task: 'ทำซ้ำตัวที่ขายดี' },
              { days: 'วันที่ 22–30', task: 'สรุปผล & ขยายเดือน 2' },
            ].map((item) => (
              <div
                key={item.days}
                className="rounded-xl border border-[#DFD6F5] bg-white p-2.5 text-center"
              >
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5846B4]">
                  <CalendarDays className="h-3 w-3" />
                  <span>{item.days}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-[#1F1947]">{item.task}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="mt-3 text-[11px] font-medium text-[#594E82]">{caption}</p>
    </div>
  );
};

interface IncomeVisualBreakdownProps {
  label: string;
  summary: string;
  scenarios: GuideIncomeScenario[];
}

export const IncomeVisualBreakdown: React.FC<IncomeVisualBreakdownProps> = ({
  label,
  summary,
  scenarios,
}) => {
  return (
    <div className="rounded-2xl border border-[#BEE3E9] bg-[#F1FAFB] p-4 sm:p-5">
      <div className="flex items-center gap-2 text-sm font-bold text-[#145863]">
        <BarChart3 className="h-4 w-4 shrink-0 text-[#1E7C8B]" />
        <h4>{label} (ภาพเทียบระดับรายได้และสูตรคำนวณจริง)</h4>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[#1E4F59]">{summary}</p>

      <div className="mt-4 space-y-3">
        {scenarios.map((sc) => (
          <div key={sc.level} className="rounded-xl border border-[#D1ECF0] bg-white p-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-bold text-[#1F1947]">{sc.level}</p>
              <span className="font-display text-sm font-extrabold tabular-nums text-[#166534]">
                {sc.monthlyEstimate}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-[#3F376A]">สูตรคิด: {sc.formula}</p>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E6F4F6]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#5846B4] via-[#2E98A6] to-[#16A34A]"
                style={{ width: `${Math.min(100, Math.max(15, sc.barPercent))}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#596E75]">{sc.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
