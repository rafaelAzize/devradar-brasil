import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1.25rem', screens: { '2xl': '1200px' } },
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk Variable"', '"Space Grotesk"', 'Inter', 'sans-serif'],
      },
      colors: {
        // Identidade DevRadar: azul elétrico + violeta sobre preto/branco
        volt: {
          50: '#eef3ff',
          100: '#dbe5ff',
          200: '#bccfff',
          300: '#8eaeff',
          400: '#5a82ff',
          500: '#2f5bff',
          600: '#1a3ff5',
          700: '#152fd1',
          800: '#1729a8',
          900: '#192a84',
        },
        violet: {
          400: '#a48bff',
          500: '#8b6cff',
          600: '#7447f5',
          700: '#6234d9',
        },
        ink: {
          50: '#f6f7f9',
          100: '#eceef2',
          200: '#d9dde4',
          300: '#b4bac6',
          400: '#8a92a3',
          500: '#646c7d',
          600: '#4a5161',
          700: '#2f3440',
          800: '#1b1e26',
          850: '#14161c',
          900: '#0e0f13',
          950: '#08090b',
        },
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
      boxShadow: {
        card: '0 1px 2px rgb(8 9 11 / 0.04), 0 4px 16px -4px rgb(8 9 11 / 0.06)',
        glow: '0 0 0 1px rgb(47 91 255 / 0.35), 0 8px 32px -8px rgb(47 91 255 / 0.45)',
      },
      keyframes: {
        sweep: { to: { transform: 'rotate(360deg)' } },
        ping2: { '0%': { transform: 'scale(.6)', opacity: '.9' }, '100%': { transform: 'scale(2.2)', opacity: '0' } },
        blip: { '0%': { transform: 'scale(1)', opacity: '.7' }, '80%, 100%': { transform: 'scale(2.6)', opacity: '0' } },
        beam: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '.7' } },
      },
      animation: {
        sweep: 'sweep 4s linear infinite',
        ping2: 'ping2 2.4s cubic-bezier(0,0,.2,1) infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
