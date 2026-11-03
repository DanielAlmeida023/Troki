import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
    },
  },
  resolve: {
    alias: {
      "@/shared": path.resolve(import.meta.dirname, "./src/shared"),
      "@/modules": path.resolve(import.meta.dirname, "./src/modules"),
      "@/core": path.resolve(import.meta.dirname, "./src/core"),
    },
  },
});
