/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        troki: {
          blue: '#1565C0',
          'blue-dark': '#0B3C7B',
          'blue-light': '#E3F2FD',
          'blue-pill': '#4B88E8',
          yellow: '#FFB800',
          'yellow-light': '#FDE047',
          'yellow-dark': '#E09F00',
          amber: '#F59E0B',
          navy: '#0C2340',
          card: '#F1F4F9',
          accent: '#7EB0FA',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Baloo 2"', 'cursive', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'boat-rock': {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '25%': { transform: 'translateY(-6px) rotate(-3.5deg)' },
          '75%': { transform: 'translateY(4px) rotate(3deg)' },
        },
        'wave-drift': {
          '0%': { transform: 'translateX(0) scaleY(1)' },
          '50%': { transform: 'translateX(-25px) scaleY(1.08)' },
          '100%': { transform: 'translateX(0) scaleY(1)' },
        },
        'wave-drift-reverse': {
          '0%': { transform: 'translateX(0) scaleY(1)' },
          '50%': { transform: 'translateX(25px) scaleY(0.95)' },
          '100%': { transform: 'translateX(0) scaleY(1)' },
        },
        'float-bubble': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-8px) scale(1.06)' },
        },
      },
      animation: {
        'boat-rock': 'boat-rock 3.6s ease-in-out infinite',
        'wave-drift': 'wave-drift 4.8s ease-in-out infinite',
        'wave-drift-reverse': 'wave-drift-reverse 5.5s ease-in-out infinite',
        'float-bubble': 'float-bubble 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
