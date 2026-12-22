import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // App-aligned dark palette shared with the Flutter client.
        canvas: '#10171b',
        elevated: '#2c363b',
      },
    },
  },
  plugins: [],
};
export default config;
