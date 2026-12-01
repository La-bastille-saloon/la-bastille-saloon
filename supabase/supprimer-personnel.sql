-- Révocation d'un membre sans supprimer son identité ni son historique.
alter table bastille_private.staff add column if not exists removed_at timestamptz;
alter table bastille_private.staff add constraint staff_removed_no_grade check (removed_at is null or grade is null);
create or replace function bastille_private.enrol(p_name text)
returns table(id uuid, display_name text, grade text)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise.'; end if;
  if p_name is not null then
    insert into bastille_private.staff (id, display_name)
    values (auth.uid(), trim(p_name)) on conflict on constraint staff_pkey do nothing;
  end if;
  if exists (select 1 from bastille_private.staff s where s.id = auth.uid() and s.removed_at is not null) then
    raise exception 'Ce compte a été retiré du personnel du saloon.';
  end if;
  return query select s.id, s.display_name, s.grade
    from bastille_private.staff s where s.id = auth.uid();
end $$;
create or replace function bastille_private.team()
returns table(id uuid, display_name text, grade text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(bastille_private.grade(), '') not in ('patron','co_patron') then
    raise exception 'Accès réservé à la direction.';
  end if;
  return query select s.id, s.display_name, s.grade
    from bastille_private.staff s where s.removed_at is null order by s.created_at, s.id;
end $$;
create or replace function bastille_private.assign(p_id uuid, p_grade text)
returns void language plpgsql security definer set search_path = '' as $$
declare caller_grade text; target_grade text;
begin
  perform pg_advisory_xact_lock(60017429);
  caller_grade := bastille_private.grade();
  if coalesce(caller_grade, '') not in ('patron','co_patron') then
    raise exception 'Accès réservé à la direction.';
  end if;
  select grade into target_grade from bastille_private.staff where id = p_id and removed_at is null;
  if not found then raise exception 'Compte introuvable.'; end if;
  if p_id = auth.uid() or target_grade = 'patron' or p_grade = 'patron' then
    raise exception 'Le grade Patron est protégé.';
  end if;
  if caller_grade = 'co_patron' and (target_grade = 'co_patron' or p_grade = 'co_patron') then
    raise exception 'Seul le Patron gère les Co-patrons.';
  end if;
  update bastille_private.staff set grade = p_grade where id = p_id and removed_at is null;
end $$;
create function bastille_private.remove_member(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare caller_grade text; target_grade text;
begin
  perform pg_advisory_xact_lock(60017429);
  caller_grade := bastille_private.grade();
  if auth.uid() is null or coalesce(caller_grade,'') not in ('patron','co_patron') then
    raise exception 'Accès réservé à la direction.';
  end if;
  select s.grade into target_grade from bastille_private.staff s where s.id=p_id and s.removed_at is null for update;
  if not found then raise exception 'Compte introuvable ou déjà supprimé.'; end if;
  if p_id=auth.uid() or target_grade='patron' then raise exception 'Ce compte est protégé.'; end if;
  if caller_grade='co_patron' and target_grade='co_patron' then raise exception 'Seul le Patron gère les Co-patrons.'; end if;
  update bastille_private.staff set grade=null, removed_at=now() where id=p_id;
end $$;
create function public.bastille_remove(p_id uuid)
returns void language sql security invoker set search_path = '' as $$ select bastille_private.remove_member(p_id) $$;
revoke all on function bastille_private.remove_member(uuid), public.bastille_remove(uuid) from public,anon,authenticated,service_role;
grant execute on function bastille_private.remove_member(uuid), public.bastille_remove(uuid) to authenticated;
notify pgrst, 'reload schema';
