import type { CardData, CardDesign, CardOccasion, SentCardRecord } from '../types/card';

const BRAND_KIT_KEY = 'ngift:brand-kit:v1';
const RECENT_CARDS_KEY = 'ngift:recent-cards:v1';
const MAX_RECENT = 10;

export interface BrandKitPreset {
  rep: string;
  occasion: CardOccasion;
  design: CardDesign;
  greetingMode: 'standard' | 'custom';
  customMessage: string;
}

export function loadBrandKit(): BrandKitPreset | null {
  try {
    const raw = window.localStorage.getItem(BRAND_KIT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BrandKitPreset;
  } catch {
    return null;
  }
}

export function saveBrandKit(data: CardData): void {
  try {
    const preset: BrandKitPreset = {
      rep: data.rep,
      occasion: data.occasion,
      design: data.design,
      greetingMode: data.greetingMode,
      customMessage: data.customMessage,
    };
    window.localStorage.setItem(BRAND_KIT_KEY, JSON.stringify(preset));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearBrandKit(): void {
  try {
    window.localStorage.removeItem(BRAND_KIT_KEY);
  } catch {
    // Ignore
  }
}

export function loadRecentCards(): SentCardRecord[] {
  try {
    const raw = window.localStorage.getItem(RECENT_CARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SentCardRecord[]) : [];
  } catch {
    return [];
  }
}

export function addRecentCard(record: Omit<SentCardRecord, 'id' | 'createdAt'>): SentCardRecord[] {
  const existing = loadRecentCards().filter((item) => item.url !== record.url);
  const next: SentCardRecord[] = [
    {
      ...record,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, MAX_RECENT);

  try {
    window.localStorage.setItem(RECENT_CARDS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearRecentCards(): void {
  try {
    window.localStorage.removeItem(RECENT_CARDS_KEY);
  } catch {
    // Ignore
  }
}
