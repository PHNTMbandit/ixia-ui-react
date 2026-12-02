import { readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, lazyPlugins } from 'vite-plus'
import { playwright } from 'vite-plus/test/browser-playwright'

export default defineConfig({
  fmt: {
    ignorePatterns: [
      'dist/**',
      'docs/llms/components/**',
      'storybook-static/**',
      'coverage/**',
      'src/styles/output.css',
      'CHANGELOG.md',
      'pnpm-lock.yaml',
    ],
    semi: false,
    singleQuote: true,
    sortImports: true,
    sortPackageJson: {
      sortScripts: true,
    },
    sortTailwindcss: {
      functions: ['clsx', 'cn'],
      stylesheet: './src/styles/input.css',
    },
  },
  lint: {
    categories: {
      correctness: 'error',
      nursery: 'off',
      pedantic: 'off',
      perf: 'warn',
      restriction: 'off',
      style: 'warn',
      suspicious: 'error',
    },
    env: {
      builtin: true,
    },
    globals: {},
    ignorePatterns: [
      '**/*.stories.tsx',
      '.storybook/**',
      'commitlint.config.js',
      '.releaserc.cjs',
      'tools/**',
    ],
    jsPlugins: [
      { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
      { name: 'tailwindcss', specifier: 'oxlint-tailwindcss' },
    ],
    options: { typeAware: true, typeCheck: true },
    overrides: [
      {
        files: [
          '*.config.{js,ts,mts,cts}',
          '.storybook/**',
          '**/*.stories.tsx',
          '**/*.test.{ts,tsx}',
          '**/*.spec.{ts,tsx}',
          'tools/figma/**/*.mjs',
        ],
        rules: {
          'import/no-nodejs-modules': 'off',
          'react/no-array-index-key': 'off',
          'typescript/no-explicit-any': 'off',
        },
      },
      {
        files: ['tools/figma/**'],
        rules: {
          // Geometry, CSS parsing and sequential Figma API calls use numeric data and ordered loops.
          'eslint/id-length': 'off',
          'eslint/init-declarations': 'off',
          'eslint/max-params': 'off',
          'eslint/no-await-in-loop': 'off',
          'eslint/no-continue': 'off',
          'eslint/no-magic-numbers': 'off',
          'eslint/no-nested-ternary': 'off',
          'eslint/no-ternary': 'off',
          'eslint/one-var': 'off',
          'eslint/prefer-named-capture-group': 'off',
          'eslint/sort-keys': 'off',
          'import/exports-last': 'off',
          'import/group-exports': 'off',
          'import/no-nodejs-modules': 'off',
          'unicorn/max-nested-calls': 'off',
          'unicorn/no-nested-ternary': 'off',
          'unicorn/no-null': 'off',
          'vitest/require-hook': 'off',
        },
      },
      {
        files: ['tools/figma/**/*.test.mjs'],
        rules: {
          'vitest/no-import-node-test': 'off',
          'vitest/prefer-importing-vitest-globals': 'off',
          'vitest/require-hook': 'off',
        },
      },
    ],
    plugins: [
      'eslint',
      'import',
      'jsdoc',
      'jsx-a11y',
      'oxc',
      'react',
      'react-perf',
      'typescript',
      'unicorn',
      'vitest',
    ],
    rules: {
      'eslint/no-ternary': 'off',
      'eslint/no-unused-vars': 'error',
      'eslint/sort-imports': 'off',
      'func-style': 'off',
      'import/group-exports': 'off',
      'import/no-cycle': 'warn',
      'import/no-duplicates': 'error',
      'import/no-named-export': 'off',
      'import/no-unassigned-import': ['error', { allow: ['**/*.css'] }],
      'import/prefer-default-export': 'off',
      'max-statements': 'off',
      'no-duplicate-imports': 'off',
      'no-unused-vars': 'error',
      'react-in-jsx-scope': 'off',
      'react-perf/jsx-no-jsx-as-prop': 'off',
      'react-perf/jsx-no-new-array-as-prop': 'off',
      'react-perf/jsx-no-new-function-as-prop': 'off',
      'react-perf/jsx-no-new-object-as-prop': 'off',
      'react/button-has-type': 'warn',
      'react/exhaustive-deps': 'warn',
      'react/jsx-key': 'error',
      'react/jsx-max-depth': 'off',
      'react/jsx-no-constructed-context-values': 'off',
      'react/jsx-no-useless-fragment': 'warn',
      'react/jsx-props-no-spreading': 'off',
      'react/no-array-index-key': 'warn',
      'react/no-children-prop': 'error',
      'react/no-unstable-nested-components': 'warn',
      'react/rules-of-hooks': 'error',
      'react/self-closing-comp': 'warn',
      'tailwindcss/enforce-canonical': 'warn',
      'tailwindcss/enforce-consistent-important-position': 'warn',
      'tailwindcss/enforce-consistent-line-wrapping': 'off',
      'tailwindcss/enforce-consistent-variable-syntax': 'warn',
      'tailwindcss/enforce-logical': 'off',
      'tailwindcss/enforce-negative-arbitrary-values': 'warn',
      'tailwindcss/enforce-physical': 'off',
      'tailwindcss/enforce-shorthand': 'warn',
      'tailwindcss/enforce-sort-order': 'warn',
      'tailwindcss/max-class-count': 'off',
      'tailwindcss/no-arbitrary-value': 'off',
      'tailwindcss/no-conflicting-classes': 'error',
      'tailwindcss/no-contradicting-variants': 'warn',
      'tailwindcss/no-dark-without-light': 'warn',
      'tailwindcss/no-deprecated-classes': 'error',
      'tailwindcss/no-duplicate-classes': 'error',
      'tailwindcss/no-hardcoded-colors': 'warn',
      'tailwindcss/no-restricted-classes': 'off',
      'tailwindcss/no-unknown-classes': 'error',
      'tailwindcss/no-unnecessary-arbitrary-value': 'warn',
      'tailwindcss/no-unnecessary-whitespace': 'error',
      'typescript/consistent-type-imports': 'warn',
      'typescript/no-explicit-any': 'warn',
      'unicorn/prefer-node-protocol': 'error',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
    settings: {
      jsdoc: {
        augmentsExtendsReplacesDocs: false,
        exemptDestructuredRootsFromChecks: false,
        ignoreInternal: false,
        ignorePrivate: false,
        ignoreReplacesDocs: true,
        implementsReplacesDocs: false,
        overrideReplacesDocs: true,
        tagNamePreference: {},
      },
      'jsx-a11y': {
        attributes: {},
        components: {},
        polymorphicPropName: undefined,
      },
      next: {
        rootDir: [],
      },
      react: {
        componentWrapperFunctions: [],
        formComponents: [],
        linkComponents: [],
        version: undefined,
      },
      tailwindcss: {
        entryPoint: 'src/styles/input.css',
      },
      vitest: {
        typecheck: false,
      },
    },
  },
  pack: {
    dts: true,
    entry: {
      ...Object.fromEntries(
        readdirSync('src/components', { withFileTypes: true })
          .filter((dirent) => dirent.isDirectory())
          .map((dirent) => [`${dirent.name}/index`, `src/components/${dirent.name}/index.ts`]),
      ),
      'hooks/index': 'src/hooks/index.ts',
      'map/google/index': 'src/components/map/google/index.ts',
      'utils/index': 'src/utils/index.ts',
    },
    format: ['esm'],
    platform: 'browser',
    sourcemap: true,
  },
  plugins: lazyPlugins(() => [react({ compiler: true }), tailwindcss()]),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('src', import.meta.url)),
    },
  },
  staged: {
    '*.{css,json,md,yml,yaml}': 'vp fmt --write --no-error-on-unmatched-pattern',
    '*.{js,jsx,ts,tsx}': 'vp check --fix --no-error-on-unmatched-pattern',
  },
  test: {
    clearMocks: false,
    css: true,
    environment: 'jsdom',
    globals: true,
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({
            configDir: path.join(import.meta.dirname, '.storybook'),
          }),
        ],
        test: {
          browser: {
            enabled: true,
            headless: true,
            instances: [
              {
                browser: 'chromium',
              },
            ],
            locators: {
              exact: false,
            },
            provider: playwright({}),
          },
          name: 'storybook',
        },
      },
    ],
    sharedViteServer: false,
  },
})
