# Configuración de Supabase y recursos

Guía para dejar operativo el esquema de base de datos, el bucket privado y la cuenta única del administrador.

## 1. Ejecutar las migraciones SQL
1. Abre tu proyecto en el dashboard de Supabase y ve a **SQL Editor**.
2. Ejecuta primero el contenido completo de `supabase/migrations/0001_schema.sql`.
3. Ejecuta después `supabase/migrations/0002_seed_roots.sql` (crea las 4 secciones raíz: `historia`, `tecnologia`, `tecnicas-de-representacion` y `proyectos`).

## 2. Desactivar el registro público
1. Ve a **Authentication → Sign In / Providers** (o **Providers → Email** según la versión del panel).
2. Desactiva **Allow new users to sign up** (`OFF`). Así nadie puede registrarse por su cuenta.

## 3. Crear el administrador único
1. Ve a **Authentication → Users → Add user → Create new user**.
2. Ingresa tu correo y contraseña (activa **Auto Confirm User**).
3. Copia el **User UID** (UUID) del usuario recién creado.
4. En **SQL Editor**, autorízalo en la tabla `admin_users`:
   ```sql
   insert into public.admin_users (user_id)
   values ('<UUID-DEL-USUARIO>');
   ```

## 4. Variables de entorno (local y Vercel)

### Forma rápida (desde el panel de Supabase)
1. En la barra superior del proyecto haz clic en **Connect**.
2. Elige **App Frameworks → Next.js**.
3. Copia las dos variables mostradas: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

### Forma manual (rutas actuales del panel)
1. Ve a **Project Settings → Data API** y copia **Project URL** (`https://<project-ref>.supabase.co`) → `NEXT_PUBLIC_SUPABASE_URL`.
2. Ve a **Project Settings → API Keys** y copia la **Publishable key** (`sb_publishable_...`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   - *Nota:* en la pestaña **Legacy anon, service_role API keys** aparece la antigua llave `anon` (JWT), que está deprecada rumbo a 2027. El proyecto también acepta `NEXT_PUBLIC_SUPABASE_ANON_KEY` como respaldo, pero se recomienda usar la **Publishable key**.

### Dónde pegarlas
- **En local:** copia `.env.example` como `.env.local` en la raíz del proyecto, pega ambos valores y reinicia `npm run dev`. Nunca subas `.env.local` a Git.
- **En Vercel:** ve a **Project → Settings → Environment Variables**, agrega `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` para *Production* (y *Preview* si la usas), guarda y haz **Redeploy**.

> **Importante:** nunca expongas la **Secret key** (`sb_secret_...`) ni la antigua `service_role` en el cliente, en variables `NEXT_PUBLIC_*` ni en el repositorio.

## 5. Imagen del footer
`public/brand/footer.png` ya está presente en el proyecto; el componente `SiteFooter` lo detecta y renderiza automáticamente a todo el ancho sin cambios de código.
