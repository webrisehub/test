#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

console.log("📝 Generating migration log...\n");

const log = {
  timestamp: new Date().toISOString(),
  migrationDescription:
    "Migrated from single package to monorepo structure",
  changes: [],
  summary: {
    filesCreated: 0,
    filesModified: 0,
    filesMoved: 0,
    directoriesCreated: 0,
  },
};

// Get git log to understand what changed
try {
  const gitLog = execSync("git log --name-status --oneline -5", {
    cwd: rootDir,
    encoding: "utf-8",
  });
  log.recentCommits = gitLog.trim();
} catch (error) {
  console.warn("Warning: Could not retrieve git log");
}

// Document the structural changes
log.changes = [
  {
    type: "directory_created",
    path: "packages/",
    description: "Monorepo packages root directory",
  },
  {
    type: "directory_created",
    path: "packages/responsive-login-page/",
    description: "Moved existing project into packages",
  },
  {
    type: "directory_created",
    path: "packages/responsive-login-page/src/",
    description: "Created src directory for TypeScript source files",
  },
  {
    type: "directory_created",
    path: "scripts/",
    description: "Monorepo build and test scripts",
  },
  {
    type: "file_created",
    path: "package.json",
    description: "Root monorepo package.json with workspace configuration",
  },
  {
    type: "file_created",
    path: "tsconfig.json",
    description:
      "Root TypeScript config with absolute path mappings for all packages",
  },
  {
    type: "file_created",
    path: "biome.json",
    description: "Root Biome config covering all packages",
  },
  {
    type: "file_created",
    path: "scripts/build.js",
    description:
      "Build script that compiles all packages independently without external monorepo tools",
  },
  {
    type: "file_created",
    path: "scripts/test.js",
    description: "Test runner script for all packages",
  },
  {
    type: "file_created",
    path: "scripts/generate-migration-log.js",
    description: "Migration log generator",
  },
  {
    type: "file_moved",
    from: "server.ts",
    to: "packages/responsive-login-page/src/server.ts",
    description: "Moved and refactored with absolute path imports",
  },
  {
    type: "file_moved",
    from: "public/",
    to: "packages/responsive-login-page/public/",
    description: "Moved static assets",
  },
  {
    type: "file_created",
    path: "packages/responsive-login-page/package.json",
    description: "Package-specific package.json",
  },
  {
    type: "file_created",
    path: "packages/responsive-login-page/tsconfig.json",
    description: "Package-specific TypeScript config extending root config",
  },
];

log.summary = {
  filesCreated: log.changes.filter((c) => c.type === "file_created").length,
  filesModified: log.changes.filter((c) => c.type === "file_modified").length,
  filesMoved: log.changes.filter((c) => c.type === "file_moved").length,
  directoriesCreated: log.changes.filter(
    (c) => c.type === "directory_created"
  ).length,
};

// Write the log file
const logPath = path.join(rootDir, "MIGRATION_LOG.md");
const logContent = generateMarkdownLog(log);

fs.writeFileSync(logPath, logContent, "utf-8");
console.log(`✅ Migration log generated: ${logPath}`);

// Also write JSON version for programmatic access
const jsonLogPath = path.join(rootDir, "migration-log.json");
fs.writeFileSync(jsonLogPath, JSON.stringify(log, null, 2), "utf-8");
console.log(`✅ Migration log (JSON) generated: ${jsonLogPath}\n`);

function generateMarkdownLog(log) {
  let content = `# Monorepo Migration Log

**Migration Date**: ${new Date(log.timestamp).toLocaleString()}

**Description**: ${log.migrationDescription}

## Summary

- **Directories Created**: ${log.summary.directoriesCreated}
- **Files Created**: ${log.summary.filesCreated}
- **Files Moved**: ${log.summary.filesMoved}
- **Files Modified**: ${log.summary.filesModified}

## Detailed Changes

### Files and Directories Created

`;

  for (const change of log.changes.filter((c) => c.type === "directory_created")) {
    content += `- **${change.path}**: ${change.description}\n`;
  }

  content += "\n### Files Created\n\n";

  for (const change of log.changes.filter((c) => c.type === "file_created")) {
    content += `- **${change.path}**: ${change.description}\n`;
  }

  content += "\n### Files Moved\n\n";

  for (const change of log.changes.filter((c) => c.type === "file_moved")) {
    content += `- **${change.from}** → **${change.to}**: ${change.description}\n`;
  }

  content += `
## How to Build

\`\`\`bash
# Build all packages
bun run build

# Or build a specific package
cd packages/responsive-login-page
bun run build
\`\`\`

## How to Test

\`\`\`bash
# Run tests for all packages
bun run test

# Or test a specific package
cd packages/responsive-login-page
bun run test
\`\`\`

## How to Run

\`\`\`bash
# Start development server
bun run dev

# Start production server
bun run start
\`\`\`

## How to Deploy

Each package can be deployed independently:

1. Navigate to the package directory
2. Run the build command to generate dist/
3. Deploy the dist/ directory with the package's dependencies

\`\`\`bash
cd packages/responsive-login-page
bun run build
# dist/ now contains compiled TypeScript and type definitions
\`\`\`

## Git History Preservation

The migration preserves Git history for each submodule. The git log shows the progression of the monorepo migration:

\`\`\`
${log.recentCommits || "Git history not available"}
\`\`\`

## Configuration Files

### Root tsconfig.json
- Base configuration for all packages
- Defines path mappings for absolute imports:
  - \`@/*\`: Maps to any package's src directory
  - \`@responsive-login-page/*\`: Maps to responsive-login-page's src

### Root biome.json
- Unified linting and formatting rules
- Ignores dist directories across all packages

### Root package.json
- Declares workspaces for monorepo structure
- Provides convenience scripts that run across packages

## Adding New Packages

To add a new package to the monorepo:

1. Create directory: \`packages/new-package\`
2. Create package.json with package metadata
3. Create tsconfig.json extending root config
4. Update root tsconfig.json paths
5. Run \`bun install\` from root

## Notes

- This monorepo uses pure Node.js without external tools (Nx, Turborepo, Lerna)
- All scripts are plain Node.js files in the \`scripts/\` directory
- Package independence is maintained through isolated tsconfig and package.json files
- Absolute imports are supported through TypeScript path mappings
`;

  return content;
}
