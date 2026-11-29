import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#10233f",
        brand: { DEFAULT: "#155eef", dark: "#1049bd", soft: "#edf4ff" },
        canvas: "#f6f8fc"
      },
      boxShadow: { soft: "0 12px 40px rgba(16,35,63,.07)" }
    }
  },
  plugins: []
};
export default config;