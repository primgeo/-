import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Image as ImageIcon, Share2, Sparkles, X } from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { MindProgrammingCard } from '../data/mindProgrammingCards';
import {
  buildFacebookShareHref,
  copyTextSync,
  DEFAULT_PUBLIC_APP_URL,
  getPublicAppOrigin,
} from '../services/shareLink';

export interface ShareSiemSiImageModalProps {
  isOpen: boolean;
  card: MindProgrammingCard | null;
  brandThai?: string;
  contactLineLabel?: string;
  logoUrl?: string;
  onClose: () => void;
  onNotify?: (message: string) => void;
}

interface PreparedSiemSiImage {
  key: string;
  file: File;
  jpegBlob: Blob;
  pngBlob: Blob | null;
  dataUrl: string;
}

const OFFICIAL_WEBSITE_DISPLAY = 'jitdermtae.com';
const OFFICIAL_LINE_FALLBACK = '@jitdermtae';
const SIEMS_HASHTAGS = '#วงแสงลมหายใจ #จิตเดิมแท้ #โปรแกรมจิตพลังบวก #อาจารย์วนีย์ณัท';

function extractLineHandle(raw?: string): string {
  const cleaned = (raw || '').trim();
  const match = cleaned.match(/@[A-Za-z0-9._-]+/);
  return match ? match[0] : OFFICIAL_LINE_FALLBACK;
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

/**
 * Wraps Thai text cleanly onto canvas without splitting short words awkwardly
 */
function wrapThaiCanvasLines(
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
      if (lastSpace > current.length * 0.54) {
        lines.push(current.slice(0, lastSpace).trim());
        current = current.slice(lastSpace + 1) + chars[i];
      } else {
        lines.push(current.trim());
        current = chars[i];
      }
      if (lines.length >= maxLines - 1) {
        const remaining = (current + chars.slice(i + 1).join('')).trim();
        let trimmed = remaining;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed.length < remaining.length ? `${trimmed}...` : trimmed);
        return lines;
      }
    } else {
      current = test;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
}

/**
 * Draws a clean card section box with a colored header ribbon and crisp multi-line body text
 */
function drawContentSectionCard(params: {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  w: number;
  headerBgLeft: string;
  headerBgRight: string;
  badgeNum: string;
  headerTitle: string;
  cardBg: string;
  borderColor: string;
  textColor: string;
  bodyText: string;
  fontSize: number;
  lineHeight: number;
  boldBody?: boolean;
  maxLines: number;
}): number {
  const {
    ctx,
    x,
    y,
    w,
    headerBgLeft,
    headerBgRight,
    badgeNum,
    headerTitle,
    cardBg,
    borderColor,
    textColor,
    bodyText,
    fontSize,
    lineHeight,
    boldBody = false,
    maxLines,
  } = params;

  const headerH = 58;
  const padX = 32;
  const padTop = 24;
  const padBottom = 26;

  ctx.font = `${boldBody ? '700' : '600'} ${fontSize}px "Noto Sans Thai", "Prompt", sans-serif`;
  const lines = wrapThaiCanvasLines(ctx, bodyText, w - padX * 2, maxLines);
  const bodyH = padTop + lines.length * lineHeight + padBottom;
  const totalH = headerH + bodyH;

  // Card drop shadow + surface
  ctx.save();
  ctx.shadowColor = 'rgba(20, 8, 52, 0.24)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = cardBg;
  drawRoundedRect(ctx, x, y, w, totalH, 24);
  ctx.fill();
  ctx.restore();

  // Clip inner header ribbon to rounded top corners
  ctx.save();
  drawRoundedRect(ctx, x, y, w, totalH, 24);
  ctx.clip();

  const headerGrad = ctx.createLinearGradient(x, y, x + w, y);
  headerGrad.addColorStop(0, headerBgLeft);
  headerGrad.addColorStop(1, headerBgRight);
  ctx.fillStyle = headerGrad;
  ctx.fillRect(x, y, w, headerH);
  ctx.restore();

  // Crisp outer border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, x, y, w, totalH, 24);
  ctx.stroke();

  // Header Badge Number + Title
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFE89E';
  ctx.font = '800 24px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(badgeNum, x + 28, y + 38);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 25px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(headerTitle, x + 76, y + 38);

  // Body lines
  ctx.fillStyle = textColor;
  ctx.font = `${boldBody ? '700' : '600'} ${fontSize}px "Noto Sans Thai", "Prompt", sans-serif`;
  const textStartY = y + headerH + padTop + fontSize * 0.82;
  lines.forEach((line, idx) => {
    ctx.fillText(line, x + padX, textStartY + idx * lineHeight);
  });

  return totalH;
}

/**
 * Generates a high-resolution (1080 x 1350) shareable Siem Si image card.
 * STRICTLY omits the user's question text and highlights all core details cleanly.
 */
async function generateSiemSiShareImage(params: {
  card: MindProgrammingCard;
  brandThai: string;
  lineHandle: string;
  logoUrl?: string;
  renderKey: string;
}): Promise<PreparedSiemSiImage | null> {
  const { card, brandThai, lineHandle, logoUrl, renderKey } = params;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully
    }
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1) Radiant Spiritual Plum -> Royal Indigo -> Sacred Teal Gradient Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#4E1A7E');
  bgGrad.addColorStop(0.32, '#6A1E7A');
  bgGrad.addColorStop(0.68, '#2D257B');
  bgGrad.addColorStop(1, '#0E6B7A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle geometric prism light facets
  ctx.save();
  ctx.fillStyle = 'rgba(255, 226, 150, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(520, 0);
  ctx.lineTo(240, 390);
  ctx.lineTo(0, 260);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(130, 236, 234, 0.11)';
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(660, 0);
  ctx.lineTo(860, 440);
  ctx.lineTo(width, 320);
  ctx.closePath();
  ctx.fill();

  // Soft golden aura halo behind keyword banner
  const aura = ctx.createRadialGradient(width / 2, 275, 20, width / 2, 275, 340);
  aura.addColorStop(0, 'rgba(255, 232, 158, 0.24)');
  aura.addColorStop(1, 'rgba(255, 232, 158, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 60, width, 430);
  ctx.restore();

  // Outer Gold Collector Border
  ctx.strokeStyle = 'rgba(252, 232, 166, 0.58)';
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 38);
  ctx.stroke();

  // 2) Top Brand Header with Official Logo Emblem + Siem Si Number Pill
  const headerX = 64;
  const headerY = 58;
  const emblemImg = await loadImageElement(logoUrl || BRAND_ASSETS.logoEmblem);
  if (emblemImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(headerX + 42, headerY + 42, 42, 0, Math.PI * 2);
    ctx.clip();
    drawCoverImage(ctx, emblemImg, headerX, headerY, 84, 84);
    ctx.restore();

    ctx.strokeStyle = '#FCE8A6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(headerX + 42, headerY + 42, 42, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FCE8A6';
  ctx.font = '800 30px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(`✨ ${brandThai} · JITDERMTAE`, headerX + 104, headerY + 38);

  ctx.fillStyle = '#D9F7FA';
  ctx.font = '600 23px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText('🪷 วงแสงลมหายใจ · สาส์นพลังใจจิตเดิมแท้', headerX + 104, headerY + 74);

  // Right Pill: Message Number 01 / 99
  const numText = `สาส์นที่ ${String(card.id).padStart(2, '0')} / 99`;
  ctx.font = '800 24px "Noto Sans Thai", "Prompt", sans-serif';
  const pillW = Math.max(176, ctx.measureText(numText).width + 44);
  const pillX = width - 64 - pillW;
  const pillY = headerY + 16;

  ctx.fillStyle = 'rgba(255, 232, 158, 0.18)';
  drawRoundedRect(ctx, pillX, pillY, pillW, 50, 25);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 232, 158, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFE89E';
  ctx.fillText(numText, pillX + pillW / 2, pillY + 33);

  // 3) Hero Keyword Spotlight Card (NO question text!)
  const heroX = 64;
  const heroY = 166;
  const heroW = width - 128;
  const heroH = 186;

  ctx.fillStyle = 'rgba(22, 11, 56, 0.44)';
  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 30);
  ctx.fill();
  ctx.strokeStyle = 'rgba(252, 232, 166, 0.68)';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#B8F3EC';
  ctx.font = '700 25px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText('✨ ข้อความพลังบวกจากจิตเดิมแท้ถึงคุณในวันนี้ ✨', width / 2, heroY + 52);

  // Dynamic font size for keyword so both short & longer keywords shine clearly
  const kwDisplay = `คำว่า “${card.keyword}”`;
  let kwFontSize = 62;
  ctx.font = `800 ${kwFontSize}px "Noto Sans Thai", "Prompt", sans-serif`;
  while (kwFontSize > 40 && ctx.measureText(kwDisplay).width > heroW - 64) {
    kwFontSize -= 4;
    ctx.font = `800 ${kwFontSize}px "Noto Sans Thai", "Prompt", sans-serif`;
  }
  ctx.fillStyle = '#FFE89E';
  ctx.fillText(kwDisplay, width / 2, heroY + 126);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.font = '600 21px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText('สาส์นพลังใจจิตเดิมแท้ · โปรแกรมจิตพลังคำพูดบวก (99 ชุดข้อความ)', width / 2, heroY + 166);

  // 4) Three Core Important Details (Meaning + Spoken Affirmation + Today's Action)
  const contentX = 64;
  const contentW = width - 128;
  let cursorY = heroY + heroH + 26;

  // Choose clean readable typography calibrated to total length so all 3 cards sit comfortably above footer
  const totalTextChars =
    card.reflectionText.length + card.affirmationText.length + card.todayAction.length;
  const bodyFontSize = totalTextChars > 560 ? 22 : totalTextChars > 460 ? 24 : 25;
  const bodyLineHeight = bodyFontSize + 12;

  // Section 01: Meaning (หมายถึง)
  const h1 = drawContentSectionCard({
    ctx,
    x: contentX,
    y: cursorY,
    w: contentW,
    headerBgLeft: '#2B3696',
    headerBgRight: '#4731A5',
    badgeNum: '01',
    headerTitle: '💫 หมายถึง (ข้อความจากจิตเดิมแท้)',
    cardBg: '#F6F8FF',
    borderColor: '#C5CEF7',
    textColor: '#1B1545',
    bodyText: card.reflectionText,
    fontSize: bodyFontSize,
    lineHeight: bodyLineHeight,
    maxLines: 5,
  });
  cursorY += h1 + 20;

  // Section 02: Spoken Affirmation (พูดออกเสียงกับตัวเอง)
  const h2 = drawContentSectionCard({
    ctx,
    x: contentX,
    y: cursorY,
    w: contentW,
    headerBgLeft: '#8E1F9E',
    headerBgRight: '#C0269E',
    badgeNum: '02',
    headerTitle: '🗣️ พูดออกเสียงโปรแกรมจิตกับตัวเองว่า…',
    cardBg: '#FFF8FD',
    borderColor: '#E5B24C',
    textColor: '#360F59',
    bodyText: `“${card.affirmationText}”`,
    fontSize: bodyFontSize + 1,
    lineHeight: bodyLineHeight + 2,
    boldBody: true,
    maxLines: 5,
  });
  cursorY += h2 + 20;

  // Section 03: Today's Action (สิ่งที่ฉันควรทำในวันนี้)
  drawContentSectionCard({
    ctx,
    x: contentX,
    y: cursorY,
    w: contentW,
    headerBgLeft: '#0F6E7A',
    headerBgRight: '#158694',
    badgeNum: '03',
    headerTitle: '🌱 สิ่งที่ฉันควรทำในวันนี้',
    cardBg: '#EEFAFB',
    borderColor: '#83D1DA',
    textColor: '#0D3B42',
    bodyText: `“${card.todayAction}”`,
    fontSize: bodyFontSize,
    lineHeight: bodyLineHeight,
    boldBody: true,
    maxLines: 3,
  });

  // 5) Bottom Brand Contact Strip (High Contrast)
  const footerX = 64;
  const footerY = height - 150;
  const footerW = width - 128;
  const footerH = 98;

  ctx.fillStyle = 'rgba(18, 10, 48, 0.50)';
  drawRoundedRect(ctx, footerX, footerY, footerW, footerH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(252, 232, 166, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(
    `🌐 ${OFFICIAL_WEBSITE_DISPLAY}   ·   💬 LINE: ${lineHandle}`,
    width / 2,
    footerY + 44,
  );

  ctx.fillStyle = '#B8F3EC';
  ctx.font = '600 22px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(SIEMS_HASHTAGS, width / 2, footerY + 80);

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    return null;
  }

  const [jpegBlob, pngBlob] = await Promise.all([
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.95);
    }),
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png');
    }),
  ]);
  if (!jpegBlob) return null;

  const file = new File(
    [jpegBlob],
    `jitdermtae-mind-message-${String(card.id).padStart(2, '0')}.jpg`,
    { type: 'image/jpeg' },
  );

  return {
    key: renderKey,
    file,
    jpegBlob,
    pngBlob,
    dataUrl,
  };
}

export const ShareSiemSiImageModal: React.FC<ShareSiemSiImageModalProps> = ({
  isOpen,
  card,
  brandThai = 'จิตเดิมแท้',
  contactLineLabel,
  logoUrl,
  onClose,
  onNotify,
}) => {
  const [preparing, setPreparing] = useState(false);
  const [prepared, setPrepared] = useState<PreparedSiemSiImage | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sharedDone, setSharedDone] = useState(false);
  const seqRef = useRef(0);

  const lineHandle = extractLineHandle(contactLineLabel);
  const renderKey = card ? `siemsi:${card.id}:${card.keyword}:${lineHandle}` : '';

  useEffect(() => {
    if (!isOpen || !card) return;
    const seq = ++seqRef.current;
    let cancelled = false;
    setPreparing(true);
    setFeedback(null);
    setSharedDone(false);

    void (async () => {
      const result = await generateSiemSiShareImage({
        card,
        brandThai,
        lineHandle,
        logoUrl,
        renderKey,
      });
      if (cancelled || seq !== seqRef.current) return;
      setPrepared(result);
      setPreparing(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, card, brandThai, lineHandle, logoUrl, renderKey]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !card) return null;

  const canNativeShareFile = Boolean(
    prepared?.file &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' ||
        navigator.canShare({ files: [prepared.file] })),
  );

  const canCopyImageToClipboard = Boolean(
    prepared?.pngBlob &&
      typeof navigator !== 'undefined' &&
      typeof navigator.clipboard?.write === 'function' &&
      typeof ClipboardItem !== 'undefined',
  );

  const shareOrigin = getPublicAppOrigin() || DEFAULT_PUBLIC_APP_URL;
  const fbShareQuote = `🪷 วงแสงลมหายใจ · สาส์นพลังใจจิตเดิมแท้\nคำว่า “${card.keyword}”\n“${card.affirmationText}”\n🌱 สิ่งที่ฉันควรทำในวันนี้: ${card.todayAction}\n${SIEMS_HASHTAGS}`;
  const facebookShareHref = buildFacebookShareHref(shareOrigin, fbShareQuote);

  const handleDownloadImage = () => {
    if (!prepared) return;
    const blobUrl = URL.createObjectURL(prepared.jpegBlob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `jitdermtae-breath-light-${String(card.id).padStart(2, '0')}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    setFeedback(
      'บันทึกภาพลงเครื่องแล้วค่ะ เปิดแอป Facebook แล้วเลือกรูปนี้จากอัลบั้มเพื่อโพสต์ได้ทันทีเลยค่ะ ✨',
    );
    onNotify?.('บันทึกภาพวงแสงลมหายใจเรียบร้อยแล้วค่ะ');
  };

  const handleCopyImage = async (): Promise<boolean> => {
    if (!prepared?.pngBlob || !canCopyImageToClipboard) return false;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': prepared.pngBlob }),
      ]);
      setSharedDone(true);
      setFeedback(
        'คัดลอกภาพเรียบร้อยแล้วค่ะ! เปิด Facebook แล้วกดวาง (Ctrl+V หรือแตะวาง) เพื่อโพสต์ภาพได้ทันทีค่ะ',
      );
      onNotify?.('คัดลอกภาพวงแสงลมหายใจพร้อมโพสต์แล้วค่ะ');
      return true;
    } catch {
      return false;
    }
  };

  const handleShareImageNow = async () => {
    if (!prepared) return;
    setFeedback(null);

    if (canNativeShareFile) {
      try {
        await navigator.share({
          files: [prepared.file],
        });
        setSharedDone(true);
        setFeedback('เปิดหน้าต่างแชร์/บันทึกภาพเรียบร้อยแล้วค่ะ ✨');
        onNotify?.('พร้อมแชร์ภาพวงแสงลมหายใจเรียบร้อยแล้วค่ะ');
        return;
      } catch (err: unknown) {
        const errName = (err as { name?: string })?.name;
        if (errName === 'AbortError') return;
      }
    }

    const copied = await handleCopyImage();
    if (copied) return;

    handleDownloadImage();
  };

  const handleFacebookShareClick = () => {
    copyTextSync(fbShareQuote);
    setFeedback(
      'เปิดหน้าต่างแชร์ Facebook พร้อมคัดลอกข้อความพลังบวกให้แล้วค่ะ (หากต้องการโพสต์เป็นรูปภาพ ให้กด “บันทึกภาพ” หรือแตะค้างที่รูปลงอัลบั้มก่อน แล้วแนบในแอป Facebook ค่ะ)',
    );
    onNotify?.('เปิดหน้าต่างแชร์ไป Facebook แล้วค่ะ');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ภาพสำหรับแชร์ วงแสงลมหายใจ จิตเดิมแท้"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18103D]/72 p-3 sm:p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[94vh] w-full max-w-[500px] flex-col overflow-hidden rounded-3xl border-2 border-[#D4C5F5] bg-white shadow-2xl">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#3B1770] via-[#7A1FA2] to-[#0F6E7D] px-5 py-4 text-white">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFE89E]">
              <Sparkles className="h-3.5 w-3.5 text-[#8CF2EA]" />
              <span>ภาพสำหรับแชร์ · สาส์นพลังใจ #{String(card.id).padStart(2, '0')}</span>
            </p>
            <h3 className="mt-0.5 truncate font-display text-lg font-extrabold text-white">
              วงแสงลมหายใจ · คำว่า “{card.keyword}”
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pure Image Preview */}
        <div className="flex-1 overflow-y-auto bg-[#F6F3FD] p-4 sm:p-5">
          <div className="mx-auto overflow-hidden rounded-2xl border-2 border-[#D8CCF2] bg-[#2B175E] shadow-lg">
            {preparing || !prepared ? (
              <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
                <ImageIcon className="h-10 w-10 animate-pulse text-[#FFE89E]" />
                <p className="text-sm font-bold text-[#FFE89E]">
                  กำลังสร้างภาพวงแสงลมหายใจ…
                </p>
              </div>
            ) : (
              <img
                src={prepared.dataUrl}
                alt={`ภาพแชร์วงแสงลมหายใจ คำว่า ${card.keyword}`}
                style={{ WebkitTouchCallout: 'default' }}
                className="block h-auto w-full select-auto"
              />
            )}
          </div>

          <div className="mt-3 rounded-xl border border-[#DFD5F5] bg-white px-3.5 py-2.5 text-[11px] leading-relaxed text-[#4C3F78]">
            <p className="font-bold text-[#2F1B69]">
              วิธีแชร์ไป Facebook บนมือถือ (iPhone / Android):
            </p>
            <p className="mt-0.5">
              1) แชร์ข้อความ+ลิงก์ทันที: กดปุ่มสีน้ำเงิน <strong>“แชร์โพสต์ไป Facebook”</strong> ด้านล่างค่ะ
            </p>
            <p className="mt-0.5">
              2) โพสต์เป็นรูปภาพ: แตะค้างที่รูปด้านบน หรือกด <strong>“แชร์ภาพ / บันทึกลงอัลบั้ม” → บันทึกรูปภาพ</strong> แล้วเปิดแอป Facebook เลือกรูปจากอัลบั้มได้เลยค่ะ
            </p>
          </div>

          {feedback && (
            <p
              role="status"
              className="mt-2.5 rounded-xl border border-[#8AD3DC] bg-[#EBF9FA] px-3.5 py-2.5 text-center text-xs font-semibold leading-relaxed text-[#0E5661]"
            >
              {feedback}
            </p>
          )}
        </div>

        {/* Direct Share, Facebook & Save Action Bar */}
        <div className="shrink-0 space-y-2.5 border-t border-[#E6DDF7] bg-white px-4 py-4 sm:px-5">
          <button
            type="button"
            disabled={preparing || !prepared}
            onClick={() => void handleShareImageNow()}
            className="prism-gradient-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold text-white shadow-md transition-transform hover:scale-[1.01] disabled:opacity-50 sm:text-base"
          >
            {sharedDone ? (
              <>
                <Check className="h-5 w-5 text-[#FFE89E]" />
                <span>พร้อมแชร์แล้ว · กดแชร์ / บันทึกอีกครั้ง</span>
              </>
            ) : (
              <>
                <Share2 className="h-5 w-5 text-[#FFE89E]" />
                <span>
                  {canNativeShareFile
                    ? 'แชร์ภาพ / บันทึกลงอัลบั้มรูป'
                    : 'คัดลอก / บันทึกภาพเพื่อแชร์'}
                </span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={facebookShareHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleFacebookShareClick}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3 text-xs font-bold text-white transition-colors hover:bg-[#1465D1] whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>แชร์โพสต์ไป Facebook</span>
            </a>

            <button
              type="button"
              disabled={preparing || !prepared}
              onClick={handleDownloadImage}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[#C8BCEF] bg-[#F7F4FF] px-3 text-xs font-bold text-[#3B1E82] transition-colors hover:border-[#6D28D9] hover:bg-[#EFE8FF] disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0 text-[#6D28D9]" />
              <span>บันทึกภาพ (.JPG)</span>
            </button>
          </div>

          {canCopyImageToClipboard && (
            <button
              type="button"
              disabled={preparing || !prepared}
              onClick={() => void handleCopyImage()}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#DDD6F2] bg-white px-3 text-xs font-bold text-[#4C3D7A] transition-colors hover:bg-[#F5F2FC] disabled:opacity-50"
            >
              <Copy className="h-3.5 w-3.5 text-[#6D28D9]" />
              <span>คัดลอกภาพ (วางใน Facebook / LINE ได้ทันที)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
