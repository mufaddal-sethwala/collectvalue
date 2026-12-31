import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fdf4f3',
          100: '#fce8e6',
          200: '#f9d5d1',
          300: '#f4b5ad',
          400: '#eb897c',
          500: '#dc5f4f',
          600: '#c94432',
          700: '#a93627',
          800: '#8c3024',
          900: '#752d24',
        },
        wine: {
          50: '#fdf2f4',
          100: '#fce7eb',
          200: '#f9d0d9',
          300: '#f4a9ba',
          400: '#ed7795',
          500: '#e04d73',
          600: '#cc2d5a',
          700: '#ab2049',
          800: '#8f1d40',
          900: '#7a1c3b',
        },
        whisky: {
          50: '#faf8f2',
          100: '#f3ede0',
          200: '#e6d9bf',
          300: '#d6c097',
          400: '#c5a06f',
          500: '#b98855',
          600: '#ab7249',
          700: '#8e593d',
          800: '#744937',
          900: '#5f3d30',
        },
      },
    },
  },
  plugins: [],
};

export default config;
