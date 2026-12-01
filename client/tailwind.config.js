/** @type {import('tailwindcss').Config} */
// Design tokens. Every text colour below is checked against its intended
// background for WCAG 2.1 AA (4.5:1 body text, 3:1 large text / UI parts).
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0f172a', //       body text      — 17.9:1 on white
        muted: '#475569', //     secondary text —  7.6:1 on white
        brand: {
          DEFAULT: '#1d4ed8', // links/buttons  —  6.7:1 on white, 6.4:1 on sponsor-bg
          hover: '#1e40af', //                  —  8.7:1 on white
        },
        focus: '#1d4ed8', //     focus ring     —  6.7:1 vs white (needs 3:1)
        favorite: '#b91c1c', //  saved heart    —  6.5:1 on white
        sponsor: {
          bg: '#fffbeb',
          border: '#d97706',
          label: '#78350f', //   "Sponsored" tag — 9.6:1 on sponsor-bg
        },
      },
      minHeight: { target: '2.75rem' }, // 44px hit target
      minWidth: { target: '2.75rem' },
    },
  },
  plugins: [],
};
