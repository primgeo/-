import React from 'react';
import { Eye, Sparkles, Star, Users } from 'lucide-react';

export interface PublicSiteStats {
  totalVisits: number;
  wheelSpins: number;
  cardDraws: number;
  guideReads: number;
  totalReadings: number;
  totalMembers: number;
  totalReviews: number;
}

interface LiveUsageStatsStripProps {
  stats: PublicSiteStats | null;
  fallbackReviewCount: number;
  onJumpToWheel?: () => void;
  onOpenAuth?: () => void;
}

export const LiveUsageStatsStrip: React.FC<LiveUsageStatsStripProps> = ({
  stats,
  fallbackReviewCount,
  onJumpToWheel,
  onOpenAuth,
}) => {
  const visits = stats ? Math.max(1, stats.totalVisits) : 1;
  const readings = stats ? stats.totalReadings : 0;
  const members = stats ? stats.totalMembers : 0;
  const reviewCount = stats ? Math.max(stats.totalReviews, fallbackReviewCount) : fallbackReviewCount;

  const items = [
    {
      label: 'ผู้เข้าเยี่ยมชมเว็บ',
      value: visits.toLocaleString('th-TH'),
      unit: 'ครั้ง',
      sub: 'สะสมจริงจากผู้เข้าชม',
      icon: Eye,
      accent: 'text-[#5846B4] bg-[#F3EEFD]',
      onClick: undefined,
    },
    {
      label: 'เขย่าเซียมซี & เปิดไพ่แล้ว',
      value: readings.toLocaleString('th-TH'),
      unit: 'ครั้ง',
      sub: 'ทดลองเขย่าเซียมซีฟรีได้ทันที',
      icon: Sparkles,
      accent: 'text-[#1E7C8B] bg-[#EAF8FA]',
      onClick: onJumpToWheel,
    },
    {
      label: 'สมาชิกชุมชนจิตเดิมแท้',
      value: members.toLocaleString('th-TH'),
      unit: 'ท่าน',
      sub: 'ลงทะเบียนฟรีด้วยชื่อเล่น + เบอร์/LINE',
      icon: Users,
      accent: 'text-[#6D28D9] bg-[#F6F0FE]',
      onClick: onOpenAuth,
    },
    {
      label: 'รีวิวความประทับใจ',
      value: reviewCount.toLocaleString('th-TH'),
      unit: 'รีวิว',
      sub: 'เสียงจริงจากผู้ใช้งาน',
      icon: Star,
      accent: 'text-[#B47B09] bg-[#FFF8E1]',
      onClick: undefined,
    },
  ];

  return (
    <section
      aria-label="สถิติการใช้งานเว็บไซต์จิตเดิมแท้"
      className="border-b border-[#D8D3F0] bg-white/90 py-5 backdrop-blur-xs"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {items.map((item) => {
            const Icon = item.icon;
            const Wrapper = item.onClick ? 'button' : 'div';
            return (
              <Wrapper
                key={item.label}
                {...(item.onClick ? { type: 'button' as const, onClick: item.onClick } : {})}
                className={`flex items-center gap-3 rounded-2xl border border-[#E5DFF6] bg-[#FCFBFF] p-3.5 text-left transition-all sm:p-4 ${
                  item.onClick ? 'cursor-pointer hover:border-[#B9A4EC] hover:bg-white hover:shadow-xs' : ''
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-[#5B4E82] sm:text-xs">
                    {item.label}
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="font-display text-xl font-extrabold tabular-nums text-[#1F1947] sm:text-2xl">
                      {item.value}
                    </span>
                    <span className="text-[11px] font-semibold text-[#64598A]">{item.unit}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-[#776B9B] sm:text-[11px]">
                    {item.sub}
                  </p>
                </div>
              </Wrapper>
            );
          })}
        </div>
      </div>
    </section>
  );
};
