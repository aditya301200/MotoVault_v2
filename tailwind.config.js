// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{ts,tsx}', './index.ts', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        vaultBg: '#020617',
        vaultSurface: '#0f172a',
        vaultCard: '#0c1528',
        vaultBorder: '#1e293b',
        vaultAmber: '#f59e0b',
        vaultEmerald: '#10b981',
        vaultSky: '#38bdf8',
        vaultPurple: '#c084fc',
      },
      borderRadius: {
        vault: '20px',
      },
    },
  },
  plugins: [],
};