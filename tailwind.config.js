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
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        bgLight: '#fcfcfc',
        bgDark: '#09090b',
        cardLight: '#ffffff',
        cardDark: '#121214',
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          900: '#064e3b',
          950: '#022c22',
        },
      },
      boxShadow: {
        fintech: '0 8px 30px rgba(0,0,0,0.04)',
        'fintech-dark': '0 8px 30px rgba(0,0,0,0.28)',
      },
    },
  },
  plugins: [],
};
