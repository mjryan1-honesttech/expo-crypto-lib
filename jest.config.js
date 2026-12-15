// API-only module: tests run in plain Node, with no Expo or React Native setup.
module.exports = {
  // One transform for everything. @noble/* and @scure/* publish ES modules only,
  // so ts-jest compiles their JavaScript too (allowJs), and the ignore pattern
  // below lets those two scopes through.
  transform: {
    '^.+\\.[jt]s$': ['ts-jest', { tsconfig: { types: ['jest', 'node'], allowJs: true } }],
  },
  transformIgnorePatterns: ['/node_modules/(?!(@noble|@scure)/)'],
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
};
