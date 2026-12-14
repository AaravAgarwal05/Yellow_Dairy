/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#F5C542",
          foreground: "#202124",
        },
        charcoal: "#202124",
        "secondary-dark": "#34363A",
        cream: "#F8F8F5",
        muted: "#777777",
        success: "#21865B",
        danger: "#DC4545",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
