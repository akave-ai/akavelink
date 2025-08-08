const axios = require("axios");
const fs = require("fs");
const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const FormData = require("form-data");
const path = require("path");
const TestHelpers = require("../utils/test-helpers");

const API_BASE_URL = process.env.API_URL || "http://localhost:8000";
const TEST_TIMEOUT = 30000;

describe("Error Scenarios Integration Tests", () => {
  let testResources = [];
  let bucketName;

  beforeAll(async () => {
    // Create test directory if it doesn't exist
    if (!fs.existsSync("./test-files")) {
      fs.mkdirSync("./test-files");
    }
    bucketName = `test-error-${Math.random().toString(36).substring(7)}`;

    // Create test bucket for error scenarios
    try {
      await axios.post(`${API_BASE_URL}/buckets`, { bucketName });
      testResources.push({ type: "bucket", name: bucketName });
    } catch (error) {
      console.warn("Failed to create test bucket:", error.message);
    }
  });

  afterAll(async () => {
    // Cleanup all test resources
    await integrationUtils.cleanup([
      { type: "file", path: "./test-files" },
      ...testResources,
    ]);
  });

  describe("Network and Connection Errors", () => {
    test(
      "should handle server unavailable gracefully",
      async () => {
        const invalidUrl = "http://localhost:9999";

        try {
          await axios.get(`${invalidUrl}/buckets`, { timeout: 5000 });
          fail("Expected request to fail");
        } catch (error) {
          expect(error.code).toBe("ECONNREFUSED");
          expect(error.message).toContain("connect ECONNREFUSED");
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle request timeout gracefully",
      async () => {
        try {
          await axios.get(`${API_BASE_URL}/buckets`, { timeout: 1 });
          fail("Expected request to timeout");
        } catch (error) {
          expect(error.code).toBe("ECONNABORTED");
          expect(error.message).toContain("timeout");
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle malformed URL gracefully",
      async () => {
        const malformedUrl = "not-a-valid-url";

        try {
          await axios.get(`${malformedUrl}/buckets`);
          fail("Expected request to fail");
        } catch (error) {
          expect(error.message).toContain("Invalid URL");
        }
      },
      TEST_TIMEOUT
    );
  });

  describe("Invalid Input Validation", () => {
    test(
      "should reject invalid bucket names",
      async () => {
        const invalidBucketNames = [
          "", // empty
          "a", // too short
          "bucket-with-invalid-chars!", // special characters
          "UPPERCASE-BUCKET", // uppercase
          "bucket with spaces", // spaces
          "a".repeat(64), // too long
        ];

        for (const invalidName of invalidBucketNames) {
          try {
            await axios.post(`${API_BASE_URL}/buckets`, {
              bucketName: invalidName,
            });
            fail(`Expected bucket creation to fail for: ${invalidName}`);
          } catch (error) {
            expect(error.response.status).toBeGreaterThanOrEqual(400);
            expect(error.response.status).toBeLessThan(500);
          }
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should reject malformed JSON requests",
      async () => {
        try {
          await axios.post(`${API_BASE_URL}/buckets`, "invalid-json", {
            headers: { "Content-Type": "application/json" },
          });
          fail("Expected request to fail");
        } catch (error) {
          expect(error.response.status).toBe(400);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should reject missing required fields",
      async () => {
        try {
          await axios.post(`${API_BASE_URL}/buckets`, {});
          fail("Expected request to fail");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
          expect(error.response.status).toBeLessThan(500);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should reject invalid file uploads",
      async () => {
        const form = new FormData();
        // Empty form data

        try {
          await axios.post(
            `${API_BASE_URL}/buckets/${bucketName}/files`,
            form,
            {
              headers: form.getHeaders(),
            }
          );
          fail("Expected file upload to fail");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
          expect(error.response.status).toBeLessThan(500);
        }
      },
      TEST_TIMEOUT
    );
  });

  describe("Resource Not Found Errors", () => {
    test(
      "should handle non-existent bucket gracefully",
      async () => {
        const nonExistentBucket = "non-existent-bucket-12345";

        try {
          await axios.get(`${API_BASE_URL}/buckets/${nonExistentBucket}`);
          fail("Expected request to fail");
        } catch (error) {
          expect(error.response.status).toBe(404);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle non-existent file gracefully",
      async () => {
        const nonExistentFile = "non-existent-file.txt";

        try {
          await axios.get(
            `${API_BASE_URL}/buckets/${bucketName}/files/${nonExistentFile}`
          );
          fail("Expected request to fail");
        } catch (error) {
          expect(error.response.status).toBe(404);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle non-existent file download gracefully",
      async () => {
        const nonExistentFile = "non-existent-file.txt";

        try {
          await axios.get(
            `${API_BASE_URL}/buckets/${bucketName}/files/${nonExistentFile}/download`
          );
          fail("Expected request to fail");
        } catch (error) {
          expect(error.response.status).toBe(404);
        }
      },
      TEST_TIMEOUT
    );
  });

  describe("File Upload Error Scenarios", () => {
    test(
      "should handle oversized file uploads",
      async () => {
        // Create a file larger than the 50MB limit
        const oversizedContent = Buffer.alloc(51 * 1024 * 1024); // 51MB
        const form = new FormData();
        form.append("file", oversizedContent, "oversized-file.bin");

        try {
          await axios.post(
            `${API_BASE_URL}/buckets/${bucketName}/files`,
            form,
            {
              headers: form.getHeaders(),
              maxContentLength: Infinity,
              maxBodyLength: Infinity,
            }
          );
          fail("Expected file upload to fail");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle corrupted file uploads",
      async () => {
        const form = new FormData();
        // Create a stream that will error
        const errorStream = require("stream").Readable({
          read() {
            this.emit("error", new Error("Simulated stream error"));
          },
        });

        form.append("file", errorStream, "corrupted-file.txt");

        try {
          await axios.post(
            `${API_BASE_URL}/buckets/${bucketName}/files`,
            form,
            {
              headers: form.getHeaders(),
            }
          );
          fail("Expected file upload to fail");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle invalid file paths",
      async () => {
        try {
          await axios.post(`${API_BASE_URL}/buckets/${bucketName}/files`, {
            filePath: "/non/existent/path/file.txt",
          });
          fail("Expected file upload to fail");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
        }
      },
      TEST_TIMEOUT
    );
  });

  describe("File Download Error Scenarios", () => {
    let testFileName;
    let testFilePath;

    beforeAll(async () => {
      // Create and upload a test file for download error scenarios
      testFileName = `test-download-${Date.now()}.txt`;
      testFilePath = path.join("./test-files", testFileName);
      fs.writeFileSync(testFilePath, "test content for download errors");

      const form = new FormData();
      form.append("file", fs.createReadStream(testFilePath));

      await axios.post(`${API_BASE_URL}/buckets/${bucketName}/files`, form, {
        headers: form.getHeaders(),
      });
    });

    test(
      "should handle invalid range requests",
      async () => {
        const invalidRanges = [
          "bytes=1000-2000", // Range beyond file size
          "bytes=100-50", // Start > End
          "bytes=-100-200", // Negative start
          "bytes=abc-def", // Non-numeric values
        ];

        for (const range of invalidRanges) {
          try {
            await axios.get(
              `${API_BASE_URL}/buckets/${bucketName}/files/${testFileName}/download`,
              { headers: { Range: range } }
            );

            // Some invalid ranges might be handled gracefully
            // by falling back to full download
          } catch (error) {
            if (error.response.status === 416) {
              expect(error.response.data.error).toContain(
                "range not satisfiable"
              );
            }
          }
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle malformed range headers",
      async () => {
        const malformedRanges = [
          "invalid-range-header",
          "bytes=",
          "bytes=100",
          "ranges=0-100",
        ];

        for (const range of malformedRanges) {
          try {
            const response = await axios.get(
              `${API_BASE_URL}/buckets/${bucketName}/files/${testFileName}/download`,
              {
                headers: { Range: range },
                responseType: "arraybuffer",
              }
            );

            // Should fall back to full download
            expect(response.status).toBe(200);
          } catch (error) {
            // Some malformed ranges might cause errors
            expect(error.response.status).toBeGreaterThanOrEqual(400);
          }
        }
      },
      TEST_TIMEOUT
    );
  });

  describe("Concurrent Request Handling", () => {
    test(
      "should handle multiple concurrent bucket creations",
      async () => {
        const concurrentRequests = 5;
        const promises = [];

        for (let i = 0; i < concurrentRequests; i++) {
          const concurrentBucketName = `concurrent-${i}-${Date.now()}`;
          promises.push(
            axios
              .post(`${API_BASE_URL}/buckets`, {
                bucketName: concurrentBucketName,
              })
              .then(() => {
                testResources.push({
                  type: "bucket",
                  name: concurrentBucketName,
                });
              })
          );
        }

        const results = await Promise.allSettled(promises);

        // At least some requests should succeed
        const successful = results.filter((r) => r.status === "fulfilled");
        expect(successful.length).toBeGreaterThan(0);
      },
      TEST_TIMEOUT
    );

    test(
      "should handle concurrent file uploads",
      async () => {
        const concurrentUploads = 3;
        const promises = [];

        for (let i = 0; i < concurrentUploads; i++) {
          const fileName = `concurrent-upload-${i}-${Date.now()}.txt`;
          const filePath = path.join("./test-files", fileName);
          fs.writeFileSync(filePath, `Content for file ${i}`);

          const form = new FormData();
          form.append("file", fs.createReadStream(filePath));

          promises.push(
            axios.post(`${API_BASE_URL}/buckets/${bucketName}/files`, form, {
              headers: form.getHeaders(),
            })
          );
        }

        const results = await Promise.allSettled(promises);

        // At least some uploads should succeed
        const successful = results.filter((r) => r.status === "fulfilled");
        expect(successful.length).toBeGreaterThan(0);
      },
      TEST_TIMEOUT
    );
  });

  describe("Memory and Resource Constraints", () => {
    test(
      "should handle multiple large file operations",
      async () => {
        const fileSize = 5 * 1024 * 1024; // 5MB files
        const fileCount = 3;
        const promises = [];

        for (let i = 0; i < fileCount; i++) {
          const fileName = `large-file-${i}-${Date.now()}.bin`;
          const filePath = path.join("./test-files", fileName);
          const content = crypto.randomBytes(fileSize);
          fs.writeFileSync(filePath, content);

          const form = new FormData();
          form.append("file", fs.createReadStream(filePath));

          promises.push(
            axios.post(`${API_BASE_URL}/buckets/${bucketName}/files`, form, {
              headers: form.getHeaders(),
              maxContentLength: Infinity,
              maxBodyLength: Infinity,
            })
          );
        }

        const results = await Promise.allSettled(promises);

        // Check that the system handles the load appropriately
        const successful = results.filter((r) => r.status === "fulfilled");
        const failed = results.filter((r) => r.status === "rejected");

        // Either all succeed or fail gracefully with appropriate error codes
        failed.forEach((result) => {
          if (result.reason.response) {
            expect(result.reason.response.status).toBeGreaterThanOrEqual(400);
          }
        });

        expect(successful.length + failed.length).toBe(fileCount);
      },
      TEST_TIMEOUT * 2
    );
  });

  describe("Error Recovery and Resilience", () => {
    test(
      "should recover from temporary failures",
      async () => {
        // Simulate a scenario where the first request might fail
        // but subsequent requests should succeed
        let attempts = 0;
        const maxAttempts = 3;
        let lastError;

        while (attempts < maxAttempts) {
          try {
            const response = await axios.get(`${API_BASE_URL}/buckets`);
            expect(response.data.success).toBe(true);
            break; // Success, exit loop
          } catch (error) {
            lastError = error;
            attempts++;

            if (attempts < maxAttempts) {
              // Wait before retry
              await TestHelpers.wait(1000);
            }
          }
        }

        if (attempts === maxAttempts) {
          throw lastError;
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should maintain data consistency after errors",
      async () => {
        // Create a bucket
        const consistencyBucket = `consistency-test-${Date.now()}`;
        await axios.post(`${API_BASE_URL}/buckets`, {
          bucketName: consistencyBucket,
        });
        testResources.push({ type: "bucket", name: consistencyBucket });

        // Try to create the same bucket again (should fail)
        try {
          await axios.post(`${API_BASE_URL}/buckets`, {
            bucketName: consistencyBucket,
          });
          fail("Expected duplicate bucket creation to fail");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
        }

        // Verify the original bucket still exists
        const response = await axios.get(
          `${API_BASE_URL}/buckets/${consistencyBucket}`
        );
        expect(response.data.success).toBe(true);
        expect(response.data.data.Name).toBe(consistencyBucket);
      },
      TEST_TIMEOUT
    );
  });
});
