// "indigo" is remapped to the app's mint signal colour so every existing
// accent class (text-indigo-300, bg-indigo-400/10, ...) follows the theme.
module.exports = {
  content: ["./public-src/app.jsx"],
  theme: {
    extend: {
      colors: {
        indigo: {
          50:'#E9FFF8',100:'#C9FBEC',200:'#97F4DA',300:'#5EEAC6',400:'#2DE2B5',
          500:'#14C79C',600:'#0BA080',700:'#0B7F67',800:'#0D6453',900:'#0E5245',950:'#032F28',
        },
        amber: {
          50:'#FFF8EC',100:'#FFEDCC',200:'#FFDA99',300:'#FFCB7A',400:'#FFB547',
          500:'#F59E1B',600:'#D97F0A',700:'#B4620B',800:'#924D10',900:'#784011',950:'#452003',
        },
        emerald: {
          50:'#E9FFF8',100:'#C9FBEC',200:'#97F4DA',300:'#7FF2D2',400:'#2DE2B5',
          500:'#14C79C',600:'#0BA080',700:'#0B7F67',800:'#0D6453',900:'#0E5245',950:'#032F28',
        },
        rose: {
          50:'#FFF1F1',100:'#FFE0E0',200:'#FFC5C5',300:'#FF9D9D',400:'#FF6B6B',
          500:'#F04646',600:'#D92D2D',700:'#B52222',800:'#951F1F',900:'#7C2020',950:'#430C0C',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"','Figtree','ui-sans-serif','system-ui','sans-serif'],
      },
    },
  },
  plugins: [],
};
