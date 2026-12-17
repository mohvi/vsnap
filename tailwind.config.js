/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Cores do logótipo — usadas nas páginas públicas (fundo branco).
        // Branco sobre primary-600 = 7,3:1; primary-600 sobre branco também.
        primary: {
          50: '#F3EEFB',
          100: '#E6DCF5',
          200: '#CDB9EB',
          500: '#7E57C2',
          600: '#673AB7',
          700: '#5E35B1',
          800: '#4527A0',
        },
        azul: {
          600: '#3F51B5',
          700: '#303F9F',
        },
        // Painel de administração (fundo escuro): roxo → azul do logótipo.
        // 300–500 são tons claros para texto sobre #0D0D0D (≥ 5:1);
        // 600 é o roxo do logótipo, com texto branco por cima (7,3:1).
        brand: {
          300: '#D1C4E9',
          400: '#B39DDB',
          500: '#9575CD',
          600: '#673AB7',
          700: '#5E35B1',
        },
        accent: {
          300: '#C5CAE9',
          400: '#9FA8DA',
          500: '#7986CB',
          600: '#3F51B5',
        },
        ink: {
          950: '#0D0D0D',
          900: '#161616',
          850: '#1A1A1A',
          800: '#222222',
          700: '#2A2A2A',
        },
        // Páginas públicas: papel quente e secções escuras com um toque de roxo.
        paper: { DEFAULT: '#F7F6F2', line: '#ECEAE3' },
        night: { DEFAULT: '#16141D', soft: '#211E2B', line: '#2E2A3A', mute: '#A9A4B8' },
      },
      fontFamily: {
        // Fonte do sistema (Roboto no Android): nada para descarregar.
        sans: ['system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        // Títulos e botões das páginas públicas (só latin, 3 pesos).
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'marquee-reverse': { from: { transform: 'translateX(-50%)' }, to: { transform: 'translateX(0)' } },
        'pulse-dot': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.35', transform: 'scale(0.75)' },
        },
        fill: { from: { width: '0%' }, to: { width: '100%' } },
        rise: { from: { opacity: '0', transform: 'translateY(18px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        marquee: 'marquee 46s linear infinite',
        'marquee-reverse': 'marquee-reverse 52s linear infinite',
        'pulse-dot': 'pulse-dot 1.8s ease-in-out infinite',
        'spin-slow': 'spin 14s linear infinite',
        rise: 'rise .7s cubic-bezier(.2,.7,.2,1) both',
        'fill-step': 'fill 5s linear both',
      },
    },
  },
  plugins: [],
};
