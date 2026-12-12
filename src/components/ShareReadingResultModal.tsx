import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  MessageSquareHeart,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import {
  buildLineShareHref,
  buildReferralShareUrl,
  copyTextReliably,
  copyTextSync,
} from '../services/shareLink';
import { NumerologyEntry, OracleCard, ThreeCardCategory } from '../types/jitdermtae';

export type SingleCardShareFocus =
  | 'overview'
  | 'work'
  | 'finance'
  | 'love'
  | 'health'
  | 'advice';

export type ReadingSharePayload =
  | {
      mode: 'wheel';
      entry: NumerologyEntry;
    }
  | {
      mode: 'single-card';
      card: OracleCard;
      focusKey: SingleCardShareFocus;
      focusLabel: string;
    }
  | {
      mode: 'three-cards';
      cards: [OracleCard, OracleCard, OracleCard];
      categoryLabel: string;
      topicLabel: string;
      readingField: ThreeCardCategory;
    };

export interface ShareReadingResultModalProps {
  isOpen: boolean;
  initialPayload: ReadingSharePayload | null;
  /** When true, displays 3 template switcher tabs so users/teacher can preview all 3 share card styles */
  allowTemplateSwitcher?: boolean;
  brandThai: string;
  contactLineLabel?: string;
  numerologyEntries: NumerologyEntry[];
  oracleCards: OracleCard[];
  customImages?: Record<number, string>;
  logoUrl?: string;
  referralCode?: string | null;
  defaultAuthorName?: string;
  onClose: () => void;
  onShareCompleted?: (channelLabel: string, modeLabel: string) => void;
  onRequestReview?: (readingType: string) => void;
}

interface PreparedReadingImage {
  key: string;
  file: File;
  pngBlob: Blob | null;
  dataUrl: string;
}

const OFFICIAL_WEBSITE_DISPLAY = 'jitdermtae.com';
const OFFICIAL_LINE_FALLBACK = '@jitdermtae';
const OFFICIAL_HASHTAGS = '#ไพ่จิตเดิมแท้ #อาจารย์วนีย์ณัท #จิตเดิมแท้ #รีวิวดูดวง';

const REVIEW_PRESETS: Record<ReadingSharePayload['mode'], string[]> = {
  wheel: [
    'หมุนวงล้อได้เลขตรงกับชีวิตตอนนี้มากค่ะ อ่านแล้วใจสงบและมีกำลังใจขึ้นเยอะเลย',
    'คำทำนายละเอียดและอบอุ่นมาก ช่วยเตือนสติได้ดีสุดๆ แนะนำเลยค่ะ',
    'ลองหมุนฟรีครั้งแรกแต่แม่นจนต้องแชร์ต่อ ชอบโทนคำแนะนำที่ให้พลังบวกมากค่ะ',
  ],
  'single-card': [
    'เปิดไพ่จิตเดิมแท้ 1 ใบ คำทำนายตรงใจมาก อ่านจบแล้วรู้สึกโล่งและเห็นทางออกชัดขึ้นค่ะ',
    'ภาพไพ่สวยสงบมาก คำแนะนำจากจิตเดิมแท้ช่วยฮีลใจได้ดีจริงๆ ค่ะ',
    'เปิดไพ่ฟรีแต่ความหมายลึกซึ้งมาก เหมือนมีคนเข้าใจความรู้สึกเราอยู่ข้างๆ เลยค่ะ',
  ],
  'three-cards': [
    'เปิดไพ่ 3 ใบ อดีต–ปัจจุบัน–อนาคต เรียงเรื่องราวตรงมาก ช่วยให้ตัดสินใจได้มั่นใจขึ้นเยอะเลยค่ะ',
    'คำทำนายเชื่อมโยงกันละเอียดมาก อ่านบทสรุปแล้วเข้าใจจังหวะชีวิตตัวเองชัดขึ้นจริงๆ ค่ะ',
    'คุ้มค่ามากค่ะ ทั้งความหมายไพ่และแนวทางปฏิบัติที่นำไปใช้ได้จริง แนะนำให้ลองเปิดดูนะคะ',
  ],
};

const MODE_TABS: Array<{
  mode: ReadingSharePayload['mode'];
  shortLabel: string;
  readingTypeLabel: string;
}> = [
  {
    mode: 'wheel',
    shortLabel: 'วงล้อ 0–99,00',
    readingTypeLabel: 'วงล้อเลขศาสตร์ 0–99,00',
  },
  {
    mode: 'single-card',
    shortLabel: 'ไพ่จิตเดิมแท้ 1 ใบ',
    readingTypeLabel: 'ไพ่จิตเดิมแท้ 1 ใบ',
  },
  {
    mode: 'three-cards',
    shortLabel: 'ไพ่จิตเดิมแท้ 3 ใบ',
    readingTypeLabel: 'ไพ่จิตเดิมแท้ 3 ใบ',
  },
];

function extractLineHandle(raw?: string): string {
  const cleaned = (raw || '').trim();
  const match = cleaned.match(/@[A-Za-z0-9._-]+/);
  return match ? match[0] : OFFICIAL_LINE_FALLBACK;
}

function trimSnippet(text: string, maxChars: number): string {
  const cleaned = (text || '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  const cut = cleaned.slice(0, maxChars - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxChars * 0.55 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (
      /^https?:\/\//i.test(src) &&
      typeof window !== 'undefined' &&
      !src.startsWith(window.location.origin)
    ) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapThaiCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  const chars = Array.from((text || '').replace(/\s+/g, ' ').trim());
  let current = '';

  for (let i = 0; i < chars.length; i++) {
    const test = current + chars[i];
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      const lastSpace = current.lastIndexOf(' ');
      if (lastSpace > current.length * 0.55) {
        lines.push(current.slice(0, lastSpace).trim());
        current = current.slice(lastSpace + 1) + chars[i];
      } else {
        lines.push(current.trim());
        current = chars[i];
      }
      if (lines.length >= maxLines - 1) {
        const remaining = current + chars.slice(i + 1).join('');
        let trimmed = remaining.trim();
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed.length < remaining.trim().length ? `${trimmed}...` : trimmed);
        return lines;
      }
    } else {
      current = test;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let dx = x;
  let dy = y;
  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    dx = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    dy = y - (drawH - h) / 2;
  }
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

async function drawOracleCardOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  card: OracleCard;
  customImageUrl?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  compact?: boolean;
}) {
  const { ctx, card, customImageUrl, x, y, w, h, radius, compact = false } = params;

  // Shadow base
  ctx.save();
  ctx.shadowColor = 'rgba(14, 8, 38, 0.52)';
  ctx.shadowBlur = compact ? 24 : 36;
  ctx.shadowOffsetY = compact ? 10 : 14;
  ctx.fillStyle = '#241442';
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.restore();

  const resolvedImgSrc = customImageUrl || card.imageUrl;
  let loadedImg = resolvedImgSrc ? await loadImageElement(resolvedImgSrc) : null;
  if (!loadedImg && !resolvedImgSrc) {
    loadedImg = await loadImageElement(BRAND_ASSETS.cardArtSerenity);
  }
  if (!loadedImg) {
    loadedImg = await loadImageElement(BRAND_ASSETS.cardBack);
  }

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  if (loadedImg) {
    drawCoverImage(ctx, loadedImg, x, y, w, h);
  } else {
    const fallbackGrad = ctx.createLinearGradient(x, y, x, y + h);
    fallbackGrad.addColorStop(0, '#4B2182');
    fallbackGrad.addColorStop(1, '#1E1038');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(x, y, w, h);
  }

  if (!resolvedImgSrc) {
    const scrim = ctx.createLinearGradient(x, y, x, y + h);
    scrim.addColorStop(0, 'rgba(38, 18, 76, 0.56)');
    scrim.addColorStop(0.5, 'rgba(65, 32, 128, 0.24)');
    scrim.addColorStop(1, 'rgba(20, 10, 44, 0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(245, 197, 66, 0.72)';
    ctx.lineWidth = compact ? 1.8 : 2.4;
    drawRoundedRect(ctx, x + 12, y + 12, w - 24, h - 24, Math.max(10, radius - 8));
    ctx.stroke();

    ctx.fillStyle = '#FCE9A6';
    ctx.font = `700 ${compact ? 17 : 21}px "Noto Sans Thai", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`NO. ${String(card.id).padStart(2, '0')}`, x + 22, y + (compact ? 38 : 48));
    ctx.textAlign = 'right';
    ctx.fillText('99', x + w - 22, y + (compact ? 38 : 48));

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${compact ? 21 : 28}px "Noto Sans Thai", "Prompt", sans-serif`;
    const nameLines = wrapThaiCanvasText(ctx, card.thaiName, w - 34, 2);
    const nameBaseY = y + h - (compact ? 42 : 62) - (nameLines.length - 1) * (compact ? 24 : 32);
    nameLines.forEach((line, idx) => {
      ctx.fillText(line, x + w / 2, nameBaseY + idx * (compact ? 24 : 32));
    });

    if (!compact) {
      ctx.fillStyle = '#F8DC88';
      ctx.font = '600 18px Georgia, serif';
      ctx.fillText(card.englishName, x + w / 2, y + h - 28);
    }
  }
  ctx.restore();

  // Gold collector border
  ctx.strokeStyle = 'rgba(248, 220, 136, 0.88)';
  ctx.lineWidth = compact ? 2.8 : 3.4;
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.stroke();
}

function drawPrismaticCanvasChrome(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  brandThai: string;
  subtitleText: string;
  lineHandle: string;
}) {
  const { ctx, width, height, brandThai, subtitleText, lineHandle } = params;

  // 1) Prismatic Orchid -> Amethyst -> Indigo -> Teal Backdrop (Exact Brand Harmony)
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#5A258C');
  bgGrad.addColorStop(0.38, '#3B2888');
  bgGrad.addColorStop(0.72, '#2B4C9B');
  bgGrad.addColorStop(1, '#1E7D8B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle prismatic crystal facets
  ctx.save();
  ctx.fillStyle = 'rgba(232, 132, 232, 0.14)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(540, 0);
  ctx.lineTo(250, 420);
  ctx.lineTo(0, 310);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(116, 232, 224, 0.14)';
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(640, 0);
  ctx.lineTo(850, 470);
  ctx.lineTo(width, 360);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(252, 232, 166, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(420, height);
  ctx.lineTo(140, height - 290);
  ctx.lineTo(0, height - 210);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Outer gold collector frame + subtle inner hairline
  ctx.strokeStyle = 'rgba(252, 232, 166, 0.48)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 34, 34, width - 68, height - 68, 42);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 46, 46, width - 92, height - 92, 34);
  ctx.stroke();

  // Top Brand Crest
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCE8A6';
  ctx.font = '700 30px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(`✨ ${brandThai} · JITDERMTAE ✨`, width / 2, 102);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.font = '600 24px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(subtitleText, width / 2, 144);

  // Bottom Contact & Brand Footer
  const footerDividerY = height - 156;
  const lineGrad = ctx.createLinearGradient(120, footerDividerY, width - 120, footerDividerY);
  lineGrad.addColorStop(0, 'rgba(252, 232, 166, 0)');
  lineGrad.addColorStop(0.5, 'rgba(252, 232, 166, 0.55)');
  lineGrad.addColorStop(1, 'rgba(252, 232, 166, 0)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, footerDividerY);
  ctx.lineTo(width - 120, footerDividerY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(
    `🌐 ${OFFICIAL_WEBSITE_DISPLAY}   ·   💬 LINE: ${lineHandle}`,
    width / 2,
    height - 110,
  );

  ctx.fillStyle = '#B8F3EC';
  ctx.font = '600 22px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(OFFICIAL_HASHTAGS, width / 2, height - 72);
}

function drawReviewRibbon(params: {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  w: number;
  h: number;
  reviewText: string;
  authorName: string;
}) {
  const { ctx, x, y, w, h, reviewText, authorName } = params;

  ctx.save();
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, 'rgba(255, 251, 238, 0.96)');
  bg.addColorStop(1, 'rgba(246, 243, 255, 0.96)');
  ctx.fillStyle = bg;
  drawRoundedRect(ctx, x, y, w, h, 26);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 197, 66, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Top stars + author
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D99B00';
  ctx.font = '700 22px "Noto Sans Thai", sans-serif';
  ctx.fillText('★★★★★', x + 32, y + 40);

  ctx.fillStyle = '#4C2E85';
  ctx.font = '700 21px "Noto Sans Thai", "Prompt", sans-serif';
  const cleanAuthor = authorName.trim() || 'ความประทับใจจากผู้ใช้งานจริง';
  ctx.fillText(`รีวิวจาก ${cleanAuthor}`, x + 178, y + 40);

  // Quote body
  ctx.fillStyle = '#1F1947';
  ctx.font = '600 24px "Noto Sans Thai", "Prompt", sans-serif';
  const lines = wrapThaiCanvasText(ctx, `“${reviewText.trim()}”`, w - 64, 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, x + 32, y + 82 + idx * 34);
  });
  ctx.restore();
}

async function generateReadingShareCardImage(params: {
  payload: ReadingSharePayload;
  brandThai: string;
  lineHandle: string;
  customImages: Record<number, string>;
  logoUrl?: string;
  reviewNote: string;
  authorName: string;
  renderKey: string;
}): Promise<PreparedReadingImage | null> {
  const {
    payload,
    brandThai,
    lineHandle,
    customImages,
    logoUrl,
    reviewNote,
    authorName,
    renderKey,
  } = params;

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const hasReview = reviewNote.trim().length > 0;
  const footerTopY = height - 178;

  if (payload.mode === 'wheel') {
    const { entry } = payload;
    drawPrismaticCanvasChrome({
      ctx,
      width,
      height,
      brandThai,
      subtitleText: '🎡 สรุปผลคำทำนายวงล้อเลขศาสตร์ 0–99,00 · จิตเดิมแท้',
      lineHandle,
    });

    // Hero Medallion + Archetype Banner (y: 176..438)
    const bannerX = 76;
    const bannerY = 176;
    const bannerW = width - 152;
    const bannerH = 252;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
    drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(252, 232, 166, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Gold Numerology Medallion (left)
    const medCx = bannerX + 132;
    const medCy = bannerY + bannerH / 2;
    const medR = 96;

    const medGrad = ctx.createRadialGradient(medCx - 24, medCy - 24, 10, medCx, medCy, medR);
    medGrad.addColorStop(0, '#FFF6D6');
    medGrad.addColorStop(0.55, '#F5C542');
    medGrad.addColorStop(1, '#C58B16');
    ctx.beginPath();
    ctx.arc(medCx, medCy, medR, 0, Math.PI * 2);
    ctx.fillStyle = medGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(medCx, medCy, medR - 10, 0, Math.PI * 2);
    ctx.fillStyle = '#251754';
    ctx.fill();
    ctx.strokeStyle = 'rgba(252, 232, 166, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCE8A6';
    ctx.font = '700 20px "Noto Sans Thai", sans-serif';
    ctx.fillText('เลขมงคล', medCx, medCy - 34);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 72px "Noto Sans Thai", "Prompt", sans-serif';
    ctx.fillText(entry.code, medCx, medCy + 34);

    // Optional small emblem on top right of banner
    const emblemImg = await loadImageElement(logoUrl || BRAND_ASSETS.logoEmblem);
    if (emblemImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(bannerX + bannerW - 58, bannerY + 56, 30, 0, Math.PI * 2);
      ctx.clip();
      drawCoverImage(ctx, emblemImg, bannerX + bannerW - 88, bannerY + 26, 60, 60);
      ctx.restore();
      ctx.strokeStyle = 'rgba(252, 232, 166, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bannerX + bannerW - 58, bannerY + 56, 30, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Archetype title & keyword (right of medallion)
    const textLeft = bannerX + 258;
    const textMaxW = bannerW - 350;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7AE8E0';
    ctx.font = '700 22px "Noto Sans Thai", sans-serif';
    ctx.fillText(`หมายเลขนำโชค ${entry.code} · พลังเลขประจำรอบ`, textLeft, bannerY + 62);

    ctx.fillStyle = '#FCE8A6';
    ctx.font = '700 36px "Noto Sans Thai", "Prompt", sans-serif';
    const titleLines = wrapThaiCanvasText(ctx, entry.title, textMaxW, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, textLeft, bannerY + 114 + idx * 44);
    });

    const keywordBaseY = bannerY + 114 + titleLines.length * 44 + 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '600 23px "Noto Sans Thai", sans-serif';
    const kwLines = wrapThaiCanvasText(
      ctx,
      `หัวใจพลังเลข: ${entry.keyword} · ${entry.energyTone}`,
      textMaxW + 46,
      2,
    );
    kwLines.forEach((line, idx) => {
      ctx.fillText(line, textLeft, keywordBaseY + idx * 32);
    });

    // 2x2 Frosted Facet Grid
    const gridX = 76;
    const gridY = 456;
    const gridW = width - 152;
    const reviewH = hasReview ? 156 : 0;
    const gridBottom = footerTopY - (hasReview ? reviewH + 26 : 16);
    const gridH = gridBottom - gridY;
    const gap = 22;
    const cellW = (gridW - gap) / 2;
    const cellH = (gridH - gap) / 2;

    const facets = [
      {
        label: '💼 ภาพรวม / การงาน',
        body: entry.overviewAndWork,
        bg: 'rgba(250, 248, 255, 0.96)',
        border: '#D7CEF5',
        accent: '#3948B3',
      },
      {
        label: '💰 การเงิน',
        body: entry.finance,
        bg: 'rgba(242, 250, 252, 0.96)',
        border: '#C4E4EA',
        accent: '#1E7C8B',
      },
      {
        label: '💜 ความรัก',
        body: entry.love,
        bg: 'rgba(253, 246, 255, 0.96)',
        border: '#E5CEF0',
        accent: '#A83BB6',
      },
      {
        label: '🌿 สุขภาพ',
        body: entry.health,
        bg: 'rgba(243, 251, 249, 0.96)',
        border: '#C4E6DF',
        accent: '#1D7A72',
      },
    ];

    facets.forEach((facet, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = gridX + col * (cellW + gap);
      const cy = gridY + row * (cellH + gap);

      ctx.fillStyle = facet.bg;
      drawRoundedRect(ctx, cx, cy, cellW, cellH, 26);
      ctx.fill();
      ctx.strokeStyle = facet.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = facet.accent;
      ctx.font = '700 25px "Noto Sans Thai", "Prompt", sans-serif';
      ctx.fillText(facet.label, cx + 28, cy + 48);

      ctx.fillStyle = '#261F4D';
      ctx.font = '500 22px "Noto Sans Thai", "Prompt", sans-serif';
      const maxLines = hasReview ? 4 : 6;
      const bodyLines = wrapThaiCanvasText(ctx, facet.body, cellW - 56, maxLines);
      bodyLines.forEach((line, lIdx) => {
        ctx.fillText(line, cx + 28, cy + 88 + lIdx * 34);
      });
    });

    if (hasReview) {
      drawReviewRibbon({
        ctx,
        x: 76,
        y: footerTopY - reviewH - 8,
        w: width - 152,
        h: reviewH,
        reviewText: reviewNote,
        authorName,
      });
    }
  } else if (payload.mode === 'single-card') {
    const { card, focusKey, focusLabel } = payload;
    drawPrismaticCanvasChrome({
      ctx,
      width,
      height,
      brandThai,
      subtitleText: `🃏 สรุปคำทำนายไพ่จิตเดิมแท้ 1 ใบ · ${focusLabel}`,
      lineHandle,
    });

    // Centered Oracle Card Showcase (306 x 408)
    const cardW = 306;
    const cardH = 408;
    const cardX = (width - cardW) / 2;
    const cardY = 172;

    await drawOracleCardOnCanvas({
      ctx,
      card,
      customImageUrl: customImages[card.id],
      x: cardX,
      y: cardY,
      w: cardW,
      h: cardH,
      radius: 26,
    });

    // Card Title Ribbon
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCE8A6';
    ctx.font = '700 36px "Noto Sans Thai", "Prompt", sans-serif';
    ctx.fillText(
      `ไพ่ใบที่ ${card.id} “${card.thaiName}”`,
      width / 2,
      cardY + cardH + 54,
    );

    ctx.fillStyle = '#B8F3EC';
    ctx.font = '600 22px "Noto Sans Thai", sans-serif';
    ctx.fillText(
      `${card.englishName}  ·  ${card.mood}`,
      width / 2,
      cardY + cardH + 88,
    );

    // Frosted Glass Summary Card
    const boxX = 76;
    const boxY = cardY + cardH + 112;
    const boxW = width - 152;
    const reviewH = hasReview ? 150 : 0;
    const boxBottom = footerTopY - (hasReview ? reviewH + 22 : 16);
    const boxH = boxBottom - boxY;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 30);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 204, 248, 0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const primaryLabel =
      focusKey === 'overview'
        ? '✨ ความหมายหลักของไพ่'
        : focusKey === 'advice'
          ? '🧭 สาส์นสำคัญจากจิตเดิมแท้'
          : `✨ คำทำนาย${focusLabel}`;
    const primaryBody =
      focusKey === 'overview'
        ? card.cardMeaning
        : card.readings[focusKey] || card.cardMeaning;

    const showAdviceBlock = focusKey !== 'advice';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#3948B3';
    ctx.font = '700 24px "Noto Sans Thai", "Prompt", sans-serif';
    ctx.fillText(primaryLabel, boxX + 36, boxY + 46);

    ctx.fillStyle = '#1F1947';
    ctx.font = '600 24px "Noto Sans Thai", "Prompt", sans-serif';
    const primaryMaxLines = showAdviceBlock ? (hasReview ? 3 : 4) : hasReview ? 5 : 7;
    const primaryLines = wrapThaiCanvasText(ctx, primaryBody, boxW - 72, primaryMaxLines);
    primaryLines.forEach((line, idx) => {
      ctx.fillText(line, boxX + 36, boxY + 86 + idx * 36);
    });

    if (showAdviceBlock) {
      const dividerY = boxY + 86 + primaryLines.length * 36 + 8;
      ctx.strokeStyle = '#E5DCF7';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(boxX + 36, dividerY);
      ctx.lineTo(boxX + boxW - 36, dividerY);
      ctx.stroke();

      ctx.fillStyle = '#1E7C8B';
      ctx.font = '700 24px "Noto Sans Thai", "Prompt", sans-serif';
      ctx.fillText('💫 คำแนะนำจากจิตเดิมแท้', boxX + 36, dividerY + 38);

      ctx.fillStyle = '#2B2259';
      ctx.font = '600 23px "Noto Sans Thai", "Prompt", sans-serif';
      const remainingH = boxY + boxH - (dividerY + 56);
      const adviceMaxLines = Math.max(2, Math.min(4, Math.floor(remainingH / 34)));
      const adviceLines = wrapThaiCanvasText(
        ctx,
        `“${card.readings.advice}”`,
        boxW - 72,
        adviceMaxLines,
      );
      adviceLines.forEach((line, idx) => {
        ctx.fillText(line, boxX + 36, dividerY + 76 + idx * 34);
      });
    }

    if (hasReview) {
      drawReviewRibbon({
        ctx,
        x: 76,
        y: footerTopY - reviewH - 8,
        w: width - 152,
        h: reviewH,
        reviewText: reviewNote,
        authorName,
      });
    }
  } else {
    // 3-Card Reading Layout (Past -> Present -> Future)
    const { cards, categoryLabel, topicLabel, readingField } = payload;
    drawPrismaticCanvasChrome({
      ctx,
      width,
      height,
      brandThai,
      subtitleText: '🔮 สรุปคำทำนายไพ่จิตเดิมแท้ 3 ใบ · อดีต → ปัจจุบัน → อนาคต',
      lineHandle,
    });

    // Category & Topic Ribbon (y: 168..224)
    const ribbonText = `${categoryLabel}  ·  เรื่อง “${topicLabel}”`;
    ctx.font = '700 24px "Noto Sans Thai", "Prompt", sans-serif';
    const ribbonW = Math.min(width - 152, ctx.measureText(ribbonText).width + 72);
    const ribbonX = (width - ribbonW) / 2;
    const ribbonY = 166;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    drawRoundedRect(ctx, ribbonX, ribbonY, ribbonW, 50, 25);
    ctx.fill();
    ctx.strokeStyle = 'rgba(252, 232, 166, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCE8A6';
    ctx.fillText(ribbonText, width / 2, ribbonY + 34);

    // 3-Card Collector Row (y: 238..568)
    const slotMeta = [
      { label: '① อดีต', pillBg: '#A83BB6', textColor: '#A83BB6', rowBg: '#FDF8FE', rowBorder: '#E8D2F0' },
      { label: '② ปัจจุบัน', pillBg: '#3948B3', textColor: '#3948B3', rowBg: '#F6F7FF', rowBorder: '#D4DAFA' },
      { label: '③ อนาคต', pillBg: '#1E7C8B', textColor: '#1E7C8B', rowBg: '#F1FAFB', rowBorder: '#BFE2E8' },
    ];

    const cardW = 248;
    const cardH = 326;
    const cardGap = 42;
    const rowStartX = (width - (cardW * 3 + cardGap * 2)) / 2;
    const cardTopY = 244;

    for (let i = 0; i < 3; i++) {
      const card = cards[i];
      const cx = rowStartX + i * (cardW + cardGap);

      // Position Pill above card
      ctx.fillStyle = slotMeta[i].pillBg;
      drawRoundedRect(ctx, cx + 44, cardTopY - 6, cardW - 88, 34, 17);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 19px "Noto Sans Thai", sans-serif';
      ctx.fillText(slotMeta[i].label, cx + cardW / 2, cardTopY + 18);

      await drawOracleCardOnCanvas({
        ctx,
        card,
        customImageUrl: customImages[card.id],
        x: cx,
        y: cardTopY + 38,
        w: cardW,
        h: cardH,
        radius: 20,
        compact: true,
      });

      // Card Thai name below card
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FCE8A6';
      ctx.font = '700 22px "Noto Sans Thai", "Prompt", sans-serif';
      const shortName = trimSnippet(`${card.id}. ${card.thaiName}`, 18);
      ctx.fillText(shortName, cx + cardW / 2, cardTopY + 38 + cardH + 34);
    }

    // 3-Step Frosted Synthesis Container
    const synX = 76;
    const synY = 660;
    const synW = width - 152;
    const reviewH = hasReview ? 148 : 0;
    const synBottom = footerTopY - (hasReview ? reviewH + 22 : 16);
    const synH = synBottom - synY;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    drawRoundedRect(ctx, synX, synY, synW, synH, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 208, 246, 0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const innerPad = 24;
    const rowGap = 14;
    const rowH = (synH - innerPad * 2 - rowGap * 2) / 3;

    cards.forEach((card, idx) => {
      const rx = synX + innerPad;
      const ry = synY + innerPad + idx * (rowH + rowGap);
      const rw = synW - innerPad * 2;
      const meta = slotMeta[idx];

      ctx.fillStyle = meta.rowBg;
      drawRoundedRect(ctx, rx, ry, rw, rowH, 18);
      ctx.fill();
      ctx.strokeStyle = meta.rowBorder;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = meta.textColor;
      ctx.font = '700 22px "Noto Sans Thai", "Prompt", sans-serif';
      ctx.fillText(
        `${meta.label} · ไพ่ใบที่ ${card.id} “${card.thaiName}”`,
        rx + 22,
        ry + 34,
      );

      ctx.fillStyle = '#241E4B';
      ctx.font = '500 21px "Noto Sans Thai", "Prompt", sans-serif';
      const fieldText = card.readings[readingField] || card.readings.advice || card.cardMeaning;
      const maxRowLines = hasReview ? 2 : 3;
      const wrapped = wrapThaiCanvasText(ctx, fieldText, rw - 44, maxRowLines);
      wrapped.forEach((line, lIdx) => {
        ctx.fillText(line, rx + 22, ry + 66 + lIdx * 30);
      });
    });

    if (hasReview) {
      drawReviewRibbon({
        ctx,
        x: 76,
        y: footerTopY - reviewH - 8,
        w: width - 152,
        h: reviewH,
        reviewText: reviewNote,
        authorName,
      });
    }
  }

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  } catch {
    return null;
  }

  const [jpegBlob, pngBlob] = await Promise.all([
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92);
    }),
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png');
    }),
  ]);
  if (!jpegBlob) return null;

  const fileSuffix =
    payload.mode === 'wheel'
      ? `wheel-${payload.entry.code}`
      : payload.mode === 'single-card'
        ? `card-${String(payload.card.id).padStart(2, '0')}`
        : `3cards-${payload.cards.map((c) => c.id).join('-')}`;

  const file = new File([jpegBlob], `jitdermtae-${fileSuffix}.jpg`, {
    type: 'image/jpeg',
  });

  return {
    key: renderKey,
    file,
    pngBlob,
    dataUrl,
  };
}

function buildSamplePayload(
  mode: ReadingSharePayload['mode'],
  numerologyEntries: NumerologyEntry[],
  oracleCards: OracleCard[],
  seed: number,
): ReadingSharePayload | null {
  if (mode === 'wheel') {
    if (numerologyEntries.length === 0) return null;
    const entry = numerologyEntries[(seed * 7 + 19) % numerologyEntries.length];
    return { mode: 'wheel', entry };
  }
  if (mode === 'single-card') {
    if (oracleCards.length === 0) return null;
    const card = oracleCards[(seed * 11 + 8) % oracleCards.length];
    return {
      mode: 'single-card',
      card,
      focusKey: 'overview',
      focusLabel: 'ภาพรวมทุกด้าน',
    };
  }
  if (oracleCards.length < 3) return null;
  const i1 = (seed * 5 + 3) % oracleCards.length;
  const i2 = (i1 + 17) % oracleCards.length;
  const i3 = (i2 + 29) % oracleCards.length;
  const sampleTopics: Array<{
    readingField: ThreeCardCategory;
    categoryLabel: string;
    topicLabel: string;
  }> = [
    { readingField: 'work', categoryLabel: 'หมวดการงาน', topicLabel: 'ความก้าวหน้าและโอกาสใหม่' },
    { readingField: 'finance', categoryLabel: 'หมวดการเงิน', topicLabel: 'รายรับและโชคลาภ' },
    { readingField: 'love', categoryLabel: 'หมวดความรัก', topicLabel: 'ความสัมพันธ์และพลังใจ' },
  ];
  const topic = sampleTopics[seed % sampleTopics.length];
  return {
    mode: 'three-cards',
    cards: [oracleCards[i1], oracleCards[i2], oracleCards[i3]],
    ...topic,
  };
}

export const ShareReadingResultModal: React.FC<ShareReadingResultModalProps> = ({
  isOpen,
  initialPayload,
  allowTemplateSwitcher = false,
  brandThai,
  contactLineLabel,
  numerologyEntries,
  oracleCards,
  customImages = {},
  logoUrl,
  referralCode,
  defaultAuthorName = '',
  onClose,
  onShareCompleted,
  onRequestReview,
}) => {
  const [activeMode, setActiveMode] = useState<ReadingSharePayload['mode']>('wheel');
  const [sampleSeed, setSampleSeed] = useState(0);
  const [reviewNote, setReviewNote] = useState('');
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [debouncedReview, setDebouncedReview] = useState('');
  const [debouncedAuthor, setDebouncedAuthor] = useState(defaultAuthorName);

  const [preparingImage, setPreparingImage] = useState(false);
  const [preparedImage, setPreparedImage] = useState<PreparedReadingImage | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const prepSeqRef = useRef(0);

  // Sync initial state whenever modal opens or payload changes
  useEffect(() => {
    if (!isOpen) return;
    const mode = initialPayload?.mode ?? 'wheel';
    setActiveMode(mode);
    setSampleSeed(0);
    const defaultPreset = REVIEW_PRESETS[mode][0];
    setReviewNote(defaultPreset);
    setDebouncedReview(defaultPreset);
    setAuthorName(defaultAuthorName);
    setDebouncedAuthor(defaultAuthorName);
    setCopiedMsg(false);
    setCopiedImg(false);
    setShareFeedback(null);
  }, [isOpen, initialPayload, defaultAuthorName]);

  // Debounce free-text typing so canvas stays buttery smooth
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedReview(reviewNote);
      setDebouncedAuthor(authorName);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [reviewNote, authorName]);

  const activePayload = useMemo<ReadingSharePayload | null>(() => {
    if (!isOpen) return null;
    if (!allowTemplateSwitcher && initialPayload) {
      return initialPayload;
    }
    if (initialPayload && initialPayload.mode === activeMode && sampleSeed === 0) {
      return initialPayload;
    }
    return buildSamplePayload(activeMode, numerologyEntries, oracleCards, sampleSeed);
  }, [isOpen, allowTemplateSwitcher, initialPayload, activeMode, sampleSeed, numerologyEntries, oracleCards]);

  const lineHandle = useMemo(() => extractLineHandle(contactLineLabel), [contactLineLabel]);

  const renderKey = useMemo(() => {
    if (!activePayload) return '';
    const idPart =
      activePayload.mode === 'wheel'
        ? `w:${activePayload.entry.code}`
        : activePayload.mode === 'single-card'
          ? `s:${activePayload.card.id}:${activePayload.focusKey}`
          : `t:${activePayload.cards.map((c) => c.id).join(',')}:${activePayload.readingField}`;
    return `${idPart}|${debouncedReview.trim()}|${debouncedAuthor.trim()}|${lineHandle}`;
  }, [activePayload, debouncedReview, debouncedAuthor, lineHandle]);

  useEffect(() => {
    if (!isOpen || !activePayload) return;
    const seq = ++prepSeqRef.current;
    let cancelled = false;
    setPreparingImage(true);

    void (async () => {
      const prepared = await generateReadingShareCardImage({
        payload: activePayload,
        brandThai,
        lineHandle,
        customImages,
        logoUrl,
        reviewNote: debouncedReview,
        authorName: debouncedAuthor,
        renderKey,
      });
      if (cancelled || seq !== prepSeqRef.current) return;
      setPreparedImage(prepared);
      setPreparingImage(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, activePayload, brandThai, lineHandle, customImages, logoUrl, debouncedReview, debouncedAuthor, renderKey]);

  if (!isOpen || !activePayload) return null;

  const appShareUrl = buildReferralShareUrl(referralCode);
  const currentTabMeta = MODE_TABS.find((t) => t.mode === activePayload.mode) ?? MODE_TABS[0];

  const reviewLineForCaption = reviewNote.trim()
    ? `\n\n⭐ รีวิวความประทับใจ: “${reviewNote.trim()}”${authorName.trim() ? ` — ${authorName.trim()}` : ''}`
    : '';

  let formattedShareText = '';
  if (activePayload.mode === 'wheel') {
    const { entry } = activePayload;
    formattedShareText = `🎡 ผลคำทำนายวงล้อเลขศาสตร์ 0–99,00 · หมายเลข ${entry.code} “${entry.title}” ✨\nหัวใจพลังเลข: ${entry.keyword}\n\n💼 การงาน: ${trimSnippet(entry.overviewAndWork, 110)}\n💰 การเงิน: ${trimSnippet(entry.finance, 90)}\n💜 ความรัก: ${trimSnippet(entry.love, 90)}${reviewLineForCaption}\n\n🔮 ลองหมุนวงล้อรับเลขมงคลฟรีได้ที่: ${appShareUrl}\n💬 ติดต่ออาจารย์วนีย์ณัท LINE: ${lineHandle}\n\n${OFFICIAL_HASHTAGS}`;
  } else if (activePayload.mode === 'single-card') {
    const { card, focusLabel } = activePayload;
    formattedShareText = `🃏 เปิดไพ่จิตเดิมแท้ 1 ใบ · ไพ่ใบที่ ${card.id} “${card.thaiName}” ✨\n(${focusLabel})\n\n💫 คำแนะนำจากจิตเดิมแท้: “${trimSnippet(card.readings.advice, 150)}”${reviewLineForCaption}\n\n💜 ลองเปิดไพ่จิตเดิมแท้ฟรีได้ที่: ${appShareUrl}\n💬 ติดต่ออาจารย์วนีย์ณัท LINE: ${lineHandle}\n\n${OFFICIAL_HASHTAGS}`;
  } else {
    const { cards, categoryLabel, topicLabel } = activePayload;
    formattedShareText = `🔮 เปิดไพ่จิตเดิมแท้ 3 ใบ · ${categoryLabel} (เรื่อง “${topicLabel}”) ✨\n① อดีต: ไพ่ใบที่ ${cards[0].id} “${cards[0].thaiName}”\n② ปัจจุบัน: ไพ่ใบที่ ${cards[1].id} “${cards[1].thaiName}”\n③ อนาคต: ไพ่ใบที่ ${cards[2].id} “${cards[2].thaiName}”${reviewLineForCaption}\n\n💜 เปิดไพ่จิตเดิมแท้ได้ที่: ${appShareUrl}\n💬 ติดต่ออาจารย์วนีย์ณัท LINE: ${lineHandle}\n\n${OFFICIAL_HASHTAGS}`;
  }

  const lineShareHref = buildLineShareHref(formattedShareText);
  const facebookComposerHref = 'https://www.facebook.com/';

  const canNativeShareFile = Boolean(
    preparedImage?.file &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' ||
        navigator.canShare({ files: [preparedImage.file] })),
  );

  const canCopyImageToClipboard = Boolean(
    preparedImage?.pngBlob &&
      typeof navigator !== 'undefined' &&
      typeof navigator.clipboard?.write === 'function' &&
      typeof ClipboardItem !== 'undefined',
  );

  const handleSwitchMode = (nextMode: ReadingSharePayload['mode']) => {
    setActiveMode(nextMode);
    setSampleSeed(0);
    setReviewNote(REVIEW_PRESETS[nextMode][0]);
    setCopiedMsg(false);
    setCopiedImg(false);
    setShareFeedback(null);
  };

  const handleCopyCaption = async () => {
    const ok = await copyTextReliably(formattedShareText);
    if (ok) {
      setCopiedMsg(true);
      setShareFeedback(
        canNativeShareFile
          ? 'ขั้นที่ 1 คัดลอกข้อความรีวิว+ลิงก์+แฮชแท็กเรียบร้อยแล้วค่ะ! แตะ "ขั้นที่ 2 ส่งภาพการ์ดไป Facebook / LINE" แล้วกดวาง (Paste) ในช่องโพสต์ได้เลยค่ะ'
          : 'ขั้นที่ 1 คัดลอกข้อความรีวิว+ลิงก์+แฮชแท็กเรียบร้อยแล้วค่ะ! กดวาง (Ctrl+V) ในโพสต์ Facebook หรือแชท LINE ได้เลยค่ะ',
      );
      onShareCompleted?.('คัดลอกข้อความรีวิว', currentTabMeta.readingTypeLabel);
    }
  };

  const handleCopyCardImageDesktop = async () => {
    if (!preparedImage?.pngBlob) return;
    setShareFeedback(null);

    if (canCopyImageToClipboard) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': preparedImage.pngBlob }),
        ]);
        setCopiedImg(true);
        setShareFeedback(
          'คัดลอกภาพการ์ดผลคำทำนายลงคลิปบอร์ดแล้วค่ะ! เปิด Facebook หรือ LINE บนคอม แล้วกด Ctrl+V ภาพจะแนบเข้าโพสต์ทันทีโดยไม่ต้องโหลดไฟล์ค่ะ',
        );
        onShareCompleted?.('คัดลอกภาพการ์ดคำทำนาย', currentTabMeta.readingTypeLabel);
        return;
      } catch {
        // Fallback instruction if browser iframe restricts clipboard image writes
      }
    }

    setShareFeedback(
      'เบราว์เซอร์นี้จำกัดการคัดลอกภาพอัตโนมัติค่ะ — สามารถคลิกขวาที่ภาพการ์ดด้านบน แล้วเลือก "คัดลอกรูปภาพ (Copy Image)" จากนั้นกดวาง (Ctrl+V) ใน Facebook หรือ LINE ได้เลยค่ะ',
    );
  };

  const handleShareCardImageMobile = () => {
    setShareFeedback(null);
    const syncCopied = copyTextSync(formattedShareText);
    if (syncCopied) setCopiedMsg(true);

    if (canNativeShareFile && preparedImage?.file) {
      navigator
        .share({
          files: [preparedImage.file],
        })
        .then(() => {
          setShareFeedback(
            'ส่งภาพการ์ดเรียบร้อยแล้วค่ะ! แตะค้างที่ช่องข้อความใน Facebook หรือ LINE แล้วกด "วาง (Paste)" เพื่อวางแคปชัน ลิงก์ และช่องทางติดต่อได้เลยค่ะ',
          );
          onShareCompleted?.('แชร์ภาพการ์ดคำทำนาย', currentTabMeta.readingTypeLabel);
        })
        .catch((err: unknown) => {
          const errName = (err as { name?: string })?.name;
          if (errName === 'AbortError') return;
          setShareFeedback(
            'ไม่สามารถเปิดหน้าต่างแชร์ภาพได้ค่ะ แนะนำให้แตะค้างที่ภาพการ์ดด้านบนเพื่อแชร์ หรือกดปุ่ม "ส่งข้อความเต็มไปที่ LINE" ด้านล่างค่ะ',
          );
        });
      return;
    }

    void handleCopyCardImageDesktop();
  };

  const handleOpenExternal = (channel: 'Facebook' | 'LINE') => {
    void copyTextReliably(formattedShareText).then((ok) => {
      if (ok) setCopiedMsg(true);
    });
    onShareCompleted?.(channel, currentTabMeta.readingTypeLabel);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="แชร์ภาพสรุปผลคำทำนายและรีวิว จิตเดิมแท้"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18103D]/68 p-3 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4C5F5] bg-white shadow-2xl">
        {/* Header */}
        <div className="prism-dark-surface flex items-start justify-between gap-3 rounded-t-2xl px-5 py-4 text-white sm:px-6 sm:py-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FCE8A6]">
              <Sparkles className="h-3.5 w-3.5 text-[#7AE8E0]" />
              <span>
                {allowTemplateSwitcher
                  ? 'ตัวอย่างการ์ดแชร์ผลคำทำนาย & รีวิว (ครบทั้ง 3 แบบ)'
                  : `การ์ดสรุปผลคำทำนาย & รีวิว · ${currentTabMeta.readingTypeLabel}`}
              </span>
            </p>
            <h2 className="mt-1 font-display text-lg font-bold sm:text-xl">
              แชร์ภาพคำทำนายพร้อมรีวิว · คุมโทนจิตเดิมแท้
            </h2>
            <p className="mt-0.5 text-xs text-white/85">
              ภาพสรุป 1080×1350 พร้อมชื่อเว็บ {OFFICIAL_WEBSITE_DISPLAY} และ LINE {lineHandle} ในภาพชัดเจน
            </p>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่าง"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Template Switcher Tabs (Shown in Showcase / Sample Preview Mode) */}
          {allowTemplateSwitcher && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DFD5F5] bg-[#FAF8FF] p-2">
              <div className="grid flex-1 grid-cols-3 gap-1.5">
                {MODE_TABS.map((tab) => {
                  const isActive = activePayload.mode === tab.mode;
                  return (
                    <button
                      key={tab.mode}
                      type="button"
                      onClick={() => handleSwitchMode(tab.mode)}
                      className={`h-10 rounded-lg px-2 text-xs font-bold whitespace-nowrap transition-all ${
                        isActive
                          ? 'prism-gradient-btn text-white shadow-xs'
                          : 'bg-white text-[#3F3170] hover:bg-[#EFE9FD]'
                      }`}
                    >
                      {tab.shortLabel}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setSampleSeed((prev) => prev + 1)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4C5F5] bg-white px-3 text-xs font-semibold text-[#3B1F6B] whitespace-nowrap hover:bg-[#F3EEFC]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>สุ่มตัวอย่างใหม่</span>
              </button>
            </div>
          )}

          {/* Designed 1080x1350 Share Card Preview */}
          <div className="flex flex-col items-center rounded-2xl border border-[#DFD2F7] bg-gradient-to-b from-[#FAF6FF] to-[#EFF7FA] p-3 sm:p-4">
            {preparedImage?.dataUrl ? (
              <img
                src={preparedImage.dataUrl}
                alt={`ภาพสรุปผลคำทำนาย ${currentTabMeta.readingTypeLabel}`}
                className={`w-full max-w-[350px] rounded-2xl shadow-lg transition-opacity ${
                  preparingImage ? 'opacity-70' : 'opacity-100'
                }`}
              />
            ) : (
              <div className="prism-dark-surface flex h-[430px] w-full max-w-[350px] flex-col items-center justify-center rounded-2xl p-6 text-center text-white shadow-lg">
                <Sparkles className="h-7 w-7 text-[#FCE8A6]" />
                <p className="mt-3 text-sm font-semibold">กำลังจัดเรียงภาพการ์ดคำทำนาย...</p>
              </div>
            )}
            <p className="mt-2.5 text-center text-[11px] font-medium text-[#594B82]">
              ขนาดมาตรฐาน 4:5 (1080×1350 px) · ชัดคมทั้งบน Facebook, LINE และ IG พร้อมเว็บไซต์ &amp; LINE ทางการในภาพ
            </p>
          </div>

          {/* Optional Reader Impression / Review Customizer */}
          <div className="rounded-2xl border border-[#E6DCF8] bg-[#FCF9FF] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-[#F5C542] text-[#D99B00]" />
                <p className="text-xs font-bold text-[#241442]">
                  ข้อความความประทับใจ / รีวิวบนภาพการ์ด (ปรับได้ตามใจ)
                </p>
              </div>
              {reviewNote.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setReviewNote('')}
                  className="text-[11px] font-semibold text-[#645382] underline hover:text-[#241442]"
                >
                  ซ่อนแถบรีวิว (แสดงเฉพาะคำทำนาย)
                </button>
              )}
            </div>

            {/* 3 One-Tap Positive Review Presets */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {REVIEW_PRESETS[activePayload.mode].map((preset, idx) => {
                const selected = reviewNote.trim() === preset;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setReviewNote(preset)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#5846B4] bg-[#EFEAFC] text-[#241442]'
                        : 'border-[#E0D6F5] bg-white text-[#4B4376] hover:border-[#9E8CE2]'
                    }`}
                  >
                    “{trimSnippet(preset, 46)}”
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-[#3B1F6B]">
                  พิมพ์ความรู้สึกเพิ่มเติม (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="เช่น ตรงมากค่ะ อ่านแล้วสบายใจขึ้นเยอะเลย"
                  className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442] focus:border-[#5846B4] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#3B1F6B]">
                  ชื่อเล่นผู้รีวิว (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="เช่น คุณเมย์"
                  className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442] focus:border-[#5846B4] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Proven 2-Step Zero-Download Share Flow (Matches ShareQuoteModal) */}
          <div className="space-y-3 rounded-2xl border border-[#C5E4E9] bg-[#F2FAFC] p-4">
            <p className="text-xs font-bold text-[#16515D]">
              วิธีแชร์ให้ได้ครบทั้ง “ภาพการ์ดคำทำนาย + รีวิว + ลิงก์ + ช่องทางติดต่อ” (2 ขั้นตอนง่ายๆ):
            </p>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCopyCaption}
                className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${
                  copiedMsg
                    ? 'border-[#16A34A] bg-[#E9F9EF] text-[#166534]'
                    : 'border-[#5846B4] bg-white text-[#2E2268] hover:bg-[#F5F2FE]'
                }`}
              >
                {copiedMsg ? (
                  <Check className="h-4 w-4 shrink-0 text-[#16A34A]" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[#5846B4]" />
                )}
                <span>
                  {copiedMsg
                    ? 'ขั้นที่ 1: คัดลอกข้อความแล้ว ✓'
                    : 'ขั้นที่ 1: คัดลอกข้อความ + ลิงก์'}
                </span>
              </button>

              {canNativeShareFile ? (
                <button
                  type="button"
                  disabled={preparingImage}
                  onClick={handleShareCardImageMobile}
                  className="prism-gradient-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-bold text-white shadow-sm transition-transform hover:scale-[1.01] disabled:opacity-60"
                >
                  <Share2 className="h-4 w-4 shrink-0" />
                  <span>
                    {preparingImage
                      ? 'กำลังเตรียมภาพ...'
                      : 'ขั้นที่ 2: ส่งภาพไป Facebook / LINE'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={preparingImage}
                  onClick={handleCopyCardImageDesktop}
                  className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-bold shadow-sm transition-all disabled:opacity-60 ${
                    copiedImg
                      ? 'border border-[#16A34A] bg-[#E9F9EF] text-[#166534]'
                      : 'prism-gradient-btn text-white hover:scale-[1.01]'
                  }`}
                >
                  {copiedImg ? (
                    <Check className="h-4 w-4 shrink-0 text-[#16A34A]" />
                  ) : (
                    <ImageIcon className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {preparingImage
                      ? 'กำลังเตรียมภาพ...'
                      : copiedImg
                        ? 'ขั้นที่ 2: คัดลอกภาพการ์ดแล้ว ✓'
                        : 'ขั้นที่ 2: คัดลอกภาพการ์ด (วาง Ctrl+V)'}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href={facebookComposerHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOpenExternal('Facebook')}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3 text-xs font-bold text-white transition-colors hover:bg-[#1465D1]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>เปิดหน้า Facebook</span>
              </a>

              <a
                href={lineShareHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOpenExternal('LINE')}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#06C755] px-3 text-xs font-bold text-white transition-colors hover:bg-[#05B14B]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>ส่งข้อความไป LINE</span>
              </a>
            </div>
          </div>

          {shareFeedback && (
            <div className="rounded-xl border border-[#CBE7D5] bg-[#E9F9EF] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#1E6B3C]">
              {shareFeedback}
            </div>
          )}

          {/* Formatted Caption Preview */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#312270]">
                ข้อความแคปชันพร้อมสรุปคำทำนาย · ลิงก์ · LINE · แฮชแท็ก
              </label>
              <button
                type="button"
                onClick={handleCopyCaption}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F3EEFC] px-2.5 py-1 text-[11px] font-bold text-[#3948B3] hover:bg-[#E7DDFB]"
              >
                {copiedMsg ? (
                  <Check className="h-3 w-3 text-[#166534]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedMsg ? 'คัดลอกแล้ว ✓' : 'คัดลอกข้อความ'}</span>
              </button>
            </div>
            <textarea
              readOnly
              rows={6}
              value={formattedShareText}
              onClick={(e) => e.currentTarget.select()}
              className="mt-1.5 w-full rounded-xl border border-[#D4C8F3] bg-[#F8F6FE] p-3 text-xs leading-relaxed text-[#2A2352] select-all focus:border-[#623DA8] focus:outline-none"
            />
          </div>

          {/* Optional Shortcut to Write Community Review (+30 pts) */}
          {onRequestReview && !allowTemplateSwitcher && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-[#4B4376]">
                <MessageSquareHeart className="h-4 w-4 shrink-0 text-[#A83BB6]" />
                <span>อยากส่งรีวิวลงหน้าชุมชนจิตเดิมแท้เพื่อรับ +30 แต้มด้วยไหมคะ?</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestReview(currentTabMeta.readingTypeLabel);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C6B4EB] bg-white px-3 text-xs font-bold text-[#3B1F6B] whitespace-nowrap hover:bg-[#F1EBFB]"
              >
                <span>เขียนรีวิวรับ +30 แต้ม</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
