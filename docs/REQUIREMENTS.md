# Requisitos — Portafolio Mateo Londoño Herrera

## Alcance

**Sitio público:** inicio, portafolio con filtros por categoría, detalle de proyecto, galería fotográfica independiente, servicios, contacto por WhatsApp y redes sociales.

**Panel privado (un único administrador):** login, dashboard, CRUD de proyectos, categorías, fotografías, galería, servicios; publicar / despublicar / archivar.

**Fuera de alcance (requiere autorización):** registro público, formularios de contacto, comentarios, tienda, multi-idioma, analítica de terceros.

## Requisitos no funcionales
- TypeScript estricto, validación Zod en todo borde (formularios, API, variables de entorno).
- Seguridad: RLS en todas las tablas, bucket privado, URLs firmadas temporales, sin `service_role` en cliente.
- Coste inicial \$0 (planes gratuitos de Cloudflare, Supabase, GitHub). Dominio propio excluido.
- Responsive, accesible (WCAG AA), SEO dinámico (metadatos, Open Graph, sitemap, robots).
- Sin contenido ficticio: estados vacíos elegantes.

## Criterios de aceptación
Ver sección 12 del brief original; se verificarán en la fase 5.

## Identidad visual
| Color | HEX | Uso |
|---|---|---|
| Azul grisáceo | #738393 | texto secundario, bordes |
| Azul pizarra | #45576D | superficies |
| Azul carbón | #2C3844 | fondo oscuro |
| Azul profundo | #2F3B4B | fondo base |
| Dorado cálido | #E4A546 | acento |

Tipografía: **Coworking** (títulos/encabezados, carga local vía `next/font/local` desde `public/fonts/Coworking.otf` y `public/fonts/Coworking.ttf`) + **Inter** (texto/cuerpo vía `next/font/google`). Ver ADR-004.
Logotipo: `public/brand/Logo.png` (usar el archivo original sin redibujar).
