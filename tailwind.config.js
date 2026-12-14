/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './public/index.html',
    './public/methodology.html',
    './public/ideas.html',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        // Soft Mist (Light) & Polished Midnight Classic (Default Dark)
        bgLight: '#E8EEF5',
        cardLight: '#F8FAFD',
        bgDark: '#0B111E',
        cardDark: '#121B2E',
        // Calm Royal Cobalt (Light) <-> Sky Blue (Dark)
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#1D4ED8',
          600: '#1E40AF',
          700: '#1E3A8A',
          900: '#0F2557',
          950: '#08142E',
        },
        // Unified Soft-Mist / Polished Midnight-Navy Neutrals
        zinc: {
          50: '#EEF3FA',
          100: '#E4ECF5',
          200: '#CFDCE9',
          300: '#B2C4D8',
          400: '#8BA0C0',
          500: '#596E88',
          600: '#41566E',
          700: '#243554',
          800: '#18253F',
          900: '#0E1627',
          950: '#080D18',
        },
        // Pine Teal (Light) <-> Seafoam Teal (Dark) for returns & scores
        emerald: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#0D9488',
          600: '#0F766E',
          700: '#115E59',
          800: '#115E59',
          900: '#134E4A',
          950: '#09242A',
        },
        // Non-panic Behavioral Crimson (Light) <-> Soft Coral (Dark)
        rose: {
          50: '#FFF1F2',
          100: '#FFE4E6',
          200: '#FECDD3',
          300: '#FDA4AF',
          400: '#F47286',
          500: '#E11D48',
          600: '#BE123C',
          700: '#9F1239',
          800: '#881337',
          900: '#4C0519',
          950: '#2A0A14',
        },
      },
      boxShadow: {
        fintech: '0 2px 10px rgba(16, 32, 51, 0.05)',
        'fintech-dark': '0 10px 30px rgba(3, 7, 18, 0.45)',
      },
    },
  },
  plugins: [],
};
