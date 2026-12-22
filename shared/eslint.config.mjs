import { defineConfig } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Shared code has no pages of its own.
  { rules: { '@next/next/no-html-link-for-pages': 'off' } },
  {
    // Upstream registry code, kept close to the source so it can be diffed against it.
    files: ['components/{ui,motion}/**'],
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
]);
