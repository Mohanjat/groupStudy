# Migration plan

## Existing architecture

The repository is a React 19 JavaScript application built with TanStack Start and Vite, hosted as a Cloudflare Worker through Base44's Vite plugin. `src/router.jsx`, `src/start.js`, and `src/routes/__root.jsx` create the router, middleware, and shared document. `src/lib/AuthContext.jsx` resolves Base44 sessions in the browser; `src/lib/auth-middleware.js` authenticates protected server functions and passes them Base44 request context. The UI is primarily JSX and Tailwind CSS with shadcn/Radix components.

## Existing routes and screens

| URL | Existing source | Behavior |
| --- | --- | --- |
| `/` | `src/routes/index.jsx`, `src/components/landing/*` | Public landing page |
| `/login` | `src/routes/login.jsx`, `LoginPage` | Password/social login and MFA handoff |
| `/register` | `src/routes/register.jsx`, `RegisterPage` | Registration, email OTP verification, MFA handoff |
| `/forgot` | `src/routes/forgot.jsx`, `ForgotPasswordPage` | Password reset email request |
| `/reset-password` | `src/routes/reset-password.jsx`, `ResetPasswordPage` | Token-based password reset |
| `/mfa` | `src/routes/mfa.jsx`, `MfaPage` | MFA sign-in continuation and factor management |
| `/dashboard` | `src/routes/_authed/dashboard.jsx` | Study dashboard, streaks, goals, check-in, group summary/feed |
| `/sessions` | `src/routes/_authed/sessions.jsx` | Study-session history and CRUD |
| `/calendar` | `src/routes/_authed/calendar.jsx` | Calendar view and session CRUD |
| `/goals` | `src/routes/_authed/goals.jsx` | Goal and milestone CRUD |
| `/groups` | `src/routes/_authed/groups.index.jsx` | Group list, invitations, create/join |
| `/groups/$groupId` | `src/routes/_authed/groups.$groupId.jsx` | Group detail, members, feed and collaboration |
| `/feed` | `src/routes/_authed/feed.jsx` | Group activity, reactions, comments |
| `/leaderboard` | `src/routes/_authed/leaderboard.jsx` | Group study leaderboard |
| `/analytics` | `src/routes/_authed/analytics.jsx` | Study analytics and charts |
| `/profile` | `src/routes/_authed/profile.jsx` | Profile, preferences, avatar upload, account deletion |
| `/notifications` | `src/routes/_authed/notifications.jsx` | Notification list and read state |
| `/onboarding` | `src/routes/_authed/onboarding.jsx` | Profile onboarding |

Shared authenticated chrome is in `AppShell`, `Sidebar`, `MobileNav`, `Topbar`, `FocusBar`, and `TimerContext`. Existing reusable UI and feature components live under `src/components/`; utilities/hooks/providers are under `src/lib/` and `src/hooks/`.

## Backend entities and ownership

Base44 entity schemas in `base44/entities/` define nine collections: `User`, `Profile`, `StudySession`, `StudyGroup`, `GroupInvitation`, `Goal`, `DailyCheckIn`, `Activity`, and `Notification`. Most personal records are keyed by `user_email`; groups store `member_emails`, `owner_email`, and `invite_code`; invitations connect group and invitee; activity records have group, actor, reaction/comment arrays, and optional source references. Existing access rules are in each entity's `rls` section. MongoDB schemas and indexes must preserve these ownership boundaries and group membership checks.

`src/lib/server-fns.js` implements bootstrap/profile, session list/save/delete and overlap checking, goal list/save/delete/milestones, notifications/read state, daily check-in, teammate ping, invitation, and account deletion. `src/lib/group-fns.js` is empty in the checked-in source despite imports of its expected operations; group operations were not functional in the source. The migration reconstructs these operations from callers' data contracts and UI behavior. `src/lib/analytics-fns.js` computes dashboard and date-range analytics. `src/lib/server-helpers.server.js` contains profile creation, membership enforcement, notifications, member snapshots and session activity synchronization.

## Authentication and integrations

Authentication currently relies on Base44 hosted auth and SDK calls: registration plus email OTP verification, password login, reset request/reset, Google/social/SSO login, MFA challenge/handoff and factor management, and session lookup/logout. MFA flows use Base44-specific endpoints and PKCE/sessionStorage helpers in `authMfa.js` and `authMfaFlow.js`; they cannot be retained unchanged after removing Base44. Avatar upload uses `base44.integrations.Core.UploadPublicFile`. An MCP `ConsentPage` component calls Base44 APIs but is not wired to a route, and no MCP server configuration is present. `ai.server.js` adapts TanStack AI to the Base44 AI gateway, but repository search found no active chat/AI UI or call site; this is an adapter rather than a currently used feature. No app-owned HTTP API route or Stripe usage was found in the source search.

## Dependency inventory

The app uses React 19, TanStack Start/Router/Query, Base44 SDK/plugin/CLI, Tailwind 3, Radix/shadcn UI, React Hook Form/Zod, Framer Motion, Recharts, date utilities, Lucide, drag-and-drop and assorted UI/media/PDF packages. Migration should retain UI/runtime packages that have active imports, replace the router/build system with Next.js App Router, add TypeScript, Mongoose and a secure session/auth implementation, and remove Base44/TanStack Start/Cloudflare-only packages only after their call sites have replacements.

## Target mapping

| Current | Target |
| --- | --- |
| `src/routes/*` and TanStack route tree | `app/**/page.tsx`, layouts, `not-found.tsx`, loading/error boundaries |
| `createServerFn` modules | server-only services plus Server Actions for app mutations and Route Handlers for external HTTP APIs |
| Base44 entities | Mongoose models and validated services in `models/` and `lib/services/` |
| Base44 `auth.me` and hosted auth | Mongo-backed users, password hashing, secure HTTP-only session cookies, server-side authorization; provider/email/MFA integrations need explicit provider credentials |
| Base44 service-role CRUD | direct Mongo queries after session and record/group authorization checks |
| Base44 upload | authenticated upload route using a configured storage provider; do not persist browser file contents in Mongo |
| Base44 AI gateway adapter | no active product call site found; preserve a server adapter only if a concrete AI feature is found during complete source review, configured with a server-only provider key |
| `src/index.css`, Tailwind, components | preserve global design tokens and existing React components, progressively convert JS/JSX to TS/TSX |

## Migration sequence and compatibility risks

1. Replace Vite/TanStack Start foundation with stable Next.js App Router, strict TypeScript, Tailwind and `lib/db/mongodb.ts`; add environment example and basic health/build checks.
2. Implement Mongoose schemas for all nine entities and server-side auth/session primitives with Zod validation and explicit ownership checks.
3. Port every existing backend operation and group/analytics rule into services and actions while keeping the old implementation until each consumer is moved.
4. Move all routes and existing UI into App Router, preserving paths, auth flows, layout, styles, component interactions, charts and timer state.
5. Replace Base44-specific email OTP/password reset, social/SSO/MFA, upload and MCP consent integration behavior with compatible configured services, or document exact provider requirements where the old capability has no local implementation/credentials.
6. Remove obsolete platform files/dependencies only after all application imports are migrated; update docs and migration report.
7. Run dependency installation, typecheck, lint, production build, and available workflow/security checks. Database-backed tests require a configured MongoDB URI.

Potential breaking changes include invalidating Base44 sessions; provider credentials and a mail/storage provider are not present in the repository; MongoDB starts empty unless Base44 exports are imported; entity IDs and Base44-created metadata may need mapping; MCP consent is platform-specific; and social MFA/SSO behavior needs a replacement identity provider. A data export/import path is required before production cutover.
