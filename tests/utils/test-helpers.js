const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

/**
 * Test helper utilities for mocking and test data generation
 */
class TestHelpers {
  /**
   * Create a mock AkaveIPCClient for unit testing
   * @param {Object} options - Mock configuration options
   * @returns {Object} Mock client instance
   */
  static createMockClient(options = {}) {
    const defaultMethods = {
      createBucket: jest.fn(),
      deleteBucket: jest.fn(),
      viewBucket: jest.fn(),
      listBuckets: jest.fn(),
      listFiles: jest.fn(),
      getFileInfo: jest.fn(),
      uploadFile: jest.fn(),
      downloadFile: jest.fn(),
      executeCommand: jest.fn(),
      parseOutput: jest.fn(),
    };

    return {
      nodeAddress: options.nodeAddress || "mock-node-address",
      privateKey: options.privateKey || "mock-private-key",
      address: options.address || "0xMockAddress",
      ...defaultMethods,
      ...options.methods,
    };
  }

  /**
   * Mock child_process.spawn for CLI command testing
   * @param {Object} mockData - Mock response data
   * @returns {Object} Mock spawn function
   */
  static mockSpawn(mockData = {}) {
    const {
      stdout = "",
      stderr = "",
      exitCode = 0,
      error = null,
      delay = 0,
    } = mockData;

    return jest.fn().mockImplementation(() => {
      const mockProcess = {
        stdout: {
          on: jest.fn((event, callback) => {
            if (event === "data" && stdout) {
              setTimeout(() => callback(Buffer.from(stdout)), delay);
            }
          }),
        },
        stderr: {
          on: jest.fn((event, callback) => {
            if (event === "data" && stderr) {
              setTimeout(() => callback(Buffer.from(stderr)), delay);
            }
          }),
        },
        on: jest.fn((event, callback) => {
          if (event === "close") {
            setTimeout(() => callback(exitCode), delay + 10);
          } else if (event === "error" && error) {
            setTimeout(() => callback(error), delay);
          }
        }),
      };

      return mockProcess;
    });
  }

  /**
   * Generate test bucket data
   * @param {Object} overrides - Override default values
   * @returns {Object} Test bucket data
   */
  static generateTestBucket(overrides = {}) {
    const defaults = {
      Name: `test-bucket-${crypto.randomBytes(4).toString("hex")}`,
      Owner: "0xTestOwner",
      CreatedAt: new Date().toISOString(),
      Size: "0",
      Files: "0",
    };

    return { ...defaults, ...overrides };
  }

  /**
   * Generate test file data
   * @param {Object} overrides - Override default values
   * @returns {Object} Test file data
   */
  static generateTestFile(overrides = {}) {
    const defaults = {
      Name: `test-file-${crypto.randomBytes(4).toString("hex")}.txt`,
      Size: "1024",
      Hash: crypto.randomBytes(32).toString("hex"),
      UploadedAt: new Date().toISOString(),
      Owner: "0xTestOwner",
    };

    return { ...defaults, ...overrides };
  }

  /**
   * Generate test error scenarios
   * @param {string} type - Error type (network, validation, cli, etc.)
   * @returns {Object} Error scenario data
   */
  static generateErrorScenario(type = "generic") {
    const scenarios = {
      network: {
        message: "Network connection failed",
        code: "ECONNREFUSED",
        statusCode: 500,
        details: { host: "mock-node", port: 8080 },
      },
      validation: {
        message: "Invalid bucket name",
        code: "VALIDATION_ERROR",
        statusCode: 400,
        details: { field: "bucketName", value: "invalid-name!" },
      },
      cli: {
        message: "CLI command failed",
        code: "CLI_ERROR",
        statusCode: 500,
        details: { command: "akavecli", exitCode: 1 },
      },
      notFound: {
        message: "Resource not found",
        code: "NOT_FOUND",
        statusCode: 404,
        details: { resource: "bucket", name: "non-existent" },
      },
      unauthorized: {
        message: "Unauthorized access",
        code: "UNAUTHORIZED",
        statusCode: 401,
        details: { reason: "Invalid private key" },
      },
      generic: {
        message: "An unexpected error occurred",
        code: "INTERNAL_ERROR",
        statusCode: 500,
        details: {},
      },
    };

    return scenarios[type] || scenarios.generic;
  }

  /**
   * Create temporary test file
   * @param {Object} options - File creation options
   * @returns {Promise<string>} Path to created file
   */
  static async createTempFile(options = {}) {
    const {
      content = "test file content",
      extension = ".txt",
      size = null,
    } = options;

    const tempDir = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), "akave-test-")
    );
    const fileName = `test-${crypto
      .randomBytes(4)
      .toString("hex")}${extension}`;
    const filePath = path.join(tempDir, fileName);

    let fileContent = content;
    if (size && typeof size === "number") {
      fileContent = crypto.randomBytes(size);
    }

    await fs.promises.writeFile(filePath, fileContent);
    return filePath;
  }

  /**
   * Cleanup temporary files and directories
   * @param {string|string[]} paths - Paths to cleanup
   */
  static async cleanup(paths) {
    const pathArray = Array.isArray(paths) ? paths : [paths];

    for (const filePath of pathArray) {
      try {
        const stats = await fs.promises.stat(filePath);
        if (stats.isDirectory()) {
          await fs.promises.rm(filePath, { recursive: true, force: true });
        } else {
          await fs.promises.unlink(filePath);
        }
      } catch (error) {
        // Ignore cleanup errors
        console.warn(`Cleanup warning: ${error.message}`);
      }
    }
  }

  /**
   * Mock Express request object
   * @param {Object} options - Request options
   * @returns {Object} Mock request object
   */
  static mockRequest(options = {}) {
    return {
      params: options.params || {},
      body: options.body || {},
      query: options.query || {},
      headers: options.headers || {},
      files: options.files || null,
      ...options,
    };
  }

  /**
   * Mock Express response object
   * @returns {Object} Mock response object with Jest spies
   */
  static mockResponse() {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
      setHeader: jest.fn().mockReturnThis(),
      pipe: jest.fn().mockReturnThis(),
    };

    return res;
  }

  /**
   * Mock Express next function
   * @returns {Function} Mock next function
   */
  static mockNext() {
    return jest.fn();
  }

  /**
   * Generate CLI command output for different operations
   * @param {string} operation - Operation type
   * @param {Object} data - Data to include in output
   * @returns {string} Formatted CLI output
   */
  static generateCLIOutput(operation, data = {}) {
    switch (operation) {
      case "createBucket":
        return `Bucket created: Name=${data.Name || "test-bucket"}, Owner=${
          data.Owner || "0xTestOwner"
        }`;

      case "listBuckets":
        const buckets = data.buckets || [this.generateTestBucket()];
        return buckets
          .map(
            (bucket) =>
              `Bucket: Name=${bucket.Name}, Owner=${bucket.Owner}, Size=${bucket.Size}`
          )
          .join("\n");

      case "viewBucket":
        const bucket = data.bucket || this.generateTestBucket();
        return `Bucket: Name=${bucket.Name}, Owner=${bucket.Owner}, Size=${bucket.Size}`;

      case "deleteBucket":
        return `Bucket deleted: Name=${data.Name || "test-bucket"}`;

      case "listFiles":
        const files = data.files || [this.generateTestFile()];
        return files
          .map(
            (file) =>
              `File: Name=${file.Name}, Size=${file.Size}, Hash=${file.Hash}`
          )
          .join("\n");

      case "fileInfo":
        const file = data.file || this.generateTestFile();
        return `File: Name=${file.Name}, Size=${file.Size}, Hash=${file.Hash}`;

      case "uploadFile":
        return `File uploaded successfully: Name=${
          data.Name || "test-file.txt"
        }, Hash=${data.Hash || "mock-hash"}`;

      case "downloadFile":
        return "File downloaded successfully";

      default:
        return "Command executed successfully";
    }
  }

  /**
   * Create mock file upload data for multer
   * @param {Object} options - File options
   * @returns {Object} Mock file upload data
   */
  static createMockFileUpload(options = {}) {
    const {
      originalname = "test-file.txt",
      mimetype = "text/plain",
      size = 1024,
      buffer = Buffer.from("test file content"),
    } = options;

    return {
      originalname,
      mimetype,
      size,
      buffer,
      fieldname: "file",
      encoding: "7bit",
    };
  }

  /**
   * Wait for a specified amount of time (for async testing)
   * @param {number} ms - Milliseconds to wait
   * @returns {Promise} Promise that resolves after the specified time
   */
  static wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Assert that a function throws a specific error
   * @param {Function} fn - Function to test
   * @param {string|RegExp} expectedError - Expected error message or pattern
   */
  static async expectToThrow(fn, expectedError) {
    let error;
    try {
      await fn();
    } catch (e) {
      error = e;
    }

    expect(error).toBeDefined();
    if (typeof expectedError === "string") {
      expect(error.message).toContain(expectedError);
    } else if (expectedError instanceof RegExp) {
      expect(error.message).toMatch(expectedError);
    }
  }
}

module.exports = TestHelpers;
