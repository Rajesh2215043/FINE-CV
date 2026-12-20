/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        canvas: 'var(--bg-canvas)',
        panel: 'var(--bg-panel)',
        hover: 'var(--bg-hover)',
        subtle: 'var(--bg-subtle)',
        // Borders
        line: {
          DEFAULT: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        // Text
        ink: 'var(--text-primary)',
        muted: 'var(--text-secondary)',
        tertiary: 'var(--text-tertiary)',
        // Accent / primary actions
        accent: {
          DEFAULT: 'var(--accent-solid)',
          ink: 'var(--accent-ink)',
        },
        'btn-primary': {
          DEFAULT: 'var(--btn-primary-bg)',
          text: 'var(--btn-primary-text)',
          hover: 'var(--btn-primary-hover)',
        },
        // Status
        danger: {
          DEFAULT: 'var(--danger)',
          bg: 'var(--danger-bg)',
          border: 'var(--danger-border)',
        },
        success: {
          DEFAULT: 'var(--success)',
          bg: 'var(--success-bg)',
          border: 'var(--success-border)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          bg: 'var(--warning-bg)',
          border: 'var(--warning-border)',
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        pill: '999px',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
