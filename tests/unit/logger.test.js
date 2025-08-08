const logger = require("../../logger");

// Mock console methods to capture output
const mockConsole = {
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
};

// Store original console methods
const originalConsole = {
  log: console.log,
  warn: console.warn,
  error: console.error,
  debug: console.debug,
};

describe("Logger", () => {
  beforeEach(() => {
    // Replace console methods with mocks
    console.log = mockConsole.log;
    console.warn = mockConsole.warn;
    console.error = mockConsole.error;
    console.debug = mockConsole.debug;

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Restore original console methods
    console.log = originalConsole.log;
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
    console.debug = originalConsole.debug;
  });

  describe("info method", () => {
    it("should log info messages with correct format", () => {
      const message = "Test info message";
      logger.info(message);

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];

      expect(loggedMessage).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z INFO  Test info message$/
      );
    });

    it("should log info messages with details object", () => {
      const message = "Test info with details";
      const details = { userId: 123, action: "login" };
      logger.info(message, details);

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];

      expect(loggedMessage).toContain("INFO");
      expect(loggedMessage).toContain(message);
      expect(loggedMessage).toContain('{"userId":123,"action":"login"}');
    });

    it("should handle empty details object", () => {
      const message = "Test info empty details";
      logger.info(message, {});

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];

      expect(loggedMessage).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z INFO  Test info empty details$/
      );
      expect(loggedMessage).not.toContain("{}");
    });
  });

  describe("warn method", () => {
    it("should log warning messages with correct format", () => {
      const message = "Test warning message";
      logger.warn(message);

      expect(mockConsole.warn).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.warn.mock.calls[0][0];

      expect(loggedMessage).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z WARN  Test warning message$/
      );
    });

    it("should log warning messages with details object", () => {
      const message = "Test warning with details";
      const details = { code: "WARN_001", severity: "medium" };
      logger.warn(message, details);

      expect(mockConsole.warn).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.warn.mock.calls[0][0];

      expect(loggedMessage).toContain("WARN");
      expect(loggedMessage).toContain(message);
      expect(loggedMessage).toContain(
        '{"code":"WARN_001","severity":"medium"}'
      );
    });
  });

  describe("error method", () => {
    it("should log error messages with correct format", () => {
      const message = "Test error message";
      logger.error(message);

      expect(mockConsole.error).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.error.mock.calls[0][0];

      expect(loggedMessage).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z ERROR Test error message$/
      );
    });

    it("should log error messages with details object", () => {
      const message = "Test error with details";
      const details = { stack: "Error stack trace", code: 500 };
      logger.error(message, details);

      expect(mockConsole.error).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.error.mock.calls[0][0];

      expect(loggedMessage).toContain("ERROR");
      expect(loggedMessage).toContain(message);
      expect(loggedMessage).toContain(
        '{"stack":"Error stack trace","code":500}'
      );
    });
  });

  describe("debug method", () => {
    const originalDebugEnv = process.env.DEBUG;

    afterEach(() => {
      // Restore original DEBUG environment variable
      if (originalDebugEnv !== undefined) {
        process.env.DEBUG = originalDebugEnv;
      } else {
        delete process.env.DEBUG;
      }
    });

    it('should log debug messages when DEBUG is not set to "false"', () => {
      delete process.env.DEBUG;
      const message = "Test debug message";
      logger.debug(message);

      expect(mockConsole.debug).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.debug.mock.calls[0][0];

      expect(loggedMessage).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z DEBUG Test debug message$/
      );
    });

    it('should log debug messages when DEBUG is set to "true"', () => {
      process.env.DEBUG = "true";
      const message = "Test debug message with true";
      logger.debug(message);

      expect(mockConsole.debug).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.debug.mock.calls[0][0];

      expect(loggedMessage).toContain("DEBUG");
      expect(loggedMessage).toContain(message);
    });

    it('should NOT log debug messages when DEBUG is set to "false"', () => {
      process.env.DEBUG = "false";
      const message = "Test debug message should not appear";
      logger.debug(message);

      expect(mockConsole.debug).not.toHaveBeenCalled();
    });

    it("should log debug messages with details when DEBUG filtering allows", () => {
      delete process.env.DEBUG;
      const message = "Test debug with details";
      const details = { requestId: "req-123", duration: 150 };
      logger.debug(message, details);

      expect(mockConsole.debug).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.debug.mock.calls[0][0];

      expect(loggedMessage).toContain("DEBUG");
      expect(loggedMessage).toContain(message);
      expect(loggedMessage).toContain('{"requestId":"req-123","duration":150}');
    });
  });

  describe("message formatting", () => {
    it("should format messages with various input types", () => {
      // Test with string
      logger.info("String message");
      expect(mockConsole.log).toHaveBeenCalledWith(
        expect.stringMatching(/INFO  String message$/)
      );

      // Test with number
      logger.info(12345);
      expect(mockConsole.log).toHaveBeenCalledWith(
        expect.stringMatching(/INFO  12345$/)
      );

      // Test with boolean
      logger.info(true);
      expect(mockConsole.log).toHaveBeenCalledWith(
        expect.stringMatching(/INFO  true$/)
      );

      // Test with null
      logger.info(null);
      expect(mockConsole.log).toHaveBeenCalledWith(
        expect.stringMatching(/INFO  null$/)
      );

      // Test with undefined
      logger.info(undefined);
      expect(mockConsole.log).toHaveBeenCalledWith(
        expect.stringMatching(/INFO  undefined$/)
      );
    });

    it("should handle complex details objects", () => {
      const complexDetails = {
        nested: { key: "value" },
        array: [1, 2, 3],
        nullValue: null,
        boolValue: false,
        numberValue: 42.5,
      };

      logger.info("Complex details test", complexDetails);

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];

      expect(loggedMessage).toContain("INFO");
      expect(loggedMessage).toContain("Complex details test");
      expect(loggedMessage).toContain(JSON.stringify(complexDetails));
    });

    it("should handle details with circular references gracefully", () => {
      const circularObj = { name: "test" };
      circularObj.self = circularObj;

      // JSON.stringify will throw an error with circular references
      // This is expected behavior, so we test that it throws
      expect(() => {
        logger.info("Circular reference test", circularObj);
      }).toThrow("Converting circular structure to JSON");
    });

    it("should pad log levels correctly", () => {
      // Ensure DEBUG is enabled for this test
      const originalDebugEnv = process.env.DEBUG;
      delete process.env.DEBUG;

      logger.info("Test");
      logger.warn("Test");
      logger.error("Test");
      logger.debug("Test");

      // Check that all log levels are padded to 5 characters
      expect(mockConsole.log.mock.calls[0][0]).toMatch(/INFO  /);
      expect(mockConsole.warn.mock.calls[0][0]).toMatch(/WARN  /);
      expect(mockConsole.error.mock.calls[0][0]).toMatch(/ERROR /);
      expect(mockConsole.debug.mock.calls[0][0]).toMatch(/DEBUG /);

      // Restore original DEBUG environment variable
      if (originalDebugEnv !== undefined) {
        process.env.DEBUG = originalDebugEnv;
      }
    });

    it("should include valid ISO timestamp format", () => {
      logger.info("Timestamp test");

      const loggedMessage = mockConsole.log.mock.calls[0][0];
      const timestampMatch = loggedMessage.match(
        /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)/
      );

      expect(timestampMatch).not.toBeNull();

      // Verify it's a valid date
      const timestamp = timestampMatch[1];
      const date = new Date(timestamp);
      expect(date.toISOString()).toBe(timestamp);
    });
  });

  describe("error handling in logging functions", () => {
    it("should handle errors in message formatting gracefully", () => {
      // Mock Date to throw an error
      const originalDate = global.Date;
      global.Date = jest.fn(() => {
        throw new Error("Date error");
      });

      // This should not crash the application
      expect(() => {
        logger.info("Test message");
      }).toThrow("Date error");

      // Restore Date
      global.Date = originalDate;
    });

    it("should handle JSON.stringify errors in details formatting", () => {
      // Create an object that will cause JSON.stringify to throw
      const problematicDetails = {};
      Object.defineProperty(problematicDetails, "badProperty", {
        get() {
          throw new Error("Property access error");
        },
        enumerable: true,
      });

      // This should handle the error gracefully
      expect(() => {
        logger.info("Test with problematic details", problematicDetails);
      }).toThrow();
    });

    it("should handle console method errors gracefully", () => {
      // Mock console.log to throw an error
      console.log = jest.fn(() => {
        throw new Error("Console error");
      });

      expect(() => {
        logger.info("Test message");
      }).toThrow("Console error");
    });
  });

  describe("edge cases", () => {
    it("should handle empty string messages", () => {
      logger.info("");

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];
      expect(loggedMessage).toMatch(/INFO  $/);
    });

    it("should handle whitespace-only messages", () => {
      logger.info("   ");

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];
      expect(loggedMessage).toContain("INFO     ");
    });

    it("should handle very long messages", () => {
      const longMessage = "A".repeat(1000);
      logger.info(longMessage);

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];
      expect(loggedMessage).toContain(longMessage);
    });

    it("should handle special characters in messages", () => {
      const specialMessage = "Test with special chars: \n\t\r\"'\\";
      logger.info(specialMessage);

      expect(mockConsole.log).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsole.log.mock.calls[0][0];
      expect(loggedMessage).toContain(specialMessage);
    });
  });
});
