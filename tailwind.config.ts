import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f1f7f6",
          100: "#dcece9",
          200: "#b9d9d3",
          300: "#8ec0b7",
          400: "#5fa194",
          500: "#3f847a",
          600: "#2f6a62",
          700: "#28554f",
          800: "#234541",
          900: "#1f3b38",
        },
      },
    },
  },
  plugins: [],
};
export default config;
