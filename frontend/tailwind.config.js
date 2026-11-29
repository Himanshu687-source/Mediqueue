/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#0F172A', // Slate 900
          teal: '#0D9488', // Teal 600
          lightTeal: '#14B8A6',
          tealBg: '#F0FDFA',
          accent: '#06B6D4',
        },
      },
    },
  },
  plugins: [],
}
