/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "primary": "#735c00",
        "primary-container": "#d4af37",
        "primary-fixed": "#ffe088",
        "secondary": "#735c03",
        "secondary-container": "#fddd7d",
        "background": "#fcf9f8",
        "surface": "#fcf9f8",
        "on-surface": "#1b1c1c",
        "surface-container-low": "#f6f3f2",
        "outline-variant": "#d0c5af",
        "ivory": "#fffff0",
        "champagne": "#f7e7ce",
        "gold-glitter": "#d4af37",
      },
      fontFamily: {
        "headline": ["Noto Serif", "serif"],
        "body": ["Manrope", "sans-serif"],
        "label": ["Manrope", "sans-serif"],
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #735c00 0%, #d4af37 100%)',
        'glass-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0.1) 100%)',
      },
      boxShadow: {
        'premium': '0 20px 40px rgba(115, 92, 0, 0.08)',
        'glass': '0 8px 32px 0 rgba(115, 92, 0, 0.1)',
      }
    },
  },
  plugins: [],
}
