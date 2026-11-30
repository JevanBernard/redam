import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rimba: { DEFAULT: '#0B3B2C', 950: '#051F17', 900: '#072A1F', 700: '#14513D', 500: '#2F6B55' },
        mint: { DEFAULT: '#5CEB98', 100: '#DDF9E8', 300: '#9CF3C1' },
        lime: { DEFAULT: '#D6F53C', 600: '#BFDD22' },
        kertas: { DEFAULT: '#F1EFE4', 2: '#E7E6D9' },
        tinta: { DEFAULT: '#10231B', 60: '#4A5D54', 40: '#6F7F77' },
        bara: { DEFAULT: '#B2441F', 100: '#FBE3DA' },
      },
      fontFamily: { sans: ['"Schibsted Grotesk Variable"', 'system-ui', 'sans-serif'] },
      fontSize: {
        // skala fluid 360–1440 px
        mega: ['clamp(2.6rem, 1.4rem + 4.6vw, 5.5rem)', { lineHeight: '0.94', letterSpacing: '-0.045em' }],
        h1: ['clamp(2.25rem, 1.5rem + 3.2vw, 4rem)', { lineHeight: '1', letterSpacing: '-0.035em' }],
        h2: ['clamp(1.75rem, 1.3rem + 2vw, 3rem)', { lineHeight: '1.05', letterSpacing: '-0.03em' }],
        h3: ['clamp(1.125rem, 1rem + 0.5vw, 1.375rem)', { lineHeight: '1.25', letterSpacing: '-0.01em' }],
        lead: ['clamp(1.0625rem, 0.98rem + 0.35vw, 1.25rem)', { lineHeight: '1.55' }],
      },
      borderRadius: { kartu: '22px' },
      boxShadow: { kartu: '0 1px 0 rgba(7,42,31,0.05), 0 14px 34px -20px rgba(7,42,31,0.32)' },
      transitionTimingFunction: { keluar: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        muncul: { from: { opacity: '0', transform: 'translate(-50%, 4px)' }, to: { opacity: '1', transform: 'translate(-50%, 0)' } },
        naik: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
        denyut: { '0%,100%': { boxShadow: '0 0 0 0 rgba(214,245,60,.55)' }, '50%': { boxShadow: '0 0 0 10px rgba(214,245,60,0)' } },
      },
      animation: {
        muncul: 'muncul .18s cubic-bezier(0.22,1,0.36,1) both',
        naik: 'naik .7s cubic-bezier(0.22,1,0.36,1) both',
        denyut: 'denyut 2.2s ease-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
