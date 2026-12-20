export type WorkbenchThemeId = 'daylight' | 'lamp' | 'studio';

export interface WorkbenchThemeConfig {
  id: WorkbenchThemeId;
  shortLabel: string;
  label: string;
  bgHex: number;
  wallHex: string;
  wallMortarHex: string;
  wallDadoHex: string;
  floorBaseHex: string;
  floorJointHex: string;
  windowGlassHex: number;
  windowEmissiveHex: number;
  windowEmissiveIntensity: number;
  pegHex: string;
  pegHoleHex: string;
  deskBaseHex: string;
  deskGrainHex: string;
  matBaseHex: string;
  matGridHex: string;
  matMajorHex: string;
  matBorderHex: string;
  matTextHex: string;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  fillColor: number;
  fillIntensity: number;
  lampSpotIntensity: number;
  lampBulbEmissive: number;
  envIntensity: number;
  exposure: number;
  labelBg: string;
  labelText: string;
  labelBorder: string;
  labelShadow: string;
  badgeBg: string;
  zoneBorderOpacity: number;
}

export const WORKBENCH_THEMES: Record<WorkbenchThemeId, WorkbenchThemeConfig> = {
  daylight: {
    id: 'daylight',
    shortLabel: 'Siang',
    label: 'Garasi Siang Hangat',
    bgHex: 0xc2b9ab,
    wallHex: '#cfc7b9',
    wallMortarHex: '#b7ae9e',
    wallDadoHex: '#7d837d',
    floorBaseHex: '#928e86',
    floorJointHex: '#6c6861',
    windowGlassHex: 0xfff8e6,
    windowEmissiveHex: 0xfff1cf,
    windowEmissiveIntensity: 0.72,
    pegHex: '#c6b599',
    pegHoleHex: '#6e604b',
    deskBaseHex: '#b38152',
    deskGrainHex: '#8d5f37',
    matBaseHex: '#2f5d4e',
    matGridHex: 'rgba(235, 245, 238, 0.16)',
    matMajorHex: 'rgba(242, 249, 244, 0.34)',
    matBorderHex: 'rgba(244, 249, 242, 0.72)',
    matTextHex: 'rgba(244, 249, 242, 0.85)',
    hemiSky: 0xfff8eb,
    hemiGround: 0x8f7254,
    hemiIntensity: 0.92,
    keyColor: 0xfff3dc,
    keyIntensity: 2.05,
    keyPos: [-11, 18, 12],
    fillColor: 0xd9ecff,
    fillIntensity: 0.55,
    lampSpotIntensity: 26,
    lampBulbEmissive: 1.05,
    envIntensity: 0.48,
    exposure: 1.04,
    labelBg: 'rgba(250, 247, 240, 0.94)',
    labelText: '#1f2926',
    labelBorder: 'rgba(42, 54, 49, 0.25)',
    labelShadow: '0 3px 8px rgba(25, 20, 12, 0.22)',
    badgeBg: 'rgba(252, 250, 244, 0.95)',
    zoneBorderOpacity: 0.55,
  },
  lamp: {
    id: 'lamp',
    shortLabel: 'Lampu',
    label: 'Lampu Belajar Malam',
    bgHex: 0x22262c,
    wallHex: '#3c4149',
    wallMortarHex: '#2b2f36',
    wallDadoHex: '#262b30',
    floorBaseHex: '#33363b',
    floorJointHex: '#222429',
    windowGlassHex: 0x293b54,
    windowEmissiveHex: 0x243a59,
    windowEmissiveIntensity: 0.45,
    pegHex: '#4b433a',
    pegHoleHex: '#201c18',
    deskBaseHex: '#63442e',
    deskGrainHex: '#442d1d',
    matBaseHex: '#214541',
    matGridHex: 'rgba(220, 238, 232, 0.14)',
    matMajorHex: 'rgba(228, 242, 236, 0.30)',
    matBorderHex: 'rgba(232, 240, 230, 0.62)',
    matTextHex: 'rgba(235, 240, 230, 0.78)',
    hemiSky: 0x7b8ea8,
    hemiGround: 0x3b2d21,
    hemiIntensity: 0.48,
    keyColor: 0xb7c9e2,
    keyIntensity: 0.58,
    keyPos: [14, 15, 11],
    fillColor: 0xffd19c,
    fillIntensity: 0.28,
    lampSpotIntensity: 390,
    lampBulbEmissive: 2.9,
    envIntensity: 0.32,
    exposure: 1.08,
    labelBg: 'rgba(40, 42, 46, 0.92)',
    labelText: '#f3efe6',
    labelBorder: 'rgba(240, 232, 214, 0.22)',
    labelShadow: '0 4px 12px rgba(0, 0, 0, 0.38)',
    badgeBg: 'rgba(32, 35, 39, 0.94)',
    zoneBorderOpacity: 0.6,
  },
  studio: {
    id: 'studio',
    shortLabel: 'Studio',
    label: 'Studio Maket Terang',
    bgHex: 0xd9dde2,
    wallHex: '#e2e6ea',
    wallMortarHex: '#cdd3da',
    wallDadoHex: '#b2bcc4',
    floorBaseHex: '#bec4ca',
    floorJointHex: '#9aa2aa',
    windowGlassHex: 0xf4f9ff,
    windowEmissiveHex: 0xedf6ff,
    windowEmissiveIntensity: 0.85,
    pegHex: '#eff1f4',
    pegHoleHex: '#9ea7b0',
    deskBaseHex: '#d9c5a7',
    deskGrainHex: '#c2ab89',
    matBaseHex: '#3f6d65',
    matGridHex: 'rgba(244, 250, 248, 0.18)',
    matMajorHex: 'rgba(248, 252, 250, 0.38)',
    matBorderHex: 'rgba(250, 253, 252, 0.80)',
    matTextHex: 'rgba(250, 253, 252, 0.92)',
    hemiSky: 0xffffff,
    hemiGround: 0xc2b9ab,
    hemiIntensity: 1.12,
    keyColor: 0xffffff,
    keyIntensity: 1.55,
    keyPos: [9, 20, 11],
    fillColor: 0xeaf2f8,
    fillIntensity: 0.65,
    lampSpotIntensity: 10,
    lampBulbEmissive: 0.65,
    envIntensity: 0.56,
    exposure: 1.02,
    labelBg: 'rgba(255, 255, 255, 0.95)',
    labelText: '#1c2429',
    labelBorder: 'rgba(28, 36, 41, 0.2)',
    labelShadow: '0 3px 10px rgba(24, 34, 42, 0.14)',
    badgeBg: 'rgba(255, 255, 255, 0.96)',
    zoneBorderOpacity: 0.52,
  },
};

export interface NodeXZ {
  x: number;
  z: number;
}

export type LayoutMap = Record<string, NodeXZ>;

export const DEFAULT_LAYOUT: LayoutMap = {
  'host-browser': { x: -8.5, z: -4.9 },
  'wireguard-vpn': { x: -8.7, z: 0.3 },
  'cloudflare-tunnel': { x: -0.2, z: -5.2 },
  'nginx-gateway': { x: -0.2, z: 0.0 },
  'ext-bots': { x: -8.4, z: 5.5 },
  'int-bots': { x: -3.1, z: 5.5 },
  'locust-master': { x: 2.6, z: 5.5 },
  // Bundled together as ONE physical package ("corp-app-bundle")
  'sywit-web': { x: 6.4, z: -2.5 },
  'sywit-db': { x: 6.4, z: 3.2 },
  'azure-cloud': { x: 10.6, z: -0.4 },
};

/** Nodes locked together so dragging one drags the entire package on one shared plinth. */
export const BUNDLE_GROUPS: Record<string, string[]> = {
  'sywit-web': ['sywit-web', 'sywit-db'],
  'sywit-db': ['sywit-web', 'sywit-db'],
};

/** Shared cutting-mat playable bounds (miniatures stay safely on the mat, clear of desk props). */
export const MAT_BOUNDS = {
  width: 26.8,
  depth: 17.6,
  halfW: 13.4,
  halfD: 8.8,
  padMargin: 0.45,
};

export const LAYOUT_STORAGE_KEY = 'sywit-workbench-layout-v1';
export const THEME_STORAGE_KEY = 'sywit-workbench-theme-v1';

export function cloneDefaultLayout(): LayoutMap {
  const out: LayoutMap = {};
  Object.entries(DEFAULT_LAYOUT).forEach(([id, pt]) => {
    out[id] = { x: pt.x, z: pt.z };
  });
  return out;
}

export function loadSavedLayout(): LayoutMap {
  const fallback = cloneDefaultLayout();
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, { x?: number; z?: number }>;
    Object.keys(fallback).forEach((id) => {
      const entry = parsed[id];
      if (entry && typeof entry.x === 'number' && typeof entry.z === 'number' && Number.isFinite(entry.x) && Number.isFinite(entry.z)) {
        fallback[id] = { x: entry.x, z: entry.z };
      }
    });
  } catch {
    return fallback;
  }
  return fallback;
}

export function saveLayout(layout: LayoutMap): void {
  try {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedTheme(): WorkbenchThemeId {
  try {
    const q = new URLSearchParams(window.location.search).get('theme');
    if (q === 'daylight' || q === 'lamp' || q === 'studio') return q;
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'daylight' || raw === 'lamp' || raw === 'studio') return raw;
  } catch {
    // ignore
  }
  return 'daylight';
}

export function saveTheme(theme: WorkbenchThemeId): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

export function snapVal(v: number, step = 0.5): number {
  return Math.round(v / step) * step;
}
