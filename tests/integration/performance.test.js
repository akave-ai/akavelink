const axios = require("axios");
const fs = require("fs");
const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const FormData = require("form-data");
const path = require("path");
const TestHelpers = require("../utils/test-helpers");

const API_BASE_URL = process.env.API_URL || "http://localhost:8000";
const TEST_TIMEOUT = 60000; // Longer timeout for performance tests

describe("Performance Benchmarking Tests", () => {
  let testResources = [];
  let bucketName;
  let performanceMetrics = {
    bucketOperations: {},
    fileOperations: {},
    downloadOperations: {},
  };

  beforeAll(async () => {
    // Create test directory if it doesn't exist
    if (!fs.existsSync("./test-files")) {
      fs.mkdirSync("./test-files");
    }
    bucketName = `perf-test-${Math.random().toString(36).substring(7)}`;

    // Create test bucket for performance tests
    const startTime = Date.now();
    await axios.post(`${API_BASE_URL}/buckets`, { bucketName });
    const endTime = Date.now();

    performanceMetrics.bucketOperations.creation = endTime - startTime;
    testResources.push({ type: "bucket", name: bucketName });
  });

  afterAll(async () => {
    // Log performance summary
    console.log("\n=== Performance Test Summary ===");
    console.log("Bucket Operations:");
    Object.entries(performanceMetrics.bucketOperations).forEach(
      ([op, time]) => {
        console.log(`  ${op}: ${time}ms`);
      }
    );
    console.log("File Operations:");
    Object.entries(performanceMetrics.fileOperations).forEach(([op, time]) => {
      console.log(`  ${op}: ${time}ms`);
    });
    console.log("Download Operations:");
    Object.entries(performanceMetrics.downloadOperations).forEach(
      ([op, time]) => {
        console.log(`  ${op}: ${time}ms`);
      }
    );
    console.log("================================\n");

    // Cleanup all test resources
    await integrationUtils.cleanup([
      { type: "file", path: "./test-files" },
      ...testResources,
    ]);
  });

  describe("Bucket Operation Performance", () => {
    test(
      "should create buckets within acceptable time limits",
      async () => {
        const bucketCount = 5;
        const times = [];

        for (let i = 0; i < bucketCount; i++) {
          const testBucketName = `perf-bucket-${i}-${Date.now()}`;
          const startTime = Date.now();

          await axios.post(`${API_BASE_URL}/buckets`, {
            bucketName: testBucketName,
          });

          const endTime = Date.now();
          const duration = endTime - startTime;
          times.push(duration);
          testResources.push({ type: "bucket", name: testBucketName });
        }

        const averageTime = times.reduce((a, b) => a + b, 0) / times.length;
        const maxTime = Math.max(...times);
        const minTime = Math.min(...times);

        performanceMetrics.bucketOperations.averageCreation = averageTime;
        performanceMetrics.bucketOperations.maxCreation = maxTime;
        performanceMetrics.bucketOperations.minCreation = minTime;

        // Performance assertions
        expect(averageTime).toBeLessThan(5000); // Average should be under 5 seconds
        expect(maxTime).toBeLessThan(10000); // Max should be under 10 seconds

        console.log(
          `Bucket creation - Avg: ${averageTime.toFixed(
            2
          )}ms, Min: ${minTime}ms, Max: ${maxTime}ms`
        );
      },
      TEST_TIMEOUT
    );

    test(
      "should list buckets efficiently",
      async () => {
        const iterations = 10;
        const times = [];

        for (let i = 0; i < iterations; i++) {
          const startTime = Date.now();
          const response = await axios.get(`${API_BASE_URL}/buckets`);
          const endTime = Date.now();

          expect(response.data.success).toBe(true);
          times.push(endTime - startTime);
        }

        const averageTime = times.reduce((a, b) => a + b, 0) / times.length;
        const maxTime = Math.max(...times);

        performanceMetrics.bucketOperations.averageList = averageTime;
        performanceMetrics.bucketOperations.maxList = maxTime;

        // Performance assertions
        expect(averageTime).toBeLessThan(2000); // Average should be under 2 seconds
        expect(maxTime).toBeLessThan(5000); // Max should be under 5 seconds

        console.log(
          `Bucket listing - Avg: ${averageTime.toFixed(2)}ms, Max: ${maxTime}ms`
        );
      },
      TEST_TIMEOUT
    );

    test(
      "should view bucket details efficiently",
      async () => {
        const iterations = 10;
        const times = [];

        for (let i = 0; i < iterations; i++) {
          const startTime = Date.now();
          const response = await axios.get(
            `${API_BASE_URL}/buckets/${bucketName}`
          );
          const endTime = Date.now();

          expect(response.data.success).toBe(true);
          times.push(endTime - startTime);
        }

        const averageTime = times.reduce((a, b) => a + b, 0) / times.length;
        performanceMetrics.bucketOperations.averageView = averageTime;

        expect(averageTime).toBeLessThan(2000); // Average should be under 2 seconds

        console.log(`Bucket view - Avg: ${averageTime.toFixed(2)}ms`);
      },
      TEST_TIMEOUT
    );
  });

  describe("File Upload Performance", () => {
    test(
      "should upload small files efficiently",
      async () => {
        const fileSize = 1024; // 1KB
        const fileCount = 5;
        const times = [];

        for (let i = 0; i < fileCount; i++) {
          const fileName = `small-perf-${i}-${Date.now()}.txt`;
          const filePath = path.join("./test-files", fileName);
          const content = crypto.randomBytes(fileSize);
          fs.writeFileSync(filePath, content);

          const form = new FormData();
          form.append("file", fs.createReadStream(filePath));

          const startTime = Date.now();
          await axios.post(
            `${API_BASE_URL}/buckets/${bucketName}/files`,
            form,
            {
              headers: form.getHeaders(),
            }
          );
          const endTime = Date.now();

          times.push(endTime - startTime);
        }

        const averageTime = times.reduce((a, b) => a + b, 0) / times.length;
        const throughput = (fileSize * fileCount) / (averageTime / 1000); // bytes per second

        performanceMetrics.fileOperations.smallFileUpload = averageTime;
        performanceMetrics.fileOperations.smallFileThroughput = throughput;

        expect(averageTime).toBeLessThan(3000); // Average should be under 3 seconds

        console.log(
          `Small file upload - Avg: ${averageTime.toFixed(2)}ms, Throughput: ${(
            throughput / 1024
          ).toFixed(2)} KB/s`
        );
      },
      TEST_TIMEOUT
    );

    test(
      "should upload medium files within reasonable time",
      async () => {
        const fileSize = 1024 * 1024; // 1MB
        const fileCount = 3;
        const times = [];

        for (let i = 0; i < fileCount; i++) {
          const fileName = `medium-perf-${i}-${Date.now()}.bin`;
          const filePath = path.join("./test-files", fileName);
          const content = crypto.randomBytes(fileSize);
          fs.writeFileSync(filePath, content);

          const form = new FormData();
          form.append("file", fs.createReadStream(filePath));

          const startTime = Date.now();
          await axios.post(
            `${API_BASE_URL}/buckets/${bucketName}/files`,
            form,
            {
              headers: form.getHeaders(),
              maxContentLength: Infinity,
              maxBodyLength: Infinity,
            }
          );
          const endTime = Date.now();

          times.push(endTime - startTime);
        }

        const averageTime = times.reduce((a, b) => a + b, 0) / times.length;
        const throughput = (fileSize * fileCount) / (averageTime / 1000); // bytes per second

        performanceMetrics.fileOperations.mediumFileUpload = averageTime;
        performanceMetrics.fileOperations.mediumFileThroughput = throughput;

        expect(averageTime).toBeLessThan(15000); // Average should be under 15 seconds

        console.log(
          `Medium file upload - Avg: ${averageTime.toFixed(
            2
          )}ms, Throughput: ${(throughput / (1024 * 1024)).toFixed(2)} MB/s`
        );
      },
      TEST_TIMEOUT
    );

    test(
      "should handle concurrent uploads efficiently",
      async () => {
        const fileSize = 512 * 1024; // 512KB
        const concurrentUploads = 3;
        const filePaths = [];

        // Prepare files
        for (let i = 0; i < concurrentUploads; i++) {
          const fileName = `concurrent-perf-${i}-${Date.now()}.bin`;
          const filePath = path.join("./test-files", fileName);
          const content = crypto.randomBytes(fileSize);
          fs.writeFileSync(filePath, content);
          filePaths.push(filePath);
        }

        // Concurrent uploads
        const startTime = Date.now();
        const promises = filePaths.map((filePath) => {
          const form = new FormData();
          form.append("file", fs.createReadStream(filePath));

          return axios.post(
            `${API_BASE_URL}/buckets/${bucketName}/files`,
            form,
            {
              headers: form.getHeaders(),
              maxContentLength: Infinity,
              maxBodyLength: Infinity,
            }
          );
        });

        await Promise.all(promises);
        const endTime = Date.now();

        const totalTime = endTime - startTime;
        const totalSize = fileSize * concurrentUploads;
        const throughput = totalSize / (totalTime / 1000);

        performanceMetrics.fileOperations.concurrentUpload = totalTime;
        performanceMetrics.fileOperations.concurrentThroughput = throughput;

        expect(totalTime).toBeLessThan(20000); // Should complete within 20 seconds

        console.log(
          `Concurrent upload - Total: ${totalTime}ms, Throughput: ${(
            throughput /
            (1024 * 1024)
          ).toFixed(2)} MB/s`
        );
      },
      TEST_TIMEOUT
    );
  });

  describe("File Download Performance", () => {
    let testFiles = [];

    beforeAll(async () => {
      // Upload test files for download performance testing
      const fileSizes = [1024, 100 * 1024, 1024 * 1024]; // 1KB, 100KB, 1MB

      for (let i = 0; i < fileSizes.length; i++) {
        const size = fileSizes[i];
        const fileName = `download-perf-${size}-${Date.now()}.bin`;
        const filePath = path.join("./test-files", fileName);
        const content = crypto.randomBytes(size);
        fs.writeFileSync(filePath, content);

        const form = new FormData();
        form.append("file", fs.createReadStream(filePath));

        await axios.post(`${API_BASE_URL}/buckets/${bucketName}/files`, form, {
          headers: form.getHeaders(),
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        });

        testFiles.push({ name: fileName, size });
      }
    });

    test(
      "should download files efficiently",
      async () => {
        for (const testFile of testFiles) {
          const iterations = 3;
          const times = [];

          for (let i = 0; i < iterations; i++) {
            const startTime = Date.now();
            const response = await axios.get(
              `${API_BASE_URL}/buckets/${bucketName}/files/${testFile.name}/download`,
              { responseType: "arraybuffer" }
            );
            const endTime = Date.now();

            expect(response.status).toBe(200);
            expect(response.data.byteLength).toBe(testFile.size);
            times.push(endTime - startTime);
          }

          const averageTime = times.reduce((a, b) => a + b, 0) / times.length;
          const throughput = testFile.size / (averageTime / 1000);

          performanceMetrics.downloadOperations[`${testFile.size}B`] =
            averageTime;

          // Performance assertions based on file size
          if (testFile.size <= 1024) {
            expect(averageTime).toBeLessThan(2000); // Small files under 2 seconds
          } else if (testFile.size <= 100 * 1024) {
            expect(averageTime).toBeLessThan(5000); // Medium files under 5 seconds
          } else {
            expect(averageTime).toBeLessThan(10000); // Large files under 10 seconds
          }

          console.log(
            `Download ${testFile.size}B - Avg: ${averageTime.toFixed(
              2
            )}ms, Throughput: ${(throughput / 1024).toFixed(2)} KB/s`
          );
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle partial downloads efficiently",
      async () => {
        const testFile = testFiles.find((f) => f.size >= 100 * 1024); // Use at least 100KB file
        if (!testFile) {
          console.log("Skipping partial download test - no suitable file");
          return;
        }

        const ranges = [
          { start: 0, end: 1023 }, // First 1KB
          { start: 1024, end: 2047 }, // Second 1KB
          { start: testFile.size - 1024, end: testFile.size - 1 }, // Last 1KB
        ];

        for (const range of ranges) {
          const iterations = 3;
          const times = [];

          for (let i = 0; i < iterations; i++) {
            const startTime = Date.now();
            const response = await axios.get(
              `${API_BASE_URL}/buckets/${bucketName}/files/${testFile.name}/download`,
              {
                headers: { Range: `bytes=${range.start}-${range.end}` },
                responseType: "arraybuffer",
              }
            );
            const endTime = Date.now();

            expect(response.status).toBe(206);
            expect(response.data.byteLength).toBe(range.end - range.start + 1);
            times.push(endTime - startTime);
          }

          const averageTime = times.reduce((a, b) => a + b, 0) / times.length;
          expect(averageTime).toBeLessThan(2000); // Partial downloads should be fast

          console.log(
            `Partial download ${range.start}-${
              range.end
            } - Avg: ${averageTime.toFixed(2)}ms`
          );
        }
      },
      TEST_TIMEOUT
    );
  });

  describe("System Resource Usage", () => {
    test(
      "should maintain reasonable memory usage during operations",
      async () => {
        const initialMemory = process.memoryUsage();

        // Perform multiple operations
        const operations = [];

        // Create buckets
        for (let i = 0; i < 3; i++) {
          const bucketName = `memory-test-${i}-${Date.now()}`;
          operations.push(
            axios
              .post(`${API_BASE_URL}/buckets`, { bucketName })
              .then(() =>
                testResources.push({ type: "bucket", name: bucketName })
              )
          );
        }

        // Upload files
        for (let i = 0; i < 3; i++) {
          const fileName = `memory-test-${i}-${Date.now()}.bin`;
          const filePath = path.join("./test-files", fileName);
          const content = crypto.randomBytes(100 * 1024); // 100KB
          fs.writeFileSync(filePath, content);

          const form = new FormData();
          form.append("file", fs.createReadStream(filePath));

          operations.push(
            axios.post(`${API_BASE_URL}/buckets/${bucketName}/files`, form, {
              headers: form.getHeaders(),
            })
          );
        }

        await Promise.all(operations);

        const finalMemory = process.memoryUsage();
        const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;

        // Memory increase should be reasonable (less than 50MB for these operations)
        expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);

        console.log(
          `Memory usage increase: ${(memoryIncrease / (1024 * 1024)).toFixed(
            2
          )} MB`
        );
      },
      TEST_TIMEOUT
    );

    test(
      "should handle load testing gracefully",
      async () => {
        const concurrentRequests = 10;
        const requestsPerBatch = 5;
        const batches = Math.ceil(concurrentRequests / requestsPerBatch);

        let successCount = 0;
        let errorCount = 0;
        const responseTimes = [];

        for (let batch = 0; batch < batches; batch++) {
          const batchPromises = [];

          for (
            let i = 0;
            i < requestsPerBatch &&
            batch * requestsPerBatch + i < concurrentRequests;
            i++
          ) {
            const startTime = Date.now();
            batchPromises.push(
              axios
                .get(`${API_BASE_URL}/buckets`)
                .then((response) => {
                  const endTime = Date.now();
                  responseTimes.push(endTime - startTime);
                  successCount++;
                  return response;
                })
                .catch((error) => {
                  errorCount++;
                  throw error;
                })
            );
          }

          await Promise.allSettled(batchPromises);

          // Small delay between batches to avoid overwhelming the system
          if (batch < batches - 1) {
            await TestHelpers.wait(100);
          }
        }

        const averageResponseTime =
          responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
        const successRate = (successCount / concurrentRequests) * 100;

        performanceMetrics.bucketOperations.loadTestSuccess = successRate;
        performanceMetrics.bucketOperations.loadTestAvgTime =
          averageResponseTime;

        // At least 80% of requests should succeed
        expect(successRate).toBeGreaterThanOrEqual(80);

        // Average response time should be reasonable under load
        expect(averageResponseTime).toBeLessThan(5000);

        console.log(
          `Load test - Success rate: ${successRate.toFixed(
            1
          )}%, Avg response: ${averageResponseTime.toFixed(2)}ms`
        );
      },
      TEST_TIMEOUT
    );
  });
});
