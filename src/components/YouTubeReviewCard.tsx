import React, { useState } from 'react';
import { ExternalLink, Play, Sparkles } from 'lucide-react';

interface YouTubeReviewCardProps {
  videoId?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  durationLabel?: string;
  compact?: boolean;
}

export const JITDERMTAE_REVIEW_VIDEO_ID = 'o-8Vmi-b4gc';

export const YouTubeReviewCard: React.FC<YouTubeReviewCardProps> = ({
  videoId = JITDERMTAE_REVIEW_VIDEO_ID,
  eyebrow = 'วิดีโอรีวิวไพ่จิตเดิมแท้ 99 ใบ · ลิขสิทธิ์เฉพาะอาจารย์วนีย์ณัท',
  title = 'ชมรีวิวสำรับไพ่จิตเดิมแท้ 99 ใบ ของจริง (ความยาว 5 นาที)',
  description = 'พาชมหน้าไพ่จริง โทนสีเอกลักษณ์ และแนวคิดการอ่านไพ่จิตเดิมแท้เพื่อการเยียวยาใจและปรับมุมมองชีวิตก่อนตัดสินใจ',
  durationLabel = '5 นาที · YouTube',
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const watchUrl = `https://youtu.be/${videoId}`;
  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
  const thumbUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-[#C9BCEF] bg-white shadow-sm ${
        compact ? '' : 'grid items-center lg:grid-cols-12'
      }`}
    >
      {/* 16:9 Lite Click-to-Play Video Stage */}
      <div
        className={`relative aspect-video w-full overflow-hidden bg-[#1D1242] ${
          compact ? '' : 'lg:col-span-6'
        }`}
      >
        {isPlaying ? (
          <iframe
            src={embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={`เล่นวิดีโอ: ${title}`}
            className="group relative flex h-full w-full items-center justify-center text-left focus:outline-none"
          >
            <img
              src={thumbUrl}
              alt={title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1B1040]/85 via-[#2B1B66]/30 to-[#1B1040]/35" />

            {/* Top Duration Tag */}
            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#1D1242]/75 px-3 py-1 text-[11px] font-semibold text-[#FCE8A6] backdrop-blur-xs">
              <Sparkles className="h-3 w-3 text-[#7AE8E0]" />
              <span>{durationLabel}</span>
            </span>

            {/* Center Play Button */}
            <span className="prism-gradient-btn relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/80 text-white shadow-xl transition-transform duration-200 group-hover:scale-110">
              <Play className="ml-1 h-7 w-7 fill-white text-white" />
            </span>

            <span className="absolute right-3 bottom-3 left-3 text-center text-xs font-semibold text-white/95 drop-shadow-xs">
              แตะเพื่อเล่นวิดีโอรีวิวไพ่จิตเดิมแท้ทันที
            </span>
          </button>
        )}
      </div>

      {/* Video Info Panel */}
      <div
        className={`flex flex-col justify-between p-5 sm:p-6 ${
          compact ? '' : 'lg:col-span-6 lg:p-7'
        }`}
      >
        <div>
          <p className="text-xs font-bold text-[#9C35AE]">{eyebrow}</p>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#1F1947] sm:text-xl">
            {title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#4B4376]">{description}</p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {!isPlaying && (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              className="prism-gradient-btn inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white shadow-xs"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
              <span>เล่นวิดีโอที่นี่</span>
            </button>
          )}
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#CFC5F0] bg-[#FAF8FF] px-4 text-xs font-semibold text-[#3948B3] transition-colors hover:bg-[#EFEAFD]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>เปิดชมบน YouTube</span>
          </a>
        </div>
      </div>
    </div>
  );
};
