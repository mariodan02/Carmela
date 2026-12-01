import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores([
    'dist/',
    'coverage/',
    '.vercel/',
    '.husky/_/',
    'api/_data/corpus.js',
    'api/_data/vettori.js',
    'tests/domande-oro.vettori.js',
  ]),
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    extends: [js.configs.recommended],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  },
  {
    files: ['src/**'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    ignores: ['src/**'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['api/_lib/recipient.js'],
    // Il filtro dell'input rimuove intenzionalmente i caratteri di controllo.
    rules: { 'no-control-regex': 'off' },
  },
  {
    files: ['scripts/ingest/ingest.js'],
    // Mantiene la diagnostica esistente dello script di ingestione.
    rules: { 'preserve-caught-error': 'off' },
  },
  {
    files: ['scripts/ingest/testo.js'],
    // L'estrattore riconosce gli spazi unificatori nel testo HTML.
    rules: { 'no-irregular-whitespace': ['error', { skipRegExps: true }] },
  },
]);
