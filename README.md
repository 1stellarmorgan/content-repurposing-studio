# Content Repurposing Studio

A multi-brand workspace prototype for planning content with clear context: every project belongs to a brand brief and starts from either existing content or raw footage.

## What you can do

- Add brand briefs with audience, voice, key message, guardrails, and channels.
- Create projects for repurposing source content or preparing a raw-footage edit.
- Keep each project’s source and editing direction alongside its brand context.
- Review and edit channel-specific draft ideas, then mark them approved.
- Search projects and filter the workspace by brand.

The app is currently a browser-only prototype. Sample content is included so the workflow is explorable immediately; changes exist only in memory and disappear when the page reloads. Draft generation uses local demo text, not Grok. Raw footage is not uploaded or processed; this version only keeps a temporary file reference in the project.

**Do not enter private client information or use real footage in the demo.** There is no live authentication or application backend yet. A Supabase migration in `supabase/migrations/` establishes private, workspace-scoped database and storage policies for the future backend, but those policies do not make this frontend authenticated until the app is connected to a configured Supabase project.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To verify a production build:

```bash
npm run build
```

## Security foundation

The Supabase migration creates workspace membership checks, row-level security for workspace data, and a private `raw-footage` bucket whose object policies require membership in the workspace owning a footage project. See [SECURITY.md](SECURITY.md) for credential, upload, and deployment requirements.

To configure Supabase locally, copy `.env.example` to `.env.local` and add the project URL and public anon key. These variables are not consumed by the demo yet. Never put a Supabase `service_role` key, Grok API key, password, or other server secret in a `VITE_*` variable or browser code.

## Next steps

1. Add a server-side xAI/Grok provider so API credentials never reach the browser.
2. Connect Supabase Auth and load tenant data through the RLS-protected schema.
3. Implement resumable authenticated uploads and private media access; validate and scan media in an isolated processing service.
4. Preserve source attribution and require human review before publishing or scheduling.

## Stack

React, TypeScript, and Vite. No API credentials or media files are needed to run the demo.
