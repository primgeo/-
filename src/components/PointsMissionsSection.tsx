import React from 'react';
import { CalendarDays, Check, Coins, Gift, History, Share2, Star, UserPlus } from 'lucide-react';
import { MissionItem } from '../types/jitdermtae';

interface PointsMissionsSectionProps {
  points: number;
  membershipLabel: string;
  freeSpinsLeft: number;
  freeCardsLeft: number;
  isFreeTrialExpired?: boolean;
  freeTrialDaysUsed?: number;
  checkedInDates: string[];
  todayDateKey: string;
  lastCheckinBanner?: string | null;
  referralPointRewardsCount?: number;
  missions: MissionItem[];
  onCompleteMission: (missionId: MissionItem['id']) => void;
  onOpenPointsHistory: () => void;
}

const MISSION_ICONS: Record<MissionItem['id'], React.FC<{ className?: string }>> = {
  checkin: Gift,
  share: Share2,
  review: Star,
  invite: UserPlus,
};

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const WEEKDAY_LABELS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export const PointsMissionsSection: React.FC<PointsMissionsSectionProps> = ({
  points,
  membershipLabel,
  freeSpinsLeft,
  freeCardsLeft,
  isFreeTrialExpired = false,
  freeTrialDaysUsed = 1,
  checkedInDates,
  todayDateKey,
  lastCheckinBanner,
  referralPointRewardsCount = 0,
  missions,
  onCompleteMission,
  onOpenPointsHistory,
}) => {
  const equivalentBaht = Math.floor(points / 100);

  // Build colored monthly check-in calendar for the current Thailand date
  const [yearStr, monthStr, dayStr] = todayDateKey.split('-');
  const year = Number(yearStr) || new Date().getFullYear();
  const monthIdx = Math.max(0, Math.min(11, (Number(monthStr) || 1) - 1));
  const todayDayNum = Number(dayStr) || 1;
  const firstWeekday = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const checkedSet = new Set(checkedInDates);
  const currentMonthPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}-`;
  const monthCheckedCount = checkedInDates.filter((d) => d.startsWith(currentMonthPrefix)).length;
  const isTodayCheckedIn = checkedSet.has(todayDateKey);

  const calendarCells: Array<{ day: number | null; dateKey: string | null }> = [];
  for (let i = 0; i < firstWeekday; i++) {
    calendarCells.push({ day: null, dateKey: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dk = `${currentMonthPrefix}${String(d).padStart(2, '0')}`;
    calendarCells.push({ day: d, dateKey: dk });
  }

  return (
    <section id="missions" className="theme-missions scroll-mt-28 border-b-2 border-[#E4C56A] py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Points, Usage Cost Guide & Quota Summary */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-[#C8962E]/45 bg-gradient-to-br from-[#3D1D6E] via-[#4C2180] to-[#1A5E6E] p-6 text-white shadow-lg sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#FFE89E]">
                  ระบบสะสมแต้ม &amp; กติกาจิตเดิมแท้
                </p>
                <button
                  type="button"
                  onClick={onOpenPointsHistory}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-[#FCE8A6] transition-colors hover:bg-white/25"
                >
                  <History className="h-4 w-4" />
                  <span>ดูประวัติแต้ม</span>
                </button>
              </div>

              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                แต้มสะสม กติกา &amp; ภารกิจ
              </h2>

              <div className="mt-5 flex items-baseline gap-2">
                <Coins className="h-7 w-7 self-center text-[#FCE8A6]" />
                <span className="font-display text-5xl font-bold tabular-nums text-[#FCE8A6]">
                  {points.toLocaleString('th-TH')}
                </span>
                <span className="text-base text-[#D8F3F6]">แต้ม</span>
                <span className="ml-1 text-xs text-white/85 tabular-nums">
                  (ส่วนลด ฿{equivalentBaht.toLocaleString('th-TH')})
                </span>
              </div>

              <div
                id="points-rules"
                className="scroll-mt-32 mt-5 rounded-xl border border-[#FFE89E]/35 bg-white/12 p-4 text-sm leading-relaxed text-white space-y-2"
              >
                <p className="font-bold text-[#FFE89E]">กติกาการใช้งาน &amp; อัตราการใช้แต้มสะสม:</p>
                <p>• <strong>สมาชิกฟรี (ล็อกอินด้วยเบอร์โทรศัพท์):</strong> ใช้งานสิทธิ์ระดับสมาชิกฟรีได้ <strong>7 วันหลังลงทะเบียน</strong> รับแต้มต้อนรับ <strong>300 แต้ม</strong> เขย่าเซียมซีเลขศาสตร์ฟรี <strong>วันละ 3 ครั้ง (7 วัน)</strong> และเปิดไพ่ 1 ใบฟรีวันละ 1 ครั้ง (7 วัน)</p>
                <p>• <strong>100 แต้ม = 1 บาท</strong> ใช้เป็นส่วนลดดูดวงส่วนตัวหรือสั่งซื้อสินค้า (ไม่สามารถแลกเป็นเงินสดได้)</p>
                <p>• <strong>เขย่าเซียมซีเลขศาสตร์เพิ่ม</strong> (เมื่อสิทธิ์ฟรีหมด): ใช้ <strong>30 แต้ม / 1 ครั้ง</strong></p>
                <p>• <strong>เปิดไพ่จิตเดิมแท้ 1 ใบเพิ่ม</strong> (เมื่อสิทธิ์ฟรีหมด): ใช้ <strong>50 แต้ม / 1 ครั้ง</strong></p>
                <p>• <strong>เปิดไพ่จิตเดิมแท้ 3 ใบเพิ่ม</strong> (เมื่อสิทธิ์ฟรีหมด): ใช้ <strong>100 แต้ม / 1 ครั้ง</strong></p>
                <p>• <strong>ชวนเพื่อนติดตั้งแอป &amp; ลงทะเบียน</strong> (แม้สมัครฟรี): รับ <strong>+100 แต้ม</strong> เข้าอัตโนมัติภายใน 3–5 นาที</p>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-white/15 pt-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-white/80">สถานะสมาชิกปัจจุบัน</span>
                <span className="font-semibold text-[#F8DC88]">{membershipLabel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/80">สิทธิ์เซียมซีเลขศาสตร์วันนี้</span>
                <span className="font-medium tabular-nums text-white">
                  {freeSpinsLeft > 50
                    ? 'ไม่จำกัด'
                    : isFreeTrialExpired
                      ? 'ครบสิทธิ์ฟรี 7 วัน (สมัครสมาชิก/ใช้ 30 แต้ม)'
                      : freeSpinsLeft > 0
                        ? `คงเหลือ ${freeSpinsLeft} ครั้ง`
                        : 'ใช้ครบแล้ว (เขย่าเพิ่ม 30 แต้ม)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/80">สิทธิ์เปิดไพ่ 1 ใบวันนี้</span>
                <span className="font-medium tabular-nums text-white">
                  {freeCardsLeft > 50
                    ? 'ไม่จำกัด (VIP)'
                    : isFreeTrialExpired
                      ? 'ครบสิทธิ์ฟรี 7 วัน (สมัครสมาชิก/ใช้ 50 แต้ม)'
                      : freeCardsLeft > 0
                        ? `คงเหลือ ${freeCardsLeft} ครั้ง`
                        : 'ใช้ครบแล้ว (เปิดเพิ่ม 50 แต้ม)'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Colored Check-In Calendar + 4 Actionable Mission Cards */}
          <div className="space-y-5 lg:col-span-7">
            {/* Colored Monthly Check-In Calendar */}
            <div className="rounded-2xl border border-[#D8D4F0] bg-[#F7F6FE] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="prism-dark-surface flex h-9 w-9 items-center justify-center rounded-xl text-[#FCE8A6]">
                    <CalendarDays className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#241442]">
                      ปฏิทินเช็คอินสะสมแต้ม — {THAI_MONTHS[monthIdx]} {year + 543}
                    </h3>
                    <p className="text-xs text-[#645382]">
                      เช็คอินเดือนนี้แล้ว{' '}
                      <strong className="tabular-nums text-[#1E6B3C]">{monthCheckedCount} วัน</strong> ·{' '}
                      {isTodayCheckedIn
                        ? 'วันนี้เช็คอินเรียบร้อยแล้ว ✓'
                        : 'กดปุ่มเช็คอินด้านล่างเพื่อบันทึกสีประจำวันนี้'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-[#59487A]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-3 w-3 rounded-sm bg-[#1E6B3C]" />
                    เช็คอินแล้ว
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-3 w-3 rounded-sm border-2 border-[#D97706] bg-[#FEF3C7]" />
                    วันนี้
                  </span>
                </div>
              </div>

              {lastCheckinBanner && (
                <div
                  role="status"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-[#CBE7D5] bg-[#E9F9EF] px-3.5 py-2 text-xs font-semibold text-[#1E6B3C]"
                >
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{lastCheckinBanner}</span>
                </div>
              )}

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
                {WEEKDAY_LABELS.map((wd) => (
                  <div key={wd} className="pb-1 text-[11px] font-semibold text-[#6E5C91]">
                    {wd}
                  </div>
                ))}
                {calendarCells.map((cell, idx) => {
                  if (cell.day === null || !cell.dateKey) {
                    return <div key={`empty-${idx}`} className="h-9 rounded-lg" />;
                  }
                  const checked = checkedSet.has(cell.dateKey);
                  const isToday = cell.day === todayDayNum;
                  return (
                    <div
                      key={cell.dateKey}
                      title={
                        checked
                          ? `เช็คอินแล้ววันที่ ${cell.day} ${THAI_MONTHS[monthIdx]}`
                          : isToday
                            ? 'วันนี้ (ยังไม่ได้เช็คอิน)'
                            : `วันที่ ${cell.day} ${THAI_MONTHS[monthIdx]}`
                      }
                      className={`relative flex h-9 flex-col items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-all ${
                        checked
                          ? isToday
                            ? 'bg-[#1E6B3C] text-white ring-2 ring-[#F5C542] shadow-xs'
                            : 'bg-[#1E6B3C] text-white'
                          : isToday
                            ? 'border-2 border-[#D97706] bg-[#FEF3C7] text-[#78350F]'
                            : 'border border-[#E5DDF5] bg-white text-[#59487A]'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {checked && (
                        <span className="text-[9px] leading-none text-[#F8DC88]" aria-hidden="true">
                          ✓
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4 Actionable Mission Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              {missions.map((mission) => {
                const Icon = MISSION_ICONS[mission.id];
                const isCheckinDone = mission.id === 'checkin' ? isTodayCheckedIn : mission.completed;
                return (
                  <div
                    key={mission.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#DCD7F2] bg-[#F8F6FE] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCD7F2] bg-white text-[#5846B4]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-display text-lg font-bold tabular-nums text-[#248999]">
                          +{mission.points} แต้ม
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#1F1947]">
                        {mission.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#4E467A]">
                        {mission.description}
                      </p>
                      {mission.id === 'invite' && referralPointRewardsCount > 0 && (
                        <p className="mt-2 text-xs font-semibold text-[#186A76]">
                          เพื่อนลงทะเบียนผ่านลิงก์คุณแล้ว {referralPointRewardsCount} คน (+
                          {(referralPointRewardsCount * 100).toLocaleString('th-TH')} แต้ม)
                        </p>
                      )}
                    </div>

                    <div className="mt-5">
                      {isCheckinDone ? (
                        mission.id === 'share' ? (
                          <div className="space-y-2">
                            <div className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#A7DCE3] bg-[#E8F8FA] text-xs font-semibold text-[#186A76]">
                              <Check className="h-4 w-4" />
                              <span>รับแต้มภารกิจแชร์แล้ว</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onCompleteMission('share')}
                              className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#D4C8F3] bg-white px-3 text-xs font-semibold text-[#3948B3] transition-colors hover:bg-[#F3EEFC]"
                            >
                              เปิดข้อคิดพลังบวกแชร์เพิ่ม
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#A7DCE3] bg-[#E8F8FA] text-sm font-semibold text-[#186A76]">
                            <Check className="h-4 w-4" />
                            <span>{mission.id === 'checkin' ? 'เช็คอินวันนี้แล้ว (อัปเดตสีแล้ว)' : 'รับแต้มแล้ว'}</span>
                          </div>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCompleteMission(mission.id)}
                          className="prism-gradient-btn inline-flex h-10 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold text-white transition-transform hover:scale-[1.01]"
                        >
                          {mission.id === 'checkin' && `เช็คอินวันนี้ +${mission.points}`}
                          {mission.id === 'share' && `แชร์ข้อคิดพลังบวก +${mission.points}`}
                          {mission.id === 'review' && `ไปเขียนรีวิว +${mission.points}`}
                          {mission.id === 'invite' && `คัดลอกลิงก์ชวนเพื่อน (+${mission.points})`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full Membership Tier Benefits Summary Inside กติกา */}
        <div className="mt-10 rounded-2xl border-2 border-[#E2BE63] bg-white/95 p-5 shadow-md sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#F2E2B2] pb-4">
                <div>
                  <p className="text-sm font-bold text-[#9A5B06]">
                    สรุปกติกาสิทธิ์ประโยชน์สมาชิกแต่ละระดับ
                  </p>
                  <h3 className="mt-1 font-display text-xl font-extrabold text-[#1F1947] sm:text-2xl">
                    สมาชิกแต่ละแบบได้รับสิทธิ์อะไรบ้าง?
                  </h3>
                </div>
                <p className="text-sm font-medium text-[#5A4D80]">
                  เปรียบเทียบชัดเจนทั้ง 4 ระดับ ตั้งแต่สมาชิกฟรี (7 วัน) จนถึง VIP รายปี
                </p>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {/* 1. สมาชิกฟรี */}
                <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-display text-base font-extrabold text-[#1E293B]">
                      1. สมาชิกฟรี
                    </h4>
                    <span className="font-display text-sm font-bold text-[#475569]">ฟรี 7 วันหลังลงทะเบียน</span>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#334155]">
                    <li>• ล็อกอินง่ายๆ ด้วย<strong>เบอร์โทรศัพท์</strong> (ไม่ต้องกรอกข้อมูลเยอะ) ใช้งานระดับนี้ได้ <strong>7 วันหลังลงทะเบียน</strong></li>
                    <li>• ลงทะเบียนครั้งแรกรับทันที <strong>300 แต้ม</strong></li>
                    <li>• <strong>พลังมงคลวันนี้ &amp; ปฏิทิน 100 ปี</strong> และ <strong>คลังบทสวดมนต์เสริมดวง 10 หมวด</strong> ใช้งานฟรี <strong>7 วันหลังลงทะเบียน</strong> (ครบ 7 วันระบบแจ้งเตือนให้อัปเกรดสมาชิกพื้นฐาน โปรเปิดตัว 99 บ./เดือน นาน 3 เดือน ปกติ 299 บ./เดือน)</li>
                    <li>• เขย่าเซียมซีเลขศาสตร์ฟรี <strong>วันละ 3 ครั้ง (7 วัน)</strong></li>
                    <li>• เปิดไพ่จิตเดิมแท้ 1 ใบ <strong>ฟรีวันละ 1 ครั้ง (7 วัน)</strong> เลือกหมวดหลักได้ (คำถามเฉพาะเจาะจงสำหรับ VIP ขึ้นไป)</li>
                    <li>• ทดลองวงแสงลมหายใจฟรี <strong>3 ครั้ง (ภายใน 7 วัน)</strong> จากนั้นอัปเกรด VIP ราคาพิเศษ 999 บ./เดือน (จากราคาปกติ 3,500 บ.)</li>
                    <li>• <strong>อ่านฟรีไม่จำกัด! คลังดวงเจาะลึก 7 วันเกิด &amp; 12 ราศี ครบ 12 ด้าน</strong> (นิสัยลึกๆ การงาน การเงิน การลงทุน เนื้อคู่ แก้อุปสรรค ครอบครัว และบั้นปลายชีวิต)</li>
                    <li>• อ่านคลังความรู้ 2027 ฟรี (ตาราง 9 รูปแบบ + บทนำ + บทที่ 1) + ทำภารกิจสะสมแต้ม</li>
                  </ul>
                </div>

                {/* 2. สมาชิกพื้นฐาน 99 (ปกติ 299) */}
                <div className="rounded-xl border-2 border-[#7DD3FC] bg-[#F0F9FF] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-display text-base font-extrabold text-[#0C4A6E]">
                      2. สมาชิกพื้นฐาน
                    </h4>
                    <span className="font-display text-sm font-bold text-[#0369A1] tabular-nums">
                      99 บ./เดือน <span className="text-xs text-[#64748B] line-through">299 บ.</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#0369A1]">
                    โปรเปิดตัวแอป · ลงทะเบียนรับสิทธิ์จ่ายเพียง 99 บ./เดือน นาน 3 เดือน จากนั้นปรับเป็นราคาปกติ 299 บ./เดือน เท่านั้น
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#0F3D5E]">
                    <li>• สมัครครั้งแรกรับทันที <strong>1,000 แต้ม</strong></li>
                    <li>• <strong>ส่วนลด 10%</strong> สินค้า Ebook / ร้านค้า / ดูดวงส่วนตัว</li>
                    <li>• เปิดรหัสแนะนำเพื่อนรับ <strong>ค่าแนะนำ 10%</strong> (โอนเต็ม 100% เมื่อครบ 500 บ.) + แต้มภารกิจ <strong>x2 เท่า</strong></li>
                    <li>• <strong>ปลดล็อกคลังบทสวดมนต์เสริมดวง 10 หมวด</strong> และ <strong>คลังความรู้ 2027 ครบทั้ง 11 บท</strong> + แผน 30 วัน</li>
                    <li>• <strong>ปลดล็อกเขย่าเซียมซีเลขศาสตร์ไม่จำกัด</strong></li>
                    <li>• <strong>ปลดล็อกพลังมงคลวันนี้ &amp; ปฏิทิน 100 ปี</strong> ใช้งานได้ทุกวันไม่จำกัด</li>
                    <li>• เปิดไพ่ 1 ใบ <strong>ฟรีวันละ 1 ครั้งทุกวัน</strong> เลือกหมวดหลักได้ (อัปเกรดคำถามเฉพาะเจาะจงสำหรับ VIP ขึ้นไป)</li>
                    <li>• ทดลองเปิดไพ่ 3 ใบวันละ 3 ครั้ง (ฟรี 7 วัน) + <strong>เปิดวงแสงลมหายใจฟรี 7 ครั้ง</strong></li>
                  </ul>
                </div>

                {/* 3. VIP รายเดือน 999 (จากราคาปกติ 3,500) */}
                <div className="rounded-xl border-2 border-[#C4B5FD] bg-[#F5F3FF] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-display text-base font-extrabold text-[#4C1D95]">
                      3. VIP รายเดือน
                    </h4>
                    <span className="font-display text-sm font-bold text-[#6D28D9] tabular-nums">
                      999 บ./เดือน <span className="text-xs text-[#8B7BA8] line-through">3,500 บ.</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#6D28D9]">
                    ราคาพิเศษ 999 บ./เดือน จากราคาปกติ 3,500 บ./เดือน
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#3B1D73]">
                    <li>• สมัครครั้งแรกรับทันที <strong>2,000 แต้ม</strong></li>
                    <li>• <strong>สิทธิ์สมาชิกพื้นฐานทั้งหมด</strong></li>
                    <li>• <strong>รับฟรี Ebook เล่ม 1</strong> หยุดนิ่ง…ฟังเสียงข้างใน</li>
                    <li>• <strong>รับสิทธิ์ดูดวงแบบที่ 1 “ยิปซีโค้ช” ฟรี 1 ครั้ง</strong> (ดูดวงพื้นฐานด้วยไพ่ยิปซี 45–60 นาที จองวันเวลาผ่านแอป)</li>
                    <li>• <strong>ปลดล็อกครบทุกการดูดวงไม่จำกัด</strong> (พลังมงคลวันนี้ / เซียมซีเลขศาสตร์ / ไพ่จิตเดิมแท้ 1 ใบ / ไพ่จิตเดิมแท้ 3 ใบ พร้อมคำถามเฉพาะเจาะจง)</li>
                    <li>• <strong>ปลดล็อกวงแสงลมหายใจ 99 ชุดข้อความ</strong> ไม่จำกัด + <strong>คลังบทสวดมนต์เสริมดวง 10 หมวด</strong> + คลังความรู้ครบ 11 บท</li>
                    <li>• <strong>ส่วนลด 10%</strong> สินค้า Ebook / ร้านค้า / ดูดวงส่วนตัว + แต้มภารกิจรายวัน <strong>x2 เท่า</strong> + ค่าแนะนำ <strong>10%</strong></li>
                  </ul>
                </div>

                {/* 4. VIP รายปี 6,999 (จากราคาปกติ 11,988) */}
                <div className="rounded-xl border-2 border-[#F59E0B] bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-display text-base font-extrabold text-[#78350F]">
                      4. VIP รายปี (คุ้มค่าที่สุดครบทุกด้าน)
                    </h4>
                    <span className="font-display text-sm font-extrabold text-[#B45309] tabular-nums">
                      6,999 บ./ปี <span className="text-xs text-[#9A7042] line-through">11,988 บ.</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#B45309]">
                    จากราคาปกติ 11,988 บาท ราคาพิเศษเพียง 6,999 บาท ต่อปี เท่านั้น
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#68300C]">
                    <li>• สมัครครั้งแรกรับทันที <strong>5,000 แต้ม</strong></li>
                    <li>• <strong>สิทธิ์สมาชิก VIP รายเดือนทั้งหมด</strong></li>
                    <li>• <strong>รับฟรี Ebook ครบชุดทั้งเล่ม 1–4</strong> (24 วิธีแก้ปมในใจ)</li>
                    <li>• <strong>รับสิทธิ์ดูดวงแบบที่ 1 “ยิปซีโค้ช” ฟรีเดือนละ 1 ครั้ง นาน 1 ปี</strong> (45–60 นาที · รวม 12 ครั้ง/ปี จองวันเวลาผ่านแอป)</li>
                    <li>• ปลดล็อกทุกฟีเจอร์ดูดวง (พลังมงคลวันนี้ &amp; ปฏิทิน 100 ปี / 1–3 ใบเจาะจงคำถาม) <strong>คลังบทสวดมนต์เสริมดวง 10 หมวด</strong> วงแสงลมหายใจ 99 ชุด เช็กใจ 30 วัน (คลัง 1,000 คำถาม) และคลังความรู้ 11 บท ตลอดปี</li>
                    <li>• <strong>ส่วนลด 10%</strong> สินค้า Ebook / ร้านค้า / ดูดวงส่วนตัว + แต้มภารกิจ <strong>x2 เท่า</strong></li>
                    <li>• เปิดรหัสแนะนำเพื่อนรับ <strong>ค่าแนะนำ 10%</strong> (โอนเต็ม 100% เมื่อครบ 500 บ.)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
  );
};
