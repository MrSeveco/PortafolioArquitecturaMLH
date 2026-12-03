# Portafolio — Mateo Londoño Herrera

Portafolio profesional de arquitectura con sitio público y panel administrativo privado.

**Estado:** Fase 1 completada. Landing estática (sin backend, sin contenido) en `src/app/page.tsx`.

## Comandos
- `npm run dev` — desarrollo en http://localhost:3000
- `npm run build` — compilación de producción
- `npm run preview` / `npm run deploy` — vista previa / despliegue en Cloudflare (OpenNext). Requiere `npx wrangler login`.

Documentación: [Requisitos](docs/REQUIREMENTS.md) · [Arquitectura](docs/ARCHITECTURE.md) · [ADR](docs/adr/0001-decisiones-iniciales.md)

## Configuración (se completará en fases posteriores)
1. Copiar `.env.example` a `.env.local` y completar valores.
2. Crear el proyecto Supabase y la cuenta administradora manualmente (registro público deshabilitado).
3. Aplicar migraciones de `supabase/migrations/`.

## Respaldo (borrador)
Exportar BD con `supabase db dump` y descargar el bucket `media` periódicamente; el plan gratuito no incluye backups automáticos descargables.
