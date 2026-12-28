/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./public/index.html", "./src/**/*.js"],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans Hebrew"', "system-ui", "sans-serif"] },
      keyframes: { rise: { from: { transform: "translateY(100%)" }, to: { transform: "none" } } },
      animation: { rise: "rise 220ms cubic-bezier(.2,.8,.2,1)" },
    },
  },
};
