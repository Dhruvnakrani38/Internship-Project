/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Enables dark mode styling using class='dark'
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#f5f7fa',
          dark: '#0b0f19',
          cardLight: 'rgba(255, 255, 255, 0.7)',
          cardDark: 'rgba(17, 24, 39, 0.7)',
          primary: '#4f46e5', // Indigo
          secondary: '#10b981', // Emerald
          accent: '#8b5cf6', // Violet
          warning: '#f59e0b', // Amber
          danger: '#ef4444', // Red
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
