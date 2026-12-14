const { defineConfig } = require('eslint/config');
const universeConfig = require('eslint-config-universe/flat/default');
const universeNodeConfig = require('eslint-config-universe/flat/node');

module.exports = defineConfig([
  universeConfig,
  {
    files: ['./*.config.js'],
    extends: universeNodeConfig,
  },
  {
    files: ['**/*.ts'],

    // These are already handled by TypeScript itself, and the lint versions
    // block legitimate type overloads.
    rules: {
      'no-redeclare': 'off',
      '@typescript-eslint/no-redeclare': 'off',
      'no-unused-expressions': 'off',
      'no-unused-vars': 'off',
      'no-useless-return': 'off',
      'no-unreachable': 'off',
      'no-undef': 'off',
      'no-dupe-keys': 'off',
      'no-dupe-class-members': 'off',
      'no-dupe-args': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
]);
