import { statusColors } from "../../packages/shared/tailwind.status.js";

export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
    "../../packages/shared/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        headline: ["Plus Jakarta Sans Variable", "ui-sans-serif", "system-ui", "sans-serif"],
        script: ["Hallrack", "cursive"],
        editorial: ["Plus Jakarta Sans Variable", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans Variable", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["Plus Jakarta Sans Variable", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ...statusColors,
        brand: {
          gold: "#cab170",
          "gold-dim": "#a8925a",
        },
        aurum: {
          bg: "rgb(var(--bg) / <alpha-value>)",
          surface: "rgb(var(--surface) / <alpha-value>)",
          "surface-raised": "rgb(var(--surface-raised) / <alpha-value>)",
          border: "rgb(var(--border) / <alpha-value>)",
          "border-strong": "rgb(var(--border-strong) / <alpha-value>)",
          text: "rgb(var(--text) / <alpha-value>)",
          "text-muted": "rgb(var(--text-muted) / <alpha-value>)",
          accent: "rgb(var(--accent) / <alpha-value>)",
          "accent-hover": "rgb(var(--accent-hover) / <alpha-value>)",
          "accent-soft": "var(--accent-soft)",
          "on-accent": "rgb(var(--on-accent) / <alpha-value>)",
          success: "rgb(var(--success) / <alpha-value>)",
          "success-soft": "var(--success-soft)",
          danger: "rgb(var(--danger) / <alpha-value>)",
          "danger-soft": "var(--danger-soft)",
          warning: "rgb(var(--warning) / <alpha-value>)",
          "warning-soft": "var(--warning-soft)",
          lime: "rgb(var(--lime) / <alpha-value>)",
          sky: "rgb(var(--sky) / <alpha-value>)",
          peach: "rgb(var(--peach) / <alpha-value>)",
          lilac: "rgb(var(--lilac) / <alpha-value>)",
          "on-tile": "rgb(var(--on-tile) / <alpha-value>)",
          dock: "rgb(var(--dock-bg) / <alpha-value>)",
        },
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.25s ease-out",
      },
    },
  },
  plugins: [],
};
