#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const packagesDir = path.join(rootDir, "packages");

console.log("🏗️  Building monorepo packages...\n");

// Find all packages
const packages = fs
  .readdirSync(packagesDir)
  .filter((name) => {
    const fullPath = path.join(packagesDir, name);
    return fs.statSync(fullPath).isDirectory();
  });

for (const pkg of packages) {
  const packagePath = path.join(packagesDir, pkg);
  const packageJsonPath = path.join(packagePath, "package.json");

  if (!fs.existsSync(packageJsonPath)) {
    console.log(`⏭️  Skipping ${pkg} - no package.json found`);
    continue;
  }

  console.log(`📦 Building ${pkg}...`);

  try {
    // Change to package directory and run build
    const originalCwd = process.cwd();
    process.chdir(packagePath);

    // Clean build directory
    if (fs.existsSync("dist")) {
      execSync("rm -rf dist");
    }

    // Run TypeScript compilation
    execSync("bunx tsc --declaration --outDir dist", { stdio: "inherit" });

    process.chdir(originalCwd);
    console.log(`✅ ${pkg} built successfully\n`);
  } catch (error) {
    process.chdir(originalCwd);
    console.error(`❌ Failed to build ${pkg}:`, error.message);
    process.exit(1);
  }
}

console.log("✨ All packages built successfully!");
