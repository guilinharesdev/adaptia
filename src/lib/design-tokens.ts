/**
 * Design Tokens - AdaptIA
 * Single source of truth for design values used in both CSS and TypeScript
 */

// Color Palette
export const colors = {
  // Light mode (default)
  light: {
    bg: {
      DEFAULT: '#FFFFFF',
      soft: '#F8FAFC',
      card: '#FFFFFF',
      cardHover: '#F1F5F9',
    },
    text: {
      DEFAULT: '#0A0F1A',
      muted: '#64748B',
      subtle: '#94A3B8',
    },
    accent: {
      blue: '#0052CC',
      blueHover: '#003D99',
      blueLight: '#E8F0FE',
      blueGlow: 'rgba(0, 82, 204, 0.2)',
    },
    border: {
      DEFAULT: '#E2E8F0',
      strong: '#CBD5E1',
      focus: '#0052CC',
    },
  },

  // Dark mode
  dark: {
    bg: {
      DEFAULT: '#0A0F1A',
      soft: '#111827',
      card: '#151D30',
      cardHover: '#1A2438',
    },
    text: {
      DEFAULT: '#F8FAFC',
      muted: '#94A3B8',
      subtle: '#64748B',
    },
    accent: {
      blue: '#4DA3FF',
      blueHover: '#7AB8FF',
      blueLight: '#0A1F44',
      blueGlow: 'rgba(77, 163, 255, 0.2)',
    },
    border: {
      DEFAULT: '#1E293B',
      strong: '#334155',
      focus: '#4DA3FF',
    },
  },
} as const;

// Semantic color aliases for easy usage
export const semanticColors = {
  // Backgrounds
  bg: 'var(--bg)',
  bgSoft: 'var(--bg-soft)',
  bgCard: 'var(--bg-card)',
  bgCardHover: 'var(--bg-card-hover)',

  // Text
  text: 'var(--text)',
  textMuted: 'var(--text-muted)',
  textSubtle: 'var(--text-subtle)',

  // Accent
  accentBlue: 'var(--accent-blue)',
  accentBlueHover: 'var(--accent-blue-hover)',
  accentBlueLight: 'var(--accent-blue-light)',

  // Borders
  border: 'var(--border)',
  borderStrong: 'var(--border-strong)',
} as const;

// Typography
export const typography = {
  fontFamilies: {
    display: 'Space Grotesk, sans-serif',
    ui: 'DM Sans, sans-serif',
    mono: 'JetBrains Mono, monospace',
  },

  fontSizes: {
    displayXl: 'clamp(3.5rem, 8vw, 6rem)',
    displayLg: 'clamp(2.5rem, 6vw, 4rem)',
    displayMd: 'clamp(1.75rem, 4vw, 2.5rem)',
    displaySm: 'clamp(1.25rem, 3vw, 1.75rem)',
    uiLg: '1.125rem',
    uiBase: '1rem',
    uiSm: '0.875rem',
    uiXs: '0.75rem',
  },

  fontWeights: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },

  lineHeights: {
    tight: 1.05,
    snug: 1.1,
    normal: 1.15,
    relaxed: 1.2,
    loose: 1.6,
  },

  letterSpacings: {
    tight: '-0.03em',
    snug: '-0.02em',
    normal: '-0.01em',
    wide: '0.05em',
  },
} as const;

// Spacing Scale (4px base)
export const spacing = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
  20: '80px',
  24: '96px',
  32: '128px',
} as const;

// Border Radius
export const borderRadius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  full: '9999px',
} as const;

// Shadows
export const shadows = {
  card: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)',
  cardHover: '0 4px 12px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04)',
  cardStrong: '0 12px 40px rgba(0,0,0,0.1), 0 4px 8px rgba(0,0,0,0.05)',
  glowBlue: '0 0 30px rgba(0, 82, 204, 0.15), 0 0 60px rgba(0, 82, 204, 0.08)',
  glowBlueStrong: '0 0 40px rgba(0, 82, 204, 0.25), 0 0 80px rgba(0, 82, 204, 0.15)',
  innerGlow: 'inset 0 1px 0 rgba(255,255,255,0.5)',
  darkCard: '0 4px 24px rgba(0,0,0,0.3), 0 1px 3px rgba(0,0,0,0.2)',
  darkCardHover: '0 8px 40px rgba(0,0,0,0.4), 0 4px 12px rgba(0,0,0,0.3)',
} as const;

// Transitions
export const transitions = {
  durations: {
    fast: '150ms',
    base: '250ms',
    slow: '400ms',
  },
  easings: {
    easeOutExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
    easeSpring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
} as const;

// Breakpoints
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

// Z-Index Scale
export const zIndex = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  modalBackdrop: 40,
  modal: 50,
  popover: 60,
  tooltip: 70,
  toast: 80,
} as const;

// Animation Keyframes (for GSAP/JavaScript usage)
export const animations = {
  fadeIn: { opacity: [0, 1] },
  slideUp: { opacity: [0, 1], y: [24, 0] },
  slideDown: { opacity: [0, 1], y: [-16, 0] },
  scaleIn: { opacity: [0, 1], scale: [0.96, 1] },
  float: { y: [0, -8, 0], rotate: [0, 1, 0] },
  pulseGlow: { boxShadow: ['0 0 20px rgba(0,82,204,0.15)', '0 0 30px rgba(0,82,204,0.25)', '0 0 20px rgba(0,82,204,0.15)'] },
  shimmer: { backgroundPosition: ['-200% 0', '200% 0'] },
} as const;

// GSAP Default Easing
export const gsapEasing = {
  easeOutExpo: 'expo.out',
  easeSpring: 'back.out(1.5)',
  easeCirc: 'circ.out',
  easePower3: 'power3.out',
  easePower4: 'power4.out',
} as const;

// Component-specific tokens
export const components = {
  button: {
    height: {
      sm: '40px',
      md: '48px',
      lg: '56px',
    },
    padding: {
      sm: '0 16px',
      md: '0 24px',
      lg: '0 32px',
    },
    borderRadius: '9999px',
  },
  input: {
    height: '48px',
    padding: '0 16px',
    borderRadius: '12px',
    fontSize: '1rem',
  },
  card: {
    padding: '24px 32px',
    borderRadius: '16px',
  },
  container: {
    maxWidth: '1280px',
    padding: '0 16px',
    smPadding: '0 24px',
    lgPadding: '0 32px',
  },
} as const;

// Theme detection helper
export function getThemeColors(isDark: boolean) {
  return isDark ? colors.dark : colors.light;
}

// CSS Variable helpers for runtime theming
export const cssVars = {
  setTheme: (isDark: boolean) => {
    const theme = isDark ? colors.dark : colors.light;
    const root = document.documentElement;

    Object.entries(theme.bg).forEach(([key, value]) => {
      root.style.setProperty(`--bg${key === 'DEFAULT' ? '' : `-${key}`}`, value);
    });
    Object.entries(theme.text).forEach(([key, value]) => {
      root.style.setProperty(`--text${key === 'DEFAULT' ? '' : `-${key}`}`, value);
    });
    Object.entries(theme.accent).forEach(([key, value]) => {
      root.style.setProperty(`--accent${key.charAt(0).toUpperCase() + key.slice(1)}`, value);
    });
    Object.entries(theme.border).forEach(([key, value]) => {
      root.style.setProperty(`--border${key === 'DEFAULT' ? '' : `-${key}`}`, value);
    });

    root.classList.toggle('dark', isDark);
  },

  getTheme: (): 'light' | 'dark' => {
    if (typeof window === 'undefined') return 'light';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  },

  toggleTheme: () => {
    const isDark = cssVars.getTheme() === 'light';
    cssVars.setTheme(isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    return isDark;
  },

  initTheme: () => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = stored ? stored === 'dark' : prefersDark;
    cssVars.setTheme(isDark);
  },
} as const;

// Type exports for TypeScript usage
export type ColorPalette = typeof colors.light;
export type SemanticColors = typeof semanticColors;
export type Typography = typeof typography;
export type Spacing = typeof spacing;
export type BorderRadius = typeof borderRadius;
export type Shadows = typeof shadows;
export type Transitions = typeof transitions;
export type Breakpoints = typeof breakpoints;
export type ZIndex = typeof zIndex;
export type Animations = typeof animations;
export type GsapEasing = typeof gsapEasing;
export type Components = typeof components;