# Responsive Login Page

A modern, responsive login page built with HTML, CSS, and a Node.js/Express backend.

## Features

- **Responsive Design**: Mobile-first approach, works seamlessly on all device sizes
- **Modern UI**: Clean and professional login interface with smooth animations
- **Backend Validation**: Express.js backend with API endpoints for authentication
- **Form Handling**: Client-side validation and error handling with user feedback
- **Session Management**: Support for "Remember Me" functionality using localStorage
- **Type Safety**: Full TypeScript support for the backend

## Project Structure

```
├── server.ts              # Express backend with login API
├── public/
│   ├── index.html        # Login page HTML
│   ├── styles.css        # Responsive CSS styles
│   └── script.js         # Client-side form handler
├── package.json          # Project dependencies and scripts
├── tsconfig.json         # TypeScript configuration
└── biome.json            # Biome linter configuration
```

## Installation

```bash
# Install dependencies
npm install
```

## Development

```bash
# Start development server
npm run dev
```

The server will start at `http://localhost:3000`

## Production

```bash
# Start production server
npm start
```

## Quality Assurance

```bash
# Run linting
npm run lint

# Run type checking
npm run typecheck

# Format code
npm run format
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
- **Language**: TypeScript
- **Linting**: Biome
- **Package Manager**: npm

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
