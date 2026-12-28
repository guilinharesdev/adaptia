import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Light-first palette (clean, minimal, white/black/blue)
        bg: {
          DEFAULT: '#FFFFFF',
          soft: '#F8FAFC',      // slate-50
          card: '#FFFFFF',
          cardHover: '#F1F5F9', // slate-100
        },
        text: {
          DEFAULT: '#0A0F1A',   // near-black
          muted: '#64748B',     // slate-500
          subtle: '#94A3B8',    // slate-400
        },
        accent: {
          blue: '#0052CC',      // primary blue
          blueHover: '#003D99',
          blueLight: '#E8F0FE', // blue-50 for backgrounds
          blueGlow: '#0052CC33',
        },
        border: {
          DEFAULT: '#E2E8F0',   // slate-200
          strong: '#CBD5E1',    // slate-300
          focus: '#0052CC',
        },

        // Dark mode overrides (applied via .dark class)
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
            blueGlow: '#4DA3FF33',
          },
          border: {
            DEFAULT: '#1E293B',
            strong: '#334155',
            focus: '#4DA3FF',
          },
        },
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        ui: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        'display-xl': ['clamp(3.5rem, 8vw, 6rem)', { lineHeight: '1.05', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-lg': ['clamp(2.5rem, 6vw, 4rem)', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-md': ['clamp(1.75rem, 4vw, 2.5rem)', { lineHeight: '1.15', letterSpacing: '-0.01em', fontWeight: '600' }],
        'display-sm': ['clamp(1.25rem, 3vw, 1.75rem)', { lineHeight: '1.2', fontWeight: '600' }],
        'ui-lg': ['1.125rem', { lineHeight: '1.6', fontWeight: '500' }],
        'ui-base': ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        'ui-sm': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }],
        'ui-xs': ['0.75rem', { lineHeight: '1.5', fontWeight: '500', letterSpacing: '0.05em' }],
      },
      spacing: {
        'space-1': '4px',
        'space-2': '8px',
        'space-3': '12px',
        'space-4': '16px',
        'space-5': '20px',
        'space-6': '24px',
        'space-8': '32px',
        'space-10': '40px',
        'space-12': '48px',
        'space-16': '64px',
        'space-20': '80px',
        'space-24': '96px',
        'space-32': '128px',
      },
      borderRadius: {
        'radius-sm': '8px',
        'radius-md': '12px',
        'radius-lg': '16px',
        'radius-xl': '24px',
        'radius-full': '9999px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04)',
        'card-strong': '0 12px 40px rgba(0,0,0,0.1), 0 4px 8px rgba(0,0,0,0.05)',
        'glow-blue': '0 0 30px rgba(0, 82, 204, 0.15), 0 0 60px rgba(0, 82, 204, 0.08)',
        'glow-blue-strong': '0 0 40px rgba(0, 82, 204, 0.25), 0 0 80px rgba(0, 82, 204, 0.15)',
        'inner-glow': 'inset 0 1px 0 rgba(255,255,255,0.5)',
        'dark-card': '0 4px 24px rgba(0,0,0,0.3), 0 1px 3px rgba(0,0,0,0.2)',
        'dark-card-hover': '0 8px 40px rgba(0,0,0,0.4), 0 4px 12px rgba(0,0,0,0.3)',
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'slide-down': 'slideDown 0.4s ease-out forwards',
        'scale-in': 'scaleIn 0.4s ease-out forwards',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'ticker': 'ticker 30s linear infinite',
        'shimmer': 'shimmer 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(0, 82, 204, 0.15), 0 0 40px rgba(0, 82, 204, 0.08)' },
          '50%': { boxShadow: '0 0 30px rgba(0, 82, 204, 0.25), 0 0 60px rgba(0, 82, 204, 0.15)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-8px) rotate(1deg)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      transitionDuration: {
        'fast': '150ms',
        'base': '250ms',
        'slow': '400ms',
      },
      transitionTimingFunction: {
        'ease-out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'ease-spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      backgroundImage: {
        'grid-pattern': 'linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px)',
        'dark-grid-pattern': 'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
        'radial-glow': 'radial-gradient(ellipse at center, rgba(0, 82, 204, 0.08) 0%, transparent 70%)',
        'dark-radial-glow': 'radial-gradient(ellipse at center, rgba(77, 163, 255, 0.1) 0%, transparent 70%)',
        'mesh-gradient': 'linear-gradient(135deg, rgba(0, 82, 204, 0.05) 0%, transparent 50%)',
        'dark-mesh-gradient': 'linear-gradient(135deg, rgba(77, 163, 255, 0.08) 0%, transparent 50%)',
        'shimmer': 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
      },
      backgroundSize: {
        'grid': '64px 64px',
        'shimmer': '200% 100%',
      },
    },
  },
  plugins: [],
}

export default config