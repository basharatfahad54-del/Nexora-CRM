import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#101828',
        muted: '#667085',
        line: '#E4E7EC',
        brand: {
          DEFAULT: '#4F46E5',
          dark: '#3730A3',
          soft: '#EEF2FF',
        },
        surface: '#F8FAFC',
        success: '#12B76A',
        warning: '#F79009',
        danger: '#F04438',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 40, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
