# AGENTS.md

- Proyecto: portafolio de arquitectura de Mateo Londoño Herrera (Next.js, TS estricto, Tailwind, Zod, Supabase, Cloudflare Workers).
- Trabajo por fases; no avanzar sin aprobación del propietario. Fase actual: 1 (preparación) completada.
- Sin contenido ficticio. Sin registro público ni formularios de contacto.
- Seguridad: RLS siempre; bucket privado; nunca `service_role` ni `.env` reales en Git.
- Logotipo: usar el archivo existente, sin redibujarlo. Paleta en `docs/REQUIREMENTS.md`.
- Commits: Conventional Commits. Documentar cambios en `docs/`.
- Estructura: ver `docs/ARCHITECTURE.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
