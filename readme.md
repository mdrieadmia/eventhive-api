# EventHive API
 
A REST API for an event and ticket booking platform. Organizers can create and manage events, and users can browse, search and book tickets for them.
 
## Links
 
- Live API: https://eventhive-api-kappa.vercel.app
- GitHub Repository: https://github.com/mdrieadmia/eventhive-api
- Interview Video: https://drive.google.com/file/d/1xTpdt1fTwUDx1jWA8qHu32__d7qyZ-wY/view
## Features
 
- JWT authentication with bcrypt password hashing
- Role based access for attendees and organizers
- Event create, update and delete (only by the event owner)
- Search events by title or description
- Ticket booking with seat checking and automatic price calculation
- Booking cancellation that returns seats back to the event
- Raw SQL with parameterized queries (no ORM)
- Centralized error handling
## Getting Started
 
```bash
git clone https://github.com/mdrieadmia/eventhive-api.git
cd eventhive-api
npm install
cp .env.example .env
npm run dev
```
 
The server will run on `http://localhost:5000`.
 
## Environment Variables
 
Create a `.env` file in the root folder:
 
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```
 
## API Endpoints
 
Base URL: `/api/v1`
 
| Method | Endpoint | Access |
| :--- | :--- | :--- |
| POST | `/auth/signup` | Public |
| POST | `/auth/login` | Public |
| POST | `/events` | Organizer |
| GET | `/events` | Public |
| GET | `/events?search=keyword` | Public |
| GET | `/events/:id` | Public |
| PATCH | `/events/:id` | Event owner |
| DELETE | `/events/:id` | Event owner |
| POST | `/bookings` | Attendee, Organizer |
| GET | `/bookings` | Logged in user |
| PATCH | `/bookings/:id/cancel` | Booking owner |
 
For protected routes, send the token in the `Authorization` header as `Bearer <token>` or just `<token>`.
 
## Author
 
Md Riead Mia ([GitHub](https://github.com/mdrieadmia))
 
