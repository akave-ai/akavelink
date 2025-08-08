const AkaveIPCClient = require("../../index");
const TestHelpers = require("../utils/test-helpers");
const { spawn } = require("child_process");

// Mock child_process.spawn
jest.mock("child_process");

// Mock viem/accounts
jest.mock("viem/accounts", () => ({
  privateKeyToAccount: jest.fn(() => ({
    address: "0xMockAddress123",
  })),
}));

// Mock logger
jest.mock("../../logger", () => ({
  info: jest.fn(),
  debug: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
}));

describe("AkaveIPCClient", () => {
  let client;
  let mockSpawn;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create client instance
    client = new AkaveIPCClient("test-node-address", "0x1234567890abcdef");

    // Setup default mock spawn
    mockSpawn = TestHelpers.mockSpawn({
      stdout: "Command executed successfully",
      stderr: "",
      exitCode: 0,
    });
    spawn.mockImplementation(mockSpawn);
  });

  describe("Constructor", () => {
    test("should initialize with node address and private key", () => {
      expect(client.nodeAddress).toBe("test-node-address");
      expect(client.privateKey).toBe("1234567890abcdef");
      expect(client.address).toBe("0xMockAddress123");
    });

    test("should handle private key with 0x prefix", () => {
      const clientWithPrefix = new AkaveIPCClient(
        "test-node",
        "0xabcdef123456"
      );
      expect(clientWithPrefix.privateKey).toBe("abcdef123456");
    });

    test("should handle private key without 0x prefix", () => {
      const clientWithoutPrefix = new AkaveIPCClient(
        "test-node",
        "abcdef123456"
      );
      expect(clientWithoutPrefix.privateKey).toBe("abcdef123456");
    });
  });

  describe("executeCommand", () => {
    test("should execute command successfully", async () => {
      const mockOutput = "Test output";
      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          stdout: mockOutput,
          exitCode: 0,
        })
      );

      const result = await client.executeCommand(["ipc", "test", "command"]);

      expect(spawn).toHaveBeenCalledWith("akavecli", [
        "ipc",
        "test",
        "command",
      ]);
      expect(result).toBe(mockOutput);
    });

    test("should handle command with custom parser", async () => {
      const bucketOutput = "Bucket created: Name=test-bucket, Owner=0xTest";
      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          stdout: bucketOutput,
          exitCode: 0,
        })
      );

      const result = await client.executeCommand(
        ["ipc", "bucket", "create", "test-bucket"],
        "createBucket"
      );

      expect(result).toEqual({
        Name: "test-bucket",
        Owner: "0xTest",
      });
    });

    test("should handle command failure", async () => {
      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          stderr: "Command failed",
          exitCode: 1,
        })
      );

      await expect(
        client.executeCommand(["ipc", "test", "command"])
      ).rejects.toThrow();
    });

    test("should handle process error", async () => {
      const processError = new Error("Process spawn failed");
      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          error: processError,
        })
      );

      await expect(
        client.executeCommand(["ipc", "test", "command"])
      ).rejects.toThrow("Process spawn failed");
    });

    test("should handle JSON error responses", async () => {
      const errorResponse = JSON.stringify({
        error: "Invalid request",
        code: "VALIDATION_ERROR",
      });

      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          stdout: errorResponse,
          exitCode: 0,
        })
      );

      const result = await client.executeCommand(["ipc", "test", "command"]);
      expect(result).toEqual({
        error: "Invalid request",
        code: "VALIDATION_ERROR",
      });
    });
  });

  describe("parseOutput", () => {
    test("should parse JSON output", () => {
      const jsonOutput = '{"status": "success", "data": "test"}';
      const result = client.parseOutput(jsonOutput, "default");

      expect(result).toEqual({
        status: "success",
        data: "test",
      });
    });

    test("should return raw output for default parser", () => {
      const rawOutput = "Raw command output";
      const result = client.parseOutput(rawOutput, "default");

      expect(result).toBe(rawOutput);
    });

    test("should handle invalid JSON gracefully", () => {
      const invalidJson = "Not JSON output";
      const result = client.parseOutput(invalidJson, "default");

      expect(result).toBe(invalidJson);
    });
  });

  describe("parseBucketCreation", () => {
    test("should parse bucket creation output", () => {
      const output = "Bucket created: Name=test-bucket, Owner=0xTest, Size=0";
      const result = client.parseBucketCreation(output);

      expect(result).toEqual({
        Name: "test-bucket",
        Owner: "0xTest",
        Size: "0",
      });
    });

    test("should throw error for invalid format", () => {
      const invalidOutput = "Invalid bucket creation output";

      expect(() => {
        client.parseBucketCreation(invalidOutput);
      }).toThrow("Unexpected output format for bucket creation");
    });
  });

  describe("parseBucketList", () => {
    test("should parse bucket list output", () => {
      const output = `Bucket: Name=bucket1, Owner=0xTest1, Size=100
Bucket: Name=bucket2, Owner=0xTest2, Size=200`;

      const result = client.parseBucketList(output);

      expect(result).toEqual([
        { Name: "bucket1", Owner: "0xTest1", Size: "100" },
        { Name: "bucket2", Owner: "0xTest2", Size: "200" },
      ]);
    });

    test("should handle empty bucket list", () => {
      const output = "";
      const result = client.parseBucketList(output);

      expect(result).toEqual([]);
    });
  });

  describe("parseBucketView", () => {
    test("should parse bucket view output", () => {
      const output = "Bucket: Name=test-bucket, Owner=0xTest, Size=100";
      const result = client.parseBucketView(output);

      expect(result).toEqual({
        Name: "test-bucket",
        Owner: "0xTest",
        Size: "100",
      });
    });

    test("should throw error for invalid format", () => {
      const invalidOutput = "Invalid bucket view output";

      expect(() => {
        client.parseBucketView(invalidOutput);
      }).toThrow("Unexpected output format for bucket view");
    });
  });

  describe("parseBucketDeletion", () => {
    test("should parse bucket deletion output", () => {
      const output = "Bucket deleted: Name=test-bucket";
      const result = client.parseBucketDeletion(output);

      expect(result).toEqual({
        Name: "test-bucket",
      });
    });

    test("should throw error for invalid format", () => {
      const invalidOutput = "Invalid deletion output";

      expect(() => {
        client.parseBucketDeletion(invalidOutput);
      }).toThrow("Unexpected output format for bucket deletion");
    });

    test("should throw error for malformed deletion output", () => {
      const malformedOutput = "Bucket deleted: InvalidFormat";

      expect(() => {
        client.parseBucketDeletion(malformedOutput);
      }).toThrow("Invalid bucket deletion output format");
    });
  });

  describe("parseFileList", () => {
    test("should parse file list output", () => {
      const output = `File: Name=file1.txt, Size=100, Hash=hash1
File: Name=file2.txt, Size=200, Hash=hash2`;

      const result = client.parseFileList(output);

      expect(result).toEqual([
        { Name: "file1.txt", Size: "100", Hash: "hash1" },
        { Name: "file2.txt", Size: "200", Hash: "hash2" },
      ]);
    });

    test("should handle empty file list", () => {
      const output = "";
      const result = client.parseFileList(output);

      expect(result).toEqual([]);
    });
  });

  describe("parseFileInfo", () => {
    test("should parse file info output", () => {
      const output = "File: Name=test.txt, Size=100, Hash=testhash";
      const result = client.parseFileInfo(output);

      expect(result).toEqual({
        Name: "test.txt",
        Size: "100",
        Hash: "testhash",
      });
    });

    test("should throw error for invalid format", () => {
      const invalidOutput = "Invalid file info output";

      expect(() => {
        client.parseFileInfo(invalidOutput);
      }).toThrow("Unexpected output format for file info");
    });
  });

  describe("parseFileUpload", () => {
    test("should parse file upload output", () => {
      const output =
        "File uploaded successfully: Name=test.txt, Hash=uploadhash";
      const result = client.parseFileUpload(output);

      expect(result).toEqual({
        Name: "test.txt",
        Hash: "uploadhash",
      });
    });

    test("should handle multiline output with success message", () => {
      const output = `Some debug info
File uploaded successfully: Name=test.txt, Hash=uploadhash
More output`;

      const result = client.parseFileUpload(output);

      expect(result).toEqual({
        Name: "test.txt",
        Hash: "uploadhash",
      });
    });

    test("should throw error when upload fails", () => {
      const failureOutput = "Upload failed: Network error";

      expect(() => {
        client.parseFileUpload(failureOutput);
      }).toThrow("File upload failed: Upload failed: Network error");
    });
  });

  describe("parseFileDownload", () => {
    test("should return raw output for download", () => {
      const output = "Download completed";
      const result = client.parseFileDownload(output);

      expect(result).toBe(output);
    });
  });

  describe("Bucket Operations", () => {
    describe("createBucket", () => {
      test("should create bucket with correct arguments", async () => {
        const bucketOutput = "Bucket created: Name=test-bucket, Owner=0xTest";
        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: bucketOutput,
            exitCode: 0,
          })
        );

        const result = await client.createBucket("test-bucket");

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "bucket",
          "create",
          "test-bucket",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toEqual({
          Name: "test-bucket",
          Owner: "0xTest",
        });
      });
    });

    describe("deleteBucket", () => {
      test("should delete bucket with correct arguments", async () => {
        const deleteOutput = "Bucket deleted: Name=test-bucket";
        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: deleteOutput,
            exitCode: 0,
          })
        );

        const result = await client.deleteBucket("test-bucket");

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "bucket",
          "delete",
          "test-bucket",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toEqual({
          Name: "test-bucket",
        });
      });
    });

    describe("viewBucket", () => {
      test("should view bucket with correct arguments", async () => {
        const viewOutput = "Bucket: Name=test-bucket, Owner=0xTest, Size=100";
        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: viewOutput,
            exitCode: 0,
          })
        );

        const result = await client.viewBucket("test-bucket");

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "bucket",
          "view",
          "test-bucket",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toEqual({
          Name: "test-bucket",
          Owner: "0xTest",
          Size: "100",
        });
      });
    });

    describe("listBuckets", () => {
      test("should list buckets with correct arguments", async () => {
        const listOutput = `Bucket: Name=bucket1, Owner=0xTest1, Size=100
Bucket: Name=bucket2, Owner=0xTest2, Size=200`;

        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: listOutput,
            exitCode: 0,
          })
        );

        const result = await client.listBuckets();

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "bucket",
          "list",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toEqual([
          { Name: "bucket1", Owner: "0xTest1", Size: "100" },
          { Name: "bucket2", Owner: "0xTest2", Size: "200" },
        ]);
      });
    });
  });

  describe("File Operations", () => {
    describe("listFiles", () => {
      test("should list files with correct arguments", async () => {
        const listOutput = `File: Name=file1.txt, Size=100, Hash=hash1
File: Name=file2.txt, Size=200, Hash=hash2`;

        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: listOutput,
            exitCode: 0,
          })
        );

        const result = await client.listFiles("test-bucket");

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "file",
          "list",
          "test-bucket",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toEqual([
          { Name: "file1.txt", Size: "100", Hash: "hash1" },
          { Name: "file2.txt", Size: "200", Hash: "hash2" },
        ]);
      });
    });

    describe("getFileInfo", () => {
      test("should get file info with correct arguments", async () => {
        const infoOutput = "File: Name=test.txt, Size=100, Hash=testhash";
        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: infoOutput,
            exitCode: 0,
          })
        );

        const result = await client.getFileInfo("test-bucket", "test.txt");

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "file",
          "info",
          "test-bucket",
          "test.txt",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toEqual({
          Name: "test.txt",
          Size: "100",
          Hash: "testhash",
        });
      });
    });

    describe("uploadFile", () => {
      test("should upload file with correct arguments", async () => {
        const uploadOutput =
          "File uploaded successfully: Name=test.txt, Hash=uploadhash";
        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: uploadOutput,
            exitCode: 0,
          })
        );

        const result = await client.uploadFile(
          "test-bucket",
          "/path/to/test.txt"
        );

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "file",
          "upload",
          "test-bucket",
          "/path/to/test.txt",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toEqual({
          Name: "test.txt",
          Hash: "uploadhash",
        });
      });
    });

    describe("downloadFile", () => {
      test("should download file with correct arguments", async () => {
        const downloadOutput = "File downloaded successfully";
        spawn.mockImplementation(
          TestHelpers.mockSpawn({
            stdout: downloadOutput,
            exitCode: 0,
          })
        );

        const result = await client.downloadFile(
          "test-bucket",
          "test.txt",
          "/path/to/destination"
        );

        expect(spawn).toHaveBeenCalledWith("akavecli", [
          "ipc",
          "file",
          "download",
          "test-bucket",
          "test.txt",
          "/path/to/destination",
          "--node-address=test-node-address",
          "--private-key=1234567890abcdef",
        ]);

        expect(result).toBe(downloadOutput);
      });
    });
  });

  describe("Error Handling", () => {
    test("should handle parsing errors gracefully", async () => {
      const invalidOutput = "Invalid output format";
      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          stdout: invalidOutput,
          exitCode: 0,
        })
      );

      await expect(
        client.executeCommand(
          ["ipc", "bucket", "create", "test"],
          "createBucket"
        )
      ).rejects.toThrow();
    });

    test("should handle network timeouts", async () => {
      const timeoutError = new Error("ETIMEDOUT");
      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          error: timeoutError,
        })
      );

      await expect(client.createBucket("test-bucket")).rejects.toThrow(
        "ETIMEDOUT"
      );
    });

    test("should handle CLI command not found", async () => {
      const notFoundError = new Error("ENOENT");
      spawn.mockImplementation(
        TestHelpers.mockSpawn({
          error: notFoundError,
        })
      );

      await expect(client.listBuckets()).rejects.toThrow("ENOENT");
    });
  });
});
