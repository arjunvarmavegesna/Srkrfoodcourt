import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.25rem',
      screens: { '2xl': '1120px' },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        success: 'hsl(var(--success))',
        danger: 'hsl(var(--danger))',
        veg: '#1a8d3f',
        nonveg: '#d12a2a',
        egg: '#d98a00',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'],
      },
      spacing: {
        13: '3.25rem', // 52px — premium control height (search / lg buttons)
      },
      height: {
        13: '3.25rem',
      },
      borderRadius: {
        lg: '0.875rem', // 14px
        xl: '1rem', // 16px
        '2xl': '1.25rem', // 20px
        '3xl': '1.75rem', // 28px
      },
      boxShadow: {
        xs: '0 1px 2px rgb(17 24 39 / 0.05)',
        soft: '0 1px 3px rgb(17 24 39 / 0.06), 0 1px 2px rgb(17 24 39 / 0.04)',
        card: '0 2px 6px -2px rgb(17 24 39 / 0.06), 0 12px 28px -16px rgb(17 24 39 / 0.18)',
        pop: '0 10px 34px -10px rgb(17 24 39 / 0.22)',
        btn: '0 1px 2px rgb(17 24 39 / 0.12), 0 6px 16px -6px hsl(25 100% 50% / 0.45)',
        focus: '0 0 0 4px hsl(25 100% 50% / 0.16)',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        steam: {
          '0%': { opacity: '0', transform: 'translateY(0) scaleX(1)' },
          '40%': { opacity: '0.6' },
          '100%': { opacity: '0', transform: 'translateY(-14px) scaleX(1.6)' },
        },
        'ring-pulse': {
          '0%': { boxShadow: '0 0 0 0 hsl(25 100% 50% / 0.45)' },
          '70%,100%': { boxShadow: '0 0 0 12px hsl(25 100% 50% / 0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22,1,0.36,1) both',
        'scale-in': 'scale-in 0.35s cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 1.6s infinite',
        float: 'float 4s ease-in-out infinite',
        steam: 'steam 2.2s ease-out infinite',
        'ring-pulse': 'ring-pulse 1.8s ease-out infinite',
      },
    },
  },
  plugins: [animate],
};

export default config;
