/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark1: "#232323",
        dark2: "#303030",
        goldDark: "#7e6044",
        goldLight: "#c7ad7c",
      },
    },
  },
  plugins: [],
};
