const config = require('@rubensworks/eslint-config');

module.exports = config([
  {
    ignores: [ 'test/assets/**', 'test/browser/dist/**', 'comparison/**' ],
  },
  {
    files: [ '**/*.ts' ],
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: __dirname,
        project: [ './tsconfig.eslint.json' ],
      },
    },
  },
  {
    rules: {
      'no-implicit-coercion': 'off',
    },
  },
  {
    files: [ 'test/**/*.ts', 'perf/**/*.ts', 'bin/**/*.ts', 'lib/cli/**/*.ts', 'test/browser/{bundle,run,sizes}.js' ],
    rules: {
      'import/no-nodejs-modules': 'off',
    },
  },
  {
    // The package only resolves once bundle.js extracts it, which changes the expected order of imports
    files: [ 'test/browser/index.js' ],
    rules: {
      'import/order': 'off',
    },
  },
]);
