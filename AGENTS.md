# Agent instructions

## Project architecture

FocusCrew uses Next.js App Router (React 19), TypeScript strict mode, Tailwind CSS, Mongoose/MongoDB, Zod validation, bcrypt password hashes, and signed HTTP-only session cookies. The project is deployed to a Node-compatible Next.js host. Do not reintroduce Base44, TanStack Start, Vite, Cloudflare Worker, or Base44-only assumptions.

## Key paths

- `app/`: pages/layouts, protected route group, auth callbacks and profile upload handlers
- `src/components/`: existing interactive JSX UI and feature components
- `src/lib/`: client auth context, shared frontend utilities and action adapters
- `lib/db/mongodb.ts`: server-only cached Mongoose connection
- `models/index.ts`: all nine MongoDB entity schemas
- `lib/auth/`: server-only password/session/email/TOTP/auth actions
- `lib/actions/`: Zod-validated and authorized server actions for profile, sessions, goals, groups, notifications and analytics
- `scripts/importBase44Export.ts`: legacy JSON export importer
- `MIGRATION_PLAN.md`, `MIGRATION_REPORT.md`: source inventory and migration status

## Security requirements

- Keep database URI, signing secret, email/provider and Cloudinary secrets server-only. Never use `NEXT_PUBLIC_` for secrets.
- Every mutation validates input with Zod and checks the signed-in caller and record/group ownership in server code.
- Never trust UI route protection as API authorization. Verify authorization in every Server Action/Route Handler.
- Keep password hashes, TOTP secrets and recovery/challenge material excluded from ordinary user queries and responses.
- Never enable public/shared caching for user-specific data.

## Development

Copy `.env.example` to `.env.local`, configure MongoDB, `NEXTAUTH_SECRET` (32+ characters), and `NEXTAUTH_URL`; configure Resend, Google OAuth and Cloudinary only for those features. Run `npm run dev`, `npm run typecheck`, `npm run lint`, and `npm run build` as dependencies and network access permit. Do not claim external-service or database workflows were tested unless they were actually exercised.

Preserve the existing product interactions, page paths, component design and business rules. Prefer Server Components for server reads and existing client components where browser state/event handling is required. Convert remaining JSX to typed TSX incrementally without changing UI behavior.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
