# Portafolio — Mateo Londoño Herrera

Portafolio profesional de arquitectura con sitio público multi-vista y panel administrativo privado.

**Estado:** Sitio público dinámico conectado a Supabase (ISR con revalidación automática al editar desde el panel), rutas jerárquicas de hasta 4 niveles, entrega privada de medios (`/media/[id]/[variant]`), SEO (`sitemap.xml`, `robots.txt`) y panel administrativo completo (`/admin`).

## Comandos
- `npm run dev` — desarrollo en http://localhost:3000
- `npm run build` — compilación de producción
- `npm run lint` — verificación de tipos TypeScript (`tsc --noEmit`)

## Rutas principales
- `/` — Bienvenida y accesos a las secciones principales
- `/[section]/[[...path]]` — Vistas jerárquicas dinámicas leídas desde Supabase (RLS anónimo)
- `/media/[id]/[variant]` — Entrega privada de imágenes y PDFs desde el bucket `media` (URLs firmadas efímeras tras comprobar visibilidad)
- `/sitemap.xml` y `/robots.txt` — Metadatos dinámicos para buscadores
- `/admin/login`, `/admin` y `/admin/nodes/[id]` — Acceso privado, CRUD jerárquico y gestión de archivos del administrador

## Documentación
- [Configuración de Supabase](docs/SUPABASE_SETUP.md)
- [Requisitos](docs/REQUIREMENTS.md)
- [Arquitectura](docs/ARCHITECTURE.md)
- [ADR 0001 — Decisiones iniciales](docs/adr/0001-decisiones-iniciales.md)
- [ADR 0002 — Multi-vista, jerarquía y autenticación](docs/adr/0002-multivista-jerarquia-auth.md)

## Despliegue en Vercel y configuración
1. Sigue [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) para ejecutar las migraciones, desactivar el registro público y registrar el administrador.
2. Copia `.env.example` a `.env.local` para desarrollo local y configura `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en Vercel.

## Respaldo
Exportar BD con `supabase db dump` y descargar el bucket privado `media` periódicamente; el plan gratuito no incluye backups automáticos descargables.
