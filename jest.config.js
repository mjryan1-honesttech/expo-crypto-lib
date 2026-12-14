// API-only module: run tests in Node only (no iOS/Android React Native setup).
// The TypeScript transform is configured here directly, on top of jest-expo's
// Node preset.
const nodePreset = require('jest-expo/node/jest-preset');

module.exports = {
  ...nodePreset,
  // Jest uses the first matching pattern, so the TypeScript rule must precede
  // the preset's broader `\.[jt]sx?$` babel rule.
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { types: ['jest', 'node'] } }],
    ...nodePreset.transform,
  },
  // @noble/* and @scure/* publish ES modules only, so Jest has to transform them.
  transformIgnorePatterns: ['/node_modules/(?!(@noble|@scure)/)'],
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
};
