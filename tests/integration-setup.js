/**
 * Jest setup file for integration tests
 * This file runs before each integration test suite
 */

const axios = require("axios");
const fs = require("fs");
const path = require("path");

// Set longer timeout for integration tests
jest.setTimeout(30000);

// Set integration test environment variables
process.env.NODE_ENV = "test";

const API_BASE_URL = process.env.API_URL || "http://localhost:8000";

// Global cleanup utilities for integration tests
global.integrationUtils = {
  // Helper to clean up test resources with enhanced error handling
  cleanup: async (resources = []) => {
    const cleanupResults = {
      successful: 0,
      failed: 0,
      errors: [],
    };

    for (const resource of resources) {
      try {
        if (resource.type === "file" && resource.path) {
          if (fs.existsSync(resource.path)) {
            fs.rmSync(resource.path, { recursive: true, force: true });
            cleanupResults.successful++;
          }
        } else if (resource.type === "bucket" && resource.name) {
          // Attempt to delete bucket via API
          try {
            await axios.delete(`${API_BASE_URL}/buckets/${resource.name}`);
            cleanupResults.successful++;
          } catch (apiError) {
            // Bucket might not exist or already deleted
            if (apiError.response?.status === 404) {
              cleanupResults.successful++;
            } else {
              throw apiError;
            }
          }
        } else if (resource.type === "directory" && resource.path) {
          if (fs.existsSync(resource.path)) {
            fs.rmSync(resource.path, { recursive: true, force: true });
            cleanupResults.successful++;
          }
        }
      } catch (error) {
        cleanupResults.failed++;
        cleanupResults.errors.push({
          resource,
          error: error.message,
        });
        console.warn(`Cleanup warning for ${resource.type}:`, error.message);
      }
    }

    if (cleanupResults.failed > 0) {
      console.warn(
        `Cleanup completed with ${cleanupResults.successful} successful and ${cleanupResults.failed} failed operations`
      );
    }

    return cleanupResults;
  },

  // Resource isolation helper
  createIsolatedTestEnvironment: async (testName) => {
    const testId = `${testName}-${Date.now()}-${Math.random()
      .toString(36)
      .substring(7)}`;
    const testDir = path.join(process.cwd(), "test-files", testId);

    // Create isolated test directory
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }

    return {
      testId,
      testDir,
      bucketName: `test-${testId}`,
      cleanup: async () => {
        if (fs.existsSync(testDir)) {
          fs.rmSync(testDir, { recursive: true, force: true });
        }
      },
    };
  },

  // Wait helper for async operations
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),

  // Retry helper for flaky operations
  retry: async (operation, maxAttempts = 3, delay = 1000) => {
    let lastError;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (attempt < maxAttempts) {
          console.warn(
            `Attempt ${attempt} failed, retrying in ${delay}ms:`,
            error.message
          );
          await global.integrationUtils.wait(delay);
          delay *= 2; // Exponential backoff
        }
      }
    }

    throw lastError;
  },

  // Health check helper
  waitForService: async (url = API_BASE_URL, timeout = 30000) => {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      try {
        await axios.get(`${url}/health`, { timeout: 5000 });
        return true;
      } catch (error) {
        await global.integrationUtils.wait(1000);
      }
    }

    throw new Error(
      `Service at ${url} did not become available within ${timeout}ms`
    );
  },

  // Performance measurement helper
  measurePerformance: async (operation, name = "operation") => {
    const startTime = Date.now();
    const startMemory = process.memoryUsage();

    try {
      const result = await operation();
      const endTime = Date.now();
      const endMemory = process.memoryUsage();

      const metrics = {
        duration: endTime - startTime,
        memoryDelta: {
          heapUsed: endMemory.heapUsed - startMemory.heapUsed,
          heapTotal: endMemory.heapTotal - startMemory.heapTotal,
          external: endMemory.external - startMemory.external,
        },
      };

      console.log(`Performance metrics for ${name}:`, metrics);
      return { result, metrics };
    } catch (error) {
      const endTime = Date.now();
      console.log(
        `Performance measurement for ${name} failed after ${
          endTime - startTime
        }ms:`,
        error.message
      );
      throw error;
    }
  },
};

// Global error handler for integration tests
process.on("unhandledRejection", (reason, promise) => {
  console.error(
    "Unhandled Rejection in integration test:",
    promise,
    "reason:",
    reason
  );
});

// Global error handler for uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception in integration test:", error);
});

// Setup global test environment
beforeAll(async () => {
  // Ensure test directories exist
  const testDirs = ["./test-files", "./downloads"];
  for (const dir of testDirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // Optional service availability check (don't block tests if service is not running)
  try {
    await global.integrationUtils.waitForService(API_BASE_URL, 5000); // Shorter timeout
    console.log("Service is available for integration tests");
  } catch (error) {
    console.warn(
      "Service availability check failed - tests will run but may fail if service is not available:",
      error.message
    );
  }
}, 10000); // 10 second timeout for setup

// Global cleanup after all tests
afterAll(async () => {
  // Clean up any remaining test directories
  const testDirs = ["./test-files", "./downloads"];
  for (const dir of testDirs) {
    try {
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    } catch (error) {
      console.warn(`Failed to cleanup ${dir}:`, error.message);
    }
  }
});
