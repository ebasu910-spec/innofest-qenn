export interface BrandConfig {
  name: string;
  nameRu: string;
  nameKk: string;
  shortName: string;
  shortNameKk: string;
  tagline: {
    kk: string;
    ru: string;
  };
  taglineRu: string;
  taglineKk: string;
  logo: string;
  logoMark: string;
  logoMarkDark: string;
  logoMarkSmall: string;
  logoDark: string;
  logoMono: string;
  favicon: string;
  scalesSvg: string;
  heroBackground: string;
  heroBackgroundPhoto?: string;
  ogImage: string;
  pwaIcon192: string;
  pwaIcon512: string;
  appleTouchIcon: string;
  supportEmail: string;
  officialPortalUrl: string;
}

export const BRAND_CONFIG: BrandConfig = {
  name: 'ҚАЛҚАН',
  nameRu: 'Қалқан',
  nameKk: 'Қалқан',
  shortName: 'Қалқан',
  shortNameKk: 'Қалқан',
  tagline: {
    kk: 'AI құқықтық көмекші',
    ru: 'Правовой ИИ-помощник',
  },
  taglineRu: 'Правовой ИИ-помощник',
  taglineKk: 'AI құқықтық көмекші',
  logo: '/brand/logo.svg',
  logoMark: '/brand/logo-mark.svg',
  logoMarkDark: '/brand/logo-mark-dark.svg',
  logoMarkSmall: '/brand/logo-mark-small.svg',
  logoDark: '/brand/logo-dark.svg',
  logoMono: '/brand/logo-mono.svg',
  favicon: '/brand/favicon.svg',
  scalesSvg: '/brand/scales.svg',
  heroBackground: '/brand/hero-bg.svg',
  // Optional photo behind Hero section: when provided, LegalBackdrop adds 88% dark navy scrim automatically
  heroBackgroundPhoto: undefined,
  ogImage: '/brand/og-image.png',
  pwaIcon192: '/pwa-192x192.png',
  pwaIcon512: '/pwa-512x512.png',
  appleTouchIcon: '/apple-touch-icon.png',
  supportEmail: 'support@qalqan.kz',
  officialPortalUrl: 'https://adilet.zan.kz',
};

export function getBrandName(lang: 'ru' | 'kk'): string {
  return lang === 'kk' ? BRAND_CONFIG.nameKk : BRAND_CONFIG.nameRu;
}

export function getBrandShortName(lang: 'ru' | 'kk'): string {
  return lang === 'kk' ? BRAND_CONFIG.shortNameKk : BRAND_CONFIG.shortName;
}

export function getBrandTagline(lang: 'ru' | 'kk'): string {
  return BRAND_CONFIG.tagline[lang];
}
