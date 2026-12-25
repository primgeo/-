export const DEFAULT_PUBLIC_APP_URL = 'https://jitdermtae.com';

let customPublicAppUrl = '';

export function setConfiguredPublicAppUrl(url: string | undefined | null): void {
  const cleaned = typeof url === 'string' ? url.trim().replace(/\/+$/, '') : '';
  if (cleaned && /^https?:\/\//i.test(cleaned)) {
    customPublicAppUrl = cleaned;
  } else {
    customPublicAppUrl = '';
  }
}

export function getConfiguredPublicAppUrl(): string {
  return customPublicAppUrl;
}

export function getPublicAppOrigin(): string {
  if (customPublicAppUrl) {
    return customPublicAppUrl;
  }
  if (typeof window === 'undefined') return DEFAULT_PUBLIC_APP_URL;
  const origin = window.location.origin;
  if (
    origin.startsWith('https://ais-dev-') ||
    origin.startsWith('https://ais-pre-') ||
    origin.includes('.ai.studio') ||
    origin.includes('localhost') ||
    origin.includes('127.0.0.1')
  ) {
    return DEFAULT_PUBLIC_APP_URL;
  }
  return origin;
}

export function isRunningInDevPreview(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.origin.startsWith('https://ais-dev-');
}

/**
 * Normalizes numeric referral codes cleanly:
 * - "1" -> "0001", "23" -> "0023", "599" -> "0599", "0001" -> "0001"
 * - "10000" -> "10000" (auto-expands past 4 digits)
 * - Legacy "JDT0001" -> "0001"
 */
export function normalizeReferralCodeInput(raw?: string | null): string {
  const cleaned = (raw || '').trim().replace(/\s+/g, '').toUpperCase().slice(0, 30);
  if (!cleaned) return '';
  const match = cleaned.match(/^(?:JDT)?0*(\d+)$/);
  if (match) {
    const seq = Number(match[1]);
    if (Number.isFinite(seq) && seq > 0) {
      return String(seq).padStart(4, '0');
    }
  }
  return cleaned;
}

export function buildReferralShareUrl(referralCode?: string | null): string {
  const origin = getPublicAppOrigin().replace(/\/+$/, '');
  const cleanedCode = normalizeReferralCodeInput(referralCode);
  if (!cleanedCode) {
    return origin;
  }
  return `${origin}/?ref=${encodeURIComponent(cleanedCode)}`;
}

export function buildLineShareHref(text: string): string {
  return `https://line.me/R/share?text=${encodeURIComponent(text)}`;
}

export function buildFacebookShareHref(url: string, quote?: string): string {
  const params = new URLSearchParams();
  params.set('u', url);
  if (quote) params.set('quote', quote);
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
}

export function copyTextSync(text: string): boolean {
  if (!text || typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export async function copyTextReliably(text: string): Promise<boolean> {
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to synchronous textarea copy when iframe permissions block Clipboard API
    }
  }

  return copyTextSync(text);
}
