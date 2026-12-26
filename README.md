# MentorBridge – updated project

## Stack
- Frontend: Next.js 15, React 19, TypeScript, CSS
- Backend: Node.js, Express, MongoDB/Mongoose
- Authentication: bcrypt password hashing + JWT
- Email verification/password recovery: Nodemailer + time-limited 6-digit OTP
- Live messaging: Socket.IO + MongoDB message persistence

## Setup
1. Install Node.js LTS and MongoDB (local service or Atlas).
2. In `backend`, copy `.env.example` to `.env` and fill in your MongoDB URI, a long random `JWT_SECRET`, SMTP credentials and admin credentials.
3. Use a Google App Password for Gmail SMTP (not your normal Gmail password). Enable 2-Step Verification on that Gmail account first.
4. Run `npm install` in `backend` (this resolves Nodemailer and creates a fresh lockfile), then `npm run seed:admin`, then `npm run dev`.
5. In `frontend`, create `.env.local` containing `NEXT_PUBLIC_API_URL=http://localhost:5000/api`, run `npm install`, then `npm run dev`.
6. Open `http://localhost:3000`.

## Email verification flow
- Registration creates a student/mentor account and emails a 6-digit OTP.
- User verifies at `/verify-email`; OTP is hashed in MongoDB, expires in 10 minutes, and has a five-attempt limit.
- Login is denied until `emailVerified=true`.
- Forgot password sends a separate reset OTP; reset validates the OTP before updating the bcrypt password hash.
- SMTP must be configured for registration and recovery email delivery.

## Admin login
- Admin is NOT selectable on public registration.
- Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`.
- Run `npm run seed:admin` inside backend. This creates or updates the single configured admin account.
- Sign in through the normal `/login` page with those credentials; the server routes the admin to `/admin`.
- Example only: `admin@mentorbridge.local` / `ChangeThisToAUniquePassword123!` (change this immediately in `.env` before seeding; do not use the example in production).

## Messaging and requests
- Students can message mentors; mentors can message students.
- Messages are saved in MongoDB and emitted to the recipient's authenticated Socket.IO room.
- Conversation history is loaded from MongoDB; opening a conversation marks received messages as read.
- Students can view request statuses. Mentors can accept/reject pending requests and mark accepted requests completed.
- Only the assigned mentor can update a request; invalid transitions are rejected.

## Submission / demo checklist
- Start MongoDB, backend, and frontend.
- Configure SMTP and test with an email inbox you can access.
- Register with a real email, verify OTP, sign out/in.
- Test forgot-password OTP and login with the new password.
- Seed admin and verify `/admin` access; confirm a student cannot access it.
- Register a student and a mentor with separate inboxes; send a request, accept it, exchange messages in both directions, and mark the request completed.
- Check MongoDB collections: `users`, `mentorshiprequests`, `messages`, `sessions`, etc.

## Important limitations
This workspace cannot validate your real MongoDB connection, SMTP delivery, external credentials, or multi-device Socket.IO behavior without your own configured services. Run the checklist on the submission laptop before presenting. Existing user accounts created before email verification was added may need a one-time migration/verification decision; do not mark an email verified unless it is confirmed.
