# Arquitectura (propuesta — fase 1, pendiente de aprobación)

Monolito modular Next.js (App Router) organizado por funcionalidades. Supabase como BaaS. Despliegue en Cloudflare Workers.

```
Navegador ──► Cloudflare Worker (Next.js vía OpenNext)
                 ├─ Server Components / Route Handlers / Server Actions
                 │     ├─ Supabase Auth (cookies, @supabase/ssr)
                 │     ├─ PostgreSQL (RLS, clave anon + JWT del usuario)
                 │     └─ Storage privado (bucket "media")
                 └─ /api/media/[id]  → verifica estado en BD → URL firmada corta
```

## Estructura
```
public/             brand/ (logotipo, favicon), fonts/ (tipografías locales)
src/app/            (public)/ admin/ api/
src/components/     ui, layout
src/features/       auth projects categories gallery services
src/infrastructure/ supabase (clientes server/browser, middleware de sesión)
src/lib/            validaciones, constantes, errores, utilidades
src/types/
supabase/migrations/  supabase/functions/
docs/  tests/
```

## Modelo de datos (borrador ER)
```mermaid
erDiagram
  projects ||--o{ project_images : tiene
  projects ||--o{ project_category_map : clasifica
  project_categories ||--o{ project_category_map : agrupa
  auth_users ||--o| admin_users : autoriza
  projects { uuid id PK text title text slug UK text status timestamptz published_at }
  project_images { uuid id PK uuid project_id FK text storage_path text alt int sort_order bool is_cover }
  project_categories { uuid id PK text name text slug UK int sort_order }
  project_category_map { uuid project_id FK uuid category_id FK }
  gallery_images { uuid id PK text storage_path text alt int sort_order bool is_published }
  services { uuid id PK text title text slug UK text image_path int sort_order bool is_active }
  admin_users { uuid user_id PK }
```
Reglas clave: portada única por proyecto con índice único parcial (`WHERE is_cover`); `status` con CHECK (`draft|published|archived`); función `is_admin()` `SECURITY DEFINER` con `search_path = ''`.

## Fotografías privadas
1. Bucket privado `media`; sin políticas `SELECT` públicas.
2. Endpoint de servidor recibe `kind` + `id`, consulta la fila (RLS como visitante), comprueba que el contenido padre esté `published`/activo y firma la URL (TTL ~10 min). El admin firma sus propios archivos con su sesión.
3. Las URLs ya emitidas funcionan hasta expirar: no hay revocación inmediata.
4. Subidas: validar MIME, extensión y tamaño; nombres UUID; redimensionar/convertir a WebP en cliente antes de subir; el borrado elimina fila y objeto (compensación si falla uno).

## Decisión de despliegue
Ver `docs/adr/`. Recomendación: OpenNext (`@opennextjs/cloudflare`), condicionada a una prueba de despliegue real en la cuenta del propietario.
