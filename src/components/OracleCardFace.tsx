import React from 'react';
import { OracleCard } from '../types/jitdermtae';
import { BRAND_ASSETS } from '../data/assets';

interface OracleCardBackProps {
  className?: string;
  compact?: boolean;
  customBackUrl?: string;
}

export const OracleCardBack: React.FC<OracleCardBackProps> = ({
  className = '',
  customBackUrl,
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[#C7B4EA]/80 bg-[#3B1F6B] shadow-sm select-none ${className}`}
    >
      <img
        src={customBackUrl || BRAND_ASSETS.cardBack}
        alt="ด้านหลังไพ่จิตเดิมแท้ 99 ใบ"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-center"
      />
    </div>
  );
};

interface OracleCardFaceProps {
  card: OracleCard;
  customImageUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const PALETTES = [
  'from-[#3B1F6B]/70 via-[#5B21B6]/30 to-[#1E1038]/90',
  'from-[#4A2574]/65 via-[#7C3AED]/25 to-[#241442]/90',
  'from-[#311B5C]/70 via-[#8B5CF6]/25 to-[#1C0F33]/90',
  'from-[#3F1D63]/65 via-[#6D28D9]/25 to-[#22123E]/90',
  'from-[#2D1854]/70 via-[#7E22CE]/25 to-[#1E0F38]/90',
  'from-[#431F6B]/65 via-[#9333EA]/20 to-[#241442]/90',
];

const MotifEmblem: React.FC<{ motif: OracleCard['motif'] }> = ({ motif }) => {
  switch (motif) {
    case 'lotus':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M40 16 C47 28, 49 40, 40 56 C31 40, 33 28, 40 16 Z" />
          <path d="M40 56 C27 48, 20 38, 22 26 C31 31, 36 42, 40 56 Z" />
          <path d="M40 56 C53 48, 60 38, 58 26 C49 31, 44 42, 40 56 Z" />
          <path d="M18 58 Q40 66 62 58" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M48 18 A22 22 0 1 0 58 55 A17 17 0 1 1 48 18 Z" />
          <circle cx="53" cy="28" r="2" fill="currentColor" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <circle cx="40" cy="40" r="13" />
          <path d="M40 14 V22 M40 58 V66 M14 40 H22 M58 40 H66 M22 22 L28 28 M52 52 L58 58 M58 22 L52 28 M28 52 L22 58" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M16 34 Q28 26 40 34 T64 34" />
          <path d="M16 45 Q28 37 40 45 T64 45" />
          <path d="M22 56 Q31 50 40 56 T58 56" />
        </svg>
      );
    case 'mountain':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M14 58 L35 24 L50 46 L58 34 L68 58 Z" />
          <circle cx="57" cy="21" r="4" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M40 14 V21" />
          <path d="M30 24 H50 L54 44 L48 56 H32 L26 44 Z" />
          <path d="M40 33 C43 37, 43 42, 40 46 C37 42, 37 37, 40 33 Z" />
          <path d="M36 56 V63 M44 56 V63" />
        </svg>
      );
    case 'mirror':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <ellipse cx="40" cy="39" rx="18" ry="23" />
          <ellipse cx="40" cy="39" rx="13" ry="18" strokeDasharray="3 3" />
          <path d="M32 31 L46 45" />
        </svg>
      );
    case 'tree':
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M40 62 V30" />
          <path d="M40 44 L28 34 M40 38 L52 29" />
          <circle cx="40" cy="29" r="14" />
          <path d="M26 62 H54" />
        </svg>
      );
    case 'path':
    default:
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#F8DC88]" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M24 62 C32 48, 35 38, 39 20" />
          <path d="M56 62 C48 48, 45 38, 41 20" />
          <circle cx="40" cy="17" r="4" />
        </svg>
      );
  }
};

export const OracleCardFace: React.FC<OracleCardFaceProps> = ({
  card,
  customImageUrl,
  size = 'lg',
}) => {
  const resolvedImage = customImageUrl || card.imageUrl;
  const gradientClass = PALETTES[card.paletteIndex % PALETTES.length];
  const paddedNo = String(card.id).padStart(2, '0');

  const sizeClass =
    size === 'sm'
      ? 'w-full max-w-[190px] aspect-[3/4]'
      : size === 'md'
        ? 'w-full max-w-[230px] aspect-[3/4]'
        : 'w-full max-w-[280px] aspect-[3/4]';

  return (
    <div
      className={`relative mx-auto overflow-hidden rounded-2xl border border-[#D4AF37]/70 bg-[#241442] shadow-md ${sizeClass}`}
    >
      {/* Card Art Layer: Uploaded real face photo OR collector base artwork */}
      <img
        src={resolvedImage || BRAND_ASSETS.cardArtSerenity}
        alt={`ไพ่จิตเดิมแท้ใบที่ ${card.id} ${card.thaiName}`}
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover transition-transform duration-300 ${
          resolvedImage ? '' : 'opacity-85'
        }`}
      />

      {/* Measured artistic scrim for crisp typography & motif clarity */}
      <div
        className={`absolute inset-0 bg-gradient-to-b ${
          resolvedImage
            ? 'from-[#1E1038]/55 via-transparent to-[#1E1038]/90'
            : gradientClass
        }`}
      />

      {/* Inner gold gallery frame */}
      <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#F5C542]/55" />

      {/* Top Card Index */}
      <div className="absolute inset-x-0 top-4 flex items-center justify-between px-5 text-xs font-medium text-[#FCE9A6]">
        <span className="tabular-nums tracking-wider">NO. {paddedNo}</span>
        <span className="font-serif-en tracking-widest opacity-90">99</span>
      </div>

      {/* Center Collector Motif (shown when custom card photo is not uploaded yet) */}
      {!resolvedImage && (
        <div className="absolute inset-0 flex items-center justify-center pb-10">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[#F5C542]/45 bg-[#241442]/45 backdrop-blur-[2px]">
            <MotifEmblem motif={card.motif} />
          </div>
        </div>
      )}

      {/* Bottom Title Plate */}
      <div className="absolute inset-x-0 bottom-0 px-4 pt-8 pb-4 text-center text-white">
        <p className="font-display text-sm font-semibold leading-snug sm:text-base">
          {card.thaiName}
        </p>
        <p className="mt-0.5 font-serif-en text-xs tracking-wide text-[#F8DC88]">
          {card.englishName}
        </p>
      </div>
    </div>
  );
};
