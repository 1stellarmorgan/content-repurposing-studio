# Content Repurposing Studio

Content Repurposing Studio is an early prototype for a **creator-and-client content operations app**. The goal is to help creators and client teams automate the path from a clear brand brief and source material to reviewable, channel-specific content.

The planned AI workflow will use **Grok to understand source material and generate on-brand content**, with a human reviewing drafts before they move forward. Raw-footage editing is a separate planned workflow that will need secure media storage and video-processing services; this prototype does not claim that Grok edits video.

## What works today

- Add brand briefs with audience, voice, key message, guardrails, and channels.
- Create projects for repurposing source content or preparing a raw-footage edit.
- Keep each project’s source and editing direction alongside its brand context.
- Review and edit channel-specific draft ideas, then mark them approved.
- Search projects and filter the workspace by brand.

The current browser-only prototype lets you create brand briefs, start projects for either repurposing existing content or preparing a raw-footage edit, and review sample draft ideas. Sample content is included so the workflow is explorable immediately; changes exist only in memory and disappear when the page reloads. Draft generation uses local demo text, not Grok. Raw footage is not uploaded or processed; this version only keeps a temporary file reference in the project.

**Do not enter private client information or use real footage in the demo.** There is no live authentication or application backend yet. A Supabase migration in `supabase/migrations/` establishes private, workspace-scoped database and storage policies for the future backend, but those policies do not make this frontend authenticated until the app is connected to a configured Supabase project.

## What we’re building toward

- **A workspace for creators and client teams:** keep each client's brand brief, audience, voice, guardrails, and channels together.
- **Grok-assisted content creation:** use the brief and source material to produce channel-specific drafts that people can review, edit, and approve.
- **Two clear starting points:** repurpose an existing transcript, article, or post, or prepare raw footage for a separately secured editing pipeline.
- **A repeatable client workflow:** move from brief to draft to approval with the source and brand context attached at every step.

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
