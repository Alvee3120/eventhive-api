# EventHive API

Event and ticket booking backend with seat-count inventory and role-based access (attendee / organizer).

**Live URL:** [eventhive-api-1urc.onrender.com](https://eventhive-api-1urc.onrender.com/)
**Interview video:** https://drive.google.com/drive/folders/1AJZLogWIsYZZSkrSqutBa6doXNEITXJm?usp=sharing

## Tech stack
Node.js, TypeScript (strict), Express 5, PostgreSQL (`pg`, raw SQL, no ORM), Zod, bcrypt, jsonwebtoken.

## Architecture
Feature-based layered structure: `route -> controller -> service`. Centralized error handling with a custom `AppError`.

## Setup
1. Clone the repo and run `npm install`
2. Copy `.env.example` to `.env` and fill in the values
3. Run `npm run dev` (tables are created automatically on startup)

## Environment variables
```
PORT=5001
DATABASE_URL=
JWT_SECRET=
JWT_EXPIRES_IN=7d
```

## Authentication
Send the token as `Authorization: Bearer <token>` (or just `Authorization: <token>`).

## API endpoints
| # | Method | Path | Access |
|---|---|---|---|
| 1 | POST | /api/v1/auth/signup | Public |
| 2 | POST | /api/v1/auth/login | Public |
| 3 | POST | /api/v1/events | Organizer |
| 4 | GET | /api/v1/events?search= | Public |
| 5 | GET | /api/v1/events/:id | Public |
| 6 | PATCH | /api/v1/events/:id | Owner organizer |
| 7 | DELETE | /api/v1/events/:id | Owner organizer |
| 8 | POST | /api/v1/bookings | Authenticated |
| 9 | GET | /api/v1/bookings | Authenticated |
| 10 | PATCH | /api/v1/bookings/:id/cancel | Booking owner |

(Then, for each endpoint, add its request body example, success response, and error cases, copied from the assignment spec.)

## Business rules
- Organizers cannot book their own events (403)
- Booking and cancelling are rejected after the event date (400)
- Updating `total_seats` recalculates `available_seats = new_total - sold`
- Events with confirmed bookings cannot be deleted (400)
- Booking and cancelling run in database transactions with row locking