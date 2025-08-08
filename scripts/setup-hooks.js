#!/usr/bin/env node

/**
 * Script to set up Git pre-commit hooks for running tests
 */

const fs = require("fs");
const path = require("path");

const HOOK_CONTENT = `#!/bin/sh
# Pre-commit hook to run tests

echo "Running pre-commit tests..."

# Run unit tests
npm run test:unit --silent

if [ $? -ne 0 ]; then
  echo "❌ Unit tests failed. Commit aborted."
  exit 1
fi

echo "✅ All tests passed. Proceeding with commit."
exit 0
`;

function setupPreCommitHook() {
  const gitHooksDir = path.join(process.cwd(), ".git", "hooks");
  const preCommitHookPath = path.join(gitHooksDir, "pre-commit");

  try {
    // Check if .git directory exists
    if (!fs.existsSync(gitHooksDir)) {
      console.error(
        "❌ .git/hooks directory not found. Make sure you are in a Git repository."
      );
      process.exit(1);
    }

    // Write the pre-commit hook
    fs.writeFileSync(preCommitHookPath, HOOK_CONTENT);

    // Make the hook executable
    fs.chmodSync(preCommitHookPath, "755");

    console.log("✅ Pre-commit hook installed successfully!");
    console.log("📝 The hook will run unit tests before each commit.");
    console.log(
      "🔧 To skip the hook for a specific commit, use: git commit --no-verify"
    );
  } catch (error) {
    console.error("❌ Failed to install pre-commit hook:", error.message);
    process.exit(1);
  }
}

// Run the setup if this script is executed directly
if (require.main === module) {
  setupPreCommitHook();
}

module.exports = { setupPreCommitHook };
