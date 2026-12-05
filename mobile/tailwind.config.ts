import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{css,xml,html,vue,svelte,ts,tsx}'],
  darkMode: ['class', '.ns-dark'],
  theme: {
    extend: {},
  },
  plugins: [],
  corePlugins: {
    preflight: false, // обязательно для NativeScript!
  },
} satisfies Config;
