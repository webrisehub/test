#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const packagesDir = path.join(rootDir, "packages");

console.log("🧪 Running tests for monorepo packages...\n");

// Find all packages
const packages = fs
  .readdirSync(packagesDir)
  .filter((name) => {
    const fullPath = path.join(packagesDir, name);
    return fs.statSync(fullPath).isDirectory();
  });

const failedPackages = [];

for (const pkg of packages) {
  const packagePath = path.join(packagesDir, pkg);
  const packageJsonPath = path.join(packagePath, "package.json");

  if (!fs.existsSync(packageJsonPath)) {
    console.log(`⏭️  Skipping ${pkg} - no package.json found`);
    continue;
  }

  // Check if package has test script
  const packageJson = JSON.parse(
    fs.readFileSync(packageJsonPath, "utf-8")
  );

  if (!packageJson.scripts || !packageJson.scripts.test) {
    console.log(`⏭️  Skipping ${pkg} - no test script defined\n`);
    continue;
  }

  console.log(`🧪 Testing ${pkg}...`);

  try {
    const originalCwd = process.cwd();
    process.chdir(packagePath);

    execSync("bun run test", { stdio: "inherit" });

    process.chdir(originalCwd);
    console.log(`✅ ${pkg} tests passed\n`);
  } catch (error) {
    process.chdir(originalCwd);
    console.error(`❌ ${pkg} tests failed\n`);
    failedPackages.push(pkg);
  }
}

if (failedPackages.length > 0) {
  console.error(`\n❌ Tests failed for: ${failedPackages.join(", ")}`);
  process.exit(1);
}

console.log("✨ All tests passed!");
