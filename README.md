# Responsive Login Page - Monorepo

A modern, responsive login page built with HTML, CSS, and a Node.js/Express backend using Bun runtime. This project has been migrated to a **monorepo structure** using pure Node.js.

## ⚡ Key Features

- **Responsive Design**: Mobile-first approach, works seamlessly on all device sizes
- **Modern UI**: Clean and professional login interface with smooth animations
- **Backend Validation**: Express.js backend with API endpoints for authentication
- **Form Handling**: Client-side validation and error handling with user feedback
- **Session Management**: Support for "Remember Me" functionality using localStorage
- **Type Safety**: Full TypeScript support for the backend
- **🎯 Monorepo Architecture**: Pure Node.js monorepo without external tools (no Nx, Turborepo, or Lerna)

## 📁 Monorepo Project Structure

```
.
├── packages/
│   └── responsive-login-page/     # Main package
│       ├── src/
│       │   └── server.ts          # Express backend with login API
│       ├── public/
│       │   ├── index.html         # Login page HTML
│       │   ├── styles.css         # Responsive CSS styles
│       │   └── script.js          # Client-side form handler
│       ├── dist/                  # Compiled output (generated)
│       ├── package.json           # Package configuration
│       ├── tsconfig.json          # Package TypeScript config
│       └── biome.json             # Package linting rules
├── scripts/                        # Monorepo management
│   ├── build.js                   # Build all packages
│   ├── test.js                    # Run tests for all packages
│   └── generate-migration-log.js  # Generate migration documentation
├── package.json                   # Root monorepo config
├── tsconfig.json                  # Root TypeScript config
├── biome.json                     # Root linting config
├── MONOREPO_GUIDE.md              # Comprehensive monorepo documentation
├── MIGRATION_LOG.md               # Migration details and changes
└── README.md                      # This file
```

## 🚀 Quick Start

### Installation

```bash
# Install dependencies (requires Bun)
bun install
```

### Development

```bash
# Start development server with hot reload
bun run dev
```

The server will start at `http://localhost:3000`

### Production

```bash
# Start production server
bun run start
```

### Build

```bash
# Build all packages
bun run build
```

The compiled output will be in `packages/responsive-login-page/dist/`

## 🔍 Monorepo Commands

```bash
# Run all commands at root level - they apply to all packages

# Build all packages
bun run build

# Run tests for all packages
bun run test

# Type check all packages
bun run typecheck

# Lint all packages
bun run lint

# Format all packages
bun run format
```

## 📦 Quality Assurance

```bash
# Run linting
bun run lint

# Run type checking
bun run typecheck

# Format code
bun run format
```

## API Endpoints

### POST /api/login
Authenticates user credentials.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "remember": false
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "jwt-token-here"
}
```

**Error Response (400/401):**
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

### GET /api/health
Health check endpoint.

**Response:**
```json
{
  "status": "ok"
}
```

## Test Credentials

For development/testing:
- **Email**: `user@example.com`
- **Password**: `password123`

## Technologies Used

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Runtime**: Bun
- **Language**: TypeScript
- **Linting**: Biome
- **Build Tool**: Bun

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari 14+, Chrome Mobile)

## 📚 Documentation

For detailed information about the monorepo structure and how to:
- Add new packages
- Configure builds and tests
- Understand the migration
- Set up deployments

See [MONOREPO_GUIDE.md](./MONOREPO_GUIDE.md)

For a detailed log of the migration changes, see [MIGRATION_LOG.md](./MIGRATION_LOG.md)

## 🎯 Migration Highlights

This project was successfully migrated from a single package to a monorepo structure:

- ✅ **Pure Node.js**: No external monorepo tools (Nx, Turborepo, Lerna)
- ✅ **TypeScript Support**: Full TypeScript with path mappings for absolute imports
- ✅ **Independent Builds**: Each package builds independently using `tsc`
- ✅ **Git History Preserved**: All commits remain in the monorepo
- ✅ **Unified Configuration**: Shared tsconfig, biome, and package.json at root
- ✅ **Scalable**: Easy to add new packages to the workspace
- ✅ **End-to-End Functional**: The system remains fully operational

## 📝 Notes

This is a demonstration project. In production:
1. Use proper password hashing (bcrypt, argon2)
2. Implement proper authentication (JWT, OAuth)
3. Use HTTPS
4. Add CSRF protection
5. Validate and sanitize all inputs
6. Use environment variables for configuration
7. Implement rate limiting
8. Add proper error logging
