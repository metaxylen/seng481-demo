// The app's vitest config only collects lib/**; this one runs the test for this screen:
// npx vitest run -c components/screens/results/vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "node", root: __dirname, include: ["*.test.ts"] },
});
