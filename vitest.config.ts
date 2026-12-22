import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";

const backendTest = {
  root: "./backend",
  environment: "node" as const,
  setupFiles: ["./test/setup/env.ts"],
};

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: [
        "shared/src/**/*.ts",
        "backend/src/**/*.ts",
        "frontend/src/**/*.{ts,tsx}",
      ],
      exclude: [
        "**/*.d.ts",
        "**/*.test.{ts,tsx}",
        "**/types/**",
        "frontend/src/main.tsx",
      ],
    },
    projects: [
      {
        test: {
          name: "shared",
          root: "./shared",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        test: {
          ...backendTest,
          name: "backend",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        test: {
          ...backendTest,
          name: "backend-integration",
          include: ["test/**/*.test.ts"],
          setupFiles: ["./test/setup/env.ts", "./test/setup/teardown.ts"],
          fileParallelism: false,
          testTimeout: 20_000,
          hookTimeout: 120_000,
        },
      },
      {
        test: {
          name: "frontend",
          root: "./frontend",
          environment: "jsdom",
          setupFiles: ["./test/setup.ts"],
          include: ["src/**/*.test.{ts,tsx}"],
        },
        resolve: {
          alias: {
            "@": fileURLToPath(new URL("./frontend/src", import.meta.url)),
          },
        },
      },
    ],
  },
});
