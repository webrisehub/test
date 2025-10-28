# Responsive Login Page with Dynamic Dashboard

A modern, responsive login page and dynamic dashboard with real-time user statistics, built with HTML, CSS, vanilla JavaScript, and a Node.js/Express backend.

## Features

### Login Page
- **Responsive Design**: Mobile-first approach, works seamlessly on all device sizes
- **Modern UI**: Clean and professional login interface with smooth animations
- **Backend Validation**: Express.js backend with API endpoints for authentication
- **Form Handling**: Client-side validation and error handling with user feedback
- **Session Management**: Support for "Remember Me" functionality using localStorage

### Dynamic Dashboard
- **Real-Time Statistics**: Live display of login success/failure rates
- **Responsive Grid Layout**: Shows key metrics with beautiful stat cards
- **Live Chart**: Updates every 5 seconds with visual representation of login attempts
- **Dark/Light Mode**: Toggle between themes with persistent localStorage
- **24-Hour Activity**: Track recent login attempts within the past 24 hours
- **Vanilla JavaScript**: Plain JavaScript implementation (no frameworks)

## Project Structure

```
├── server.ts              # Express backend with login and statistics API
├── public/
│   ├── index.html         # Login page HTML
│   ├── dashboard.html     # Dashboard page with statistics
│   ├── styles.css         # Responsive CSS for login page
│   ├── dashboard.css      # Responsive CSS for dashboard
│   ├── script.js          # Client-side form handler
│   └── dashboard.js       # Dashboard statistics and theme management
├── package.json           # Project dependencies and scripts
├── tsconfig.json          # TypeScript configuration
└── biome.json             # Biome linter configuration
```

## Installation

```bash
# Install dependencies (requires Node.js 18+)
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
npm run start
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

### GET /api/statistics
Retrieves current login statistics and recent activity.

**Response:**
```json
{
  "successLogins": 10,
  "failedLogins": 5,
  "recentSuccess": 8,
  "recentFailure": 2,
  "totalAttempts": 15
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

## Dashboard Features

### Real-Time Updates
- Statistics refresh automatically every 5 seconds
- Chart updates with new data points
- Manual refresh on page visibility change

### Theme Persistence
- Theme preference saved to localStorage
- Automatic restoration on page reload
- Smooth transitions between light and dark modes

### Responsive Grid Layout
- Displays success/failure rates
- Shows total attempts and success rate percentage
- Adapts to all screen sizes

### Live Chart
- Visual representation of login attempts
- Time-stamped data points
- Last 12 updates displayed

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

## Application Flow

1. **Login Page** (`/`) - Users enter credentials
2. **Authentication** - Backend validates credentials
3. **Dashboard** (`/dashboard`) - Upon successful login, redirected to dashboard
4. **Statistics** - Real-time display of login metrics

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
9. Use database for persistent statistics
10. Implement user session management
