import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-syne)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        surface: {
          base: "#0d1117",
          panel: "#161b22",
          card: "#21262d",
          border: "#30363d",
          hover: "#2d333b",
        },
        accent: {
          green: "#10b981",
          amber: "#f59e0b",
          red: "#ef4444",
        },
        text: {
          primary: "#e6edf3",
          secondary: "#7d8590",
          muted: "#484f58",
        },
      },
    },
  },
  plugins: [],
};

export default config;
