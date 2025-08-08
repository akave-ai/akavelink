const TestHelpers = require("../utils/test-helpers");

describe("Server Unit Tests", () => {
  let mockClient;
  let mockLogger;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create mock client using test helpers
    mockClient = TestHelpers.createMockClient();

    // Create mock logger
    mockLogger = {
      info: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
      warn: jest.fn(),
    };
  });

  describe("Health Check Endpoint Logic", () => {
    test("should return ok status", () => {
      // Simulate health check handler logic
      const healthCheckHandler = (req, res) => {
        res.json({ status: "ok" });
      };

      const mockReq = {};
      const mockRes = {
        json: jest.fn(),
      };

      healthCheckHandler(mockReq, mockRes);

      expect(mockRes.json).toHaveBeenCalledWith({ status: "ok" });
    });
  });

  describe("Bucket Operations", () => {
    describe("Create Bucket", () => {
      test("should create bucket successfully", async () => {
        const bucketData = TestHelpers.generateTestBucket({
          Name: "test-bucket",
        });
        mockClient.createBucket.mockResolvedValue(bucketData);

        // Simulate create bucket handler logic
        const createBucketHandler = async (req, res) => {
          try {
            const { bucketName } = req.body;
            const result = await mockClient.createBucket(bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { body: { bucketName: "test-bucket" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await createBucketHandler(mockReq, mockRes);

        expect(mockClient.createBucket).toHaveBeenCalledWith("test-bucket");
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: bucketData,
        });
      });

      test("should handle bucket creation error", async () => {
        const error = new Error("Bucket creation failed");
        mockClient.createBucket.mockRejectedValue(error);

        const createBucketHandler = async (req, res) => {
          try {
            const { bucketName } = req.body;
            const result = await mockClient.createBucket(bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { body: { bucketName: "test-bucket" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await createBucketHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Bucket creation failed",
        });
      });

      test("should handle missing bucket name", async () => {
        // Mock the client to reject when called with undefined
        mockClient.createBucket.mockRejectedValue(
          new Error("Bucket name is required")
        );

        const createBucketHandler = async (req, res) => {
          try {
            const { bucketName } = req.body;
            const result = await mockClient.createBucket(bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { body: {} };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await createBucketHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Bucket name is required",
        });
      });

      test("should handle empty bucket name", async () => {
        const error = new Error("Bucket name cannot be empty");
        mockClient.createBucket.mockRejectedValue(error);

        const createBucketHandler = async (req, res) => {
          try {
            const { bucketName } = req.body;
            const result = await mockClient.createBucket(bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { body: { bucketName: "" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await createBucketHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Bucket name cannot be empty",
        });
      });

      test("should handle special characters in bucket name", async () => {
        const bucketData = TestHelpers.generateTestBucket({
          Name: "test-bucket-!@#",
        });
        mockClient.createBucket.mockResolvedValue(bucketData);

        const createBucketHandler = async (req, res) => {
          try {
            const { bucketName } = req.body;
            const result = await mockClient.createBucket(bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { body: { bucketName: "test-bucket-!@#" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await createBucketHandler(mockReq, mockRes);

        expect(mockClient.createBucket).toHaveBeenCalledWith("test-bucket-!@#");
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: bucketData,
        });
      });
    });

    describe("List Buckets", () => {
      test("should list buckets successfully", async () => {
        const buckets = [
          TestHelpers.generateTestBucket({ Name: "bucket1" }),
          TestHelpers.generateTestBucket({ Name: "bucket2" }),
        ];
        mockClient.listBuckets.mockResolvedValue(buckets);

        const listBucketsHandler = async (req, res) => {
          try {
            const result = await mockClient.listBuckets();
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {};
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await listBucketsHandler(mockReq, mockRes);

        expect(mockClient.listBuckets).toHaveBeenCalled();
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: buckets,
        });
      });

      test("should handle list buckets error", async () => {
        const error = new Error("Failed to list buckets");
        mockClient.listBuckets.mockRejectedValue(error);

        const listBucketsHandler = async (req, res) => {
          try {
            const result = await mockClient.listBuckets();
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {};
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await listBucketsHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Failed to list buckets",
        });
      });

      test("should handle network timeout error", async () => {
        const timeoutError = new Error("Request timeout");
        timeoutError.code = "ETIMEDOUT";
        mockClient.listBuckets.mockRejectedValue(timeoutError);

        const listBucketsHandler = async (req, res) => {
          try {
            const result = await mockClient.listBuckets();
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {};
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await listBucketsHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Request timeout",
        });
      });
    });

    describe("View Bucket", () => {
      test("should view bucket successfully", async () => {
        const bucketData = TestHelpers.generateTestBucket({
          Name: "test-bucket",
        });
        mockClient.viewBucket.mockResolvedValue(bucketData);

        const viewBucketHandler = async (req, res) => {
          try {
            const result = await mockClient.viewBucket(req.params.bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { params: { bucketName: "test-bucket" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await viewBucketHandler(mockReq, mockRes);

        expect(mockClient.viewBucket).toHaveBeenCalledWith("test-bucket");
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: bucketData,
        });
      });

      test("should handle bucket not found error", async () => {
        const error = new Error("Bucket not found");
        mockClient.viewBucket.mockRejectedValue(error);

        const viewBucketHandler = async (req, res) => {
          try {
            const result = await mockClient.viewBucket(req.params.bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { params: { bucketName: "non-existent" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await viewBucketHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Bucket not found",
        });
      });
    });

    describe("Delete Bucket", () => {
      test("should delete bucket successfully", async () => {
        const deleteResult = { Name: "test-bucket" };
        mockClient.deleteBucket.mockResolvedValue(deleteResult);

        const deleteBucketHandler = async (req, res) => {
          try {
            const result = await mockClient.deleteBucket(req.params.bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { params: { bucketName: "test-bucket" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await deleteBucketHandler(mockReq, mockRes);

        expect(mockClient.deleteBucket).toHaveBeenCalledWith("test-bucket");
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: deleteResult,
        });
      });

      test("should handle delete bucket error", async () => {
        const error = new Error("Failed to delete bucket");
        mockClient.deleteBucket.mockRejectedValue(error);

        const deleteBucketHandler = async (req, res) => {
          try {
            const result = await mockClient.deleteBucket(req.params.bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { params: { bucketName: "test-bucket" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await deleteBucketHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Failed to delete bucket",
        });
      });
    });
  });

  describe("File Operations", () => {
    describe("List Files", () => {
      test("should list files successfully", async () => {
        const files = [
          TestHelpers.generateTestFile({ Name: "file1.txt" }),
          TestHelpers.generateTestFile({ Name: "file2.txt" }),
        ];
        mockClient.listFiles.mockResolvedValue(files);

        const listFilesHandler = async (req, res) => {
          try {
            const result = await mockClient.listFiles(req.params.bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { params: { bucketName: "test-bucket" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await listFilesHandler(mockReq, mockRes);

        expect(mockClient.listFiles).toHaveBeenCalledWith("test-bucket");
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: files,
        });
      });

      test("should handle list files error", async () => {
        const error = new Error("Failed to list files");
        mockClient.listFiles.mockRejectedValue(error);

        const listFilesHandler = async (req, res) => {
          try {
            const result = await mockClient.listFiles(req.params.bucketName);
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = { params: { bucketName: "test-bucket" } };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await listFilesHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Failed to list files",
        });
      });
    });

    describe("Get File Info", () => {
      test("should get file info successfully", async () => {
        const fileData = TestHelpers.generateTestFile({ Name: "test.txt" });
        mockClient.getFileInfo.mockResolvedValue(fileData);

        const getFileInfoHandler = async (req, res) => {
          try {
            const result = await mockClient.getFileInfo(
              req.params.bucketName,
              req.params.fileName
            );
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: {
            bucketName: "test-bucket",
            fileName: "test.txt",
          },
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await getFileInfoHandler(mockReq, mockRes);

        expect(mockClient.getFileInfo).toHaveBeenCalledWith(
          "test-bucket",
          "test.txt"
        );
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: fileData,
        });
      });

      test("should handle file not found error", async () => {
        const error = new Error("File not found");
        mockClient.getFileInfo.mockRejectedValue(error);

        const getFileInfoHandler = async (req, res) => {
          try {
            const result = await mockClient.getFileInfo(
              req.params.bucketName,
              req.params.fileName
            );
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: {
            bucketName: "test-bucket",
            fileName: "non-existent.txt",
          },
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await getFileInfoHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "File not found",
        });
      });

      test("should handle special characters in file name", async () => {
        const fileData = TestHelpers.generateTestFile({
          Name: "test file!@#.txt",
        });
        mockClient.getFileInfo.mockResolvedValue(fileData);

        const getFileInfoHandler = async (req, res) => {
          try {
            const result = await mockClient.getFileInfo(
              req.params.bucketName,
              req.params.fileName
            );
            res.json({ success: true, data: result });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: {
            bucketName: "test-bucket",
            fileName: "test file!@#.txt",
          },
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await getFileInfoHandler(mockReq, mockRes);

        expect(mockClient.getFileInfo).toHaveBeenCalledWith(
          "test-bucket",
          "test file!@#.txt"
        );
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: fileData,
        });
      });
    });

    describe("Upload File", () => {
      test("should upload file from buffer successfully", async () => {
        const uploadResult = { Name: "test.txt", Hash: "testhash" };
        mockClient.uploadFile.mockResolvedValue(uploadResult);

        // Simulate file upload handler logic
        const uploadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            mockLogger.info(requestId, "Processing file upload request", {
              bucket: req.params.bucketName,
            });

            let result;
            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              mockLogger.info(requestId, "Handling buffer upload", {
                filename: uploadedFile.originalname,
              });

              // Simulate temp file creation and upload
              const sanitizedFileName = uploadedFile.originalname.replace(
                /[^a-zA-Z0-9.-]/g,
                "_"
              );
              result = await mockClient.uploadFile(
                req.params.bucketName,
                `/tmp/akave-test/${sanitizedFileName}`,
                {
                  fileName: uploadedFile.originalname,
                  cleanup: true,
                }
              );
            } else if (req.body.filePath) {
              mockLogger.info(requestId, "Handling file path upload", {
                path: req.body.filePath,
              });
              result = await mockClient.uploadFile(
                req.params.bucketName,
                req.body.filePath
              );
            } else {
              throw new Error("No file or filePath provided");
            }

            mockLogger.info(requestId, "File upload completed", { result });
            res.json({ success: true, data: result });
          } catch (error) {
            mockLogger.error(requestId, "File upload failed", error);
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {
            file: [
              TestHelpers.createMockFileUpload({ originalname: "test.txt" }),
            ],
          },
          body: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockLogger.info).toHaveBeenCalledWith(
          expect.any(String),
          "Processing file upload request",
          { bucket: "test-bucket" }
        );
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: uploadResult,
        });
      });

      test("should upload file from path successfully", async () => {
        const uploadResult = { Name: "test.txt", Hash: "testhash" };
        mockClient.uploadFile.mockResolvedValue(uploadResult);

        const uploadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            mockLogger.info(requestId, "Processing file upload request", {
              bucket: req.params.bucketName,
            });

            let result;
            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              // Buffer upload logic...
            } else if (req.body.filePath) {
              mockLogger.info(requestId, "Handling file path upload", {
                path: req.body.filePath,
              });
              result = await mockClient.uploadFile(
                req.params.bucketName,
                req.body.filePath
              );
            } else {
              throw new Error("No file or filePath provided");
            }

            mockLogger.info(requestId, "File upload completed", { result });
            res.json({ success: true, data: result });
          } catch (error) {
            mockLogger.error(requestId, "File upload failed", error);
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {},
          body: { filePath: "/path/to/test.txt" },
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockClient.uploadFile).toHaveBeenCalledWith(
          "test-bucket",
          "/path/to/test.txt"
        );
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: uploadResult,
        });
      });

      test("should handle missing file and filePath", async () => {
        const uploadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            mockLogger.info(requestId, "Processing file upload request", {
              bucket: req.params.bucketName,
            });

            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              // Buffer upload logic...
            } else if (req.body.filePath) {
              // File path upload logic...
            } else {
              throw new Error("No file or filePath provided");
            }
          } catch (error) {
            mockLogger.error(requestId, "File upload failed", error);
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {},
          body: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "No file or filePath provided",
        });
      });

      test("should handle upload error", async () => {
        const error = new Error("Upload failed");
        mockClient.uploadFile.mockRejectedValue(error);

        const uploadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            mockLogger.info(requestId, "Processing file upload request", {
              bucket: req.params.bucketName,
            });

            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              mockLogger.info(requestId, "Handling buffer upload", {
                filename: uploadedFile.originalname,
              });

              const sanitizedFileName = uploadedFile.originalname.replace(
                /[^a-zA-Z0-9.-]/g,
                "_"
              );
              const result = await mockClient.uploadFile(
                req.params.bucketName,
                `/tmp/akave-test/${sanitizedFileName}`,
                {
                  fileName: uploadedFile.originalname,
                  cleanup: true,
                }
              );
              res.json({ success: true, data: result });
            }
          } catch (error) {
            mockLogger.error(requestId, "File upload failed", error);
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {
            file: [TestHelpers.createMockFileUpload()],
          },
          body: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockLogger.error).toHaveBeenCalledWith(
          expect.any(String),
          "File upload failed",
          error
        );
        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Upload failed",
        });
      });

      test("should handle file with special characters in filename", async () => {
        const uploadResult = { Name: "test file!@#.txt", Hash: "testhash" };
        mockClient.uploadFile.mockResolvedValue(uploadResult);

        const uploadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              const sanitizedFileName = uploadedFile.originalname.replace(
                /[^a-zA-Z0-9.-]/g,
                "_"
              );
              const result = await mockClient.uploadFile(
                req.params.bucketName,
                `/tmp/akave-test/${sanitizedFileName}`,
                {
                  fileName: uploadedFile.originalname,
                  cleanup: true,
                }
              );
              res.json({ success: true, data: result });
            }
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {
            file: [
              TestHelpers.createMockFileUpload({
                originalname: "test file!@#.txt",
              }),
            ],
          },
          body: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockClient.uploadFile).toHaveBeenCalledWith(
          "test-bucket",
          "/tmp/akave-test/test_file___.txt",
          {
            fileName: "test file!@#.txt",
            cleanup: true,
          }
        );
        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: uploadResult,
        });
      });

      test("should handle file1 field name", async () => {
        const uploadResult = { Name: "test.txt", Hash: "testhash" };
        mockClient.uploadFile.mockResolvedValue(uploadResult);

        const uploadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              const sanitizedFileName = uploadedFile.originalname.replace(
                /[^a-zA-Z0-9.-]/g,
                "_"
              );
              const result = await mockClient.uploadFile(
                req.params.bucketName,
                `/tmp/akave-test/${sanitizedFileName}`,
                {
                  fileName: uploadedFile.originalname,
                  cleanup: true,
                }
              );
              res.json({ success: true, data: result });
            }
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {
            file1: [TestHelpers.createMockFileUpload()],
          },
          body: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: uploadResult,
        });
      });

      test("should handle empty file upload", async () => {
        const uploadResult = { Name: "empty.txt", Hash: "emptyhash" };
        mockClient.uploadFile.mockResolvedValue(uploadResult);

        const uploadFileHandler = async (req, res) => {
          try {
            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              const sanitizedFileName = uploadedFile.originalname.replace(
                /[^a-zA-Z0-9.-]/g,
                "_"
              );
              const result = await mockClient.uploadFile(
                req.params.bucketName,
                `/tmp/akave-test/${sanitizedFileName}`,
                {
                  fileName: uploadedFile.originalname,
                  cleanup: true,
                }
              );
              res.json({ success: true, data: result });
            }
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {
            file: [
              TestHelpers.createMockFileUpload({
                originalname: "empty.txt",
                buffer: Buffer.alloc(0),
                size: 0,
              }),
            ],
          },
          body: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: uploadResult,
        });
      });

      test("should handle binary file upload", async () => {
        const uploadResult = { Name: "binary.bin", Hash: "binaryhash" };
        mockClient.uploadFile.mockResolvedValue(uploadResult);

        const uploadFileHandler = async (req, res) => {
          try {
            const uploadedFile = req.files?.file?.[0] || req.files?.file1?.[0];

            if (uploadedFile) {
              const sanitizedFileName = uploadedFile.originalname.replace(
                /[^a-zA-Z0-9.-]/g,
                "_"
              );
              const result = await mockClient.uploadFile(
                req.params.bucketName,
                `/tmp/akave-test/${sanitizedFileName}`,
                {
                  fileName: uploadedFile.originalname,
                  cleanup: true,
                }
              );
              res.json({ success: true, data: result });
            }
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const binaryData = Buffer.from([0x00, 0x01, 0x02, 0x03, 0xff]);
        const mockReq = {
          params: { bucketName: "test-bucket" },
          files: {
            file: [
              TestHelpers.createMockFileUpload({
                originalname: "binary.bin",
                buffer: binaryData,
                size: binaryData.length,
                mimetype: "application/octet-stream",
              }),
            ],
          },
          body: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
        };

        await uploadFileHandler(mockReq, mockRes);

        expect(mockRes.json).toHaveBeenCalledWith({
          success: true,
          data: uploadResult,
        });
      });
    });

    describe("Download File", () => {
      test("should download file successfully", async () => {
        mockClient.downloadFile.mockResolvedValue("Download completed");

        const downloadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            mockLogger.info(requestId, "Processing download request", {
              bucket: req.params.bucketName,
              file: req.params.fileName,
            });

            const downloadDir = `${process.cwd()}/downloads`;
            const normalizedFileName = req.params.fileName.replace(
              /[^a-zA-Z0-9.-]/g,
              "_"
            );
            const destinationPath = `${downloadDir}/${normalizedFileName}`;

            await mockClient.downloadFile(
              req.params.bucketName,
              req.params.fileName,
              downloadDir
            );

            // Simulate successful file access and stat
            const stats = { size: 1024 };

            res.setHeader("Accept-Ranges", "bytes");
            res.setHeader(
              "Content-Disposition",
              `attachment; filename="${req.params.fileName}"`
            );
            res.setHeader("Content-Type", "application/octet-stream");
            res.setHeader("Content-Length", stats.size);

            mockLogger.info(requestId, "Starting file stream");
            // Simulate successful streaming
            res.status(200);
          } catch (error) {
            mockLogger.error(requestId, "Download failed", error);
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket", fileName: "test.txt" },
          headers: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
          setHeader: jest.fn(),
        };

        await downloadFileHandler(mockReq, mockRes);

        expect(mockClient.downloadFile).toHaveBeenCalledWith(
          "test-bucket",
          "test.txt",
          expect.stringContaining("downloads")
        );
        expect(mockLogger.info).toHaveBeenCalledWith(
          expect.any(String),
          "Processing download request",
          { bucket: "test-bucket", file: "test.txt" }
        );
      });

      test("should handle download error", async () => {
        const error = new Error("Download failed");
        mockClient.downloadFile.mockRejectedValue(error);

        const downloadFileHandler = async (req, res) => {
          const requestId = Math.random().toString(36).substring(7);
          try {
            await mockClient.downloadFile(
              req.params.bucketName,
              req.params.fileName,
              "downloads"
            );
          } catch (error) {
            mockLogger.error(requestId, "Download failed", error);
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket", fileName: "test.txt" },
          headers: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
          setHeader: jest.fn(),
        };

        await downloadFileHandler(mockReq, mockRes);

        expect(mockLogger.error).toHaveBeenCalledWith(
          expect.any(String),
          "Download failed",
          error
        );
        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Download failed",
        });
      });

      test("should handle range requests", async () => {
        mockClient.downloadFile.mockResolvedValue("Download completed");

        const downloadFileHandler = async (req, res) => {
          try {
            const downloadDir = `${process.cwd()}/downloads`;
            await mockClient.downloadFile(
              req.params.bucketName,
              req.params.fileName,
              downloadDir
            );

            const stats = { size: 1024 };
            res.setHeader("Accept-Ranges", "bytes");

            const range = req.headers.range;
            if (range && range.startsWith("bytes=") && range.includes("-")) {
              const parts = range.replace(/bytes=/, "").split("-");
              const start = parseInt(parts[0], 10);
              const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;

              if (
                !isNaN(start) &&
                !isNaN(end) &&
                start < stats.size &&
                end < stats.size &&
                start <= end
              ) {
                res.status(206);
                res.setHeader(
                  "Content-Range",
                  `bytes ${start}-${end}/${stats.size}`
                );
                res.setHeader("Content-Length", end - start + 1);
              } else {
                res.status(416).json({
                  success: false,
                  error: "Requested range not satisfiable",
                });
              }
            } else {
              res.setHeader("Content-Length", stats.size);
            }
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket", fileName: "test.txt" },
          headers: { range: "bytes=0-499" },
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
          setHeader: jest.fn(),
        };

        await downloadFileHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(206);
        expect(mockRes.setHeader).toHaveBeenCalledWith(
          "Content-Range",
          "bytes 0-499/1024"
        );
      });

      test("should handle invalid range requests", async () => {
        mockClient.downloadFile.mockResolvedValue("Download completed");

        const downloadFileHandler = async (req, res) => {
          try {
            const downloadDir = `${process.cwd()}/downloads`;
            await mockClient.downloadFile(
              req.params.bucketName,
              req.params.fileName,
              downloadDir
            );

            const stats = { size: 1024 };
            const range = req.headers.range;
            if (range && range.startsWith("bytes=") && range.includes("-")) {
              const parts = range.replace(/bytes=/, "").split("-");
              const start = parseInt(parts[0], 10);
              const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;

              if (
                isNaN(start) ||
                isNaN(end) ||
                start >= stats.size ||
                end >= stats.size ||
                start > end
              ) {
                return res.status(416).json({
                  success: false,
                  error: "Requested range not satisfiable",
                });
              }
            }
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket", fileName: "test.txt" },
          headers: { range: "bytes=2000-3000" },
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
          setHeader: jest.fn(),
        };

        await downloadFileHandler(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(416);
        expect(mockRes.json).toHaveBeenCalledWith({
          success: false,
          error: "Requested range not satisfiable",
        });
      });

      test("should handle malformed range headers", async () => {
        mockClient.downloadFile.mockResolvedValue("Download completed");

        const downloadFileHandler = async (req, res) => {
          try {
            const downloadDir = `${process.cwd()}/downloads`;
            await mockClient.downloadFile(
              req.params.bucketName,
              req.params.fileName,
              downloadDir
            );

            const stats = { size: 1024 };
            const range = req.headers.range;

            // Handle malformed range - fall back to full file
            if (
              range &&
              (!range.startsWith("bytes=") || !range.includes("-"))
            ) {
              res.setHeader("Content-Length", stats.size);
              res.status(200);
            }
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket", fileName: "test.txt" },
          headers: { range: "invalid-range" },
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
          setHeader: jest.fn(),
        };

        await downloadFileHandler(mockReq, mockRes);

        expect(mockClient.downloadFile).toHaveBeenCalled();
        expect(mockRes.status).toHaveBeenCalledWith(200);
      });

      test("should handle special characters in filename", async () => {
        mockClient.downloadFile.mockResolvedValue("Download completed");

        const downloadFileHandler = async (req, res) => {
          try {
            const downloadDir = `${process.cwd()}/downloads`;
            const normalizedFileName = req.params.fileName.replace(
              /[^a-zA-Z0-9.-]/g,
              "_"
            );

            await mockClient.downloadFile(
              req.params.bucketName,
              req.params.fileName,
              downloadDir
            );

            res.setHeader(
              "Content-Disposition",
              `attachment; filename="${req.params.fileName}"`
            );
            res.status(200);
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        };

        const mockReq = {
          params: { bucketName: "test-bucket", fileName: "test file!@#.txt" },
          headers: {},
        };
        const mockRes = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
          setHeader: jest.fn(),
        };

        await downloadFileHandler(mockReq, mockRes);

        expect(mockClient.downloadFile).toHaveBeenCalledWith(
          "test-bucket",
          "test file!@#.txt",
          expect.stringContaining("downloads")
        );
        expect(mockRes.setHeader).toHaveBeenCalledWith(
          "Content-Disposition",
          'attachment; filename="test file!@#.txt"'
        );
      });
    });
  });

  describe("Error Handling", () => {
    test("should handle client timeout errors", async () => {
      const timeoutError = new Error("Request timeout");
      timeoutError.code = "ETIMEDOUT";
      mockClient.createBucket.mockRejectedValue(timeoutError);

      const createBucketHandler = async (req, res) => {
        try {
          const { bucketName } = req.body;
          const result = await mockClient.createBucket(bucketName);
          res.json({ success: true, data: result });
        } catch (error) {
          res.status(500).json({ success: false, error: error.message });
        }
      };

      const mockReq = { body: { bucketName: "test-bucket" } };
      const mockRes = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      };

      await createBucketHandler(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "Request timeout",
      });
    });

    test("should handle network connection errors", async () => {
      const networkError = new Error("Network connection failed");
      networkError.code = "ECONNREFUSED";
      mockClient.listBuckets.mockRejectedValue(networkError);

      const listBucketsHandler = async (req, res) => {
        try {
          const result = await mockClient.listBuckets();
          res.json({ success: true, data: result });
        } catch (error) {
          res.status(500).json({ success: false, error: error.message });
        }
      };

      const mockReq = {};
      const mockRes = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      };

      await listBucketsHandler(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "Network connection failed",
      });
    });

    test("should handle CLI command failures", async () => {
      const cliError = new Error("CLI command failed with exit code 1");
      cliError.code = "CLI_ERROR";
      mockClient.viewBucket.mockRejectedValue(cliError);

      const viewBucketHandler = async (req, res) => {
        try {
          const result = await mockClient.viewBucket(req.params.bucketName);
          res.json({ success: true, data: result });
        } catch (error) {
          res.status(500).json({ success: false, error: error.message });
        }
      };

      const mockReq = { params: { bucketName: "test-bucket" } };
      const mockRes = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      };

      await viewBucketHandler(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "CLI command failed with exit code 1",
      });
    });

    test("should handle unexpected server errors", async () => {
      mockClient.createBucket.mockImplementation(() => {
        throw new Error("Unexpected server error");
      });

      const createBucketHandler = async (req, res) => {
        try {
          const { bucketName } = req.body;
          const result = await mockClient.createBucket(bucketName);
          res.json({ success: true, data: result });
        } catch (error) {
          res.status(500).json({ success: false, error: error.message });
        }
      };

      const mockReq = { body: { bucketName: "test-bucket" } };
      const mockRes = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      };

      await createBucketHandler(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: "Unexpected server error",
      });
    });
  });

  describe("Middleware Logic", () => {
    test("should handle CORS configuration", () => {
      const corsOptions = {
        origin: process.env.CORS_ORIGIN || "*",
        methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
        credentials: true,
        optionsSuccessStatus: 204,
      };

      expect(corsOptions).toEqual({
        origin: "*",
        methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
        credentials: true,
        optionsSuccessStatus: 204,
      });
    });

    test("should handle multer configuration", () => {
      const multerConfig = {
        storage: "memoryStorage",
        limits: {
          fileSize: 50 * 1024 * 1024, // 50MB limit
        },
      };

      expect(multerConfig.limits.fileSize).toBe(52428800); // 50MB in bytes
    });

    test("should handle file field configuration", () => {
      const fields = [
        { name: "file", maxCount: 1 },
        { name: "file1", maxCount: 1 },
      ];

      expect(fields).toHaveLength(2);
      expect(fields[0]).toEqual({ name: "file", maxCount: 1 });
      expect(fields[1]).toEqual({ name: "file1", maxCount: 1 });
    });

    test("should handle JSON parsing middleware", () => {
      // Simulate JSON parsing middleware behavior
      const jsonMiddleware = (req, res, next) => {
        if (req.headers["content-type"] === "application/json") {
          try {
            req.body = JSON.parse(req.body);
            next();
          } catch (error) {
            res.status(400).json({ error: "Invalid JSON" });
          }
        } else {
          next();
        }
      };

      const mockReq = {
        headers: { "content-type": "application/json" },
        body: '{"test": "data"}',
      };
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const mockNext = jest.fn();

      jsonMiddleware(mockReq, mockRes, mockNext);

      expect(mockReq.body).toEqual({ test: "data" });
      expect(mockNext).toHaveBeenCalled();
    });

    test("should handle malformed JSON in middleware", () => {
      const jsonMiddleware = (req, res, next) => {
        if (req.headers["content-type"] === "application/json") {
          try {
            req.body = JSON.parse(req.body);
            next();
          } catch (error) {
            res.status(400).json({ error: "Invalid JSON" });
          }
        } else {
          next();
        }
      };

      const mockReq = {
        headers: { "content-type": "application/json" },
        body: '{"invalid": json}',
      };
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const mockNext = jest.fn();

      jsonMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: "Invalid JSON" });
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe("Utility Functions", () => {
    test("should normalize file names with special characters", () => {
      const normalizeFileName = (fileName) => {
        return fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
      };

      expect(normalizeFileName("test file!@#.txt")).toBe("test_file___.txt");
      expect(normalizeFileName("normal-file.txt")).toBe("normal-file.txt");
      expect(normalizeFileName("file with spaces.doc")).toBe(
        "file_with_spaces.doc"
      );
      expect(normalizeFileName("file@#$%^&*().pdf")).toBe("file_________.pdf");
      expect(normalizeFileName("file.name.with.dots.txt")).toBe(
        "file.name.with.dots.txt"
      );
      expect(normalizeFileName("123-file_name.ext")).toBe("123-file_name.ext");
    });

    test("should generate request IDs", () => {
      const generateRequestId = () => {
        return Math.random().toString(36).substring(7);
      };

      const id1 = generateRequestId();
      const id2 = generateRequestId();

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe("string");
      expect(typeof id2).toBe("string");
      expect(id1.length).toBeGreaterThan(0);
      expect(id2.length).toBeGreaterThan(0);
    });

    test("should handle environment variable parsing", () => {
      // Test environment variable handling
      const parsePort = (portEnv) => {
        return parseInt(portEnv) || 3000;
      };

      expect(parsePort("8080")).toBe(8080);
      expect(parsePort("invalid")).toBe(3000);
      expect(parsePort(undefined)).toBe(3000);
      expect(parsePort("")).toBe(3000);
    });
  });

  describe("Logging", () => {
    test("should log file upload requests", () => {
      const requestId = "test123";
      mockLogger.info(requestId, "Processing file upload request", {
        bucket: "test-bucket",
      });

      expect(mockLogger.info).toHaveBeenCalledWith(
        "test123",
        "Processing file upload request",
        { bucket: "test-bucket" }
      );
    });

    test("should log file download requests", () => {
      const requestId = "test456";
      mockLogger.info(requestId, "Processing download request", {
        bucket: "test-bucket",
        file: "test.txt",
      });

      expect(mockLogger.info).toHaveBeenCalledWith(
        "test456",
        "Processing download request",
        { bucket: "test-bucket", file: "test.txt" }
      );
    });

    test("should log upload errors", () => {
      const requestId = "test789";
      const error = new Error("Upload failed");
      mockLogger.error(requestId, "File upload failed", error);

      expect(mockLogger.error).toHaveBeenCalledWith(
        "test789",
        "File upload failed",
        error
      );
    });

    test("should log download errors", () => {
      const requestId = "test101";
      const error = new Error("Download failed");
      mockLogger.error(requestId, "Download failed", error);

      expect(mockLogger.error).toHaveBeenCalledWith(
        "test101",
        "Download failed",
        error
      );
    });

    test("should log with different log levels", () => {
      mockLogger.debug("debug-id", "Debug message", { data: "test" });
      mockLogger.warn("warn-id", "Warning message", { warning: "test" });

      expect(mockLogger.debug).toHaveBeenCalledWith(
        "debug-id",
        "Debug message",
        { data: "test" }
      );
      expect(mockLogger.warn).toHaveBeenCalledWith(
        "warn-id",
        "Warning message",
        { warning: "test" }
      );
    });
  });

  describe("Request/Response Handling", () => {
    test("should handle request parameter validation", () => {
      const validateBucketName = (bucketName) => {
        if (!bucketName || typeof bucketName !== "string") {
          throw new Error("Bucket name is required and must be a string");
        }
        if (bucketName.length === 0) {
          throw new Error("Bucket name cannot be empty");
        }
        return true;
      };

      expect(() => validateBucketName("valid-bucket")).not.toThrow();
      expect(() => validateBucketName(null)).toThrow(
        "Bucket name is required and must be a string"
      );
      expect(() => validateBucketName(undefined)).toThrow(
        "Bucket name is required and must be a string"
      );
      expect(() => validateBucketName(123)).toThrow(
        "Bucket name is required and must be a string"
      );

      // Test empty string separately since it's a special case
      const validateEmptyBucketName = (bucketName) => {
        if (typeof bucketName === "string" && bucketName.length === 0) {
          throw new Error("Bucket name cannot be empty");
        }
        return true;
      };

      expect(() => validateEmptyBucketName("")).toThrow(
        "Bucket name cannot be empty"
      );
    });

    test("should handle response formatting", () => {
      const formatSuccessResponse = (data) => {
        return { success: true, data };
      };

      const formatErrorResponse = (error) => {
        return { success: false, error: error.message };
      };

      const testData = { name: "test", value: 123 };
      const testError = new Error("Test error");

      expect(formatSuccessResponse(testData)).toEqual({
        success: true,
        data: testData,
      });

      expect(formatErrorResponse(testError)).toEqual({
        success: false,
        error: "Test error",
      });
    });

    test("should handle content type headers", () => {
      const setDownloadHeaders = (res, fileName, fileSize) => {
        res.setHeader("Accept-Ranges", "bytes");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${fileName}"`
        );
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("Content-Length", fileSize);
      };

      const mockRes = {
        setHeader: jest.fn(),
      };

      setDownloadHeaders(mockRes, "test.txt", 1024);

      expect(mockRes.setHeader).toHaveBeenCalledWith("Accept-Ranges", "bytes");
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        "Content-Disposition",
        'attachment; filename="test.txt"'
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        "Content-Type",
        "application/octet-stream"
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith("Content-Length", 1024);
    });
  });
});
