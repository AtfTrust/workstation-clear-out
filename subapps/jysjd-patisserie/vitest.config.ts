import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["subapps/jysjd-patisserie/tests/**/*.test.ts"],
    environment: "node",
    testTimeout: 30000,
  },
});
