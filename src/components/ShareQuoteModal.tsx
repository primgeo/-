import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  RefreshCw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import {
  buildLineShareHref,
  buildReferralShareUrl,
  copyTextReliably,
  copyTextSync,
} from '../services/shareLink';
import { OracleCard } from '../types/jitdermtae';
import { OracleCardFace } from './OracleCardFace';

interface ShareQuoteModalProps {
  isOpen: boolean;
  brandThai: string;
  cards: OracleCard[];
  customImages?: Record<number, string>;
  referralCode?: string | null;
  missionPoints: number;
  alreadyRewarded: boolean;
  onClose: () => void;
  onShareRewardTriggered: (channelLabel: string, quoteText: string) => void;
}

interface QuoteCardEntry {
  card: OracleCard;
  quote: string;
  leadEmoji: string;
  accentEmojis: string;
  endEmoji: string;
}

interface PreparedShareImage {
  cardId: number;
  file: File;
  pngBlob: Blob | null;
  dataUrl: string;
}

const OFFICIAL_WEBSITE_DISPLAY = 'www.jitdermtae.com';
const OFFICIAL_APP_DISPLAY = 'jitdermtae.ai.studio';
const OFFICIAL_HASHTAGS = '#ไพ่จิตเดิมแท้ #อาจารย์วนีย์ณัท #จิตเดิมแท้ #ข้อคิดพลังบวก';

function extractShortSentence(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 185) return cleaned;
  const cut = cleaned.slice(0, 180);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 90 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

function pickContextEmojis(card: OracleCard, quote: string): {
  leadEmoji: string;
  accentEmojis: string;
  endEmoji: string;
} {
  const combined = `${card.thaiName} ${card.mood} ${quote}`;
  if (/รัก|หัวใจ|เมตตา|คู่|โอบกอด|อ่อนโยน/.test(combined)) {
    return { leadEmoji: '💜', accentEmojis: '🌸✨', endEmoji: '💕' };
  }
  if (/เงิน|ทรัพย์|โชค|มั่งคั่ง|โอกาส|สำเร็จ|งาน/.test(combined)) {
    return { leadEmoji: '🌟', accentEmojis: '✨💫', endEmoji: '🌈' };
  }
  if (/สงบ|นิ่ง|วาง|พัก|ปล่อย|ลมหายใจ|สติ/.test(combined)) {
    return { leadEmoji: '🪷', accentEmojis: '🕊️✨', endEmoji: '💜' };
  }
  if (/เริ่มต้น|ก้าว|เดินทาง|เส้นทาง|แสง|สว่าง|หวัง/.test(combined)) {
    return { leadEmoji: '☀️', accentEmojis: '🌈✨', endEmoji: '🌻' };
  }
  if (/เยียวยา|น้ำ|คลาย|เบา|สบายใจ|ฟื้นฟู/.test(combined)) {
    return { leadEmoji: '🩵', accentEmojis: '💧🌿', endEmoji: '✨' };
  }

  switch (card.motif) {
    case 'lotus':
      return { leadEmoji: '🪷', accentEmojis: '🌸✨', endEmoji: '💜' };
    case 'moon':
      return { leadEmoji: '🌙', accentEmojis: '🔮✨', endEmoji: '💜' };
    case 'sun':
      return { leadEmoji: '☀️', accentEmojis: '🌻✨', endEmoji: '💛' };
    case 'water':
      return { leadEmoji: '💧', accentEmojis: '🩵🌊', endEmoji: '✨' };
    case 'mountain':
      return { leadEmoji: '🏔️', accentEmojis: '🌿✨', endEmoji: '🌟' };
    case 'lantern':
      return { leadEmoji: '🏮', accentEmojis: '✨💛', endEmoji: '🌙' };
    case 'mirror':
      return { leadEmoji: '🪞', accentEmojis: '💎✨', endEmoji: '💜' };
    case 'tree':
      return { leadEmoji: '🌳', accentEmojis: '🍃💚', endEmoji: '✨' };
    case 'path':
    default:
      return { leadEmoji: '🧭', accentEmojis: '🌈✨', endEmoji: '💜' };
  }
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
  const chars = Array.from(text);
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

/**
 * Generates the exact collector-grade 1080x1350 branded card graphic approved by the teacher:
 * Prismatic Orchid-Indigo-Teal frame, centered real Oracle card face, Thai card title ribbon,
 * frosted white quote box with emojis, www.jitdermtae.com, and official hashtags.
 */
async function generateBrandedShareCardImage(params: {
  entry: QuoteCardEntry;
  customImageUrl?: string;
  brandThai: string;
}): Promise<PreparedShareImage | null> {
  const { entry, customImageUrl, brandThai } = params;
  const { card, quote, leadEmoji, accentEmojis, endEmoji } = entry;
  const width = 1080;
  const height = 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1) Prismatic Orchid -> Amethyst -> Indigo -> Teal Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#5A258C');
  bgGrad.addColorStop(0.38, '#3B2888');
  bgGrad.addColorStop(0.72, '#2B4C9B');
  bgGrad.addColorStop(1, '#1E7D8B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft prismatic crystal facet highlights
  ctx.save();
  ctx.fillStyle = 'rgba(232, 132, 232, 0.14)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(520, 0);
  ctx.lineTo(240, 420);
  ctx.lineTo(0, 300);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(116, 232, 224, 0.14)';
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(660, 0);
  ctx.lineTo(860, 460);
  ctx.lineTo(width, 360);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Outer gold collector frame
  ctx.strokeStyle = 'rgba(252, 232, 166, 0.45)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 42);
  ctx.stroke();

  // Top Brand Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCE8A6';
  ctx.font = '700 30px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(`✨ ${brandThai} · JITDERMTAE ✨`, width / 2, 108);

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 24px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(
    `${accentEmojis} ข้อคิดพลังบวกจากไพ่จิตเดิมแท้ ใบที่ ${card.id} / 99 ${accentEmojis}`,
    width / 2,
    152,
  );

  // 2) Center Oracle Card Showcase (384 x 512 portrait 3:4)
  const cardW = 384;
  const cardH = 512;
  const cardX = (width - cardW) / 2;
  const cardY = 188;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 8, 40, 0.52)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#241442';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.restore();

  const resolvedImgSrc = customImageUrl || card.imageUrl;
  let loadedCardImg = resolvedImgSrc ? await loadImageElement(resolvedImgSrc) : null;
  if (!loadedCardImg && !resolvedImgSrc) {
    loadedCardImg = await loadImageElement(BRAND_ASSETS.cardArtSerenity);
  }
  if (!loadedCardImg) {
    loadedCardImg = await loadImageElement(BRAND_ASSETS.cardBack);
  }

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.clip();

  if (loadedCardImg) {
    const imgRatio = loadedCardImg.width / loadedCardImg.height;
    const boxRatio = cardW / cardH;
    let drawW = cardW;
    let drawH = cardH;
    let dx = cardX;
    let dy = cardY;
    if (imgRatio > boxRatio) {
      drawW = cardH * imgRatio;
      dx = cardX - (drawW - cardW) / 2;
    } else {
      drawH = cardW / imgRatio;
      dy = cardY - (drawH - cardH) / 2;
    }
    ctx.drawImage(loadedCardImg, dx, dy, drawW, drawH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    fallbackGrad.addColorStop(0, '#4B2182');
    fallbackGrad.addColorStop(1, '#1E1038');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  }

  if (!resolvedImgSrc) {
    const scrim = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    scrim.addColorStop(0, 'rgba(42, 20, 82, 0.55)');
    scrim.addColorStop(0.5, 'rgba(65, 32, 128, 0.25)');
    scrim.addColorStop(1, 'rgba(24, 12, 50, 0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(cardX, cardY, cardW, cardH);

    ctx.strokeStyle = 'rgba(245, 197, 66, 0.72)';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, cardX + 16, cardY + 16, cardW - 32, cardH - 32, 18);
    ctx.stroke();

    ctx.fillStyle = '#FCE9A6';
    ctx.font = '700 22px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`NO. ${String(card.id).padStart(2, '0')}`, cardX + 34, cardY + 56);
    ctx.textAlign = 'right';
    ctx.fillText('99', cardX + cardW - 34, cardY + 56);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px "Noto Sans Thai", "Prompt", sans-serif';
    ctx.fillText(card.thaiName, width / 2, cardY + cardH - 72);

    ctx.fillStyle = '#F8DC88';
    ctx.font = '600 20px Georgia, serif';
    ctx.fillText(card.englishName, width / 2, cardY + cardH - 38);
  }
  ctx.restore();

  // Gold card border
  ctx.strokeStyle = 'rgba(248, 220, 136, 0.85)';
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.stroke();

  // 3) Card Title Ribbon below card
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCE8A6';
  ctx.font = '700 34px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(
    `ไพ่ใบที่ ${card.id} “${card.thaiName}” ${leadEmoji}`,
    width / 2,
    cardY + cardH + 62,
  );

  // 4) Frosted Glass Quote Panel
  const boxX = 84;
  const boxY = cardY + cardH + 92;
  const boxW = width - 168;
  const boxH = 340;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 204, 248, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1F1947';
  ctx.font = '700 34px "Noto Sans Thai", "Prompt", sans-serif';
  const wrappedQuote = wrapThaiCanvasText(
    ctx,
    `“${quote}” ${endEmoji}`,
    boxW - 92,
    5,
  );
  const lineHeight = 52;
  const totalTextH = wrappedQuote.length * lineHeight;
  const startY = boxY + (boxH - totalTextH) / 2 + 36;
  wrappedQuote.forEach((line, idx) => {
    ctx.fillText(line, width / 2, startY + idx * lineHeight);
  });

  // 5) Brand Footer: Website + App Link + Hashtags (always visible even when image is shared alone)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(
    `🌐 ${OFFICIAL_WEBSITE_DISPLAY}   ·   🔗 ${OFFICIAL_APP_DISPLAY}`,
    width / 2,
    height - 122,
  );

  ctx.fillStyle = '#B8F3EC';
  ctx.font = '600 24px "Noto Sans Thai", "Prompt", sans-serif';
  ctx.fillText(OFFICIAL_HASHTAGS, width / 2, height - 78);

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

  const file = new File(
    [jpegBlob],
    `jitdermtae-card-${String(card.id).padStart(2, '0')}.jpg`,
    { type: 'image/jpeg' },
  );

  return {
    cardId: card.id,
    file,
    pngBlob,
    dataUrl,
  };
}

export const ShareQuoteModal: React.FC<ShareQuoteModalProps> = ({
  isOpen,
  brandThai,
  cards,
  customImages = {},
  referralCode,
  missionPoints,
  alreadyRewarded,
  onClose,
  onShareRewardTriggered,
}) => {
  const quotePool = useMemo<QuoteCardEntry[]>(() => {
    return cards
      .filter((c) => c.readings?.advice && c.readings.advice.trim().length >= 12)
      .map((c) => {
        const quote = extractShortSentence(c.readings.advice);
        const emojis = pickContextEmojis(c, quote);
        return {
          card: c,
          quote,
          ...emojis,
        };
      });
  }, [cards]);

  const [order, setOrder] = useState<number[]>([]);
  const [cursor, setCursor] = useState(0);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const [preparingImage, setPreparingImage] = useState(false);
  const [preparedImage, setPreparedImage] = useState<PreparedShareImage | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [rewardedChannel, setRewardedChannel] = useState<string | null>(null);

  const prepSeqRef = useRef(0);

  useEffect(() => {
    if (!isOpen || quotePool.length === 0) return;
    const indices = quotePool.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setOrder(indices);
    setCursor(0);
    setCopiedMsg(false);
    setCopiedImg(false);
    setShareFeedback(null);
    setRewardedChannel(null);
  }, [isOpen, quotePool.length]);

  const activeIdx = order[cursor % Math.max(1, order.length)] ?? 0;
  const activeEntry = quotePool[activeIdx] ?? quotePool[0];
  const activeCardId = activeEntry?.card.id ?? 0;
  const customCardImage = activeCardId ? customImages[activeCardId] : undefined;

  // Pre-generate the 1080x1350 designed card JPEG as soon as modal opens or card changes
  useEffect(() => {
    if (!isOpen || !activeEntry) return;
    const seq = ++prepSeqRef.current;
    let cancelled = false;
    setPreparingImage(true);
    setPreparedImage(null);

    void (async () => {
      const prepared = await generateBrandedShareCardImage({
        entry: activeEntry,
        customImageUrl: customCardImage,
        brandThai,
      });
      if (cancelled || seq !== prepSeqRef.current) return;
      setPreparedImage(prepared);
      setPreparingImage(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeEntry, customCardImage, brandThai]);

  if (!isOpen || !activeEntry) return null;

  const { card: activeCard, quote, leadEmoji, accentEmojis, endEmoji } = activeEntry;
  const appShareUrl = buildReferralShareUrl(referralCode);

  const formattedShareText = `${accentEmojis} ข้อคิดพลังบวกจากไพ่จิตเดิมแท้ ใบที่ ${activeCard.id} “${activeCard.thaiName}” ${leadEmoji}\n\n“${quote}” ${endEmoji}\n\n💜 ส่งต่อพลังใจดีๆ จาก ${brandThai} (JITDERMTAE)\n🌐 ${OFFICIAL_WEBSITE_DISPLAY}\n🔗 เปิดไพ่ฟรีได้ที่: ${appShareUrl}\n\n${OFFICIAL_HASHTAGS}`;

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

  const handleNextQuote = () => {
    setCopiedMsg(false);
    setCopiedImg(false);
    setShareFeedback(null);
    setCursor((prev) => {
      const next = prev + 1;
      if (next >= order.length) {
        const reshuffled = quotePool.map((_, i) => i);
        for (let i = reshuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [reshuffled[i], reshuffled[j]] = [reshuffled[j], reshuffled[i]];
        }
        setOrder(reshuffled);
        return 0;
      }
      return next;
    });
  };

  const handleCopyQuote = async () => {
    const ok = await copyTextReliably(formattedShareText);
    if (ok) {
      setCopiedMsg(true);
      setShareFeedback(
        canNativeShareFile
          ? 'ขั้นที่ 1 คัดลอกข้อความ+ลิงก์+แฮชแท็กเรียบร้อยแล้วค่ะ! แตะปุ่ม "ขั้นที่ 2 ส่งภาพการ์ดไป Facebook / LINE" ด้านล่าง แล้วกด "วาง (Paste)" ในช่องโพสต์ได้เลยค่ะ'
          : 'ขั้นที่ 1 คัดลอกข้อความ+ลิงก์+แฮชแท็กเรียบร้อยแล้วค่ะ! กด "วาง (Ctrl+V)" ในหน้าโพสต์ Facebook หรือแชท LINE ได้เลยค่ะ',
      );
      setRewardedChannel('คัดลอกข้อความพร้อมแฮชแท็ก');
      onShareRewardTriggered('คัดลอกข้อความ', quote);
    }
  };

  /**
   * Desktop helper: copies the 1080x1350 designed card PNG directly to the computer clipboard
   * so the user can press Ctrl+V / Cmd+V straight into a Facebook post or LINE PC chat
   * without downloading any file to disk.
   */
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
          'คัดลอกภาพการ์ดลงคลิปบอร์ดแล้วค่ะ! เปิดหน้า Facebook หรือแชท LINE บนคอม แล้วกด Ctrl+V (หรือคลิกขวา → วาง) ภาพการ์ดจะแนบเข้าโพสต์ทันทีค่ะ',
        );
        setRewardedChannel('คัดลอกภาพการ์ดไปโพสต์');
        onShareRewardTriggered('คัดลอกภาพการ์ด', quote);
        return;
      } catch {
        // Fall through to helpful instruction if iframe policy restricts image clipboard
      }
    }

    setShareFeedback(
      'เบราว์เซอร์นี้จำกัดการคัดลอกภาพอัตโนมัติค่ะ — สามารถคลิกขวาที่ภาพการ์ดด้านบน แล้วเลือก "คัดลอกรูปภาพ (Copy Image)" จากนั้นกดวาง (Ctrl+V) ใน Facebook หรือ LINE ได้เลยค่ะ',
    );
  };

  /**
   * Mobile native share sheet (iPhone / Android):
   * 1) Runs synchronous execCommand('copy') BEFORE calling navigator.share so the full caption + links + hashtags
   *    is reliably placed on the clipboard even on iOS Safari.
   * 2) Calls navigator.share({ files: [file] }) synchronously inside the same tap gesture so BOTH Facebook & LINE
   *    appear with the designed 1080x1350 card image attached.
   *    (Note: Meta & LINE iOS share extensions strictly block websites from auto-injecting caption text alongside
   *    a shared image file, so tapping "วาง (Paste)" in the caption box completes the post in 1 second.)
   */
  const handleShareCardImageMobile = (channelLabel = 'แชร์ภาพการ์ดไป Facebook / LINE') => {
    setShareFeedback(null);

    // Synchronous clipboard copy first so iOS Safari does not drop it when share sheet opens
    const syncCopied = copyTextSync(formattedShareText);
    if (syncCopied) {
      setCopiedMsg(true);
    }

    if (canNativeShareFile && preparedImage?.file) {
      navigator
        .share({
          files: [preparedImage.file],
        })
        .then(() => {
          setShareFeedback(
            'ส่งภาพการ์ดเรียบร้อยแล้วค่ะ! แตะค้างที่ช่องเขียนข้อความใน Facebook หรือ LINE แล้วกด "วาง (Paste)" เพื่อวางแคปชัน ลิงก์ และแฮชแท็กได้เลยค่ะ',
          );
          setRewardedChannel(channelLabel);
          onShareRewardTriggered(channelLabel, quote);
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

    // Fallback on Desktop browsers
    void handleCopyCardImageDesktop();
  };

  const handleOpenExternalChannel = (channel: 'LINE' | 'Facebook') => {
    void copyTextReliably(formattedShareText).then((ok) => {
      if (ok) setCopiedMsg(true);
    });
    setRewardedChannel(channel);
    onShareRewardTriggered(channel, quote);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="แชร์ข้อคิดพลังบวกพร้อมภาพการ์ด จิตเดิมแท้"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18103D]/65 p-3 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[93vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#D4C5F5] bg-white shadow-2xl">
        {/* Header */}
        <div className="prism-dark-surface flex items-start justify-between gap-3 rounded-t-2xl px-5 py-4 text-white sm:px-6 sm:py-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-[#FCE8A6]">
              <Sparkles className="h-3.5 w-3.5 text-[#7AE8E0]" />
              <span>ภารกิจรายวัน · รับ +{missionPoints} แต้มสะสม</span>
            </div>
            <h2 className="mt-2 font-display text-lg font-bold">
              แชร์ข้อคิดพลังบวกพร้อมภาพการ์ดจิตเดิมแท้
            </h2>
            <p className="mt-0.5 text-xs text-white/85">
              แชร์ภาพการ์ดหน้าไพ่สวยๆ ไป Facebook หรือ LINE พร้อมข้อความ แฮชแท็ก และลิงก์เข้าแอป {appShareUrl}
            </p>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่าง"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Top bar: Card badge + Randomize button */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFC] px-3 py-1 text-xs font-bold text-[#4C1D95]">
              <span>{accentEmojis}</span>
              <span>
                ไพ่ใบที่ {activeCard.id} / 99 · “{activeCard.thaiName}”
              </span>
            </span>
            <button
              type="button"
              onClick={handleNextQuote}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4C5F5] bg-[#FAF8FF] px-3 py-1.5 text-xs font-semibold text-[#3B1F6B] transition-colors hover:bg-[#F1EBFB]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>สุ่มไพ่ &amp; ข้อคิดใหม่</span>
            </button>
          </div>

          {/* Exact Designed Share Card Graphic Preview (1080x1350) */}
          <div className="flex justify-center rounded-2xl border border-[#DFD2F7] bg-gradient-to-b from-[#FAF6FF] to-[#EFF7FA] p-3 sm:p-4">
            {preparedImage?.dataUrl ? (
              <img
                src={preparedImage.dataUrl}
                alt={`การ์ดข้อคิด ไพ่จิตเดิมแท้ ใบที่ ${activeCard.id} ${activeCard.thaiName}`}
                className="w-full max-w-[320px] rounded-2xl shadow-lg"
              />
            ) : (
              <div className="prism-dark-surface w-full max-w-[320px] rounded-2xl p-5 text-center text-white shadow-lg">
                <p className="text-xs font-bold text-[#FCE8A6]">
                  ✨ {brandThai} · JITDERMTAE ✨
                </p>
                <div className="mx-auto mt-3 w-36">
                  <OracleCardFace
                    card={activeCard}
                    customImageUrl={customCardImage}
                    size="sm"
                  />
                </div>
                <p className="mt-3 font-display text-sm font-bold text-[#FCE8A6]">
                  ไพ่ใบที่ {activeCard.id} “{activeCard.thaiName}” {leadEmoji}
                </p>
                <p className="mt-2 rounded-xl bg-white/95 p-3 text-xs font-semibold text-[#1F1947]">
                  “{quote}” {endEmoji}
                </p>
              </div>
            )}
          </div>

          {/* Crystal-Clear 2-Step Share Flow for Both Mobile (iPhone/Android) & Computer */}
          <div className="space-y-3 rounded-2xl border border-[#C5E4E9] bg-[#F2FAFC] p-4">
            <p className="text-xs font-bold text-[#16515D]">
              วิธีแชร์ให้ได้ครบทั้ง “ภาพการ์ดสวยๆ + ข้อความ + ลิงก์ + แฮชแท็ก” (2 ขั้นตอนง่ายๆ):
            </p>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {/* Step 1: Copy Full Formatted Caption (Guaranteed on iPhone, Android & Computer) */}
              <button
                type="button"
                onClick={handleCopyQuote}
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

              {/* Step 2: Mobile -> Native Image Share Sheet | Desktop -> Copy Image to Clipboard */}
              {canNativeShareFile ? (
                <button
                  type="button"
                  disabled={preparingImage}
                  onClick={() => handleShareCardImageMobile('แชร์ภาพการ์ดไป Facebook / LINE')}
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

            <p className="text-[11px] leading-relaxed text-[#245966]">
              {canNativeShareFile ? (
                <>
                  <strong>บนมือถือ:</strong> แตะ <strong>ขั้นที่ 1</strong> → แตะ <strong>ขั้นที่ 2</strong> เลือก <strong>Facebook</strong> หรือ <strong>LINE</strong> (ภาพการ์ดจะแนบให้ทันที) → แตะ <strong>“วาง (Paste)”</strong> ในช่องข้อความเพื่อวางแคปชันครบชุดค่ะ{' '}
                  <span className="text-[#4B6B74]">
                    (Facebook และ LINE ไม่อนุญาตให้เว็บส่งข้อความพร้อมไฟล์ภาพในคลิกเดียว จึงใช้การกดวาง 1 ครั้งค่ะ)
                  </span>
                </>
              ) : (
                <>
                  <strong>บนคอมพิวเตอร์:</strong> กดเปิดหน้า <strong>Facebook</strong> หรือแอป <strong>LINE</strong> → กด <strong>ขั้นที่ 1</strong> แล้วกดวาง (<strong>Ctrl+V</strong>) เพื่อวางข้อความ → กด <strong>ขั้นที่ 2</strong> แล้วกดวาง (<strong>Ctrl+V</strong>) ภาพการ์ดจะแปะเข้าโพสต์ทันทีโดยไม่ต้องโหลดไฟล์ค่ะ
                </>
              )}
            </p>

            {/* Direct Channel Shortcuts */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href={facebookComposerHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOpenExternalChannel('Facebook')}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-3 text-xs font-bold text-white transition-colors hover:bg-[#1465D1]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>เปิดหน้า Facebook เพื่อโพสต์</span>
              </a>

              <a
                href={lineShareHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOpenExternalChannel('LINE')}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#06C755] px-3 text-xs font-bold text-white transition-colors hover:bg-[#05B14B]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>ส่งข้อความเต็มไปที่ LINE</span>
              </a>
            </div>
          </div>

          {shareFeedback && (
            <div className="rounded-xl border border-[#CBE7D5] bg-[#E9F9EF] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#1E6B3C]">
              {shareFeedback}
            </div>
          )}

          {/* Formatted Caption Box */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#312270]">
                ข้อความแคปชันพร้อมอิโมจิ · ลิงก์เข้าแอป · แฮชแท็ก
              </label>
              <button
                type="button"
                onClick={handleCopyQuote}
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

          {/* Direct App Link Verification Strip */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCD4F5] bg-[#FAF8FF] px-3.5 py-2.5 text-xs">
            <span className="truncate font-medium text-[#4B4376]">
              🔗 ลิงก์เปิดแอป: <strong className="text-[#1F1947]">{appShareUrl}</strong>
            </span>
            <a
              href={appShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-bold text-[#3948B3] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>เปิดลิงก์</span>
            </a>
          </div>

          {rewardedChannel && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-[#CBE7D5] bg-[#E9F9EF] px-3.5 py-2.5 text-xs font-semibold text-[#1E6B3C]"
            >
              <Check className="h-4 w-4 shrink-0" />
              <span>
                {alreadyRewarded
                  ? `ดำเนินการแชร์ผ่าน ${rewardedChannel} เรียบร้อยแล้ว (วันนี้คุณรับแต้มภารกิจแชร์ข้อคิดแล้วค่ะ)`
                  : `ส่งต่อพลังบวกผ่าน ${rewardedChannel} สำเร็จ! ระบบเพิ่ม +${missionPoints} แต้มเข้าบัญชีของคุณแล้วค่ะ`}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
