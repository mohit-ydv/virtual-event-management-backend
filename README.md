# Event Management Platform

A RESTful API backend for managing events with role-based access control, built with Node.js and Express.

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Running the Application](#-running-the-application)
- [API Endpoints](#-api-endpoints)
  - [User Authentication](#user-authentication)
  - [Event Management](#event-management)
- [Testing](#-testing)
- [Authentication & Authorization](#-authentication--authorization)
- [Data Storage](#-data-storage)

## ✨ Features

- **User Management**
  - User registration with role-based assignment (Organizer/Attendee)
  - Secure authentication with JWT tokens
  - Password hashing using bcrypt
  - User profile retrieval

- **Event Management**
  - Create events (Organizers only)
  - View all events (Authenticated users)
  - View event details (Authenticated users)
  - Update events (Event creator only)
  - Delete events (Event creator only)
  - Event registration for attendees
  - View event participants

- **Security & Access Control**
  - JWT-based authentication
  - Role-based authorization (Organizer vs Attendee)
  - Protected routes with middleware
  - Organizers cannot register as participants for their own events

- **Notifications**
  - Simulated email notifications on event registration

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js 5.x
- **Authentication**: JSON Web Tokens (JWT)
- **Password Hashing**: bcrypt
- **Environment Variables**: dotenv
- **Data Storage**: File-based JSON storage
- **Testing**: Supertest, Jest
- **Development**: Nodemon

## 📁 Project Structure

```
event-management-platform/
├── src/
│   ├── app.js                 # Main application entry point
│   ├── models/
│   │   └── eventModel.js      # Event data model and operations
│   ├── routes/
│   │   ├── userRoutes.js      # User authentication routes
│   │   ├── eventRoutes.js     # Event management routes
│   │   └── app.test.js        # Test suite
│   └── data/
│       ├── user.json          # User data storage
│       └── event.json         # Event data storage
├── .env                       # Environment variables (not in git)
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore rules
├── package.json
└── README.md
```

## 📦 Prerequisites

- Node.js (v14 or higher recommended)
- npm (Node Package Manager)

## 🚀 Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd event-management-platform
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:

Create a `.env` file in the root directory:
```bash
cp .env.example .env
```

Then update the `.env` file with your configuration:
```env
# Server Configuration
PORT=3000

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=1h

# Application
NODE_ENV=development
```

**Environment Variables:**
- `PORT` - Server port (default: 3000)
- `JWT_SECRET` - Secret key for JWT token signing (⚠️ **Change this in production!**)
- `JWT_EXPIRES_IN` - JWT token expiration time (default: 1h)
- `NODE_ENV` - Application environment (development/production)


## ▶️ Running the Application

### Development Mode (with auto-restart):
```bash
npm run dev
```

### Production Mode:
```bash
npm start
```

The server will start on `http://localhost:3000`

## 🔌 API Endpoints

### User Authentication

#### Register a New User
```http
POST /users/register
Content-Type: application/json

{
  "username": "user@example.com",
  "password": "yourpassword",
  "role": "organizer" | "attendee"
}
```

**Response (201):**
```json
{
  "message": "User registered successfully."
}
```

#### Login
```http
POST /users/login
Content-Type: application/json

{
  "username": "user@example.com",
  "password": "yourpassword"
}
```

**Response (200):**
```json
{
  "token": "jwt-token-here",
  "role": "organizer"
}
```

#### Get User Profile
```http
GET /users/profile
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "username": "user@example.com",
  "role": "organizer"
}
```

### Event Management

#### Create an Event (Organizers Only)
```http
POST /events
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Tech Conference 2026",
  "description": "Annual technology conference",
  "date": "2026-03-15",
  "time": "10:00"
}
```

**Response (201):**
```json
{
  "id": "1705578987654-1234",
  "title": "Tech Conference 2026",
  "description": "Annual technology conference",
  "date": "2026-03-15",
  "time": "10:00",
  "organizer": "organizer@example.com",
  "participants": []
}
```

#### Get All Events
```http
GET /events
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": "1705578987654-1234",
    "title": "Tech Conference 2026",
    "description": "Annual technology conference",
    "date": "2026-03-15",
    "time": "10:00",
    "organizer": "organizer@example.com",
    "participants": ["attendee@example.com"]
  }
]
```

#### Get Event by ID
```http
GET /events/:id
Authorization: Bearer <token>
```

#### Update Event (Creator Only)
```http
PUT /events/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Event Title",
  "description": "Updated description",
  "date": "2026-03-20",
  "time": "14:00"
}
```

**Response (200):**
```json
{
  "id": "1705578987654-1234",
  "title": "Updated Event Title",
  "description": "Updated description",
  "date": "2026-03-20",
  "time": "14:00",
  "organizer": "organizer@example.com",
  "participants": []
}
```

#### Delete Event (Creator Only)
```http
DELETE /events/:id
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "Event deleted."
}
```

#### Register for an Event
```http
POST /events/:id/register
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "Successfully registered for event and notification sent.",
  "eventId": "1705578987654-1234"
}
```

#### Get Event Participants
```http
GET /events/:id/participants
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "participants": ["attendee1@example.com", "attendee2@example.com"]
}
```

## 🧪 Testing

Run the test suite:
```bash
npm test
```

The test suite includes:
- User registration and authentication tests
- Event creation, update, and deletion tests
- Event registration tests
- Role-based access control tests
- Participant management tests

## 🔐 Authentication & Authorization

### JWT Token
All protected routes require a valid JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### User Roles

**Organizer:**
- Can create, update, and delete their own events
- Cannot register as a participant for their own events
- Can view all events and participants

**Attendee:**
- Can view all events
- Can register for events
- Cannot create, update, or delete events

### JWT Secret
The application now uses environment variables for JWT configuration. Make sure to set a strong `JWT_SECRET` in your `.env` file, especially in production environments.

## 💾 Data Storage

This application uses file-based JSON storage for simplicity:
- `src/data/user.json` - Stores user credentials and roles
- `src/data/event.json` - Stores event information and participants

**Note:** For production use, consider migrating to a proper database system like MongoDB, PostgreSQL, or MySQL.

## 📝 Error Handling

The API returns standard HTTP status codes:
- `200` - Success
- `201` - Resource created
- `400` - Bad request
- `401` - Unauthorized (invalid or missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Resource not found
- `409` - Conflict (duplicate resource)
- `500` - Internal server error

## 🤝 Contributing

This is a homework exercise project for Airtribe Backend Cohort.
