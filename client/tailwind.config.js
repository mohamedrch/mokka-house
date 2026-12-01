/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F4EDE2',
        paper: '#FBF7F1',
        sand: '#EADFCF',
        line: '#E2D6C5',
        espresso: { DEFAULT: '#2B1D16', 800: '#3A2820', 700: '#4B3429', 600: '#5A3A2A' },
        crema: { DEFAULT: '#B9875A', light: '#D9B892', dark: '#8A5A3B' },
        clay: '#A4502A',
        mint: { DEFAULT: '#2F5D4E', light: '#DCE6DF' },
        muted: '#7C675A',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        arabic: ['"Noto Naskh Arabic"', 'Tahoma', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(43,29,22,.05), 0 8px 24px -12px rgba(43,29,22,.18)',
        sheet: '0 -12px 40px -12px rgba(43,29,22,.35)',
      },
      keyframes: {
        'sheet-in': { from: { transform: 'translateY(24px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'sheet-in': 'sheet-in .32s cubic-bezier(.2,.8,.2,1)',
        'fade-in': 'fade-in .2s ease-out',
      },
    },
  },
  plugins: [],
};
