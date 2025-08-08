/**
 * Jest setup file for unit tests
 * This file runs before each test suite
 */

// Increase timeout for async operations
jest.setTimeout(10000);

// Mock console methods to reduce noise during testing
const originalConsole = { ...console };

beforeAll(() => {
  // Mock console methods but keep them available for debugging
  console.log = jest.fn();
  console.info = jest.fn();
  console.warn = jest.fn();
  console.error = jest.fn();
  console.debug = jest.fn();
});

afterAll(() => {
  // Restore original console methods
  Object.assign(console, originalConsole);
});

// Global test utilities
global.testUtils = {
  // Helper to restore console for debugging specific tests
  restoreConsole: () => {
    Object.assign(console, originalConsole);
  },

  // Helper to mock console again after restoration
  mockConsole: () => {
    console.log = jest.fn();
    console.info = jest.fn();
    console.warn = jest.fn();
    console.error = jest.fn();
    console.debug = jest.fn();
  },
};

// Set test environment variables
process.env.NODE_ENV = "test";
process.env.DEBUG = "false";
process.env.NODE_ADDRESS = "test-node-address";
process.env.PRIVATE_KEY = "test-private-key";

// Global error handler for unhandled promise rejections in tests
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

// Clean up after each test
afterEach(() => {
  // Clear all mocks
  jest.clearAllMocks();

  // Reset modules to ensure clean state
  jest.resetModules();
});
