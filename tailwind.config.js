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
        // Painel de administração: mesma identidade da app (constants/theme.ts),
        // rosa #FF286A → laranja #FF8C5A.
        brand: {
          300: '#FF8FB0',
          400: '#FF5C8D',
          500: '#FF3D78',
          600: '#FF286A',
          700: '#D91B57',
        },
        accent: {
          300: '#FFC0A3',
          400: '#FFA47C',
          500: '#FF9468',
          600: '#FF8C5A',
        },
        ink: {
          950: '#0D0D0D',
          900: '#161616',
          850: '#1A1A1A',
          800: '#222222',
          700: '#2A2A2A',
        },
      },
      fontFamily: {
        // Fonte do sistema (Roboto no Android): nada para descarregar.
        sans: ['system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
