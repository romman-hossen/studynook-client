# StudyNook – Full Project Documentation

Library Study Room Booking (Assignment 9 · CAT_12)

| Part | Repo folder | Tech |
|---|---|---|
| Client | `studynook-client` | Next.js 16 (App Router), React 19, HeroUI v3, Tailwind v4, react-hot-toast |
| Server | `studynook-server` | Node.js, Express 5, MongoDB driver 7, JWT, bcryptjs, Better Auth (Google) |
| Database | MongoDB Atlas | Database **`Studynook`** |

**Live site:** https://studynook-client-smoky.vercel.app  
**Live API:** https://studynook-server-coral.vercel.app

---

## 1. What was done (summary)

1. **Reviewed the client**: lint and build passed, but I found and fixed 8 bugs (section 7).
2. **Built the whole server in one file** (`index.js`), written in a simple beginner style with no extra folders.
3. **Created the `Studynook` database** and seeded it with the 12 room cards from the old dummy data (`rooms.json`) plus a demo owner account.
4. **Removed all dummy data** from the client. Every page now reads and writes through the API.
5. **Tested everything**:
   - every API route with curl,
   - the full flow in the browser: login → add room → book → conflict → cancel → delete → logout.

---

## 2. How it works (big picture)

```
Browser ──► Next.js (localhost:3000)
              │  /api/*  is forwarded (next.config.mjs → rewrites)
              ▼
           Express server (localhost:5000)  ──►  MongoDB Atlas · Studynook
```

- The browser only talks to the Next.js site. Next.js forwards every `/api/...` request to Express.
- Because of this, the login cookie belongs to the **same site**. That's why `sameSite: "strict"` (which the assignment asks for) also works after deployment, even when the client and server are on different domains (two Vercel projects).
- The JWT lives in an **HTTP-only cookie** named `token`, so JavaScript can never read it.

---

## 3. Server setup (`studynook-server`)

### 3.1 Files

| File | What it is |
|---|---|
| `index.js` | The whole server: DB connection, middlewares, all routes, seeding |
| `rooms.json` | The 12 room cards that get inserted into the DB on first start |
| `.env` | Secrets (not committed – `.gitignore` has `.env*`) |
| `package.json` | Scripts `npm start` and `npm run dev` (nodemon) |

`db.js` was **removed** (it used `import` in a CommonJS project, and you asked for only `index.js`).

### 3.2 `.env` keys

```env
PORT=5000
DB_USER=your_atlas_user
DB_PASS=your_atlas_password
JWT_SECRET=long_random_string
CLIENT_URL=http://localhost:3000
NODE_ENV=development
BETTER_AUTH_SECRET=long_random_string
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

> Your old `.env` had the DB user and password on their own lines with **no key names**. I turned them into `DB_USER` / `DB_PASS` and kept your values. `JWT_SECRET` and `BETTER_AUTH_SECRET` were generated randomly. A backup of the old file was saved outside the project.

### 3.3 Install & run

```bash
cd studynook-server
npm install
npm run dev        # or: npm start
```

Expected log:
```
StudyNook server is running on port 5000
Connected to MongoDB (Studynook database)
12 rooms inserted into Studynook        ← only the very first time
```

New packages added: `jose` (JWT, CommonJS build), `cookie-parser`, `bcryptjs`, `better-auth`. The JWT is signed with `SignJWT` (HS256, 7 days) and checked by `authMiddleware` with `jwtVerify`; an invalid, forged or expired token gets `401`.

---

## 4. Database – `Studynook`

### `users`
```js
{
  _id, name, email, photoURL,
  password,          // bcrypt hash (email users only, Google users have none)
  provider,          // "email" | "google"
  bookings: [],      // booking ids as strings ($push / $pull)
  createdAt
}
```

### `rooms`
```js
{
  _id, name, description, image, floor,
  capacity: { min, max },
  hourlyRate, amenities: [],
  bookingCount,      // $inc +1 on booking, -1 on cancel
  ownerId,           // user _id as string (checked by the server)
  ownerName, ownerEmail, createdAt, updatedAt
}
```

### `bookings`
```js
{
  _id, roomId, roomName, userId, userName, userEmail,
  date: "YYYY-MM-DD", startTime: "10:00", endTime: "12:00",
  startHour: 10, endHour: 12,   // numbers, used for the conflict check
  totalCost,                    // calculated on the server
  note, status: "confirmed" | "cancelled",
  createdAt, cancelledAt
}
```

### Better Auth collections
`user`, `session`, `account` and `verification` are created by Better Auth for the Google login step. Leave them alone; our app uses its own `users` collection.

### Seed data
- On start, **if `rooms` is empty**, the server inserts the 12 rooms from `rooms.json`.
- It also creates the demo owner **demo@studynook.com / Password1**.
- The 3 rooms whose `ownerEmail` is the demo email belong to that account. The other 9 have `ownerId: null` (hosts without accounts), so nobody can edit or delete them.

---

## 5. API reference

Base URL: `http://localhost:5000` (from the client, just use `/api/...`).
🔒 = needs the `token` cookie. Without it the server answers `401 Unauthorized access`.

### 5.1 Auth

| Method | Route | Body | Result |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, photoURL, password }` | `201` Registration successful. Does **not** log in. Password must have 6+ characters, an uppercase and a lowercase letter. |
| POST | `/api/auth/login` | `{ email, password }` | Sets the `token` cookie, returns `{ user }`. Wrong details → `401 Invalid email or password` |
| POST | `/api/auth/google` | – | After Better Auth confirms Google: find or create the user, set the `token` cookie |
| GET 🔒 | `/api/auth/me` | – | `{ user }`, used on page reload so the user stays logged in |
| POST | `/api/auth/logout` | – | `res.clearCookie('token')` |
| * | `/api/ba/*` | – | Better Auth's own routes (Google redirect and callback) |

JWT payload: `{ userId }`. Expires in 7 days.
Cookie: `httpOnly: true`, `secure: true` in production, `sameSite: "strict"`.

### 5.2 Rooms

| Method | Route | Notes |
|---|---|---|
| GET | `/api/rooms/latest` | `sort({ createdAt: -1 }).limit(6)` for the home page |
| GET | `/api/rooms?search=&amenities=&minRate=&maxRate=` | `$regex` on name (special characters escaped), `$in` on amenities (comma list), `$gte` / `$lte` on hourlyRate |
| GET | `/api/rooms/:id` | `404` if not found or the id is invalid |
| GET 🔒 | `/api/my-rooms` | Rooms where `ownerId = req.user.id` |
| POST 🔒 | `/api/rooms` | Body: `{ name, description, image, floor, capacity:{min,max}, hourlyRate, amenities[] }`. The owner is the logged-in user. |
| PUT 🔒 | `/api/rooms/:id` | Owner only (`403` otherwise). An empty `image` keeps the old image. |
| DELETE 🔒 | `/api/rooms/:id` | Owner only. `$pull`s the room's booking ids from every user, deletes those bookings, then deletes the room. |

### 5.3 Bookings

| Method | Route | Notes |
|---|---|---|
| POST 🔒 | `/api/bookings` | Body: `{ roomId, date, startTime, endTime, note }`. Checks: 08:00–20:00, end after start, date not in the past, **no overlap**. Then `$inc bookingCount` and `$push` the booking id into `user.bookings`. Overlap → `409` |
| GET 🔒 | `/api/my-bookings` | `$lookup` joins room name, image and floor |
| PATCH 🔒 | `/api/bookings/:id/cancel` | Must be your booking (`403`), confirmed, and today or later. Sets `status: "cancelled"`, `$pull`s the id from `user.bookings`, `$inc bookingCount: -1` |

**Conflict check** (challenge 7.3): two bookings overlap when `oldStart < newEnd` **and** `oldEnd > newStart`:
```js
{ roomId, date, status: "confirmed", startHour: { $lt: endHour }, endHour: { $gt: startHour } }
```
Back-to-back bookings (10–12 and 12–14) are allowed. **Both** 7.3 options are done: the overlap check and `$push` / `$pull`.

---

## 6. Client changes (`studynook-client`)

### 6.1 New files

| File | Why |
|---|---|
| `src/lib/api.js` | `apiRequest(path, { method, body })`: one small fetch helper that sends cookies and throws the server's message on error |
| `.env.local` | `API_URL=http://localhost:5000` (git-ignored) |
| `.env.example` | The same key for other developers (note: `.env*` in `.gitignore` also hides this file) |
| `.claude/launch.json` | Dev-server config used for the browser test (safe to delete) |
| `STUDYNOOK_DOCUMENTATION.md` | This file |

### 6.2 Deleted files
- `src/data/rooms.js`, `src/data/bookings.js` (dummy data).
- `src/data/amenities.js` and `src/data/timeSlots.js` were **kept**: they are form options, not fake data.

### 6.3 Changed files

| File | Change |
|---|---|
| `next.config.mjs` | `rewrites` `/api/*` → Express; images allowed from any `https` host (user room and avatar URLs) |
| `src/context/AuthContext.jsx` | Real API calls. `useAuth()` keeps the same shape, plus `finishGoogleLogin()` |
| `src/components/auth/LoginForm.jsx` | Fixes C1/C2 + finishes Google login on `?google=success` |
| `src/components/auth/GoogleButton.jsx` | Starts the Better Auth → Google redirect |
| `src/components/auth/RegisterForm.jsx` | GoogleButton prop update |
| `src/components/home/LatestRooms.jsx` | `GET /api/rooms/latest` |
| `src/components/rooms/RoomsContent.jsx` | Server-side search and filters (400 ms debounce) |
| `src/components/rooms/RoomFilters.jsx` | Label "Amenities" (matches `$in` = any) |
| `src/app/rooms/[id]/page.jsx` | Fetches the room on the server (dynamic title = room name) |
| `src/components/rooms/RoomDetailsContent.jsx` | Owner check by id, real delete, booking count updates live |
| `src/components/rooms/BookingModal.jsx` | Real booking + fix C9 |
| `src/components/rooms/EditRoomModal.jsx` | Real `PUT` + saving state |
| `src/components/rooms/AddRoomContent.jsx` | Real `POST` |
| `src/components/rooms/MyListingsContent.jsx` | `GET /api/my-rooms`, real delete |
| `src/components/rooms/MyBookingsContent.jsx` | `GET /api/my-bookings`, real cancel |
| `src/components/rooms/RoomCard.jsx`, `RoomGrid.jsx` | `id` → `_id` |
| `src/components/layout/ProfileMenu.jsx` | Fix C10 (empty dropdown) |
| `src/components/layout/Navbar.jsx` | Fix C3 (mobile logout) |
| `src/app/(private)/layout.jsx` | Fix C11 (logout lands on Home) |
| `src/app/(private)/*/page.jsx` | `export const instant = false` (hides a dev-only Next 16 notice) |
| `src/components/home/WhyStudyNook.jsx` + `Footer.jsx` | Fix C4 (About link) |
| `README.md` | Auth / filter wording and the `.env.local` setup step |

Your own uncommitted edits in `Navbar.jsx` and `ProfileMenu.jsx` were kept; my changes sit on top of them.

---

## 7. Client bugs found & fixed

| # | Bug | Fix |
|---|---|---|
| C1 | After login, the `user` effect always called `router.replace("/")` and raced the push to the intended page | The effect now goes to the safe `redirect` path. One redirect only. |
| C2 | `?redirect=https://other-site.com` would send users off-site (open redirect) | Only paths that start with `/` (not `//`) are accepted |
| C3 | Mobile **Logout** had no toast or redirect and used `onClick` on a HeroUI Button | `onPress` + toast + go Home |
| C4 | Footer "About" pointed to `/rooms#about`, which doesn't exist | `/#about` + `id="about"` on the "Why StudyNook" section |
| C5 | `<AmenityChips maxVisible>` is not a real prop | Removed |
| C6 | Owner check compared emails | Compares `user._id === room.ownerId` (the server checks too) |
| C8 | `AddRoomContent` built an unused `fullRoom` object | Removed |
| C9 | **Confirm Booking crashed**: `e.preventDefault is not a function` (HeroUI `onPress` gives no DOM event). This was already broken in the mock version. | Removed `preventDefault` |
| C10 | **Profile dropdown opened empty**: plain `<div>`s inside `Dropdown.Menu` broke the react-aria collection, so Logout couldn't be reached on desktop | Header moved above the menu; divider → HeroUI `<Separator />` |
| C11 | Logout from a private page ended on `/login?redirect=...` | The guard remembers the user was logged in and sends them Home |

Not changed: `src/components/booking/*.jsx` are 4 empty placeholder files nothing imports. They're left in place because `STUDYNOOK_RULES.md` lists that folder. Delete them if you like.

---

## 8. Google login with Better Auth – what YOU need to do

It's fully wired but needs your Google keys. Until then the button shows "Google login is not available right now".

1. Go to **Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID** (type: Web application).
2. **Authorized JavaScript origins**: `http://localhost:3000` and `https://studynook-client-smoky.vercel.app`.
3. **Authorized redirect URIs**: `http://localhost:3000/api/ba/callback/google` and `https://studynook-client-smoky.vercel.app/api/ba/callback/google`.
4. Put the ID and secret into `studynook-server/.env` → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, then restart the server.
5. For the live site, add the same two keys in **Vercel → studynook-server → Settings → Environment Variables** (Production) and redeploy the server.

**Flow:**

```
Continue with Google
  → POST /api/ba/sign-in/social
  → Google
  → /api/ba/callback/google
  → /login?google=success
  → POST /api/auth/google
  → JWT cookie
  → redirect
```

---

## 9. Deployment (done – Vercel)

| Project | URL | Production env vars |
|---|---|---|
| **studynook-server** | https://studynook-server-coral.vercel.app | `DB_USER`, `DB_PASS`, `JWT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=https://studynook-client-smoky.vercel.app`, `NODE_ENV=production`, `CLIENT_URL=https://studynook-client-smoky.vercel.app` (+ Google keys when you have them) |
| **studynook-client** | https://studynook-client-smoky.vercel.app | `API_URL=https://studynook-server-coral.vercel.app` |

- `index.js` exports the Express app (`module.exports = app`) and only calls `app.listen` when not on Vercel.
- Better Auth is ESM-only, so it is loaded with `await import()`; `require()` crashed on Vercel's runtime.
- The client proxies `/api/*` to the server (Next.js rewrites), so the cookie is first-party and `SameSite=Strict` + `Secure` work.
- MongoDB Atlas Network Access allows `0.0.0.0/0` (Vercel has no fixed IPs).
- Both projects were deployed with the Vercel CLI (`vercel deploy --prod`). To redeploy after a change, run that again in the project folder, or connect the GitHub repo in Vercel → Settings → Git for automatic deploys.

Reloading any route is safe: private pages restore the session from `/api/auth/me` before deciding anything.

---

## 10. Testing that was done

**API (curl):** register validation, duplicate email, wrong password, login cookie flags (`HttpOnly; SameSite=Strict`), `/me`, `401` without cookie, add / update / delete room, `403` on someone else's room, booking, `409` overlap, back-to-back allowed, past date rejected, `$lookup` result, cancel twice (`400`), `bookingCount` up and down, `$pull` empties `user.bookings`, delete room removes its bookings, logout. The test user was deleted afterwards.

**Browser:** home shows the latest 6 from the DB · redirect after login · session survives reload · add room · details page title = room name · book (toast + count +1) · overlap toast · My Bookings join + cancel · delete room · profile menu · logout → Home · server search `?search=nook` · Google button without keys → friendly toast.
`eslint` clean · `next build` passes.

---

## 11. Live deployment test

Run against the live URLs through the client's `/api` proxy: register, login (cookie `HttpOnly; Secure; SameSite=Strict`), `/me`, add room, book, `409` overlap, My Bookings join, cancel, room details page title, delete room, logout → `{ user: null }`. In the browser: home shows 12 rooms from the DB, live search, private route → login redirect, Google button without keys → friendly toast, no console errors. All test data was removed afterwards.

## 12. Git history

- **studynook-server:** 24 commits on top of the original one, each a tested step (setup → MongoDB → seed → rooms → filters → auth → rooms CRUD → bookings → Google → stats → errors → Vercel → docs → fixes).
- **studynook-client:** 26 commits (13 original + API wiring, bug fixes, dummy-data removal, docs).

## 13. Still to do (your side)

- [ ] Add Google OAuth keys (section 8), locally and on Vercel
