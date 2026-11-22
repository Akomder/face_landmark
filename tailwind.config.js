/** Every colour/radius/shadow/font resolves to a CSS variable defined in src/index.css. */
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: c('bg'),
        surface: c('surface'),
        'surface-2': c('surface-2'),
        line: c('line'),
        'line-strong': c('line-strong'),
        fg: c('fg'),
        muted: c('muted'),
        accent: c('accent'),
        'on-accent': c('on-accent'),
        ok: c('ok'),
        warn: c('warn'),
        alert: c('alert'),
        'alert-bg': c('alert-bg'),
        'alert-fg': c('alert-fg'),
      },
      fontFamily: {
        mono: 'var(--font-mono)',
        display: 'var(--font-display)',
      },
      borderRadius: { DEFAULT: 'var(--radius)' },
      boxShadow: { glow: 'var(--glow)', 'glow-alert': 'var(--glow-alert)' },
    },
  },
  plugins: [],
}
