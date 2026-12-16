import React from 'react';

export type OracleAspectKey =
  | 'overview'
  | 'study'
  | 'work'
  | 'finance'
  | 'love'
  | 'health'
  | 'advice'
  | 'mood'
  | 'meaning'
  | 'symbols'
  | 'past'
  | 'present'
  | 'future';

export const ORACLE_ASPECT_EMOJI: Record<OracleAspectKey, string> = {
  overview: '🔮',
  study: '🎓',
  work: '💼',
  finance: '💰',
  love: '💖',
  health: '🌿',
  advice: '🧭',
  mood: '🌙',
  meaning: '🃏',
  symbols: '✨',
  past: '🕰️',
  present: '✨',
  future: '🌅',
};

const BREAK_BEFORE_KEYWORDS = [
  'ทั้งนี้ให้ระวัง',
  'ทั้งนี้ให้ดูแล',
  'ทั้งนี้ให้',
  'ทั้งนี้',
  'แต่ให้ระวัง',
  'แต่ก็มี',
  'แต่ก็',
  'แต่ต้อง',
  'ให้ระวัง',
  'ระมัดระวัง',
  'ระวังเรื่อง',
  'ระวังอาการ',
  'ระวังภาวะ',
  'ระวัง',
  'แนะนำให้',
  'ควรแบ่งเวลา',
  'ควรพัก',
  'ควรปรับ',
  'ควรดูแล',
  'ควรดื่ม',
  'ควรเปิดใจ',
  'ควรควบคุม',
  'ควรยืดเหยียด',
  'ควรลุกขึ้น',
  'ควร',
  'ดังนั้น',
  'นอกจากนี้',
  'ในขณะเดียวกัน',
  'หากเคยมี',
  'หากมี',
  'เหมาะกับการ',
  'หรือได้พบ',
  'หรือพบ',
  'หรืออยู่ในช่วง',
  'หรือเป็น',
];

function cleanThaiSpacing(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\s*,\s*/g, ' , ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Splits a single long Thai reading paragraph into natural, comfortable lines
 * without losing or rewriting any original words.
 */
function splitLongThaiSegment(segment: string): string[] {
  const cleaned = cleanThaiSpacing(segment);
  if (!cleaned) return [];

  // 1. First split on explicit " , " separators when both sides are substantial clauses
  const commaParts = cleaned
    .split(/\s+,\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const mergedAfterComma: string[] = [];
  for (const part of commaParts) {
    if (
      mergedAfterComma.length > 0 &&
      (part.length < 28 || mergedAfterComma[mergedAfterComma.length - 1].length < 28)
    ) {
      mergedAfterComma[mergedAfterComma.length - 1] =
        `${mergedAfterComma[mergedAfterComma.length - 1]} · ${part}`;
    } else {
      mergedAfterComma.push(part);
    }
  }

  // 2. Break at natural Thai discourse transitions (caution / advice / contrast / alternative)
  const discourseChunks: string[] = [];
  for (const chunk of mergedAfterComma) {
    if (chunk.length <= 105) {
      discourseChunks.push(chunk);
      continue;
    }

    let remaining = chunk;
    let safety = 0;
    while (remaining.length > 105 && safety < 6) {
      safety += 1;
      let bestIndex = -1;

      for (const kw of BREAK_BEFORE_KEYWORDS) {
        const searchToken = ` ${kw}`;
        const idx = remaining.indexOf(searchToken, 42);
        if (idx !== -1 && idx <= remaining.length - 28) {
          if (bestIndex === -1 || idx < bestIndex) {
            bestIndex = idx;
          }
        }
      }

      if (bestIndex !== -1) {
        const head = remaining.slice(0, bestIndex).trim();
        const tail = remaining.slice(bestIndex + 1).trim();
        if (head) discourseChunks.push(head);
        remaining = tail;
      } else {
        // Fallback: split gracefully at a space closest to ~55% of the remaining run
        const target = Math.floor(remaining.length * 0.55);
        const spaceBefore = remaining.lastIndexOf(' ', target + 22);
        const spaceAfter = remaining.indexOf(' ', Math.max(40, target - 18));
        let splitAt = -1;

        if (spaceBefore >= 45 && spaceBefore <= remaining.length - 35) {
          splitAt = spaceBefore;
        } else if (spaceAfter >= 45 && spaceAfter <= remaining.length - 35) {
          splitAt = spaceAfter;
        }

        if (splitAt === -1) break;
        discourseChunks.push(remaining.slice(0, splitAt).trim());
        remaining = remaining.slice(splitAt + 1).trim();
      }
    }

    if (remaining) {
      discourseChunks.push(remaining);
    }
  }

  return discourseChunks.filter(Boolean);
}

/**
 * Converts a Thai oracle reading into clean, airy paragraphs suitable for mobile & desktop.
 */
export function splitThaiReadingBlocks(text: string): string[] {
  if (!text || !text.trim()) return [];
  const rawLines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: string[] = [];
  for (const line of rawLines) {
    blocks.push(...splitLongThaiSegment(line));
  }
  return blocks;
}

/**
 * Selects a matching emoji accent for each paragraph based on its meaning & aspect.
 */
export function getParagraphAccentEmoji(
  paragraph: string,
  aspect: OracleAspectKey,
  index: number,
): string {
  const t = paragraph.trim();
  if (/^(ทั้งนี้)?(แต่)?(ให้)?ระวัง|ระมัดระวัง/.test(t)) {
    return '⚠️';
  }
  if (/^(แนะนำให้|ควร|ดังนั้น|ให้เรียนรู้|ให้เปิดใจ|ให้ใช้|ให้ชัดเจน|ให้เติมเต็ม|ให้แสดงออก|ให้หาเวลา|ให้นอน)/.test(t)) {
    return '💡';
  }
  if (/^(หาก|เหมาะกับการ)/.test(t)) {
    return '🌱';
  }
  if (/^(หรือ|นอกจากนี้|ในขณะเดียวกัน)/.test(t)) {
    return '✨';
  }
  if (index === 0) {
    return ORACLE_ASPECT_EMOJI[aspect] ?? '✨';
  }
  return '🔸';
}

export interface ParsedSymbolLine {
  symbol: string;
  meaning: string;
}

/**
 * Parses visualDescription lines of the form "สัญลักษณ์ : ความหมาย".
 */
export function parseVisualSymbols(visualDescription: string): ParsedSymbolLine[] {
  if (!visualDescription || !visualDescription.trim()) return [];
  return visualDescription
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0 && colonIdx < line.length - 1) {
        return {
          symbol: line.slice(0, colonIdx).trim(),
          meaning: line.slice(colonIdx + 1).trim(),
        };
      }
      return { symbol: '', meaning: line };
    });
}

interface FormattedOracleTextProps {
  text: string;
  aspect?: OracleAspectKey;
  compact?: boolean;
  showParagraphEmoji?: boolean;
  className?: string;
}

export const FormattedOracleText: React.FC<FormattedOracleTextProps> = ({
  text,
  aspect = 'overview',
  compact = false,
  showParagraphEmoji = true,
  className = 'text-[#2A2352]',
}) => {
  const blocks = splitThaiReadingBlocks(text);
  if (blocks.length === 0) return null;

  return (
    <div className={`${compact ? 'space-y-2' : 'space-y-2.5'} ${className}`}>
      {blocks.map((block, idx) => {
        const emoji = showParagraphEmoji ? getParagraphAccentEmoji(block, aspect, idx) : null;
        return (
          <p
            key={`${idx}-${block.slice(0, 18)}`}
            className={`${
              compact ? 'text-xs leading-[1.85]' : 'text-[15px] leading-[1.9]'
            } flex items-start gap-2`}
          >
            {emoji && (
              <span aria-hidden="true" className="mt-0.5 shrink-0 select-none text-[0.95em]">
                {emoji}
              </span>
            )}
            <span className="min-w-0 flex-1">{block}</span>
          </p>
        );
      })}
    </div>
  );
};

interface FormattedMoodLinesProps {
  mood: string;
  compact?: boolean;
}

export const FormattedMoodLines: React.FC<FormattedMoodLinesProps> = ({
  mood,
  compact = false,
}) => {
  const lines = mood
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {lines.map((line, idx) => (
        <p
          key={`${idx}-${line.slice(0, 16)}`}
          className={`${
            compact ? 'text-xs leading-[1.8]' : 'text-[15px] leading-[1.85]'
          } ${idx === 0 && lines.length > 1 ? 'font-semibold text-[#5A2A82]' : 'text-[#2A2352]'}`}
        >
          {idx === 0 ? `🌙 ${line}` : `✨ ${line}`}
        </p>
      ))}
    </div>
  );
};

interface FormattedSymbolListProps {
  visualDescription: string;
  compact?: boolean;
}

export const FormattedSymbolList: React.FC<FormattedSymbolListProps> = ({
  visualDescription,
  compact = false,
}) => {
  const items = parseVisualSymbols(visualDescription);
  if (items.length === 0) return null;

  return (
    <ul className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {items.map((item, idx) => (
        <li
          key={`${idx}-${item.symbol || item.meaning.slice(0, 14)}`}
          className={`flex items-start gap-2 rounded-lg bg-[#FAF9FE] px-3 py-2 ${
            compact ? 'text-xs leading-[1.75]' : 'text-sm leading-[1.85]'
          } text-[#352C68]`}
        >
          <span aria-hidden="true" className="mt-0.5 shrink-0 select-none">
            ✨
          </span>
          <span className="min-w-0 flex-1">
            {item.symbol ? (
              <>
                <strong className="font-semibold text-[#2E2268]">{item.symbol}</strong>
                <span className="mx-1.5 text-[#9C92C9]">:</span>
                <span>{item.meaning}</span>
              </>
            ) : (
              item.meaning
            )}
          </span>
        </li>
      ))}
    </ul>
  );
};
