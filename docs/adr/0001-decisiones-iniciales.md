# ADR — Decisiones iniciales (estado: PROPUESTA)

## ADR-001 Monolito modular Next.js + Supabase
Sin backend propio. Menos piezas, coste cero, RLS como barrera de autorización.

## ADR-002 Adaptador Cloudflare: OpenNext (propuesto)
- `@opennextjs/cloudflare` soporta Next.js 16, rutas dinámicas, SSR, ISR y Server Actions.
- `vinext` (reimplementación sobre Vite) es más reciente; se evaluará solo como alternativa si OpenNext falla en la prueba.
- Riesgo: plan gratuito de Workers con 10 ms de CPU/solicitud y límite de tamaño del bundle. Mitigación: páginas públicas estáticas/ISR, mínimo trabajo por request, medir en la prueba de despliegue.
- Estado: **no verificado con un despliegue real todavía**.

## ADR-003 Fotografías: bucket privado + URL firmada por endpoint de servidor
Se prefiere Route Handler en el mismo Worker frente a Edge Function de Supabase (menos latencia y un solo despliegue); la Edge Function sigue siendo opción.

## ADR-004 Tipografía e identidad gráfica
- Títulos / encabezados: **Coworking**, cargada de forma local con `next/font/local` desde `public/fonts/Coworking.otf` (con respaldo `public/fonts/Coworking.ttf`; en fase de implementación se puede convertir a `.woff2` para mejor rendimiento). La gestión de licencia comercial corresponde al propietario.
- Texto / cuerpo: **Inter**, cargada con `next/font/google` autoalojado por Next.js.
- Logotipo: archivo original ubicado en `public/brand/Logo.png` (se usa tal cual, sin redibujar).

## ADR-005 Autorización
Sesión Supabase + fila en `admin_users`, comprobada en RLS (`is_admin()`) y en el servidor. Registro público desactivado en Supabase Auth.
