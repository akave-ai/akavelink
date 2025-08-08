module.exports = {
  // Test environment
  testEnvironment: "node",

  // Test timeout
  testTimeout: 10000,

  // Test file patterns
  testMatch: ["**/tests/unit/**/*.test.js", "**/tests/**/*.spec.js"],

  // Setup files
  setupFiles: ["dotenv/config"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],

  // Coverage configuration
  collectCoverage: true,
  collectCoverageFrom: [
    "*.js",
    "!server.js", // Exclude server.js from unit test coverage (covered by integration tests)
    "!jest.config*.js",
    "!coverage/**",
    "!tests/**",
    "!node_modules/**",
    "!example/**",
  ],

  // Coverage thresholds
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
    // Specific thresholds for individual files
    "./index.js": {
      branches: 85,
      functions: 85,
      lines: 85,
      statements: 85,
    },
    "./logger.js": {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90,
    },
  },

  // Coverage reporters
  coverageReporters: ["text", "text-summary", "html", "lcov", "json"],

  // Coverage directory
  coverageDirectory: "coverage",

  // Clear mocks between tests
  clearMocks: true,

  // Restore mocks after each test
  restoreMocks: true,

  // Verbose output
  verbose: true,

  // Module paths
  moduleDirectories: ["node_modules", "tests/utils"],

  // Transform configuration (if needed for ES6 modules)
  transform: {},

  // Test environments for different test types
  projects: [
    {
      displayName: "unit",
      testMatch: ["<rootDir>/tests/unit/**/*.test.js"],
      testEnvironment: "node",
      setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],
    },
  ],
};
