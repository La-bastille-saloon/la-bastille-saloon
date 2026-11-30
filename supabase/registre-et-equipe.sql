create schema if not exists bastille_private;
revoke all on schema bastille_private from public;
grant usage on schema bastille_private to authenticated;

create table bastille_private.staff (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  grade text check (grade in ('patron','co_patron','cuisinier','barman','salle')),
  created_at timestamptz not null default now()
);
create table bastille_private.register (
  id integer primary key check (id = 1),
  version integer not null default 0,
  tables jsonb
);
insert into bastille_private.register(id) values (1);
alter table bastille_private.staff enable row level security;
alter table bastille_private.register enable row level security;

create function bastille_private.grade()
returns text language sql stable security definer set search_path = ''
as $$ select grade from bastille_private.staff where id = auth.uid() $$;

create function bastille_private.enrol(p_name text)
returns table(id uuid, display_name text, grade text)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise.'; end if;
  if p_name is not null then
    insert into bastille_private.staff (id, display_name)
    values (auth.uid(), trim(p_name)) on conflict on constraint staff_pkey do nothing;
  end if;
  return query select s.id, s.display_name, s.grade
    from bastille_private.staff s where s.id = auth.uid();
end $$;

create function bastille_private.team()
returns table(id uuid, display_name text, grade text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(bastille_private.grade(), '') not in ('patron','co_patron') then
    raise exception 'Accès réservé à la direction.';
  end if;
  return query select s.id, s.display_name, s.grade
    from bastille_private.staff s order by s.created_at, s.id;
end $$;

create function bastille_private.assign(p_id uuid, p_grade text)
returns void language plpgsql security definer set search_path = '' as $$
declare caller_grade text; target_grade text;
begin
  perform pg_advisory_xact_lock(60017429);
  caller_grade := bastille_private.grade();
  if coalesce(caller_grade, '') not in ('patron','co_patron') then
    raise exception 'Accès réservé à la direction.';
  end if;
  select grade into target_grade from bastille_private.staff where id = p_id;
  if not found then raise exception 'Compte introuvable.'; end if;
  if p_id = auth.uid() or target_grade = 'patron' or p_grade = 'patron' then
    raise exception 'Le grade Patron est protégé.';
  end if;
  if caller_grade = 'co_patron' and (target_grade = 'co_patron' or p_grade = 'co_patron') then
    raise exception 'Seul le Patron gère les Co-patrons.';
  end if;
  update bastille_private.staff set grade = p_grade where id = p_id;
end $$;

create function bastille_private.read_register()
returns table(version integer, tables jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if bastille_private.grade() is null then raise exception 'Accès en attente de validation.'; end if;
  return query select r.version, r.tables from bastille_private.register r where r.id = 1;
end $$;

create function bastille_private.save_register(p_version integer, p_tables jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  member bastille_private.staff%rowtype;
  previous bastille_private.register%rowtype;
  section text;
begin
  select * into member from bastille_private.staff where id = auth.uid() for share;
  if member.grade is null then raise exception 'Accès en attente de validation.'; end if;
  select * into previous from bastille_private.register where id = 1 for update;
  if previous.version is distinct from p_version then return false; end if;
  if jsonb_typeof(p_tables) is distinct from 'object' or octet_length(p_tables::text)>12582912 then
    raise exception 'Sauvegarde invalide ou trop volumineuse.';
  end if;
  foreach section in array array['cabinet_state','navigation_preferences','resources','recipes','recipe_ingredients','fabrication_plans','suppliers','orders','pricing','pharmacy','movements','unpaid_debts','bureau_messages','attachments'] loop
    if jsonb_typeof(p_tables->section) is distinct from 'array' then
      raise exception 'Section du registre invalide.';
    end if;
  end loop;

  if member.grade not in ('patron','co_patron') then
    if previous.tables is null then raise exception 'Le Patron doit initialiser le registre.'; end if;
    foreach section in array array['navigation_preferences','recipes','recipe_ingredients','pricing','suppliers'] loop
      if p_tables->section is distinct from previous.tables->section then
        raise exception 'Modification réservée à la direction.';
      end if;
    end loop;
    if ((p_tables->'cabinet_state'->0) - 'cash_balance') is distinct from ((previous.tables->'cabinet_state'->0) - 'cash_balance')
       or jsonb_array_length(p_tables->'cabinet_state') <> 1
       or (select jsonb_agg(row - 'stock' order by ord) from jsonb_array_elements(p_tables->'resources') with ordinality as a(row, ord))
          is distinct from
          (select jsonb_agg(row - 'stock' order by ord) from jsonb_array_elements(previous.tables->'resources') with ordinality as a(row, ord)) then
      raise exception 'Modification réservée à la direction.';
    end if;
    if exists (
      select 1 from jsonb_array_elements(previous.tables->'movements') with ordinality as old(row,ord)
      where p_tables->'movements'->((old.ord-1)::integer) is distinct from old.row
    ) or exists (
      select 1 from jsonb_array_elements(p_tables->'movements') with ordinality as next(row,ord)
      where next.ord > jsonb_array_length(previous.tables->'movements')
        and next.row->>'actor_name' is distinct from member.display_name
    ) then raise exception 'Historique du registre protégé.'; end if;
    if p_tables->'resources' is distinct from previous.tables->'resources' and exists (
      with stock_movements as (
        select entry->>'resource_id' as resource_id,
          sum(((entry->'details'->>'stock_after')::numeric)-((entry->'details'->>'stock_before')::numeric)) as quantity
        from jsonb_array_elements(p_tables->'movements') with ordinality as m(entry,ord)
        where ord > jsonb_array_length(previous.tables->'movements')
          and jsonb_typeof(entry->'details'->'stock_before')='number'
          and jsonb_typeof(entry->'details'->'stock_after')='number'
          and jsonb_typeof(entry->'quantity_delta')='number'
          and abs((entry->'details'->>'stock_after')::numeric-(entry->'details'->>'stock_before')::numeric-(entry->>'quantity_delta')::numeric) <= 0.000000001
        group by 1
      )
      select 1
      from jsonb_array_elements(p_tables->'resources') with ordinality as updated(item,ord)
      cross join lateral (select previous.tables->'resources'->((updated.ord-1)::integer) as item) as original
      left join stock_movements m on m.resource_id=updated.item->>'id'
      where updated.item->'stock' is distinct from original.item->'stock'
        and case when jsonb_typeof(updated.item->'stock') is distinct from 'number'
                    or jsonb_typeof(original.item->'stock') is distinct from 'number' then true
          else (updated.item->>'stock')::numeric < 0 or
            abs((updated.item->>'stock')::numeric-(original.item->>'stock')::numeric-coalesce(m.quantity,0)) > 0.000000001
        end
    ) then raise exception 'Les corrections directes d’inventaire sont réservées à la direction.'; end if;
    if exists (
      select 1 from jsonb_array_elements(previous.tables->'bureau_messages') old(row)
      where old.row->>'author_id' is distinct from member.id::text
        and not (p_tables->'bureau_messages' @> jsonb_build_array(old.row))
    ) or exists (
      select 1 from jsonb_array_elements(p_tables->'bureau_messages') next(row)
      where not (previous.tables->'bureau_messages' @> jsonb_build_array(next.row))
        and (next.row->>'author_id' is distinct from member.id::text
          or next.row->>'author_name' is distinct from member.display_name)
    ) or exists (
      select 1 from jsonb_array_elements(previous.tables->'attachments') old(row)
      where split_part(old.row->>'id','/',1) is distinct from member.id::text
        and not (p_tables->'attachments' @> jsonb_build_array(old.row))
    ) or exists (
      select 1 from jsonb_array_elements(p_tables->'attachments') next(row)
      where not (previous.tables->'attachments' @> jsonb_build_array(next.row))
        and split_part(next.row->>'id','/',1) is distinct from member.id::text
    ) then raise exception 'Messages du Bureau protégés.'; end if;
  end if;

  update bastille_private.register set tables = p_tables, version = version + 1 where id = 1;
  return true;
end $$;

create function public.bastille_profile(p_name text default null)
returns table(id uuid, display_name text, grade text)
language sql set search_path = '' as $$ select * from bastille_private.enrol(p_name) $$;
create function public.bastille_team()
returns table(id uuid, display_name text, grade text)
language sql stable set search_path = '' as $$ select * from bastille_private.team() $$;
create function public.bastille_assign(p_id uuid,p_grade text)
returns void language sql set search_path = '' as $$ select bastille_private.assign(p_id,p_grade) $$;
create function public.bastille_read()
returns table(version integer,tables jsonb)
language sql stable set search_path = '' as $$ select * from bastille_private.read_register() $$;
create function public.bastille_save(p_version integer,p_tables jsonb)
returns boolean language sql set search_path = '' as $$ select bastille_private.save_register(p_version,p_tables) $$;

revoke all on all functions in schema bastille_private from public, anon, authenticated, service_role;
grant execute on function bastille_private.enrol(text), bastille_private.team(), bastille_private.assign(uuid,text),
  bastille_private.read_register(), bastille_private.save_register(integer,jsonb) to authenticated;
revoke all on function public.bastille_profile(text),public.bastille_team(),public.bastille_assign(uuid,text),
  public.bastille_read(),public.bastille_save(integer,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.bastille_profile(text),public.bastille_team(),public.bastille_assign(uuid,text),
  public.bastille_read(),public.bastille_save(integer,jsonb) to authenticated;
