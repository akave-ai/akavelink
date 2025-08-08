const axios = require("axios");
const fs = require("fs");
const crypto = require("crypto");
const { v4: uuidv4 } = require("uuid");
const FormData = require("form-data");
const path = require("path");

const API_BASE_URL = process.env.API_URL || "http://localhost:8000";
const TEST_TIMEOUT = 30000; // 30 seconds

describe("Bucket Operations", () => {
  let bucketName;
  let tempFileName;
  let tempFilePath;
  let testResources = [];

  beforeAll(() => {
    // Create test directory if it doesn't exist
    if (!fs.existsSync("./test-files")) {
      fs.mkdirSync("./test-files");
    }
    bucketName = `test-${Math.random().toString(36).substring(7)}`;
  });

  test(
    "should create a new bucket",
    async () => {
      try {
        const response = await axios.post(`${API_BASE_URL}/buckets`, {
          bucketName,
        });
        expect(response.data.success).toBe(true);
        expect(response.data.data.Name).toBe(bucketName);
        testResources.push({ type: "bucket", name: bucketName });
      } catch (error) {
        console.error(
          "Bucket creation failed:",
          error.response?.data || error.message
        );
        throw error;
      }
    },
    TEST_TIMEOUT
  );

  test(
    "should list buckets",
    async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/buckets`);
        expect(response.data.success).toBe(true);
        expect(Array.isArray(response.data.data)).toBe(true);
        expect(
          response.data.data.some((bucket) => bucket.Name === bucketName)
        ).toBe(true);
      } catch (error) {
        console.error(
          "Bucket listing failed:",
          error.response?.data || error.message
        );
        throw error;
      }
    },
    TEST_TIMEOUT
  );

  test(
    "should upload and download file",
    async () => {
      try {
        // Create test file
        tempFileName = `test_${Date.now()}_${uuidv4().replace(/-/g, "_")}.bin`;
        tempFilePath = path.join("./test-files", tempFileName);

        // Create test file with random data
        fs.writeFileSync(tempFilePath, crypto.randomBytes(1024));
        testResources.push({ type: "file", path: tempFilePath });

        // Upload
        const form = new FormData();
        form.append("file", fs.createReadStream(tempFilePath));

        const uploadResponse = await axios.post(
          `${API_BASE_URL}/buckets/${bucketName}/files`,
          form,
          {
            headers: form.getHeaders(),
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
          }
        );
        expect(uploadResponse.data.success).toBe(true);

        // Wait a bit for the file to be available
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // Download and verify
        const downloadResponse = await axios.get(
          `${API_BASE_URL}/buckets/${bucketName}/files/${tempFileName}/download`,
          { responseType: "arraybuffer" }
        );

        const downloadedContent = Buffer.from(downloadResponse.data);
        const originalContent = fs.readFileSync(tempFilePath);
        expect(downloadedContent).toEqual(originalContent);
      } catch (error) {
        console.error(
          "File upload/download failed:",
          error.response?.data || error.message
        );
        throw error;
      }
    },
    TEST_TIMEOUT
  );

  describe("Error Handling", () => {
    test(
      "should handle duplicate bucket creation gracefully",
      async () => {
        try {
          await axios.post(`${API_BASE_URL}/buckets`, {
            bucketName,
          });
          fail("Expected duplicate bucket creation to fail");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
          expect(error.response.status).toBeLessThan(500);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle invalid bucket operations gracefully",
      async () => {
        const nonExistentBucket = "non-existent-bucket-12345";

        try {
          await axios.get(`${API_BASE_URL}/buckets/${nonExistentBucket}`);
          fail("Expected request to fail for non-existent bucket");
        } catch (error) {
          expect(error.response.status).toBe(404);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle file upload errors gracefully",
      async () => {
        // Test with empty form data
        const form = new FormData();

        try {
          await axios.post(
            `${API_BASE_URL}/buckets/${bucketName}/files`,
            form,
            {
              headers: form.getHeaders(),
            }
          );
          fail("Expected file upload to fail with empty form");
        } catch (error) {
          expect(error.response.status).toBeGreaterThanOrEqual(400);
        }
      },
      TEST_TIMEOUT
    );

    test(
      "should handle download errors gracefully",
      async () => {
        const nonExistentFile = "non-existent-file.txt";

        try {
          await axios.get(
            `${API_BASE_URL}/buckets/${bucketName}/files/${nonExistentFile}/download`
          );
          fail("Expected download to fail for non-existent file");
        } catch (error) {
          expect(error.response.status).toBe(404);
        }
      },
      TEST_TIMEOUT
    );
  });

  afterAll(async () => {
    // Enhanced cleanup with resource isolation
    await integrationUtils.cleanup([
      { type: "file", path: "./test-files" },
      ...testResources,
    ]);
  });
});
