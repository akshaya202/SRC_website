# SRC Builds & Design

Responsive React and Express website for SRC Builds & Design. The public site includes the company introduction, founder profiles, a gallery, testimonials and an enquiry form. The `/admin` area uses the existing server-verified email/password credentials and manages enquiries, projects and gallery uploads.

## Run locally

1. Install Node.js 18+ and run `npm install`.
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `.env`. Set `ADMIN_EMAIL`, the existing bcrypt `ADMIN_PASSWORD_HASH`, and a strong `JWT_SECRET` for Admin sign-in. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only; it is used by protected backend Admin operations and must never use a `VITE_` prefix.
3. Run [`backend/schema.sql`](./backend/schema.sql) in the Supabase SQL Editor. It creates/updates the tables, RLS policies and public `gallery` storage bucket.
4. Run `npm run dev` to start the site and API. The website is at `http://localhost:5173`; sign in at `/admin` with `ADMIN_EMAIL` and its matching password. For production, deploy the frontend to Vercel and the API to Render. Set `CLIENT_ORIGIN` on Render to the exact deployed Vercel origin and start the API with `npm start`. The Vercel rewrites proxy `/api` and `/uploads` to `https://src-website.onrender.com`; update `vercel.json` if the Render service hostname changes.

The public gallery combines project rows, uploaded gallery media and the existing fallback images. Project images and home-gallery uploads are stored in the public Supabase Storage bucket named `gallery`. Public visitors can read published projects and gallery media and submit enquiries, but cannot read or modify enquiry records. Admin requests use a signed, HTTP-only server session; the backend verifies it before using the server-only service-role key for protected operations. RLS remains enabled and its existing authenticated-user policies still require `app_metadata.role = 'admin'` for direct Supabase Auth operations. The legacy Admin login does not satisfy those policies directly, so privileged data and Storage operations must go through the authorized backend API.
