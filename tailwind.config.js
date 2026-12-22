/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // EcoLanka brand palette, taken from the logo: deep forest green, leaf green,
        // sea green, warm sand / cream and a coral sun.
        // (The old names are kept so every existing class keeps working.)
        eco: {
          ocean: '#2F6B3A',          // primary: buttons, links, focus rings
          'ocean-light': '#7A9C3E',  // leaf green accent
          forest: '#1C3D1F',         // deepest green: headings, dark areas
          'forest-light': '#5C9D7A', // sea green
          sunset: '#EF8A62',         // coral sun: highlights and call-outs
          sand: '#FADDB9',           // warm sand
          cream: '#FDF8F0',          // page background
          leaf: '#7A9C3E',
          sea: '#5C9D7A',
        },
        // Warm, cream-tinted neutrals so the page backgrounds match the logo's sand colour
        gray: {
          50: '#FBF7EF', 100: '#F4EEE2', 200: '#E7DFCF', 300: '#D3C9B5', 400: '#A8A08F',
          500: '#7D776A', 600: '#5E594F', 700: '#47433B', 800: '#2E2B26', 900: '#1B1915', 950: '#100F0C',
        },
        // The site uses cyan/teal for most buttons and banners: map them onto the logo greens
        cyan: {
          50: '#F3F8EC', 100: '#E4EFD5', 200: '#CBE0AE', 300: '#A9C97D', 400: '#86AE52',
          500: '#689336', 600: '#4F7829', 700: '#3F6128', 800: '#2F4F23', 900: '#1F3A19', 950: '#14260F',
        },
        teal: {
          50: '#EFF7F1', 100: '#D8EBDD', 200: '#B3D7BE', 300: '#85BD97', 400: '#5C9D7A',
          500: '#488462', 600: '#386B4F', 700: '#2E5641', 800: '#264636', 900: '#1E3A2D',
        },
      },
      fontFamily: {
        display: ['Bricolage Grotesque', 'Nunito', 'system-ui', 'sans-serif'],
        sans: ['Nunito', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};