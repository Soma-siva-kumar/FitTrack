/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: '#080b10', // Deep obsidian canvas
          900: '#11161d', // Glass card base
          850: '#171e27', // Elevated surface
          800: '#222c38', // Crisp borders & highlights
          750: '#2a3644',
          700: '#334152',
          600: '#475569',
          400: '#94a3b8',
          200: '#e2e8f0',
          100: '#f1f5f9',
        },
        fitness: {
          green: '#10b981', // Emerald primary
          neon: '#22c55e',  // Electric green accent
          cyan: '#06b6d4',  // Water / hydration
          amber: '#f59e0b', // Calories / energy
          rose: '#f43f5e',  // Core / intensity
          purple: '#8b5cf6', // Sleep / recovery
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'glow-green': '0 0 28px -6px rgba(16, 185, 129, 0.45)',
        'glow-cyan': '0 0 28px -6px rgba(6, 182, 212, 0.45)',
        'glow-amber': '0 0 24px -6px rgba(245, 158, 11, 0.4)',
        'glow-rose': '0 0 24px -6px rgba(244, 63, 94, 0.4)',
        'glow-purple': '0 0 24px -6px rgba(139, 92, 246, 0.4)',
        'btn-emerald': '0 8px 24px -8px rgba(16, 185, 129, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
        'card': '0 10px 32px -12px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.95) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(18px, -22px, 0) scale(1.06)' },
        },
        floatReverse: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(-20px, 18px, 0) scale(1.05)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(200%)' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 18px -4px rgba(16, 185, 129, 0.35)' },
          '50%': { boxShadow: '0 0 32px -2px rgba(16, 185, 129, 0.65)' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.42s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fadeIn 0.3s ease-out both',
        'pop-in': 'popIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) both',
        'float-slow': 'floatSlow 14s ease-in-out infinite',
        'float-reverse': 'floatReverse 18s ease-in-out infinite',
        'shimmer': 'shimmer 2.4s ease-in-out infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
        'gradient-shift': 'gradientShift 6s ease infinite',
      },
    },
  },
  plugins: [],
};
