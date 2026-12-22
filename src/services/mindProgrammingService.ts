import { MindProgrammingCard } from '../data/mindProgrammingCards';

export interface MindProgrammingCardOverride {
  keyword?: string;
  reflectionText?: string;
  affirmationText?: string;
  todayAction?: string;
  updatedAt?: string;
}

export type MindProgrammingOverridesMap = Record<string, MindProgrammingCardOverride>;

const audioUrlCache = new Map<string, string>();
let activeGlobalStopFn: (() => void) | null = null;

export function registerGlobalVoiceStopper(stopFn: () => void): void {
  if (activeGlobalStopFn && activeGlobalStopFn !== stopFn) {
    try {
      activeGlobalStopFn();
    } catch {
      // Ignore cleanup errors
    }
  }
  activeGlobalStopFn = stopFn;
}

export function clearGlobalVoiceStopper(stopFn: () => void): void {
  if (activeGlobalStopFn === stopFn) {
    activeGlobalStopFn = null;
  }
}

export async function fetchMindProgrammingOverrides(): Promise<MindProgrammingOverridesMap> {
  try {
    const res = await fetch('/api/mind-programming/overrides');
    if (!res.ok) return {};
    const data = (await res.json()) as { overrides?: MindProgrammingOverridesMap };
    return data.overrides && typeof data.overrides === 'object' ? data.overrides : {};
  } catch {
    return {};
  }
}

export function mergeMindProgrammingCards(
  baseCards: MindProgrammingCard[],
  overrides: MindProgrammingOverridesMap,
): MindProgrammingCard[] {
  if (!overrides || Object.keys(overrides).length === 0) return baseCards;
  return baseCards.map((card) => {
    const ov = overrides[String(card.id)];
    if (!ov) return card;
    return {
      ...card,
      keyword: ov.keyword?.trim() || card.keyword,
      reflectionText: ov.reflectionText?.trim() || card.reflectionText,
      affirmationText: ov.affirmationText?.trim() || card.affirmationText,
      todayAction: ov.todayAction?.trim() || card.todayAction,
    };
  });
}

export function buildMindProgrammingSpeechScript(
  card: MindProgrammingCard,
  intention?: string,
): string {
  const cleanIntention = intention?.trim();
  const introLine = cleanIntention
    ? `วันนี้คุณมีคำถามว่า ${cleanIntention} ... และคุณได้รับข้อความจากจิตเดิมแท้ว่า ${card.keyword}`
    : `วันนี้คุณได้รับข้อความจากจิตเดิมแท้ว่า ${card.keyword}`;

  return [
    introLine,
    `หมายถึง ${card.reflectionText}`,
    `และ ${card.affirmationText}`,
    `สิ่งที่ฉันควรทำคือ ${card.todayAction}`,
  ].join(' ... ');
}

export async function requestMindProgrammingTtsBlobUrl(
  text: string,
  mode: 'default' | 'chant' = 'default',
): Promise<string> {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const cacheKey = `${mode}:${normalized}`;
  const cached = audioUrlCache.get(cacheKey);
  if (cached) return cached;

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: normalized, mode }),
  });

  if (!res.ok) {
    const errPayload = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errPayload?.error || 'ไม่สามารถสร้างเสียงอ่านได้ในขณะนี้');
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('audio/')) {
    throw new Error('ไฟล์เสียงที่ได้รับไม่ถูกต้อง');
  }

  const blob = await res.blob();
  if (blob.size < 100) {
    throw new Error('ไฟล์เสียงว่างเปล่า');
  }

  const objectUrl = URL.createObjectURL(blob);
  audioUrlCache.set(cacheKey, objectUrl);
  return objectUrl;
}

export function tryBrowserThaiSpeechFallback(
  text: string,
  callbacks: { onStart?: () => void; onEnd?: () => void; onError?: () => void },
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const thaiVoice = voices.find((v) => v.lang.toLowerCase().startsWith('th'));
    if (voices.length > 0 && !thaiVoice) {
      return false;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'th-TH';
    if (thaiVoice) utterance.voice = thaiVoice;
    utterance.rate = 0.92;
    utterance.onstart = () => callbacks.onStart?.();
    utterance.onend = () => callbacks.onEnd?.();
    utterance.onerror = () => callbacks.onError?.();
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
