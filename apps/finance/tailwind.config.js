import { accentColors } from "../../packages/shared/tailwind.status.js";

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
        display: ["Fraunces", "Georgia", "serif"],
        body: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
        editorial: ["TheFabricant", "sans-serif"],
      },
      colors: {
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
        },
        skin: {
          card: "var(--skin-card)",
          bdr: "var(--skin-bdr)",
          text: "var(--skin-text)",
          text2: "var(--skin-text2)",
          text3: "var(--skin-text3)",
          accent: accentColors.accent,
          "accent-text": accentColors["accent-text"],
        },
      },
    },
  },
  plugins: [],
};
