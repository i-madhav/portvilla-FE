import type { Config } from 'tailwindcss';

/**
 * Tailwind reads the design tokens; it does not define them.
 *
 * `src/styles/tokens.css` is the single source of truth (decision 2026-09-05).
 * Every colour below is the `rgb(var(--pv-c-…-rgb) / <alpha-value>)` form so
 * that opacity modifiers (`bg-paper-raised/80`) keep working, and every other
 * scale points at the matching custom property. Utilities are used for layout
 * only; components carry `pv-` classes styled in their feature stylesheet.
 */
const rgb = (name: string) => `rgb(var(--pv-c-${name}-rgb) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: rgb('paper'), raised: rgb('white') },
        ink: {
          DEFAULT: rgb('ink'),
          90: 'var(--pv-ink-90)',
          70: 'var(--pv-ink-70)',
          60: 'var(--pv-ink-60)',
          45: 'var(--pv-ink-45)',
          12: 'var(--pv-ink-12)',
          8: 'var(--pv-ink-08)',
        },
        violet: { DEFAULT: rgb('violet'), deep: rgb('violet-deep'), soft: rgb('violet-soft') },
        citron: { DEFAULT: rgb('citron') },
        teal: { DEFAULT: rgb('teal') },
        moss: { DEFAULT: rgb('moss') },
      },
      fontFamily: {
        sans: ['var(--pv-font-sans)'],
        mono: ['var(--pv-font-mono)'],
      },
      fontSize: {
        label: ['var(--pv-text-2xs)', { lineHeight: 'var(--pv-lh-tight)', letterSpacing: 'var(--pv-track-caps)' }],
        micro: ['var(--pv-text-xs)', { lineHeight: 'var(--pv-lh-normal)' }],
        body: ['var(--pv-text-md)', { lineHeight: 'var(--pv-lh-relaxed)' }],
        lead: ['var(--pv-text-lg)', { lineHeight: 'var(--pv-lh-normal)' }],
        h3: ['var(--pv-text-xl)', { lineHeight: 'var(--pv-lh-tight)', letterSpacing: 'var(--pv-track-tight)' }],
        hero: ['var(--pv-text-hero)', { lineHeight: 'var(--pv-lh-display)', letterSpacing: 'var(--pv-track-display)' }],
      },
      borderRadius: {
        xs: 'var(--pv-r-xs)',
        sm: 'var(--pv-r-sm)',
        tile: 'var(--pv-r-tile)',
        field: 'var(--pv-r-field)',
        card: 'var(--pv-r-card)',
        stage: 'var(--pv-r-stage)',
        pill: 'var(--pv-r-pill)',
      },
      boxShadow: {
        card: 'var(--pv-shadow-card)',
        lift: 'var(--pv-shadow-lift)',
        stage: 'var(--pv-shadow-stage)',
      },
      maxWidth: {
        content: 'var(--pv-view)',
        auth: 'var(--pv-auth)',
      },
    },
  },
  plugins: [],
} satisfies Config;
