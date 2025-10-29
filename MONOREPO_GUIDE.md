# Monorepo Structure and Guide

This project has been migrated to a monorepo structure using pure Node.js. No external monorepo tools like Nx, Turborepo, or Lerna are used.

## Directory Structure

```
.
├── packages/                          # All workspace packages
│   └── responsive-login-page/        # Example package
│       ├── src/                      # TypeScript source files
│       │   └── server.ts
│       ├── public/                   # Static assets
│       │   ├── index.html
│       │   ├── styles.css
│       │   └── script.js
│       ├── dist/                     # Compiled output (generated)
│       ├── package.json              # Package configuration
│       ├── tsconfig.json             # Package TypeScript config
│       └── biome.json                # Package formatting rules
├── scripts/                           # Monorepo management scripts
│   ├── build.js                      # Build all packages
│   ├── test.js                       # Run tests for all packages
│   └── generate-migration-log.js     # Generate migration documentation
├── package.json                      # Root monorepo config
├── tsconfig.json                     # Root TypeScript config
├── biome.json                        # Root formatting config
├── bun.lock                          # Dependency lock file
├── MIGRATION_LOG.md                  # Detailed migration log
├── MONOREPO_GUIDE.md                 # This file
└── README.md                         # Original project README
```

## Root Configuration Files

### package.json
- Declares workspaces using the `workspaces` field
- Contains monorepo-level scripts that run against all packages
- Merges dependencies from all packages
- `"private": true` prevents accidental publishing of root

### tsconfig.json
- Base configuration referenced by all packages
- Defines path mappings for absolute imports:
  - `@responsive-login-page/*` → Maps to responsive-login-page's src
- Can be extended by package-specific tsconfig.json files

### biome.json
- Unified linting and formatting rules
- Applies to all packages in the workspace
- Individual packages can override with their own biome.json

## Package Configuration

Each package in `packages/` has its own:

- **package.json**: Package metadata, dependencies, and scripts
- **tsconfig.json**: Extends root config, can add package-specific settings
- **src/**: TypeScript source files
- **dist/**: Compiled output (created by build script)

### responsive-login-page Package Structure

```
packages/responsive-login-page/
├── src/
│   └── server.ts        # Main application server
├── public/
│   ├── index.html       # Login page
│   ├── styles.css       # Styling
│   └── script.js        # Client-side logic
├── dist/                # Build output
├── package.json
├── tsconfig.json
└── biome.json
```

## Building

### Build All Packages

```bash
# From root directory
bun run build
```

This runs the `build` script in `scripts/build.js`, which:
1. Finds all directories in `packages/`
2. For each package with a package.json:
   - Removes existing dist/ directory
   - Runs TypeScript compiler to generate dist/
   - Generates TypeScript declarations

### Build a Specific Package

```bash
cd packages/responsive-login-page
bun run build
```

### Build Output

Each package's `dist/` directory contains:
- Compiled JavaScript files (ES2020 modules)
- TypeScript declaration files (.d.ts)
- Source map files (.js.map)

## Testing

### Run All Tests

```bash
# From root directory
bun run test
```

This runs the `test` script in `scripts/test.js`, which:
1. Finds all packages
2. For each package that has a `test` script in package.json:
   - Changes to the package directory
   - Runs `bun run test`

### Run Tests for a Specific Package

```bash
cd packages/responsive-login-page
bun run test
```

**Note**: The responsive-login-page package doesn't have tests defined. Add them by:
1. Creating test files in `src/` or `tests/` directory
2. Adding a test command to the package.json scripts

## Running the Application

### Development Mode

```bash
# From root directory - starts with hot reload
bun run dev
```

This starts the responsive-login-page server with Bun's hot reload feature.

### Production Mode

```bash
# From root directory
bun run start
```

This starts the responsive-login-page server without hot reload.

### Development on Specific Package

```bash
cd packages/responsive-login-page
bun run dev
```

## Code Quality

### Linting

```bash
# From root directory - lint all packages
bun run lint

# Lint a specific package
cd packages/responsive-login-page
bun run lint
```

### Type Checking

```bash
# From root directory
bun run typecheck

# Check types for specific package
cd packages/responsive-login-page
bun run typecheck
```

### Formatting

```bash
# From root directory - format all packages
bun run format

# Format a specific package
cd packages/responsive-login-page
bun run format
```

## Absolute Imports

The monorepo supports absolute imports through TypeScript path mappings.

### Available Path Aliases

- `@responsive-login-page/*` - Imports from responsive-login-page's src/

### Example Usage

```typescript
// Instead of relative imports:
import { config } from "../../../config"

// Use absolute imports:
import { config } from "@responsive-login-page/config"
```

### Adding New Path Aliases

1. Update `tsconfig.json` at the root:

```json
{
  "compilerOptions": {
    "paths": {
      "@my-new-package/*": ["packages/my-new-package/src/*"]
    }
  }
}
```

2. Update individual package's `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@my-new-package/*": ["./src/*"]
    }
  }
}
```

## Deployment

### Deploy a Single Package

Each package can be independently deployed:

1. Build the package:
```bash
cd packages/responsive-login-page
bun run build
```

2. The `dist/` directory now contains:
   - Compiled JavaScript
   - Type definitions
   - Source maps

3. Deploy the dist/ directory along with node_modules/ containing dependencies

### Deploy to Production

For the responsive-login-page:

```bash
# 1. Build
bun run build

# 2. Install production dependencies only
bun install --production

# 3. Deploy the entire packages/responsive-login-page directory
# Include: src/, public/, dist/, node_modules/, package.json
```

### Running in Container

Create a Dockerfile for a package:

```dockerfile
FROM oven/bun:1

WORKDIR /app

# Copy package files
COPY packages/responsive-login-page/package.json .
COPY packages/responsive-login-page/bun.lock ./bun.lock

# Install dependencies
RUN bun install

# Copy source and build
COPY packages/responsive-login-page/src ./src
COPY packages/responsive-login-page/public ./public
RUN bun run build

# Run
EXPOSE 3000
CMD ["bun", "src/server.ts"]
```

## Adding New Packages

### Step 1: Create Package Directory

```bash
mkdir -p packages/my-package/src
```

### Step 2: Create package.json

```bash
cat > packages/my-package/package.json << 'EOF'
{
  "name": "my-package",
  "version": "1.0.0",
  "description": "My package description",
  "type": "module",
  "scripts": {
    "build": "tsc --declaration --outDir dist",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@types/node": "^24.9.1",
    "typescript": "^5.3.0"
  }
}
EOF
```

### Step 3: Create tsconfig.json

```bash
cat > packages/my-package/tsconfig.json << 'EOF'
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./"
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
EOF
```

### Step 4: Add Path Mapping (Optional)

Update root `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@my-package/*": ["packages/my-package/src/*"]
    }
  }
}
```

### Step 5: Install Dependencies

```bash
bun install
```

## Dependency Management

### Adding Dependencies

All dependencies are managed at the root level (shared) and per-package (isolated).

```bash
# Add to root (available to all packages)
bun add package-name

# Add to specific package
cd packages/responsive-login-page
bun add package-name
```

### Dependency Merging

When multiple packages need the same dependency with the same version:
1. It's deduplicated in node_modules/
2. All packages share the same installation
3. Reduces overall project size

### Locked Versions

Dependencies are locked in `bun.lock`:
- Ensures consistent installations across environments
- Commit this file to version control
- Run `bun install` to apply lock file

## Git History

The monorepo migration preserves Git history:

```bash
# View full commit history
git log --oneline

# View changes during migration
git log --name-status
```

Each subpackage retains its historical commits within the monorepo.

## Troubleshooting

### Issue: "Module not found" for path aliases

**Solution**: Ensure the path mapping exists in both root and package tsconfig.json

### Issue: Build fails with "Cannot find module"

**Solution**:
1. Verify dependencies are listed in package.json
2. Run `bun install` from the root
3. Check that imports use correct path aliases

### Issue: Changes not reflected in dist/

**Solution**:
1. Run `bun run build` to regenerate dist/
2. Check that TypeScript compilation succeeds
3. Verify tsconfig.json includes source files

### Issue: Hot reload not working

**Solution**:
1. Ensure running with `bun run dev` (not direct node command)
2. Check that the file has .ts extension
3. Verify the file is within the watched directory

## Scripts Reference

### Root Scripts

- `bun run dev` - Start development server with hot reload
- `bun run start` - Start production server
- `bun run build` - Build all packages
- `bun run test` - Run tests for all packages
- `bun run lint` - Lint all packages
- `bun run format` - Format all packages
- `bun run typecheck` - Type check all packages

### Package Scripts

Each package can be run independently:

```bash
cd packages/responsive-login-page

# Build this package
bun run build

# Type check
bun run typecheck

# Lint
bun run lint

# Format
bun run format

# Development
bun run dev

# Production
bun run start
```

## Best Practices

1. **Keep packages independent**: Each package should be deployable on its own
2. **Use absolute imports**: Leverage path mappings for clarity
3. **Document APIs**: Each package should document its public interface
4. **Version consistently**: Keep package versions aligned
5. **Share configurations**: Use root-level tsconfig and biome for consistency
6. **Test thoroughly**: Each package should have adequate test coverage
7. **Optimize builds**: Each package builds independently for faster CI/CD

## Performance Optimization

### Incremental Builds

The build system only rebuilds packages that have changed:
- Modify `build.js` to track file timestamps
- Skip unchanged packages

### Parallel Builds

The current build script runs sequentially. For parallel builds:

```bash
# Use xargs for parallel execution (Linux/macOS)
find packages -name package.json -o -path "*/node_modules" -prune | \
  xargs -P 4 -I {} node scripts/build.js
```

### Dependency Caching

- Use `bun install` for automatic deduplication
- `bun.lock` ensures reproducible installations
- Consider CI caching strategies

## Migration Notes

This monorepo structure:
- ✅ Supports TypeScript compilation
- ✅ Supports static assets
- ✅ Supports independent package building
- ✅ Preserves Git history
- ✅ Uses pure Node.js (no external tools)
- ✅ Allows absolute imports via path mappings
- ✅ Supports Biome linting across packages
- ✅ Each package can be independently deployed

## Next Steps

1. Add more packages as needed
2. Implement shared utilities in a common package
3. Set up CI/CD pipelines for monorepo
4. Configure package publishing strategies
5. Implement dependency validation scripts
6. Add pre-commit hooks for quality checks
