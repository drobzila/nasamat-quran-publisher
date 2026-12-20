import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17251f",
        forest: "#176b4b",
        mint: "#e8f3ed",
        sand: "#f7f8f5",
      },
      boxShadow: {
        soft: "0 18px 50px rgba(24, 48, 37, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
