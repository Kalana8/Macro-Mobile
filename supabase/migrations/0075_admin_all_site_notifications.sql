-- Extra push notifications (0074): admin roles get them for every site.
--
-- Before this, everyone got the extra alerts they'd switched on only for
-- the sites they're assigned to, so an admin with no sites assigned got
-- none, and a new site's activity didn't reach admins until they were
-- added to it. Now admin roles hear about every site; other roles still
-- only about their assigned sites. The switches in Roles & Access still
-- decide which kinds of alert each role gets.

create or replace function public.notify_ids(kind text, company uuid, site uuid, actor uuid, skip uuid[] default '{}')
returns uuid[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct e.id), '{}')
    from employees e
    join roles r on r.id = e.access_role_id
   where e.status = 'active'
     and coalesce((r.permissions -> 'notifications' ->> kind)::boolean, false)
     and e.id is distinct from actor
     and not (e.id = any (coalesce(skip, '{}')))
     and (
       r.is_admin
       or case
            when site is not null then exists (select 1 from employee_sites es where es.employee_id = e.id and es.site_id = site)
            else exists (
              select 1 from employee_sites mine
                join employee_sites theirs on theirs.site_id = mine.site_id and theirs.employee_id = actor
                join sites s on s.id = mine.site_id
               where mine.employee_id = e.id and (company is null or s.company_id = company))
          end
     );
$$;
revoke execute on function public.notify_ids(text, uuid, uuid, uuid, uuid[]) from public, anon, authenticated;

-- Leftovers from the first version of 0074, no longer used.
drop function if exists public.notify_role(text, uuid, uuid, text, text, text);
drop function if exists public.notify_ids(text, uuid, uuid);
