const tone = (role) => 'rgb(var(--nl-' + role + ') / <alpha-value>)';
const steps = (role, levels) => Object.fromEntries(levels.map((level) => [level, tone(role)]));

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,html}', '!./src/**/*.test.js'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Crimson Pro', 'Georgia', 'serif'],
      },
      colors: {
        nl: Object.fromEntries(
          ['bg', 'surface', 'raised', 'border', 'muted', 'accent'].map((role) => [role, tone(role)])
        ),
        slate: { ...steps('ink', [100, 200, 300]), ...steps('muted', [400, 500]) },
        indigo: { ...steps('accent', [200, 300, 400, 500]), 600: tone('action') },
        amber: steps('warning', [100, 200, 300, 400, 500]),
        emerald: steps('success', [100, 300, 400, 500]),
        red: steps('danger', [100, 200, 300, 400, 500]),
      },
      textColor: { white: tone('ink') },
    },
  },
  plugins: [],
};
