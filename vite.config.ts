import { defineConfig } from "vite";

// Do not inherit the existing Next.js app's parent PostCSS configuration.
export default defineConfig({
  base: "./",
  css: { postcss: { plugins: [] } },
});
