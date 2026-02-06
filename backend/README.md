# Personal Notes & Bookmark Manager - Backend API

A RESTful API built with Node.js, Express, and MongoDB for managing personal notes and bookmarks.

## Features

- 🔐 JWT Authentication (Register/Login)
- 📝 Full CRUD for Notes
- 🔖 Full CRUD for Bookmarks
- 🔍 Search by text and tags
- ⭐ Favorite items
- 🔗 Auto-fetch bookmark titles from URLs
- 📤 Export to JSON
- 🛡️ Input validation
- ⚠️ Error handling

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account

### Installation

```bash
cd backend
npm install
```

### Configuration

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update `.env` with your MongoDB Atlas connection string:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/notes-bookmarks
JWT_SECRET=your-secret-key
```

### Run

```bash
# Development
npm run dev

# Production
npm start
```

Server runs at `http://localhost:5000`

---

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user (protected) |

### Notes (Protected Routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notes` | Get all notes |
| GET | `/api/notes/:id` | Get single note |
| POST | `/api/notes` | Create note |
| PUT | `/api/notes/:id` | Update note |
| DELETE | `/api/notes/:id` | Delete note |
| GET | `/api/notes/export/json` | Export all as JSON |

**Query Parameters:** `?q=searchTerm&tags=tag1,tag2&favorite=true`

### Bookmarks (Protected Routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookmarks` | Get all bookmarks |
| GET | `/api/bookmarks/:id` | Get single bookmark |
| POST | `/api/bookmarks` | Create bookmark |
| PUT | `/api/bookmarks/:id` | Update bookmark |
| DELETE | `/api/bookmarks/:id` | Delete bookmark |
| GET | `/api/bookmarks/export/json` | Export all as JSON |

**Query Parameters:** `?q=searchTerm&tags=tag1,tag2&favorite=true`

---

## Example Requests

### Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "john", "email": "john@example.com", "password": "password123"}'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "password": "password123"}'
```

### Create Note
```bash
curl -X POST http://localhost:5000/api/notes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"title": "My Note", "content": "Note content", "tags": ["work", "important"]}'
```

### Create Bookmark (auto-fetch title)
```bash
curl -X POST http://localhost:5000/api/bookmarks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"url": "https://github.com", "tags": ["dev"]}'
```

### Search Notes
```bash
curl -X GET "http://localhost:5000/api/notes?q=meeting&tags=work" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Response Format

### Success
```json
{
  "success": true,
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "message": "Error description"
}
```

## Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 404 | Not Found |
| 500 | Server Error |
