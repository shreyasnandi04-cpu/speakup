/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Fine tint steps used across the UI (bg-primary/12, bg-mastery/8 …).
      // Tailwind only emits opacity modifiers on its scale, so without these
      // every such tile, badge and border silently rendered with no colour.
      opacity: {
        6: '0.06',
        8: '0.08',
        12: '0.12',
        14: '0.14',
        16: '0.16',
        18: '0.18',
        22: '0.22',
      },
      colors: {
        // Semantic tokens only — components never reference raw hex.
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        elevated: 'rgb(var(--elevated) / <alpha-value>)',
        overlay: 'rgb(var(--overlay) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        'line-strong': 'rgb(var(--line-strong) / <alpha-value>)',

        fg: 'rgb(var(--fg) / <alpha-value>)',
        'fg-muted': 'rgb(var(--fg-muted) / <alpha-value>)',
        'fg-subtle': 'rgb(var(--fg-subtle) / <alpha-value>)',

        primary: 'rgb(var(--primary) / <alpha-value>)',
        'primary-hover': 'rgb(var(--primary-hover) / <alpha-value>)',
        'on-primary': 'rgb(var(--on-primary) / <alpha-value>)',

        mastery: 'rgb(var(--mastery) / <alpha-value>)',
        warn: 'rgb(var(--warn) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        info: 'rgb(var(--info) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        // 12 13 16 18 24 32 44 — consistent scale, no ad-hoc sizes.
        micro: ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.02em' }],
        label: ['0.8125rem', { lineHeight: '1.15rem' }],
        body: ['1rem', { lineHeight: '1.6' }],
        lead: ['1.125rem', { lineHeight: '1.6' }],
        title: ['1.5rem', { lineHeight: '1.3', letterSpacing: '0' }],
        headline: ['2rem', { lineHeight: '1.2', letterSpacing: '0' }],
        display: ['2.75rem', { lineHeight: '1.08', letterSpacing: '0' }],
      },
      borderRadius: {
        card: '1rem',
        panel: '1.5rem',
        pill: '999px',
      },
      boxShadow: {
        // Consistent elevation scale — no arbitrary shadows in components.
        e1: '0 1px 2px 0 rgb(0 0 0 / 0.4)',
        e2: '0 4px 16px -4px rgb(0 0 0 / 0.5)',
        e3: '0 16px 48px -12px rgb(0 0 0 / 0.6)',
        glow: '0 0 0 1px rgb(var(--primary) / 0.35), 0 8px 32px -8px rgb(var(--primary) / 0.45)',
      },
      transitionTimingFunction: {
        enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
        exit: 'cubic-bezier(0.4, 0, 1, 1)',
      },
    },
  },
  plugins: [],
};
