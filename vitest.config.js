import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // scripts/check.sh sets this, so tests never see real values.
  envDir: process.env.IGNORE_ENV_FILES ? false : undefined,
  test: {
    include: ["tests/unit/**/*.test.{js,jsx}"],
    environment: "node",
    setupFiles: ["./tests/unit/setup.js"],
    // `npm run test:coverage` runs unit + component tests with coverage.
    coverage: {
      provider: "v8",
      include: ["src/**/*.{js,jsx}", "api/**/*.js"],
      exclude: [
        // Legal reference data: object literals, not logic.
        "src/lib/criminalCodeData.js",
        "src/lib/civilLawData.js",
        "src/lib/charterData.js",
        "src/lib/landmarkCases.js",
        "src/lib/caselaw/**",
        "src/main.jsx",
      ],
      reporter: ["text-summary", "html"],
      // One to two points under the numbers measured on 2026-12-25 (85.8, 76.9,
      // 84.8, 88.0), so small changes pass and a real drop fails CI. Raise
      // them as coverage grows.
      thresholds: { statements: 84, branches: 75, functions: 83, lines: 86 },
    },
  },
});
