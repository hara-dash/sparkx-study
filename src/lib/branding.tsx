import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useConfigKey } from '@/lib/app-config';

export type InAppLogoMode =
  | "official"
  | "bolt"
  | "custom"
  | "text"
  | "reticle"
  | "orbital"
  | "flame";

export type BrandCfg = {
  name: string;
  shortName: string;
  tagline: string;
  logo: string | null;
  pwaLogo: string | null;
  inAppLogoMode: InAppLogoMode;
  brand: string;
  accent: string;
  radius: number;
};

export const BRAND_DEFAULTS: BrandCfg = {
  name: 'Study SparkX',
  shortName: 'SparkX',
  tagline: 'Make every hour count.',
  logo: null,
  pwaLogo: '/brand/study-spark-icon.png',
  inAppLogoMode: 'official',
  brand: '',
  accent: '',
  radius: 0,
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export function useBranding() {
  const raw = useConfigKey<Partial<BrandCfg>>('brand', {});
  const rawLogo = typeof raw.logo === 'string' && raw.logo.trim() ? raw.logo.trim() : null;
  const rawPwaLogo = typeof raw.pwaLogo === 'string' && raw.pwaLogo.trim() ? raw.pwaLogo.trim() : BRAND_DEFAULTS.pwaLogo;

  const validModes: InAppLogoMode[] = [
    "official",
    "bolt",
    "custom",
    "text",
    "reticle",
    "orbital",
    "flame",
  ];

  const parsedMode: InAppLogoMode =
    typeof raw.inAppLogoMode === "string" && validModes.includes(raw.inAppLogoMode as InAppLogoMode)
      ? (raw.inAppLogoMode as InAppLogoMode)
      : rawLogo
      ? "custom"
      : "official";

  const rawName = typeof raw.name === 'string' ? raw.name.trim().slice(0, 30) : '';
  const rawShortName = typeof raw.shortName === 'string' ? raw.shortName.trim().slice(0, 20) : '';
  const b: BrandCfg = {
    name: !rawName || rawName.toLowerCase() === 'study spark' ? BRAND_DEFAULTS.name : rawName,
    shortName: !rawShortName || rawShortName.toLowerCase() === 'study spark' ? BRAND_DEFAULTS.shortName : rawShortName,
    tagline: typeof raw.tagline === 'string' ? raw.tagline.slice(0, 60) : BRAND_DEFAULTS.tagline,
    logo: rawLogo,
    pwaLogo: rawPwaLogo,
    inAppLogoMode: parsedMode,
    brand: typeof raw.brand === 'string' && HEX.test(raw.brand) ? raw.brand : '',
    accent: typeof raw.accent === 'string' && HEX.test(raw.accent) ? raw.accent : '',
    radius: typeof raw.radius === 'number' && Number.isFinite(raw.radius) && raw.radius > 0 ? Math.min(2, Math.max(0.25, raw.radius)) : 0,
  };

  const isDirectUrl = !!b.logo && /^(https?:|data:|\/)/.test(b.logo);
  const image = useQuery({
    queryKey: ['branding-logo', b.logo],
    enabled: !!b.logo && !isDirectUrl,
    staleTime: 45 * 60_000,
    queryFn: async () => {
      if (!b.logo) return null;
      const { data, error } = await supabase.storage.from('branding').createSignedUrl(b.logo, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });

  const customLogoUrl = isDirectUrl ? b.logo : (image.data ?? b.logo);
  const logoUrl = b.inAppLogoMode === "official" ? (b.pwaLogo || "/brand/study-spark-icon.png") : customLogoUrl;

  return { ...b, logoUrl };
}

function readableOn(hex:string){const n=parseInt(hex.slice(1),16);const linear=(v:number)=>{const s=v/255;return s<=.03928?s/12.92:((s+.055)/1.055)**2.4;};return .2126*linear((n>>16)&255)+.7152*linear((n>>8)&255)+.0722*linear(n&255)>.4?'#1a1520':'#ffffff';}

export function ThemeApplier() {
  const b = useBranding();
  useEffect(() => {
    const root = document.documentElement.style;
    const keys = ['--brand', '--brand-foreground', '--accent', '--accent-foreground', '--radius'];
    const old = keys.map((k) => root.getPropertyValue(k));
    const set = (k: string, v: string) => (v ? root.setProperty(k, v) : root.removeProperty(k));
    set('--brand', b.brand);
    set('--brand-foreground', b.brand ? readableOn(b.brand) : '');
    set('--accent', b.accent);
    set('--accent-foreground', b.accent ? readableOn(b.accent) : '');
    set('--radius', b.radius ? `${b.radius}rem` : '');

    const cacheParam = "?v=20261119";
    const withCache = (url: string) => (url.startsWith('/') && !url.includes('?') ? `${url}${cacheParam}` : url);

    const icon = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    const original = icon?.href;
    const rawTarget = b.inAppLogoMode === "custom" && b.logoUrl ? b.logoUrl : (b.pwaLogo || "/brand/study-spark-icon.png");
    const targetIcon = withCache(rawTarget);
    if (icon && targetIcon) icon.href = targetIcon;

    const appleIcon = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
    const origApple = appleIcon?.href;
    if (appleIcon && b.pwaLogo) appleIcon.href = withCache(b.pwaLogo);

    return () => {
      keys.forEach((k, i) => set(k, old[i] ?? ''));
      if (icon && original) icon.href = original;
      if (appleIcon && origApple) appleIcon.href = origApple;
    };
  }, [b.brand, b.accent, b.radius, b.logoUrl, b.pwaLogo, b.inAppLogoMode]);
  return null;
}
