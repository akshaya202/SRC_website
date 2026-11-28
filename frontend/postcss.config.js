import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const tailwindConfig = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "tailwind.config.js"
);

export default {
  plugins: {
    tailwindcss: { config: tailwindConfig },
    autoprefixer: {},
  },
};
