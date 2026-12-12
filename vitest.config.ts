import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/security/**/*.test.ts"],
    environment: "node",
    reporters: ["default", "json", "html"],
    outputFile: { json: "reports/unit/results.json", html: "reports/unit/index.html" },
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary", "html"],
      reportsDirectory: "reports/coverage",
      include: [
        "lib/game/pathfinding.ts",
        "lib/game/stats.ts",
        "lib/game/scoring.ts",
        "lib/game/balance.ts",
        "lib/game/tutorial.ts",
        "lib/game/input.ts",
        "lib/game/input-terpadu.ts",
        "lib/game/recipes.ts",
        "lib/game/racik.ts",
        "lib/game/resep-progress.ts",
        "lib/auth/**/*.ts",
      ],
    },
  },
});
