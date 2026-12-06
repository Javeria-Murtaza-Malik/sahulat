export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#14201D',
        pine: { DEFAULT: '#0B5D4B', dark: '#08463A', soft: '#E3F0EC' },
        saffron: { DEFAULT: '#F2A900', soft: '#FFF3CC' },
        mist: '#F3F6F5',
      },
    },
  },
  plugins: [],
};
