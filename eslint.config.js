// Flat ESLint config (KAN-176). Lints the TypeScript + Astro source that the
// portal ships; the legacy essays under public/embed are preserved verbatim and
// deliberately excluded, as are build artifacts and generated bundles. House
// punctuation is the one rule that does reach into those files - it is enforced
// separately by scripts/validate-typography.mjs (KAN-66), not here.
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default tseslint.config(
  {
    ignores: [
      'dist/',
      '.astro/',
      'admin/dist/',
      'admin/.astro/',
      'node_modules/',
      '.venv/',
      'public/',
      'starter/',
      'playwright-report/',
      'test-results/',
      // Agent worktrees are full checkouts living inside the repo. Linting them
      // reports another branch's problems as if they were this one's, and CI
      // never sees them because it checks out clean.
      '.claude/worktrees/',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      // Astro components legitimately use `any` at the astro:content boundary;
      // keep the type-safety signal as a warning rather than a hard failure.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Node-context tooling scripts use console + process freely.
    files: ['scripts/**/*.{js,mjs}', '*.config.{js,mjs,ts}'],
    languageOptions: {
      globals: { process: 'readonly', console: 'readonly', Buffer: 'readonly' },
    },
  },
  {
    // Served to the browser as they are.
    files: ['admin/public/**/*.js'],
    languageOptions: {
      globals: {
        addEventListener: 'readonly',
        document: 'readonly',
        HTMLScriptElement: 'readonly',
      },
    },
  },
  {
    // Astro generates env.d.ts with a triple-slash reference by design.
    files: ['src/env.d.ts', 'admin/src/env.d.ts'],
    rules: { '@typescript-eslint/triple-slash-reference': 'off' },
  },
);
