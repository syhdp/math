import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'mq-bg': 'var(--mq-bg)',
        'mq-surface': 'var(--mq-surface)',
        'mq-surface-2': 'var(--mq-surface-2)',
        'mq-primary': 'var(--mq-primary)',
        'mq-primary-fg': 'var(--mq-primary-fg)',
        'mq-accent': 'var(--mq-accent)',
        'mq-gold': 'var(--mq-gold)',
        'mq-text': 'var(--mq-text)',
        'mq-muted': 'var(--mq-muted)',
        'mq-border': 'var(--mq-border)',
      },
      borderRadius: {
        'mq-card': 'var(--mq-radius)',
      },
    },
  },
};

export default config;
