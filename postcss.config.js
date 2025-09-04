// PostCSS configuration enhanced for consistent cross‑browser styling.
// - autoprefixer respects the browserslist in package.json and enables CSS Grid prefixing
// - postcss-flexbugs-fixes patches known flexbox implementation issues
export default {
  plugins: {
    tailwindcss: {},
    'postcss-flexbugs-fixes': {},
    autoprefixer: { grid: 'autoplace' },
  },
}
