// tailwind.config.js
import typography from '@tailwindcss/typography';
import forms from '@tailwindcss/forms';
import aspectRatio from '@tailwindcss/aspect-ratio';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2ECC71',
        secondary: '#AFF3CC',
        dark: '#34495E',
        primaryDark: '#218F50',
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
        mono: ['Poppins', 'monospace'],
      }
    },
  },
  plugins: [
    typography,
    forms,
    aspectRatio,
  ],
}