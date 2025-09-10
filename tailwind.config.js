module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        labb: 'rgb(62, 186, 249)',
      },
      fontFamily: {
        inter: ["Inter", "sans-serif"],
      },
      animation: {
        'zoom-in-out': 'zoomInOut 0.4s ease-in-out',
        'slide-down-fade-out': 'slide-down-fade-out 4s ease-in-out forwards',
        'bounce-1': 'bounce 1.4s infinite ease-in-out both',
        'bounce-2': 'bounce 1.4s -0.16s infinite ease-in-out both',
        'bounce-3': 'bounce 1.4s -0.32s infinite ease-in-out both',
        'vibrate': 'vibrate 0.3s linear infinite',
      },
      keyframes: {
        zoomInOut: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(0.98)', opacity: '0.7' },
        },
        bounce: {
          '0%, 80%, 100%': { transform: 'scale(0)' },
          '40%': { transform: 'scale(1.0)' },
        },
        'slide-down-fade-out': {
          '0%': { opacity: '0', transform: 'translate(-50%, -20px)' },
          '10%, 80%': { opacity: '1', transform: 'translate(-50%, 0)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -20px)' },
        },
        vibrate: {
          '0%, 100%': { transform: 'translate(0)' },
          '20%': { transform: 'translate(-1px, 1px)' },
          '40%': { transform: 'translate(-1px, -1px)' },
          '60%': { transform: 'translate(1px, 1px)' },
          '80%': { transform: 'translate(1px, -1px)' },
        },
      },
    },
  },
  plugins: [
    require('tailwind-scrollbar'),
  ],
}
