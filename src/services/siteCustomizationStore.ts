import {
  NumerologyEntry,
  OracleCard,
  SiteCustomization,
} from '../types/jitdermtae';

const SITE_CUSTOMIZATION_KEY = 'jitdermtae_site_customization_v1';
const ORACLE_OVERRIDES_KEY = 'jitdermtae_oracle_overrides_v1';
const NUMEROLOGY_OVERRIDES_KEY = 'jitdermtae_numerology_overrides_v1';

export const DEFAULT_SITE_CUSTOMIZATION: SiteCustomization = {
  brandThai: 'จิตเดิมแท้',
  brandEn: 'JITDERMTAE',
  slogan: 'คำทำนายที่มากกว่าการทำนาย',
  heroEyebrow: 'ปรัชญาและจิตวิทยาพัฒนาตนเอง · จิตเดิมแท้ (JITDERMTAE)',
  heroTitle: 'จิตเดิมแท้ คืออะไร?',
  heroParagraph1:
    '“จิตเดิมแท้” คือแหล่งความสงบและความสุขดั้งเดิมที่มีอยู่ภายในตัวเราทุกคนตั้งแต่แรกเริ่ม แต่มักถูกบดบังไว้ด้วยกระแสความคิด ความกังวล ความคาดหวัง และประสบการณ์ในอดีตที่เราสั่งสมมา',
  heroParagraph2:
    'เราสามารถพัฒนาและกลับคืนสู่ความสงบนั้นได้ผ่านการปฏิบัติตามความเชื่อที่เกื้อกูล การฝึกสมาธิเจริญสติ และการอนุญาตให้จิตใจได้พักผ่อนอย่างแท้จริง เครื่องมือทำนายของจิตเดิมแท้จึงถูกสร้างขึ้นเพื่อเป็น “กระจกสะท้อนใจ” ที่พาคุณมองเห็นทางออกด้วยปัญญา',
  heroQuote: 'ความสงบ และ ความสุข ที่เราต้องการนั้น ทุกคนมีอยู่แล้วภายในตัวของเราเอง',
  heroQuoteAuthor: 'แก่นปรัชญา จิตเดิมแท้ · คำทำนายที่มากกว่าการทำนาย',
  primaryCtaLabel: 'เริ่มทำนาย',
  secondaryCtaLabel: 'ติดต่ออาจารย์',
  contactLineLabel: '@jitdermtae',
  contactLineUrl: 'https://lin.ee/5DMZK1r',
  contactEmail: 'jitdermtae.official@gmail.com',
  contactHours: 'ตอบกลับทุกวัน 09:00 – 21:00 น.',
  visibleSections: {
    wheel: true,
    singleCard: true,
    threeCards: true,
    missions: true,
    ebooks: true,
    cardShop: true,
    privateReading: true,
    membership: true,
    reviews: true,
  },
  uiIcons: {
    showPointsInHeader: true,
    showCartInHeader: true,
    showAuthInHeader: true,
    showCardSectionIcons: true,
    showShortcutIcons: true,
  },
  shortcutLinks: [
    {
      id: 'shortcut-wheel',
      label: 'วงล้อตัวเลข 0–99,00',
      subtitle: 'หมุนวงล้อหรือเขย่าเซียมซีรับคำทำนายเลขศาสตร์ประจำวัน ครบทั้งการงาน การเงิน ความรัก และสุขภาพ',
      url: '#wheel',
      icon: 'compass',
    },
    {
      id: 'shortcut-cards',
      label: 'ไพ่จิตเดิมแท้ 99 ใบ',
      subtitle: 'เลือกเปิดไพ่แบบ 1 ใบ หรือสุ่มไพ่ 3 ใบตามหมวดที่ต้องการ เพื่อรับคำแนะนำที่ละเอียดตรงประเด็น',
      url: '#single-card',
      icon: 'layers',
    },
    {
      id: 'shortcut-ebooks',
      label: 'Ebook 24 วิธี',
      subtitle: 'หนังสือชุด 24 วิธีแก้ปมในใจ ครบ 4 เล่ม พร้อมแบบฝึกหัดพัฒนาสติและคลายความกังวลอย่างเป็นระบบ',
      url: '#ebooks',
      icon: 'book',
    },
  ],
  socialLinks: [
    {
      id: 'social-youtube',
      label: 'YouTube (@jitdermtae)',
      subtitle: 'คลิปรายการพยากรณ์และข้อคิดจิตเดิมแท้',
      url: 'https://www.youtube.com/@jitdermtae',
      icon: 'video',
    },
    {
      id: 'social-tiktok',
      label: 'TikTok (@jitdermtae)',
      subtitle: 'คลิปสั้นพลังบวกและคำแนะนำรายวัน',
      url: 'https://www.tiktok.com/@jitdermtae',
      icon: 'sparkles',
    },
    {
      id: 'social-facebook',
      label: 'Facebook (@jitdermtae)',
      subtitle: 'ติดตามบทความและข้อคิดประจำวัน',
      url: 'https://facebook.com/jitdermtae',
      icon: 'globe',
    },
    {
      id: 'social-line',
      label: 'LINE Official (@jitdermtae)',
      subtitle: '@jitdermtae',
      url: 'https://lin.ee/5DMZK1r',
      icon: 'message',
    },
  ],
};

/**
 * Validates URLs entered by the user to block unsafe schemes (e.g. javascript:)
 */
export function sanitizeLinkUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function loadSiteCustomization(): SiteCustomization {
  try {
    const raw = localStorage.getItem(SITE_CUSTOMIZATION_KEY);
    if (!raw) return DEFAULT_SITE_CUSTOMIZATION;
    const parsed = JSON.parse(raw) as Partial<SiteCustomization>;

    const resolvedLineUrl =
      !parsed.contactLineUrl ||
      parsed.contactLineUrl === 'https://line.me' ||
      parsed.contactLineUrl === 'https://line.me/'
        ? DEFAULT_SITE_CUSTOMIZATION.contactLineUrl
        : parsed.contactLineUrl;

    const resolvedEmail =
      !parsed.contactEmail || parsed.contactEmail === 'hello@jitdermtae.com'
        ? DEFAULT_SITE_CUSTOMIZATION.contactEmail
        : parsed.contactEmail;

    const mappedSocialLinks = Array.isArray(parsed.socialLinks)
      ? parsed.socialLinks.map((link) => {
          if (
            link.id === 'social-line' &&
            (!link.url || link.url === 'https://line.me' || link.url === 'https://line.me/')
          ) {
            return {
              ...link,
              label: link.label === 'LINE Official' ? 'LINE Official (@jitdermtae)' : link.label,
              url: 'https://lin.ee/5DMZK1r',
            };
          }
          if (
            link.id === 'social-facebook' &&
            (!link.url ||
              link.url === 'https://facebook.com' ||
              link.url === 'https://facebook.com/' ||
              link.url.includes('facebook.com/share/198aRLjdU4'))
          ) {
            return {
              ...link,
              label: 'Facebook (@jitdermtae)',
              url: 'https://facebook.com/jitdermtae',
            };
          }
          return link;
        })
      : DEFAULT_SITE_CUSTOMIZATION.socialLinks;

    const existingSocialIds = new Set(mappedSocialLinks.map((item) => item.id));
    const missingDefaultSocials = DEFAULT_SITE_CUSTOMIZATION.socialLinks.filter(
      (def) => !existingSocialIds.has(def.id),
    );
    const resolvedSocialLinks = [...missingDefaultSocials, ...mappedSocialLinks];

    return {
      ...DEFAULT_SITE_CUSTOMIZATION,
      ...parsed,
      contactLineUrl: resolvedLineUrl,
      contactEmail: resolvedEmail,
      visibleSections: {
        ...DEFAULT_SITE_CUSTOMIZATION.visibleSections,
        ...(parsed.visibleSections ?? {}),
      },
      uiIcons: {
        ...DEFAULT_SITE_CUSTOMIZATION.uiIcons,
        ...(parsed.uiIcons ?? {}),
      },
      shortcutLinks: Array.isArray(parsed.shortcutLinks)
        ? parsed.shortcutLinks
        : DEFAULT_SITE_CUSTOMIZATION.shortcutLinks,
      socialLinks: resolvedSocialLinks,
    };
  } catch {
    return DEFAULT_SITE_CUSTOMIZATION;
  }
}

export function saveSiteCustomization(config: SiteCustomization): void {
  try {
    localStorage.setItem(SITE_CUSTOMIZATION_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function loadOracleOverrides(): Record<number, Partial<OracleCard>> {
  try {
    const raw = localStorage.getItem(ORACLE_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<number, Partial<OracleCard>>) : {};
  } catch {
    return {};
  }
}

export function saveOracleOverrides(map: Record<number, Partial<OracleCard>>): void {
  try {
    localStorage.setItem(ORACLE_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function loadNumerologyOverrides(): Record<string, Partial<NumerologyEntry>> {
  try {
    const raw = localStorage.getItem(NUMEROLOGY_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Partial<NumerologyEntry>>) : {};
  } catch {
    return {};
  }
}

export function saveNumerologyOverrides(
  map: Record<string, Partial<NumerologyEntry>>,
): void {
  try {
    localStorage.setItem(NUMEROLOGY_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function mergeOracleWithOverrides(
  base: OracleCard[],
  overrides: Record<number, Partial<OracleCard>>,
): OracleCard[] {
  return base.map((card) => {
    const patch = overrides[card.id];
    if (!patch) return card;
    return {
      ...card,
      ...patch,
      id: card.id,
      readings: {
        ...card.readings,
        ...(patch.readings ?? {}),
      },
    };
  });
}

export function mergeNumerologyWithOverrides(
  base: NumerologyEntry[],
  overrides: Record<string, Partial<NumerologyEntry>>,
): NumerologyEntry[] {
  return base.map((entry) => {
    const patch = overrides[entry.code];
    if (!patch) return entry;
    return {
      ...entry,
      ...patch,
      code: entry.code,
    };
  });
}
