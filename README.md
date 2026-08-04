# Post Approval System (Node.js + Express + MySQL)

A public **home page** (`/`) lists every **approved** post (text + any number of photos/videos) for anyone to browse — no login required.

Two roles:
- **Admin** — logs in to a dashboard, sees every submitted post, and can **register, edit, delete, update, approve, and reject** posts and user accounts. Approving a post is what makes it appear on the public home page. Admin's own posts publish instantly (no self-approval needed).
- **User** — registers, logs in, and submits posts with **one or many photos/videos** (or plain text). Every user post starts as `pending` and only appears on the home page once an admin approves it. Users can edit/delete their own posts while still pending.

Both roles also get a **Profile** page: update your name/password, add a bio, profile photo, education, age, sex, home address, occupation, and a contact phone number — plus a public "View Profile" page anyone logged in can see.

## Tech stack
- Node.js + Express (server, routing)
- MySQL (via `mysql2`) — users, posts, post_media tables
- EJS (server-rendered views)
- express-session + connect-flash (login sessions, flash messages)
- bcryptjs (password hashing)
- multer (multi-file photo/video upload handling)

## Folder structure
```
post-system/
├── app.js                  # entry point
├── database.sql            # schema (manual reference; auto-run by initDb.js too)
├── config/
│   ├── db.js                # mysql2 connection pool
│   └── initDb.js            # creates DB/tables, safely upgrades older installs, seeds a default admin
├── middleware/auth.js       # isAuthenticated / isAdmin / isUser guards
├── routes/
│   ├── authRoutes.js        # /register /login /logout
│   ├── userRoutes.js        # /user/dashboard /user/posts/new ...
│   ├── adminRoutes.js       # /admin/dashboard /admin/users ...
│   └── profileRoutes.js     # /profile/:id (view) /profile/:id/edit
├── utils/
│   ├── upload.js             # multer config: multi-file post uploads + single profile-photo upload
│   ├── postType.js           # classifies an uploaded file as photo/video
│   └── attachMedia.js        # batch-attaches post_media rows onto a list of posts
├── views/                   # EJS templates (home, login, register, user/*, admin/*, profile/*)
└── public/
    ├── css/style.css
    └── uploads/             # uploaded photos/videos land here (uploads/profiles/ for avatars)
```

## Database model
- `users` — login + profile fields (`phone`, `profile_image`, `bio`, `education`, `age`, `gender`, `address`, `occupation`).
- `posts` — title, content/caption, status (`pending`/`approved`/`rejected`), who reviewed it.
- `post_media` — **one row per attached file**, linked to a post by `post_id`. This is what makes "attach one or unlimited photos/videos to a single post" possible — a post with 10 photos just has 10 rows here.

## Setup

1. **Install Node.js** (v18+) and **MySQL** (v8+) if you don't have them.

2. **Install dependencies**
   ```bash
   cd post-system
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set your real MySQL credentials:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=post_system
   SESSION_SECRET=some_long_random_string
   ```

4. **Run the app**
   ```bash
   npm start
   ```
   On first run, `config/initDb.js` automatically:
   - creates the `post_system` database and tables if they don't exist
   - **if you already had the earlier single-file version of this app**, safely adds the new profile columns and the `post_media` table, and migrates any old single-attachment posts into the new table (nothing is lost)
   - seeds one default admin account using the `DEFAULT_ADMIN_*` values in `.env`

   You'll see something like:
   ```
   Seeded default admin -> email: admin@example.com | password: Admin@123
   Server running at http://localhost:3000
   ```

   **Log in with that admin account immediately and change the password** (My Profile → Edit Profile), or just change `DEFAULT_ADMIN_PASSWORD` in `.env` before the very first run.

5. **Open the app**
   - `http://localhost:3000/` — public home page, shows all **approved** posts (open to anyone)
   - `http://localhost:3000/register` — create a normal user account
   - `http://localhost:3000/login` — log in as user or admin

## How it works

### User flow
1. Register at `/register` (name, email, password, optional phone) — always creates a `user` role account.
2. Log in → redirected to `/user/dashboard`.
3. Click **New Post** (or **+ Create Post** on the home page) → a Facebook-style composer opens: your avatar, a "What's on your mind?" box, and an **Add to your post** row.
   - The file input has `multiple` set — **choose one file or select dozens at once** (capped at 30 per post server-side as an abuse safeguard; raise `MAX_FILES_PER_POST` in `utils/upload.js` if you need more).
   - Each attached file is classified as photo or video automatically from its type — a single post can mix both.
   - All new posts are saved with `status = 'pending'`.
4. User sees their own posts with status badges: `pending`, `approved`, `rejected` (with admin's reason if rejected).
5. Pending posts can still be edited (add more media, remove specific existing files via checkboxes, change the caption) or deleted; once reviewed, they're locked.
6. **My Profile** (nav bar): view your profile, or edit it — change name, reset password, add/update bio, profile photo, education, age, sex, address, occupation, and contact phone.

### Admin flow
1. Log in → redirected to `/admin/dashboard`.
2. Dashboard shows stat counters (total/pending/approved/rejected/users) and a filterable list (Pending / Approved / Rejected / All).
3. Per post: **Approve**, **Reject** (with optional reason shown back to the user), **Edit** (title/content, add/remove media), **Delete**.
4. **New Post** (same multi-file composer as the user side) — admin posts are saved with `status = 'approved'` immediately and appear on the public home page right away.
5. **Users** tab (`/admin/users`): list all users with avatars, **Add** new users (including other admins), **Edit** (name/email/role/status/reset password), **Delete**.
6. **My Profile**: same profile view/edit page as users get, for the admin's own account.

### Profile pages (both roles)
- `GET /profile/:id` — read-only view: photo, bio, education, age, sex, address, occupation, phone, join date.
- `GET /profile/:id/edit` — edit form (own profile only): name, new password (optional, with confirmation), bio, profile photo upload, education, age, sex, address, occupation, phone.
- Author names/avatars on Home and in the admin Users list link straight to that person's profile.

## Security notes for production
- Admin accounts are **not** self-registerable through the public `/register` form — only the seeded default admin (or an existing admin via the admin panel) can create more admins.
- Change `SESSION_SECRET` and the default admin password before deploying.
- Put the app behind HTTPS; set `cookie: { secure: true }` in `app.js`'s session config once you're serving over HTTPS.
- `MAX_FILES_PER_POST` (in `utils/upload.js`) is a practical cap, not literally unlimited — this protects the server from a single request trying to upload thousands of files at once. Raise it if needed.
- Uploaded files currently live in `public/uploads` (served statically). For heavier traffic, move to S3/Cloud storage instead of local disk.

## Extending it
- Add pagination to `/admin/dashboard` and `/user/dashboard` once post volume grows.
- Add email notifications on approve/reject.
- Add a "Contact" form on the profile page if you want visitors to message a user without seeing their raw phone/email.
