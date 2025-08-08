#!/usr/bin/env node

/**
 * Integration Test Runner
 *
 * This script runs integration tests with proper setup and cleanup.
 * It can be used to run specific test suites or all integration tests.
 */

const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

// Configuration
const CONFIG = {
  testTimeout: 60000,
  setupTimeout: 30000,
  cleanupTimeout: 10000,
  maxRetries: 2,
};

// Test suites available
const TEST_SUITES = {
  structure: "test-structure",
  errors: "error-scenarios",
  performance: "performance",
  bucket: "bucket",
  download: "download",
  all: "integration",
};

class IntegrationTestRunner {
  constructor() {
    this.results = {
      passed: 0,
      failed: 0,
      suites: [],
    };
  }

  async run(suiteNames = ["all"]) {
    console.log("🚀 Starting Integration Test Runner");
    console.log("=====================================");

    try {
      await this.setup();

      for (const suiteName of suiteNames) {
        if (!TEST_SUITES[suiteName]) {
          console.warn(`⚠️  Unknown test suite: ${suiteName}`);
          continue;
        }

        console.log(`\n📋 Running test suite: ${suiteName}`);
        const result = await this.runTestSuite(suiteName);
        this.results.suites.push({ name: suiteName, ...result });

        if (result.success) {
          this.results.passed++;
        } else {
          this.results.failed++;
        }
      }

      await this.cleanup();
      this.printSummary();
    } catch (error) {
      console.error("❌ Test runner failed:", error.message);
      process.exit(1);
    }
  }

  async setup() {
    console.log("🔧 Setting up test environment...");

    // Create necessary directories
    const dirs = ["test-files", "downloads", "logs"];
    for (const dir of dirs) {
      const dirPath = path.join(process.cwd(), dir);
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`   ✓ Created directory: ${dir}`);
      }
    }

    // Set environment variables
    process.env.NODE_ENV = "test";
    process.env.API_URL = process.env.API_URL || "http://localhost:8000";

    console.log("   ✓ Environment configured");
    console.log(`   ✓ API URL: ${process.env.API_URL}`);
  }

  async runTestSuite(suiteName) {
    const testPattern = TEST_SUITES[suiteName];
    const startTime = Date.now();

    return new Promise((resolve) => {
      const args = [
        "test",
        "--",
        "--config=jest.config.integration.js",
        `--testPathPattern=${testPattern}`,
        "--verbose",
        "--no-cache",
      ];

      console.log(`   🏃 Running: npm ${args.join(" ")}`);

      const testProcess = spawn("npm", args, {
        stdio: "inherit",
        env: { ...process.env },
      });

      testProcess.on("close", (code) => {
        const duration = Date.now() - startTime;
        const success = code === 0;

        console.log(
          `   ${success ? "✅" : "❌"} Suite ${suiteName} ${
            success ? "passed" : "failed"
          } (${duration}ms)`
        );

        resolve({
          success,
          code,
          duration,
        });
      });

      testProcess.on("error", (error) => {
        console.error(
          `   ❌ Failed to run test suite ${suiteName}:`,
          error.message
        );
        resolve({
          success: false,
          code: 1,
          duration: Date.now() - startTime,
          error: error.message,
        });
      });
    });
  }

  async cleanup() {
    console.log("\n🧹 Cleaning up test environment...");

    // Clean up test directories
    const dirs = ["test-files", "downloads"];
    for (const dir of dirs) {
      const dirPath = path.join(process.cwd(), dir);
      try {
        if (fs.existsSync(dirPath)) {
          fs.rmSync(dirPath, { recursive: true, force: true });
          console.log(`   ✓ Cleaned up: ${dir}`);
        }
      } catch (error) {
        console.warn(`   ⚠️  Failed to cleanup ${dir}:`, error.message);
      }
    }
  }

  printSummary() {
    console.log("\n📊 Test Summary");
    console.log("================");
    console.log(`Total Suites: ${this.results.suites.length}`);
    console.log(`Passed: ${this.results.passed}`);
    console.log(`Failed: ${this.results.failed}`);

    if (this.results.suites.length > 0) {
      console.log("\nSuite Details:");
      this.results.suites.forEach((suite) => {
        const status = suite.success ? "✅ PASS" : "❌ FAIL";
        const duration = `${suite.duration}ms`;
        console.log(`  ${status} ${suite.name.padEnd(15)} ${duration}`);
      });
    }

    const overallSuccess = this.results.failed === 0;
    console.log(
      `\n${overallSuccess ? "🎉" : "💥"} Overall: ${
        overallSuccess ? "SUCCESS" : "FAILURE"
      }`
    );

    if (!overallSuccess) {
      process.exit(1);
    }
  }
}

// CLI Interface
function parseArgs() {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
Integration Test Runner

Usage: node scripts/run-integration-tests.js [suites...]

Available test suites:
  structure    - Test infrastructure validation
  errors       - Error scenario tests  
  performance  - Performance benchmarking tests
  bucket       - Bucket operation tests
  download     - Download operation tests
  all          - All integration tests (default)

Examples:
  node scripts/run-integration-tests.js
  node scripts/run-integration-tests.js structure errors
  node scripts/run-integration-tests.js performance
`);
    process.exit(0);
  }

  return args.length > 0 ? args : ["all"];
}

// Main execution
if (require.main === module) {
  const suites = parseArgs();
  const runner = new IntegrationTestRunner();
  runner.run(suites).catch((error) => {
    console.error("Runner failed:", error);
    process.exit(1);
  });
}

module.exports = IntegrationTestRunner;
