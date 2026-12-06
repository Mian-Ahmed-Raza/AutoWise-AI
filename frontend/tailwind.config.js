/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172B27",
        mist: "#F4F6F8",
        pine: {
          50: "#E8F4EF",
          100: "#CDE6DC",
          500: "#1F8A6B",
          600: "#176B55",
          700: "#115444",
        },
        amber: {
          500: "#E9A23B",
        },
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(23,43,39,0.04), 0 8px 24px rgba(23,43,39,0.04)",
      },
    },
  },
  plugins: [],
}
