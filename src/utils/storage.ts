import type { CardData, CardDesign, CardOccasion, SentCardRecord } from '../types/card';

const BRAND_KIT_KEY = 'ngift:brand-kit:v1';
const RECENT_CARDS_KEY = 'ngift:recent-cards:v1';
const TEAM_CONFIG_KEY = 'ngift:team-config:v1';
const MAX_RECENT = 100;

export interface BrandKitPreset {
  rep: string;
  occasion: CardOccasion;
  design: CardDesign;
  greetingMode: 'standard' | 'custom';
  customMessage: string;
}

export interface TeamWorkspaceConfig {
  teamCode: string;
  customDomain: string;
  enable3dTilt: boolean;
}

export const DEFAULT_TEAM_CONFIG: TeamWorkspaceConfig = {
  teamCode: '',
  customDomain: '',
  enable3dTilt: true,
};

export function loadTeamConfig(): TeamWorkspaceConfig {
  try {
    const raw = window.localStorage.getItem(TEAM_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_TEAM_CONFIG };
    return { ...DEFAULT_TEAM_CONFIG, ...(JSON.parse(raw) as Partial<TeamWorkspaceConfig>) };
  } catch {
    return { ...DEFAULT_TEAM_CONFIG };
  }
}

export function saveTeamConfig(cfg: TeamWorkspaceConfig): void {
  try {
    window.localStorage.setItem(TEAM_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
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

export function saveRecentCardsList(list: SentCardRecord[]): SentCardRecord[] {
  const trimmed = list.slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(RECENT_CARDS_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore
  }
  return trimmed;
}

export function addRecentCard(
  record: Omit<SentCardRecord, 'id' | 'createdAt'>,
): SentCardRecord[] {
  const existing = loadRecentCards().filter((item) => item.url !== record.url);
  const next: SentCardRecord[] = [
    {
      ...record,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, MAX_RECENT);

  return saveRecentCardsList(next);
}

export function clearRecentCards(): void {
  try {
    window.localStorage.removeItem(RECENT_CARDS_KEY);
  } catch {
    // Ignore
  }
}
