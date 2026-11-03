import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'tests/dev1/**/*.test.ts',
      'tests/dev2/**/*.test.ts',
      'tests/integration/**/*.test.ts',
    ],
    testTimeout: 20000,
    hookTimeout: 60000,
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: [
        'src/modules/**/*.ts',
        'src/shared/contracts/marketplace-specifications.ts',
        'src/shared/value-objects.ts',
      ],
      exclude: ['src/modules/**/*.routes.ts', 'src/modules/**/infrastructure/**'],
      reporter: ['text', 'json-summary', 'html'],
      thresholds: { lines: 80, branches: 75, functions: 80, statements: 80 },
    },
  },
});
