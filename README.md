# FocusCrew

FocusCrew is a study-group application migrated to **Next.js App Router**, React, TypeScript, Tailwind CSS, MongoDB and Mongoose. Existing React UI components and styling are retained while app routing and server-side data/auth have been moved to Next.js.

## Requirements and setup

- Node.js 20.9 or newer (required by Next.js 16)
- npm
- MongoDB connection string
- SMTP account credentials for registration verification and password reset email
- Optional Google OAuth credentials and Cloudinary credentials for Google sign-in and profile image upload

```powershell
npm install
Copy-Item .env.example .env.local
```

Set `MONGODB_URI`, a random `NEXTAUTH_SECRET` of at least 32 characters, and `NEXTAUTH_URL` in `.env.local`. Configure `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, and `AUTH_EMAIL_FROM` to enable SMTP for account verification, password reset, and crew invitations. Google login requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`; configure the Google callback as `${NEXTAUTH_URL}/api/auth/google/callback`. Avatar uploads require the Cloudinary variables; `CLOUDINARY_FOLDER` is optional. Secrets must stay server-side; do not prefix them with `NEXT_PUBLIC_`.

## Commands

```powershell
npm run dev       # development server
npm run typecheck # TypeScript check
npm run lint      # ESLint
npm run build     # production build
npm start         # serve production build
```

The app connects to MongoDB lazily on server requests. It does not require a MongoDB connection merely to render its public landing page, but authenticated/data workflows require a reachable database. Next.js can be deployed to a Node-compatible host; configure the same server environment variables there and use a managed MongoDB deployment with network access from the host.

## Structure

- `app/`: App Router pages, protected dashboard layout, and HTTP handlers
- `src/components/`: retained UI, feature components, and application chrome
- `lib/db/mongodb.ts`: cached Mongoose connection
- `models/`: Mongoose models matching the nine former Base44 entities
- `lib/actions/`: validated server actions for app data, groups, and analytics
- `lib/auth/`: password/session/email/TOTP helpers
- `scripts/importBase44Export.ts`: import JSON entity exports into MongoDB

## Base44 data import

Export each Base44 entity as a JSON array (or JSON object containing `items`/`data`) and save it as `<EntityName>.json` in one directory. Supported names: `User`, `Profile`, `StudySession`, `StudyGroup`, `GroupInvitation`, `Goal`, `DailyCheckIn`, `Activity`, `Notification`.

Set `MONGODB_URI`, then run:

```powershell
npm run db:import-base44 -- C:\path\to\export-directory
```

The importer preserves legacy IDs and remaps references. Re-running it upserts records by legacy ID. Imported users have no reusable Base44 password/session; they must complete a password reset, and imported accounts are marked unverified until the replacement flow verifies them. Review export completeness and take a database backup before production import. Import is not a substitute for testing a representative export first.

## Authentication and data

Password hashes use bcrypt. Sessions are signed JWTs in HTTP-only, secure-in-production cookies and are checked against the user's session version in MongoDB. TOTP and Google OAuth are implemented. Email sending and cloud uploads require the provider credentials above. Existing Base44 sessions cannot be carried over. MongoDB collections are created by Mongoose on use; schemas define indexes and validation.

### Debugging requests and database activity

In development, the browser console shows server-action request inputs, returned data, errors, and duration. The terminal shows HTTP request details, Mongoose collection operations and query arguments, database connection events, and uncaught Next.js request errors. Sensitive fields such as passwords, tokens, cookies, MFA codes, API keys, OAuth state, and MongoDB URI credentials are redacted. Uploaded file contents are never logged. Production logging is off by default; temporarily set `DEBUG_LOGS=true` to enable it, then turn it off after debugging.

## Known migration limits

The original project depended on Base44-hosted authentication, service integrations and deployment. Those credentials/data cannot be inferred from source. SMS MFA, arbitrary social/SSO providers, Base44 MCP consent, and Base44's AI credit gateway do not have active replacement workflows in this repository; the source contained no active AI feature or configured MCP server. The existing UI is still predominantly JSX, so strict TypeScript configuration is enabled for migrated TypeScript server/auth/data modules but the full JSX-to-TSX conversion remains outstanding. See `MIGRATION_REPORT.md` for the exact validation status and limitations.
