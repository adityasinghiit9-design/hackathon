import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "var(--surface-cream)",
        "cream-deep": "var(--surface-cream-deep)",
        surface: "var(--surface-card)",
        ink: "var(--ink-primary)",
        "ink-muted": "var(--ink-muted)",
        gold: "var(--accent-gold)",
        "gold-soft": "var(--accent-gold-soft)",
        border: "var(--border-subtle)",
        "border-strong": "var(--border-strong)",
        flagged: "var(--verdict-flagged)",
        "flagged-bg": "var(--verdict-flagged-bg)",
        "flagged-border": "var(--verdict-flagged-border)",
        nomatch: "var(--verdict-nomatch)",
        "nomatch-bg": "var(--verdict-nomatch-bg)",
        "nomatch-border": "var(--verdict-nomatch-border)",
        verify: "var(--verdict-verify)",
        "verify-bg": "var(--verdict-verify-bg)",
        "verify-border": "var(--verdict-verify-border)",
      },
      fontFamily: {
        serif: ["var(--font-fraunces)", "Georgia", "Cambria", "serif"],
        sans: ["var(--font-source-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(31, 58, 31, 0.06), 0 8px 24px -12px rgba(31, 58, 31, 0.12)",
        hero: "0 2px 4px rgba(31, 58, 31, 0.08), 0 18px 40px -18px rgba(31, 58, 31, 0.18)",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
