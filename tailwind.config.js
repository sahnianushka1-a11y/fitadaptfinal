/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#050505',
          900: '#0a0a0a',
          850: '#111111',
          800: '#181512',
          750: '#221d18',
          700: '#2e261f',
          600: '#3f342a',
        },
        ember: '#d85b24',
        blaze: '#f45b16',
        flare: '#ff451f',
        cream: '#f5ebdd',
        bone: '#fff9f1',
        sand: '#e8e1d5',
        lime: {
          50: '#fff5ed',
          100: '#ffe6d4',
          200: '#fec8a7',
          300: '#ffa06d',
          400: '#f45b16',
          500: '#d85b24',
          600: '#b84316',
          700: '#923414',
        },
        violet: {
          400: '#f45b16',
          500: '#d85b24',
          600: '#b84316',
        },
        cyan: {
          400: '#f5ebdd',
          500: '#e8e1d5',
          600: '#d85b24',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(244, 91, 22, 0.45)',
        violet: '0 0 40px -10px rgba(216, 91, 36, 0.45)',
        card: '0 10px 30px -12px rgba(0, 0, 0, 0.7)',
      },
      backgroundImage: {
        'radial-glow': 'radial-gradient(60% 60% at 50% 0%, rgba(244, 91, 22, 0.22) 0%, transparent 70%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.8)', opacity: '0.8' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        'fade-in': 'fade-in 0.4s ease-out both',
        'scale-in': 'scale-in 0.35s ease-out both',
        'slide-in': 'slide-in 0.4s ease-out both',
        shimmer: 'shimmer 2s infinite linear',
        float: 'float 4s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 1.6s ease-out infinite',
      },
    },
  },
  plugins: [],
};
