# Content Repurposing Studio

A multi-brand workspace prototype for planning content with clear context: every project belongs to a brand brief and starts from either existing content or raw footage.

## What you can do

- Add brand briefs with audience, voice, key message, guardrails, and channels.
- Create projects for repurposing source content or preparing a raw-footage edit.
- Keep each project’s source and editing direction alongside its brand context.
- Review and edit channel-specific draft ideas, then mark them approved.
- Search projects and filter the workspace by brand.

The app is currently a browser-only prototype. Sample content is included so the workflow is explorable immediately, and changes are saved in local browser storage. Draft generation uses local demo text, not Grok. Raw footage is not uploaded or processed; this version only keeps a local file reference in the project when it is created.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To verify a production build:

```bash
npm run build
```

## Next steps

1. Add a server-side xAI/Grok provider so API credentials never reach the browser.
2. Introduce authenticated workspaces and persistent storage for multiple clients.
3. Add secure object storage and a video-processing integration for footage workflows.
4. Preserve source attribution and require human review before publishing or scheduling.

## Stack

React, TypeScript, and Vite. No API credentials or media files are needed to run the demo.
