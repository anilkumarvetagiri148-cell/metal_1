/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070E1A',
          900: '#0B172A',
          850: '#0F2038',
          800: '#13294B',
          700: '#1D3B66',
          600: '#2A4F82',
        },
        steel: {
          50: '#F4F6F9',
          100: '#E8ECF2',
          200: '#D1D9E4',
          300: '#B0BCCB',
          400: '#8494A7',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
        },
        alloy: {
          orange: '#F97316',
          amber: '#EA580C',
          glow: '#FB923C',
          soft: '#FFF7ED',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        industrial: '0 10px 30px -10px rgba(7, 14, 26, 0.25)',
        card: '0 4px 20px -2px rgba(11, 23, 42, 0.08)',
        'card-hover': '0 14px 34px -6px rgba(11, 23, 42, 0.16)',
      },
      backgroundImage: {
        'grid-subtle':
          'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
