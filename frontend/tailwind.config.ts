import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        board: "0 24px 80px rgba(15, 23, 42, 0.20)",
        token: "0 8px 18px rgba(15, 23, 42, 0.25)",
      },
      animation: {
        dice: "dice 520ms cubic-bezier(.2,.7,.2,1)",
        pop: "pop 280ms ease-out",
      },
      keyframes: {
        dice: {
          "0%": { transform: "rotate(-18deg) scale(.86)" },
          "50%": { transform: "rotate(12deg) scale(1.08)" },
          "100%": { transform: "rotate(0deg) scale(1)" },
        },
        pop: {
          "0%": { transform: "scale(.75)", opacity: "0.3" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
