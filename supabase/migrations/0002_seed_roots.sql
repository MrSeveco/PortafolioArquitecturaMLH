-- 0002_seed_roots.sql
-- Las cuatro secciones raíz. Se publican de inmediato; su contenido interno se gestiona desde el admin.
insert into public.nodes (parent_id, slug, title, sort_order, status) values
  (null, 'historia',                   'Historia',                    1, 'published'),
  (null, 'tecnologia',                 'Tecnología',                  2, 'published'),
  (null, 'tecnicas-de-representacion', 'Técnicas de representación',  3, 'published'),
  (null, 'proyectos',                  'Proyectos',                   4, 'published')
on conflict do nothing;
