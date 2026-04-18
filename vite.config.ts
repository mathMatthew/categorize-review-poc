import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const isDevelopment = process.env.NODE_ENV === "development";

if (!process.env.INPUT) {
  throw new Error("INPUT env var is required (e.g. mcp-app.html)");
}

export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    sourcemap: isDevelopment ? "inline" : undefined,
    cssMinify: !isDevelopment,
    minify: !isDevelopment,
    rollupOptions: { input: process.env.INPUT },
    outDir: "dist",
    emptyOutDir: false,
  },
});
