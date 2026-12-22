import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The shared config only collects lib/**; this one runs the team screen's test:
// npx vitest run --config components/screens/team/vitest.config.mts
const root = fileURLToPath(new URL("../../..", import.meta.url));

export default defineConfig({
  root,
  test: { environment: "node", include: ["components/screens/team/*.test.ts"] },
  resolve: { alias: { "@": root } },
});
