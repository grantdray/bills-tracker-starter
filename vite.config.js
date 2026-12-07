import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Vite serves the app. The `test` block is for `npm test` (Vitest).
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.js"],
  },
});
