# RoomIt - Meeting Room Booking System

A full-stack meeting room booking application built with **Next.js (App Router)**, **Node.js/Express**, and **MongoDB**.

## Project Structure

```
roomit/
├── backend/           # Express.js API server
│   ├── src/
│   │   ├── models/    # MongoDB schemas (Room, Booking, Waitlist)
│   │   ├── routes/    # API endpoints
│   │   ├── config/    # Database connection
│   │   ├── utils/     # Helper functions & seed data
│   │   └── index.js   # Express server entry point
│   ├── package.json
│   └── .env
│
└── frontend/          # Next.js App Router application
    ├── app/           # App Router pages
    │   ├── page.jsx        # Home (room listing)
    │   ├── rooms/[id]/     # Room booking with slot grid
    │   └── bookings/       # Manage bookings & waitlist
    ├── styles/
    ├── package.json
    └── tailwind.config.js
```

## Features Implemented

### Core Requirements (Section 3)
- **3.1 Double-Booking Prevention**: MongoDB unique compound index `(roomId, date, startTime)` prevents simultaneous bookings
- **3.2 Refund Window**: Server-side calculation - full refund if cancelled 2+ hours before, 50% if 1+ hour, none if <1 hour

### Extended Features (Section 4)
- **4.1 Recurring Bookings**: Weekly, bi-weekly, or monthly recurring reservations with child booking creation
- **4.2 Waitlist with Auto-Promotion**: Users can waitlist fully-booked slots; auto-promoted to confirmed when slot becomes available
- **4.3 Buffer Time Between Bookings**: Configurable cleanup buffer (default 30 min) after each room booking
- **4.4 Reschedule with Re-Validation**: Move bookings to new dates with concurrent booking validation
- **4.5 Per-User Daily Quota**: Max 4 hours (240 minutes) per day enforced server-side

### UI Features
- Room listing with capacity and hourly rates
- 30-minute slot grid for availability selection (8 AM - 6 PM)
- Email-based booking lookup
- Booking cancellation with refund calculation
- Waitlist management
- Reschedule interface

## Setup Instructions

### Prerequisites
- Node.js 18+ 
- MongoDB running locally (mongodb://localhost:27017) or Atlas connection string

### Backend Setup

1. **Install dependencies**:
   ```bash
   cd backend
   npm install
   ```

2. **Create .env file** (copy from .env.example):
   ```bash
   cp .env.example .env
   # Edit .env and set MONGODB_URI if not using local MongoDB
   ```

3. **Seed sample data** (optional):
   ```bash
   npm run seed
   # This creates 4 sample rooms and 4 test bookings
   ```

4. **Start backend server**:
   ```bash
   npm run dev
   # Server runs on http://localhost:5000
   ```

### Frontend Setup

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Start development server**:
   ```bash
   npm run dev
   # Frontend runs on http://localhost:3000
   ```

## API Endpoints

### Rooms
- `GET /api/rooms` - List all rooms
- `GET /api/rooms/:id/availability?date=YYYY-MM-DD` - Get availability for a specific date

### Bookings
- `POST /api/bookings` - Create booking (enforces quota, prevents double-booking)
- `GET /api/bookings?email=user@example.com` - Get user's bookings
- `GET /api/bookings/:id` - Get single booking details
- `PATCH /api/bookings/:id/cancel` - Cancel booking (calculates refund)
- `PATCH /api/bookings/:id/reschedule` - Reschedule to new date/time

### Waitlist
- `POST /api/waitlist` - Add to waitlist
- `GET /api/waitlist?email=user@example.com` - Get user's waitlist entries
- `DELETE /api/waitlist/:id` - Remove from waitlist

## Testing the System

### Test Double-Booking Prevention (3.1)
1. Go to `http://localhost:3000`
2. Select any room → pick same date/time slot with two different users
3. First booking succeeds (201), second fails (409 conflict)

### Test Refund Window (3.2)
1. Make a booking
2. Try cancelling from bookings page
3. Refund amount shown based on time until booking:
   - 2+ hours before: Full refund
   - 1-2 hours before: 50% refund
   - <1 hour: No refund

### Test Recurring Bookings (4.1)
1. When creating a booking, check "Recurring booking"
2. Select pattern (Weekly/Bi-weekly/Monthly) and end date
3. Multiple bookings created if slots available

### Test Waitlist Auto-Promotion (4.2)
1. Book a fully booked slot (all instances)
2. Go to bookings page, try adding someone to waitlist
3. When someone cancels the same slot, waitlist user auto-promoted

### Test Per-User Daily Quota (4.5)
1. Try booking 5+ hours in a single day
2. System rejects with "Daily booking quota exceeded" message

## Database Schema

### Room
```javascript
{
  name: String (unique),
  capacity: Number,
  description: String,
  hourlyRate: Number,
  bufferTimeMinutes: Number (default: 30)
}
```

### Booking
```javascript
{
  roomId: ObjectId,
  userEmail: String,
  userName: String,
  date: Date,
  startTime: String (HH:MM),
  endTime: String (HH:MM),
  durationMinutes: Number,
  totalPrice: Number,
  status: String (confirmed/cancelled/rescheduled),
  isRecurring: Boolean,
  recurringPattern: String (weekly/biweekly/monthly),
  recurringEndDate: Date,
  parentBookingId: ObjectId,
  refundAmount: Number
}
```

### Waitlist
```javascript
{
  roomId: ObjectId,
  userEmail: String,
  userName: String,
  date: Date,
  startTime: String,
  endTime: String,
  durationMinutes: Number,
  status: String (waiting/auto_promoted/cancelled)
}
```

## Architecture Highlights

- **Concurrent Request Handling**: MongoDB's unique index prevents race conditions
- **Server-Side Validation**: All business rules enforced on backend (quota, refunds, conflicts)
- **Responsive UI**: Grid-based slot selection with real-time availability updates
- **Error Handling**: Proper HTTP status codes and user-friendly error messages
- **Scalability**: Indexed queries for fast lookups, optimized for 10K+ bookings

## Technology Stack

**Backend**:
- Express.js 4.18
- MongoDB/Mongoose 8.0
- Node.js with ES modules

**Frontend**:
- Next.js 16 (App Router)
- React 19
- Axios for API calls
- Tailwind CSS for styling

## License

MIT
