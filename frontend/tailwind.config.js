/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#0b0b10',
        surface: '#12141a',
        border: '#20232b',
        mute: '#9aa0aa',
      },
      boxShadow: {
        soft: '0 4px 16px rgba(0,0,0,0.35)',
      },
      borderRadius: {
        xl: '14px',
      },
      animation: {
        'float-particle-1': 'float-particle-1 4s ease-in-out infinite',
        'float-particle-2': 'float-particle-2 5s ease-in-out infinite 0.5s',
        'float-particle-3': 'float-particle-3 6s ease-in-out infinite 1s',
        'gradient-shift': 'gradient-shift 8s ease infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
      },
      keyframes: {
        'float-particle-1': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)', opacity: '0' },
          '20%': { opacity: '0.3' },
          '80%': { opacity: '0.3' },
          '100%': {
            transform: 'translate(30px, -30px) scale(0)',
            opacity: '0',
          },
        },
        'float-particle-2': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)', opacity: '0' },
          '20%': { opacity: '0.4' },
          '80%': { opacity: '0.4' },
          '100%': {
            transform: 'translate(-25px, 25px) scale(0)',
            opacity: '0',
          },
        },
        'float-particle-3': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)', opacity: '0' },
          '20%': { opacity: '0.3' },
          '80%': { opacity: '0.3' },
          '100%': {
            transform: 'translate(20px, -20px) scale(0)',
            opacity: '0',
          },
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'pulse-glow': {
          '0%, 100%': {
            boxShadow:
              '0 10px 40px rgba(139, 92, 246, 0.3), 0 0 80px rgba(139, 92, 246, 0.1)',
            transform: 'scale(1)',
          },
          '50%': {
            boxShadow:
              '0 10px 50px rgba(139, 92, 246, 0.5), 0 0 100px rgba(139, 92, 246, 0.2)',
            transform: 'scale(1.02)',
          },
        },
      },
    },
  },
  plugins: [],
};
