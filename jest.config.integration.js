module.exports = {
  displayName: "integration",
  testTimeout: 60000, // Increased timeout for performance tests
  testEnvironment: "node",
  testMatch: ["**/tests/integration/**/*.test.js"],
  setupFiles: ["dotenv/config"],

  // Disable coverage for integration tests (they test the full system)
  collectCoverage: false,

  // Integration tests run sequentially to avoid conflicts
  maxWorkers: 1,

  // Verbose output for integration tests
  verbose: true,

  // Setup file for integration tests
  setupFilesAfterEnv: ["<rootDir>/tests/integration-setup.js"],

  // Enhanced error reporting
  errorOnDeprecated: true,

  // Detect open handles to prevent hanging tests
  detectOpenHandles: true,
  forceExit: true,

  // Custom test result processor for integration tests
  testResultsProcessor: undefined,

  // Global setup and teardown
  globalSetup: undefined,
  globalTeardown: undefined,
};
