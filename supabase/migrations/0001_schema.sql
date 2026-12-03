-- 0001_schema.sql
-- Contenido jerárquico (nodos anidados hasta 4 niveles), medios, administrador, RLS y Storage privado.
-- Se ejecuta en el SQL Editor de Supabase o con `supabase db push`.

-- ---------------------------------------------------------------------------
-- Administrador autorizado (se crea MANUALMENTE; no hay registro público)
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

-- El administrador solo puede ver su propia fila; nadie escribe vía API.
create policy "admin_users: ver propia fila"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Nodos (categorías / subcategorías / proyectos) — lista de adyacencia
-- ---------------------------------------------------------------------------
create table public.nodes (
  id             uuid primary key default gen_random_uuid(),
  parent_id      uuid references public.nodes (id) on delete cascade,
  slug           text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title          text not null check (length(btrim(title)) > 0),
  description    text,
  depth          smallint not null default 1 check (depth between 1 and 4),
  sort_order     integer not null default 0,
  status         text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  tech_sheet     jsonb check (tech_sheet is null or jsonb_typeof(tech_sheet) = 'object'),
  cover_media_id uuid,
  published_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Slug único entre hermanos (las raíces, con parent_id nulo, se tratan aparte).
create unique index nodes_slug_root_uq    on public.nodes (slug) where parent_id is null;
create unique index nodes_slug_sibling_uq on public.nodes (parent_id, slug) where parent_id is not null;
create index nodes_parent_sort_idx        on public.nodes (parent_id, sort_order);

-- ---------------------------------------------------------------------------
-- Medios de cada nodo (imágenes y PDFs; el binario vive en Storage)
-- ---------------------------------------------------------------------------
create table public.node_media (
  id           uuid primary key default gen_random_uuid(),
  node_id      uuid not null references public.nodes (id) on delete cascade,
  kind         text not null check (kind in ('image', 'pdf')),
  storage_path text not null unique,
  cover_path   text,
  title        text,
  alt          text,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  unique (id, node_id),
  check (kind <> 'pdf' or cover_path is not null)
);
create index node_media_node_sort_idx on public.node_media (node_id, sort_order);
create index node_media_cover_path_idx on public.node_media (cover_path) where cover_path is not null;

-- La portada de un nodo debe ser un medio del propio nodo.
alter table public.nodes
  add constraint nodes_cover_fk
  foreign key (cover_media_id, id)
  references public.node_media (id, node_id)
  on delete set null (cover_media_id);

-- ---------------------------------------------------------------------------
-- Triggers: updated_at, profundidad, ciclos, raíces protegidas
-- ---------------------------------------------------------------------------
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger nodes_set_updated_at
  before update on public.nodes
  for each row execute function public.tg_set_updated_at();

create or replace function public.tg_nodes_before_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  parent_depth smallint;
  subtree_height integer;
begin
  -- Las raíces solo se crean desde migraciones y no se mueven ni se renombran.
  if tg_op = 'INSERT' then
    if new.parent_id is null and current_user not in ('postgres', 'supabase_admin') then
      raise exception 'No se pueden crear secciones raíz';
    end if;
  else
    if old.parent_id is null and (new.parent_id is not null or new.slug <> old.slug) then
      raise exception 'Las secciones raíz no se pueden mover ni cambiar de slug';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.parent_id is not distinct from old.parent_id then
    -- Sin cambio de padre la profundidad no se toca. Solo el trigger de movimiento
    -- (nivel de trigger > 1) puede reescribirla; una actualización directa se ignora.
    if pg_trigger_depth() = 1 then
      new.depth := old.depth;
    end if;
  elsif new.parent_id is null then
    new.depth := 1;
  else
    if tg_op = 'UPDATE' and new.parent_id is distinct from old.parent_id then
      -- Evitar ciclos: el nuevo padre no puede ser el propio nodo ni un descendiente.
      if new.parent_id = new.id or exists (
        with recursive d as (
          select id from public.nodes where parent_id = new.id
          union all
          select n.id from public.nodes n join d on n.parent_id = d.id
        )
        select 1 from d where id = new.parent_id
      ) then
        raise exception 'Movimiento inválido: crearía un ciclo';
      end if;
    end if;

    select depth into parent_depth from public.nodes where id = new.parent_id;
    if parent_depth is null then
      raise exception 'El nodo padre no existe';
    end if;
    new.depth := parent_depth + 1;

    -- La profundidad total (incluido el subárbol que se mueve) no puede superar 4.
    if tg_op = 'UPDATE' then
      with recursive d as (
        select id, 0 as h from public.nodes where parent_id = new.id
        union all
        select n.id, d.h + 1 from public.nodes n join d on n.parent_id = d.id
      )
      select coalesce(max(h) + 1, 0) into subtree_height from d;
    else
      subtree_height := 0;
    end if;
    if new.depth + subtree_height > 4 then
      raise exception 'Profundidad máxima (4 niveles) superada';
    end if;
  end if;

  -- Fecha de publicación consistente con el estado.
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger nodes_before_write
  before insert or update on public.nodes
  for each row execute function public.tg_nodes_before_write();

-- Al mover un nodo, recalcular la profundidad de sus descendientes.
create or replace function public.tg_nodes_after_move()
returns trigger language plpgsql set search_path = '' as $$
begin
  with recursive d as (
    select id, new.depth + 1 as new_depth from public.nodes where parent_id = new.id
    union all
    select n.id, d.new_depth + 1 from public.nodes n join d on n.parent_id = d.id
  )
  update public.nodes n set depth = d.new_depth from d where n.id = d.id;
  return null;
end;
$$;

create trigger nodes_after_move
  after update of parent_id on public.nodes
  for each row when (old.parent_id is distinct from new.parent_id)
  execute function public.tg_nodes_after_move();

create or replace function public.tg_nodes_protect_root_delete()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.parent_id is null then
    raise exception 'Las secciones raíz no se pueden eliminar';
  end if;
  return old;
end;
$$;

create trigger nodes_protect_root_delete
  before delete on public.nodes
  for each row execute function public.tg_nodes_protect_root_delete();

-- ---------------------------------------------------------------------------
-- Visibilidad: un nodo es público si él y todos sus ancestros están publicados
-- ---------------------------------------------------------------------------
create or replace function public.is_node_visible(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with recursive up as (
    select id, parent_id, status from public.nodes where id = target
    union all
    select n.id, n.parent_id, n.status from public.nodes n join up on n.id = up.parent_id
  )
  select exists (select 1 from up) and not exists (select 1 from up where status <> 'published');
$$;

-- ¿El archivo de Storage pertenece a un medio de un nodo visible?
create or replace function public.is_media_object_visible(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.node_media m
    where (m.storage_path = object_name or m.cover_path = object_name)
      and public.is_node_visible(m.node_id)
  );
$$;

grant execute on function public.is_admin()                      to anon, authenticated;
grant execute on function public.is_node_visible(uuid)           to anon, authenticated;
grant execute on function public.is_media_object_visible(text)   to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.nodes      enable row level security;
alter table public.node_media enable row level security;

create policy "nodes: lectura pública de contenido visible"
  on public.nodes for select
  to anon, authenticated
  using (public.is_node_visible(id) or (select public.is_admin()));

create policy "nodes: el admin inserta"
  on public.nodes for insert to authenticated
  with check ((select public.is_admin()) and parent_id is not null);

create policy "nodes: el admin actualiza"
  on public.nodes for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "nodes: el admin elimina"
  on public.nodes for delete to authenticated
  using ((select public.is_admin()));

create policy "node_media: lectura pública de contenido visible"
  on public.node_media for select
  to anon, authenticated
  using (public.is_node_visible(node_id) or (select public.is_admin()));

create policy "node_media: el admin inserta"
  on public.node_media for insert to authenticated
  with check ((select public.is_admin()));

create policy "node_media: el admin actualiza"
  on public.node_media for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "node_media: el admin elimina"
  on public.node_media for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Storage: bucket PRIVADO "media"
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', false, 26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- El admin gestiona todos los archivos del bucket.
create policy "media: admin lee"
  on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin sube"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin actualiza"
  on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin elimina"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

-- Los visitantes solo pueden obtener URLs firmadas de archivos de contenido publicado.
create policy "media: visitantes leen solo contenido publicado"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'media' and public.is_media_object_visible(name));
