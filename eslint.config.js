const config = require('@rubensworks/eslint-config');

module.exports = config([
  {
    ignores: [ 'test/assets/**' ],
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
    files: [ 'test/**/*.ts', 'perf/**/*.ts' ],
    rules: {
      'import/no-nodejs-modules': 'off',
    },
  },
]);
