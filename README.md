# RentEase Backend

This project is the Node.js and Express backend for RentEase.

## 1. Install tools

Install Node.js 20 or newer and Git.

Check both:

```powershell
node --version
npm --version
git --version
```

## 2. Install packages

From this folder:

```powershell
npm install
```

## 3. Set local values

Copy `.env.example` to `.env`.

Add these values before running database or login features:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET`
- `ID_ENCRYPTION_KEY`
- Admin account details (only needed to create the first admin)
- Cloudinary keys

Do not commit `.env`.

Create two different random values in PowerShell by running this command twice:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the first value for `JWT_SECRET` and the second for `ID_ENCRYPTION_KEY`.
Each value must be 64 letters or numbers, and both must stay private.
After changing `.env`, stop the running server with Ctrl+C and run `npm run dev`
again so the app loads the new values.

## 4. Create the database

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Run `supabase/migrations/20261210_create_rentease_schema.sql`.
4. Confirm that 10 tables were created.
5. Use the Supabase Settings page to copy the project URL and service-role key.

## 5. Create the first admin

Set `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
and `ADMIN_PHONE_NUMBER` in `.env`, then run:

```powershell
npm run seed:admin
```

The script stores a password hash, not the plain password. Keep `.env` private.

## 6. Run the server

```powershell
npm run dev
```

Open `http://localhost:5000/health`.

## 7. Run tests

```powershell
npm test
```

## 8. Frontend API reference

See [docs/API.md](docs/API.md) for the API endpoints, roles, request data, and
response shapes used by the frontend. Run
`supabase/migrations/20261211_seed_rentease_amenities.sql` in Supabase SQL
Editor to load starter amenity choices.
