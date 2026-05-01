/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#EBF5FB',
          100: '#D5E8F0',
          500: '#2E75B6',
          600: '#1F5E9E',
          700: '#1F4E79',
        },
      },
    },
  },
  plugins: [],
};
