# Responsive Login Page

A modern, responsive login page built with HTML, CSS, and a Node.js/Express backend using Bun runtime, featuring a clean client-server architecture.

## Features

- **Responsive Design**: Mobile-first approach, works seamlessly on all device sizes
- **Modern UI**: Clean and professional login interface with smooth animations
- **Backend Validation**: Express.js backend with API endpoints for authentication
- **Form Handling**: Client-side validation and error handling with user feedback
- **Session Management**: Support for "Remember Me" functionality using localStorage
- **Type Safety**: Full TypeScript support for both frontend and backend
- **CORS Support**: Properly configured CORS for client-server communication
- **Environment Variables**: Configurable ports and URLs using dotenv

## Project Structure

```
├── client/                    # Frontend application
│   ├── server.ts             # Express server for serving frontend
│   ├── index.html            # Login page HTML
│   ├── css/
│   │   └── styles.css        # Responsive CSS styles
│   └── js/
│       └── script.js         # Client-side form handler
├── server/                    # Backend API server
│   └── server.ts             # Express API server
├── package.json              # Root package.json with scripts
├── tsconfig.json             # TypeScript configuration
├── biome.json                # Biome linter configuration
├── .env                      # Environment variables (local development)
├── .env.example              # Example environment variables
└── README.md                 # This file
```

## Installation

```bash
# Install dependencies (requires Bun)
bun install
```

## Configuration

Create a `.env` file in the root directory or copy from `.env.example`:

```bash
cp .env.example .env
```

Edit `.env` to set your desired ports and configuration:

```env
# Backend Server Configuration
PORT=5000
CLIENT_URL=http://localhost:3000

# Frontend Client Configuration
CLIENT_PORT=3000

# Session Configuration
SESSION_SECRET=your-secret-key-here-change-in-production
```

## Development

Start both frontend (port 3000) and backend (port 5000) servers concurrently:

```bash
# Start development servers with hot reload
bun run dev
```

Or run them individually:

```bash
# Terminal 1 - Start backend server
bun run server:dev

# Terminal 2 - Start frontend server
bun run client:dev
```

Access the application at `http://localhost:3000`

## Production

```bash
# Start production servers
bun run start
```

Or run them individually:

```bash
# Terminal 1 - Start backend server
bun run server:start

# Terminal 2 - Start frontend server
bun run client:start
```

## Quality Assurance

```bash
# Run linting checks
bun run lint

# Run type checking
bun run typecheck

# Format code automatically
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
Health check endpoint for the backend.

**Response:**
```json
{
  "status": "ok"
}
```

## CORS Configuration

CORS is configured to allow requests from the client URL specified in the `CLIENT_URL` environment variable. By default:
- Client: `http://localhost:3000`
- Server: `http://localhost:5000`

The backend accepts credentials and allows cross-origin requests from the configured client URL.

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
- **Concurrency**: Concurrently (for running multiple servers)
- **CORS**: cors package

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari 14+, Chrome Mobile)

## Notes

This is a demonstration project. In production:
1. Use proper password hashing (bcrypt, argon2)
2. Implement proper authentication (JWT, OAuth)
3. Use HTTPS
4. Add CSRF protection
5. Validate and sanitize all inputs
6. Use environment variables for configuration
7. Implement rate limiting
8. Add proper error logging
9. Separate API and client routing
10. Use a proper database instead of hardcoded credentials
