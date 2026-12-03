# ADR-0002 — Sitio multi-vista, jerarquía de contenido y autenticación (PROPUESTA ACORDADA, sin implementar)

Reemplaza ADR-002 (Cloudflare/OpenNext): el despliegue es en Vercel. Supabase se mantiene como backend ($0).

## Decisiones del propietario
1. Un nodo puede tener hijos y contenido propio a la vez.
2. «Proyectos» admite ficha técnica opcional (área, año, cliente, materiales, ubicación).
3. Profundidad máxima: 4 niveles. No se conservan URLs antiguas al renombrar.
4. Eliminar un nodo elimina todo su subárbol (con confirmación que indique el conteo).
5. Almacenamiento privado si cuesta $0; si no, público.
6. Supabase aceptado mientras exista alternativa de costo $0.
7. Footer: misma imagen y contenido; distinto tamaño según dispositivo.
8. Admin usable desde móvil y escritorio.

## Rutas
`/` bienvenida · `/[section]/[[...path]]` (historia, tecnologia, tecnicas-de-representacion, proyectos) · `/admin/*` (layout propio).
Layout `(site)`: Header · main · SiteFooter. El footer usa `public/brand/footer.png` (variante móvil opcional).

## Modelo
`nodes(id, parent_id, slug, title, description, cover_media_id, sort_order, status, tech_sheet jsonb null)` con `unique(parent_id, slug)`, `depth <= 4`, prevención de ciclos y cuatro raíces fijas.
`node_media(id, node_id, kind image|pdf, storage_path, cover_path, title, alt, sort_order)`.
Visible solo si el nodo y todos sus ancestros están publicados.

## Autenticación
Supabase Auth, un único usuario creado manualmente, registro público desactivado, verificación en servidor + RLS (`admin_users`). Opcional: TOTP.
Descartado: credenciales en variables de entorno (obliga a usar `service_role` y a implementar hash, sesiones y límite de intentos manualmente).

## Pendiente de verificar
- Imágenes privadas servidas por una ruta propia con URL estable (no URLs firmadas directas) para que la caché de `next/image` funcione.
- Vercel Hobby es solo para uso personal no comercial.
