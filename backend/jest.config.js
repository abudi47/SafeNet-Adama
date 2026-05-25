/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.js'],
  globalSetup: '<rootDir>/tests/setup/globalSetup.js',
  globalTeardown: '<rootDir>/tests/setup/globalTeardown.js',
  setupFilesAfterEnv: ['<rootDir>/tests/setup/jest.setup.js'],
  clearMocks: true,
  restoreMocks: true,
  forceExit: true,
  testTimeout: 30_000,
  collectCoverageFrom: [
    'src/middleware/**/*.js',
    'src/controllers/public.controller.js',
    'src/utils/**/*.js',
  ],
  coverageDirectory: 'coverage',
};
