# Security baseline

## Current status

The React app is still a demo. It has no login or backend connection. Demo edits are held in memory and are cleared on page reload; no credentials or media bytes are collected. Do not enter private client data or upload real footage.

The migration under `supabase/migrations/` is a backend policy foundation, not a deployed service. It creates private storage and workspace-scoped row-level security (RLS); authorization helper functions live in a non-public schema. Keep the `private` schema out of Supabase's API-exposed schemas. Apply the migration to a Supabase project and verify the policies with separate test users before connecting the UI or accepting real content.

## Login and credentials

- Use Supabase Auth for identity; this application must never store passwords, password hashes, recovery codes, or provider credentials in its own tables.
- Require verified email for password sign-in, configure breached-password checks and rate limits, and require MFA for workspace owners and administrators.
- Never log passwords, access/refresh tokens, recovery links, or signed media URLs.
- Keep any Supabase `service_role` key and xAI/Grok API key exclusively in a server-side secrets manager. Never expose them through `VITE_*` variables, static assets, source maps, or browser requests.
- The Supabase anon key is a public client identifier, not an authorization control. RLS must remain enabled and tested for every table and storage object.
- When adding browser auth, prefer a backend-for-frontend with `Secure`, `HttpOnly`, `SameSite` cookies. If using the Supabase browser SDK directly, document that its session tokens are accessible to JavaScript, defend against XSS, and do not treat browser storage as a security boundary.
- Add CSRF protection for cookie-authenticated state-changing requests, rotate sessions after authentication/privilege changes, and provide revocation and logout.

## Footage and tenant isolation

- Keep the `raw-footage` bucket private. The migration grants access only when the authenticated user is a member of the workspace owning the footage project referenced by the object path.
- Use server-generated UUIDs for workspace and project identifiers. Do not use client-supplied filenames as storage paths or authorization checks.
- Authorize upload, list, playback/download, replace, and delete independently. A hidden project or unguessable object key is not authorization.
- Issue short-lived signed URLs only after authorization; never log or persist them. Prefer authenticated storage requests where practical.
- Enforce upload size/type limits at the service boundary. MIME type and browser `accept` are untrusted; inspect file signatures, scan media, and process it in isolated workers with resource/time limits.
- Use resumable uploads for large video files. Keep originals private, scope processing credentials to the minimum required objects, and define retention/deletion behavior.
- Test that a user from workspace A cannot read, mutate, or create workspace B's rows or objects, including by changing IDs and object paths.

## Release gate

Do not enable real uploads until the app uses Supabase Auth, all workspace data is loaded through RLS-protected queries, the private-bucket policies have passed cross-tenant tests, and upload processing and signed-URL lifetimes have been reviewed. Do not claim the demo is production-secure until these conditions are met.
