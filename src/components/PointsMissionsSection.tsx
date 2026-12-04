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
    <section id="missions" className="prism-section-backdrop-alt scroll-mt-28 border-b border-[#CFC9EC] py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Points, Usage Cost Guide & Quota Summary */}
          <div className="prism-dark-surface flex flex-col justify-between rounded-2xl border border-[#8FD4DD]/35 p-6 text-white shadow-md sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#CBEFF4]">
                  ระบบสะสมแต้มจิตเดิมแท้
                </p>
                <button
                  type="button"
                  onClick={onOpenPointsHistory}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-[#FCE8A6] transition-colors hover:bg-white/25"
                >
                  <History className="h-3.5 w-3.5" />
                  <span>ดูประวัติแต้ม</span>
                </button>
              </div>

              <h2 className="mt-2 text-2xl font-bold text-white">
                แต้มสะสม &amp; ภารกิจ
              </h2>

              <div className="mt-5 flex items-baseline gap-2">
                <Coins className="h-7 w-7 self-center text-[#FCE8A6]" />
                <span className="font-display text-5xl font-bold tabular-nums text-[#FCE8A6]">
                  {points.toLocaleString('th-TH')}
                </span>
                <span className="text-base text-[#D8F3F6]">แต้ม</span>
                <span className="ml-1 text-xs text-white/80 tabular-nums">
                  (ส่วนลด ฿{equivalentBaht.toLocaleString('th-TH')})
                </span>
              </div>

              <div
                id="points-rules"
                className="scroll-mt-32 mt-4 rounded-xl border border-white/20 bg-white/10 p-3.5 text-xs leading-relaxed text-white/95 space-y-1.5"
              >
                <p className="font-semibold text-[#FCE8A6]">กติกา &amp; อัตราการใช้แต้มสะสม:</p>
                <p>• <strong>100 แต้ม = 1 บาท</strong> ใช้เป็นส่วนลดดูดวงส่วนตัวหรือสั่งซื้อสินค้า (ไม่สามารถแลกเป็นเงินสดได้)</p>
                <p>• <strong>หมุนวงล้อเลขศาสตร์เพิ่ม</strong> (เมื่อสิทธิ์ฟรีหมด): ใช้ <strong>30 แต้ม / 1 ครั้ง</strong></p>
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
                <span className="text-white/80">สิทธิ์วงล้อเลขศาสตร์วันนี้</span>
                <span className="font-medium tabular-nums text-white">
                  {freeSpinsLeft > 50
                    ? 'ไม่จำกัด'
                    : freeSpinsLeft > 0
                      ? `คงเหลือ ${freeSpinsLeft} ครั้ง`
                      : 'ใช้ครบแล้ว (หมุนเพิ่ม 30 แต้ม)'}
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
      </div>
    </section>
  );
};
