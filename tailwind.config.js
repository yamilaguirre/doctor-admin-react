/** @type {import('tailwindcss').Config} */
import defaultTheme from "tailwindcss/defaultTheme";

module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    screens: {
      xs: "475px",
      ...defaultTheme.screens,
    },
    extend: {
      height: {
        100: "30rem",
      },
      colors: {
        main: "#183253",
        subMain: "#FFD700",
        text: "#DAA520",
        border: "#E8EBEE",
        textGray: "#A0A0A0",
        dry: "#F8F9FA",
        greyed: "#F3F5F7",
        colorPlaceholder: "#d1d5db",
      },
    },
  },
  plugins: [require("tailwind-scrollbar")],
};
