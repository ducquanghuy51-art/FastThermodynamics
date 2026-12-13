import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import type { ThemeId, ThemeSpec } from '../types/index.js';

export const THEME_IDS = deepFreeze([
  'sgk-vietnam',
  'nordic-textbook',
  'ams-classic',
  'swiss-editorial',
  'architect-sketch',
  'manuscript-parchment',
  'exam-universal',
  'blueprint-cad',
  'chalkboard-atelier',
  'cinema-dark',
  'obsidian-glass',
  'risograph-studio',
] as const);

function parseHexColor(hex: string, operation: string): readonly [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  let r: number;
  let g: number;
  let b: number;
  if (clean.length === 3) {
    r = parseInt(clean[0]! + clean[0]!, 16);
    g = parseInt(clean[1]! + clean[1]!, 16);
    b = parseInt(clean[2]! + clean[2]!, 16);
  } else if (clean.length === 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  } else {
    throw new FastThermodynamicsError('INVALID_INPUT', operation, `Invalid hex color "${hex}".`, {
      received: hex,
    });
  }
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    throw new FastThermodynamicsError('INVALID_INPUT', operation, `Invalid hex color "${hex}".`, {
      received: hex,
    });
  }
  return [r, g, b];
}

function srgbChannelToLinear(c255: number): number {
  const s = c255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/**
 * WCAG 2.1 relative luminance (0 = black, 1 = white).
 */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexColor(hex, 'relativeLuminance');
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

/**
 * WCAG 2.1 contrast ratio between two hex colors (1.0 .. 21.0).
 */
export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check whether foreground/background pair passes WCAG AA (>= 4.5 for normal text, >= 3.0 for large text).
 */
export function isWcagAA(
  foregroundHex: string,
  backgroundHex: string,
  largeText = false,
): boolean {
  const ratio = contrastRatio(foregroundHex, backgroundHex);
  return ratio >= (largeText ? 3.0 : 4.5);
}

export const THEMES: Readonly<Record<ThemeId, ThemeSpec>> = deepFreeze({
  'sgk-vietnam': {
    id: 'sgk-vietnam',
    meta: {
      name: 'SGK Việt Nam',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#FFFFFF',
      grid: '#E2E8F0',
      axis: '#1E293B',
      ink: '#0F172A',
      primary: '#1D4ED8',
      secondary: '#B91C1C',
      accent: '#0F766E',
      highlight: '#D97706',
      muted: '#475569',
      series: ['#1D4ED8', '#B91C1C', '#0F766E', '#B45309', '#6D28D9', '#0369A1'],
    },
  },
  'nordic-textbook': {
    id: 'nordic-textbook',
    meta: {
      name: 'Nordic Textbook',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#F8FAFC',
      grid: '#DCE4EE',
      axis: '#334155',
      ink: '#0F172A',
      primary: '#0369A1',
      secondary: '#C2410C',
      accent: '#0D9488',
      highlight: '#CA8A04',
      muted: '#475569',
      series: ['#0369A1', '#C2410C', '#0D9488', '#4F46E5', '#BE123C', '#15803D'],
    },
  },
  'ams-classic': {
    id: 'ams-classic',
    meta: {
      name: 'AMS Classic',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#FFFFFF',
      grid: '#E5E7EB',
      axis: '#111827',
      ink: '#111827',
      primary: '#1E3A8A',
      secondary: '#991B1B',
      accent: '#065F46',
      highlight: '#92400E',
      muted: '#4B5563',
      series: ['#1E3A8A', '#991B1B', '#065F46', '#92400E', '#5B21B6', '#155E75'],
    },
  },
  'swiss-editorial': {
    id: 'swiss-editorial',
    meta: {
      name: 'Swiss Editorial',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'editorial',
    },
    showBackground: true,
    slots: {
      canvas: '#FAFAFA',
      grid: '#E4E4E7',
      axis: '#18181B',
      ink: '#09090B',
      primary: '#DC2626',
      secondary: '#1D4ED8',
      accent: '#0F766E',
      highlight: '#D97706',
      muted: '#52525B',
      series: ['#DC2626', '#18181B', '#1D4ED8', '#0F766E', '#B45309', '#7C3AED'],
    },
  },
  'architect-sketch': {
    id: 'architect-sketch',
    meta: {
      name: 'Architect Sketch',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'technical',
    },
    showBackground: true,
    slots: {
      canvas: '#F9F9F6',
      grid: '#E2E2DA',
      axis: '#292524',
      ink: '#1C1917',
      primary: '#0E7490',
      secondary: '#B45309',
      accent: '#3F6212',
      highlight: '#C2410C',
      muted: '#57534E',
      series: ['#0E7490', '#B45309', '#3F6212', '#9A3412', '#1D4ED8', '#6B21A8'],
    },
  },
  'manuscript-parchment': {
    id: 'manuscript-parchment',
    meta: {
      name: 'Manuscript Parchment',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'editorial',
    },
    showBackground: true,
    slots: {
      canvas: '#FBF7EE',
      grid: '#E6DEC8',
      axis: '#3B2F2F',
      ink: '#231917',
      primary: '#8C2D19',
      secondary: '#1E4E79',
      accent: '#2D6A4F',
      highlight: '#B45309',
      muted: '#5C4D43',
      series: ['#8C2D19', '#1E4E79', '#2D6A4F', '#9A6700', '#6B2D5C', '#3F6212'],
    },
  },
  'exam-universal': {
    id: 'exam-universal',
    meta: {
      name: 'Exam Universal (B&W Print)',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#FFFFFF',
      grid: '#D4D4D8',
      axis: '#09090B',
      ink: '#000000',
      primary: '#18181B',
      secondary: '#52525B',
      accent: '#27272A',
      highlight: '#3F3F46',
      muted: '#52525B',
      series: ['#000000', '#3F3F46', '#18181B', '#52525B', '#27272A', '#71717A'],
    },
  },
  'blueprint-cad': {
    id: 'blueprint-cad',
    meta: {
      name: 'Blueprint CAD',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'technical',
    },
    showBackground: true,
    slots: {
      canvas: '#0A2540',
      grid: '#18426B',
      axis: '#93C5FD',
      ink: '#F0F9FF',
      primary: '#38BDF8',
      secondary: '#FBBF24',
      accent: '#34D399',
      highlight: '#FB7185',
      muted: '#BAE6FD',
      series: ['#38BDF8', '#FBBF24', '#34D399', '#FB7185', '#A78BFA', '#F97316'],
    },
  },
  'chalkboard-atelier': {
    id: 'chalkboard-atelier',
    meta: {
      name: 'Chalkboard Atelier',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'creative',
    },
    showBackground: true,
    slots: {
      canvas: '#162822',
      grid: '#243E35',
      axis: '#CBD5E1',
      ink: '#F8FAFC',
      primary: '#FDE047',
      secondary: '#67E8F9',
      accent: '#FDA4AF',
      highlight: '#86EFAC',
      muted: '#CBD5E1',
      series: ['#FDE047', '#67E8F9', '#FDA4AF', '#86EFAC', '#C4B5FD', '#FDBA74'],
    },
  },
  'cinema-dark': {
    id: 'cinema-dark',
    meta: {
      name: 'Cinema Dark',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'creative',
    },
    showBackground: true,
    slots: {
      canvas: '#0D1117',
      grid: '#21262D',
      axis: '#8B949E',
      ink: '#F0F6FC',
      primary: '#58A6FF',
      secondary: '#F78166',
      accent: '#3FB950',
      highlight: '#D29922',
      muted: '#9CA3AF',
      series: ['#58A6FF', '#F78166', '#3FB950', '#D29922', '#BC8CFF', '#39C5CF'],
    },
  },
  'obsidian-glass': {
    id: 'obsidian-glass',
    meta: {
      name: 'Obsidian Glass',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'technical',
    },
    showBackground: true,
    slots: {
      canvas: '#090D16',
      grid: '#1E293B',
      axis: '#94A3B8',
      ink: '#F1F5F9',
      primary: '#22D3EE',
      secondary: '#FB923C',
      accent: '#4ADE80',
      highlight: '#F472B6',
      muted: '#94A3B8',
      series: ['#22D3EE', '#FB923C', '#4ADE80', '#F472B6', '#818CF8', '#FACC15'],
    },
  },
  'risograph-studio': {
    id: 'risograph-studio',
    meta: {
      name: 'Risograph Studio',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'creative',
    },
    showBackground: true,
    slots: {
      canvas: '#1A1625',
      grid: '#2E2842',
      axis: '#C4B5FD',
      ink: '#FAF5FF',
      primary: '#FF6B6B',
      secondary: '#4ECDC4',
      accent: '#FFE66D',
      highlight: '#A78BFA',
      muted: '#D8B4FE',
      series: ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA', '#F472B6', '#38BDF8'],
    },
  },
});

export function getTheme(id: ThemeId): ThemeSpec {
  const theme = THEMES[id];
  if (!theme) {
    throw new FastThermodynamicsError('NOT_FOUND', 'getTheme', `Unknown theme "${String(id)}".`, {
      received: id,
      expected: THEME_IDS.join(', '),
    });
  }
  return theme;
}

export function resolveTheme(themeOrId?: ThemeId | ThemeSpec): ThemeSpec {
  if (themeOrId === undefined) {
    return THEMES['sgk-vietnam'];
  }
  if (typeof themeOrId === 'string') {
    return getTheme(themeOrId);
  }
  return themeOrId;
}

export function listThemes(): readonly ThemeSpec[] {
  return deepFreeze(THEME_IDS.map((id) => THEMES[id]));
}
