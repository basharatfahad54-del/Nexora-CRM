import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#07090D',
        panel: '#101722',
        panel2: '#151F2C',
        cyan: {
          DEFAULT: '#00E5FF',
          200: '#8AF5FF',
          300: '#00E5FF',
          400: '#00D0E8',
          500: '#00B8D2',
          dim: '#00AEBF',
        },
        blue: {
          300: '#82A9FF',
          400: '#3478F6',
          500: '#2866DC',
        },
        electric: '#3478F6',
        violet: {
          DEFAULT: '#9B6BFF',
          300: '#B99AFF',
          400: '#9B6BFF',
          500: '#8050E8',
        },
        ink: '#E8F0FA',
        muted: '#9AAABD',
        line: 'rgba(174,195,220,0.12)',
        danger: '#fb7185',
        success: '#34d399',
        warning: '#fbbf24',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(0,229,255,0.24), 0 8px 28px rgba(0,229,255,0.11)',
        card: '0 16px 42px rgba(0,0,0,0.22)',
      },
      borderRadius: {
        xl: '12px',
      },
    },
  },
  plugins: [],
};

export default config;
