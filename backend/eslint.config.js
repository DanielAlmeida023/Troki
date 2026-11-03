import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nextPlugin from '@next/eslint-plugin-next';
export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      '.local/**',
      '.next/**',
      'next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { plugins: { '@next/next': nextPlugin }, rules: nextPlugin.configs.recommended.rules },
  {
    files: ['src/modules/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex:
                '(?:^|/)(?:auth|catalog|needs|valuation|search)/(?:domain|infrastructure|use-cases|[A-Z])',
              message: 'Comunica módulos mediante contratos públicos compartidos.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/modules/**/domain/**/*.ts', 'src/modules/**/use-cases/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infrastructure/**', 'pg', 'fastify'],
              message: 'Dominio y casos de uso deben depender de puertos.',
            },
            {
              regex:
                '(?:^|/)(?:auth|catalog|needs|valuation|search)/(?:domain|infrastructure|use-cases|[A-Z])',
              message: 'Comunica módulos mediante contratos públicos compartidos.',
            },
          ],
        },
      ],
    },
  },
);
