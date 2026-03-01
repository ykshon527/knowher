import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Playfair Display', 'serif'],
        sans: ['Jost', 'sans-serif'],
      },
      colors: {
        ink: '#1a1008',
        gold: '#c9a96e',
        'gold-light': '#e8d4a8',
        'gold-dim': '#9a7a4a',
        cream: '#faf6ef',
        warm: '#f3ece0',
        card: '#fdf9f4',
        border: '#e8ddd0',
        muted: '#8a7a68',
        accent: '#d4856a',
        sage: '#8aad94',
        blush: '#e8bfb0',
      },
      backgroundImage: {
        'gradient-dark': 'linear-gradient(135deg, #1e1510 0%, #2d1a0e 50%, #1a1008 100%)',
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease both',
        'bob': 'bob 1.2s infinite',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        bob: {
          '0%, 60%, 100%': { transform: 'translateY(0)' },
          '30%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
}
export default config
