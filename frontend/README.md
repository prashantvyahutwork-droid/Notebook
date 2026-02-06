# Personal Notes & Bookmark Manager - Frontend

A modern, responsive frontend built with Next.js 14 and Tailwind CSS.

## Features

- 🔐 User Authentication (Register/Login)
- 📝 Full CRUD for Notes
- 🔖 Full CRUD for Bookmarks
- 🔍 Real-time Search with debounce
- 🏷️ Tag Filtering (multi-select)
- ⭐ Favorite items
- 🌙 Dark Mode toggle
- 📤 Export to JSON
- 📱 Fully responsive design
- ✨ Smooth animations and transitions

## Quick Start

### Prerequisites
- Node.js 18+
- Backend API running on http://localhost:5000

### Installation

```bash
cd frontend
npm install
```

### Configuration

1. Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

2. Update if needed:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### Run

```bash
# Development
npm run dev

# Production build
npm run build
npm start
```

App runs at `http://localhost:3000`

---

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with login/register |
| `/notes` | Notes management (protected) |
| `/bookmarks` | Bookmarks management (protected) |

## Components

| Component | Description |
|-----------|-------------|
| `Navbar` | Sticky navigation with dark mode toggle |
| `NoteCard` | Note display with actions |
| `BookmarkCard` | Bookmark display with URL preview |
| `SearchBar` | Debounced search input |
| `TagFilter` | Multi-select tag filter |
| `Modal` | Reusable modal component |

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS 3
- **HTTP Client**: Axios
- **Authentication**: JWT (stored in localStorage)
