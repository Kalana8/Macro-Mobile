-- The extra push notifications (0074, 0075) also show in the app's
-- Notifications list (the bell), not only as a phone notification.
--
-- Each alert is saved for every person it's sent to. They can read and
-- clear only their own. Kept for 30 days.

create table if not exists public.activity_alerts (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  title text not null,
  body text not null default '',
  href text not null default '/',
  created_at timestamptz not null default now()
);
create index if not exists activity_alerts_employee_idx on public.activity_alerts(employee_id, created_at desc);

alter table public.activity_alerts enable row level security;
drop policy if exists activity_alerts_self_select on public.activity_alerts;
create policy activity_alerts_self_select on public.activity_alerts for select to authenticated
  using (employee_id = auth.uid());
drop policy if exists activity_alerts_self_delete on public.activity_alerts;
create policy activity_alerts_self_delete on public.activity_alerts for delete to authenticated
  using (employee_id = auth.uid());
revoke all on public.activity_alerts from anon;
grant select, delete on public.activity_alerts to authenticated;

-- Sends one push and saves it in each person's list.
create or replace function public.push_and_save(ids uuid[], title text, body text, href text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if ids is null or cardinality(ids) = 0 then return; end if;
  insert into activity_alerts (employee_id, title, body, href)
  select i, title, coalesce(body, ''), coalesce(href, '/') from unnest(ids) as i;
  perform push_to(ids, title, body, href);
  -- Older than 30 days: gone.
  delete from activity_alerts where created_at < now() - interval '30 days';
end;
$$;
revoke execute on function public.push_and_save(uuid[], text, text, text) from public, anon, authenticated;

-- The extra alerts: full name to staff, initials to clients; pushed and saved.
create or replace function public.notify_role(kind text, company uuid, site uuid, actor uuid, title text, body_after_name text, href text, skip uuid[] default '{}')
returns void language plpgsql security definer set search_path = public as $$
declare
  who text;
  ids uuid[] := notify_ids(kind, company, site, actor, skip);
  staff uuid[];
  clients uuid[];
begin
  if cardinality(ids) = 0 then return; end if;
  select full_name into who from employees where id = actor;
  select array_agg(i) filter (where not sees_initials_only(i)), array_agg(i) filter (where sees_initials_only(i))
    into staff, clients from unnest(ids) as i;
  perform push_and_save(staff, title, concat_ws(' ', coalesce(who, 'Someone'), body_after_name), href);
  perform push_and_save(clients, title, concat_ws(' ', coalesce(initials_of(who), 'Someone'), body_after_name), href);
end;
$$;
revoke execute on function public.notify_role(text, uuid, uuid, uuid, text, text, text, uuid[]) from public, anon, authenticated;

-- Messages use the list directly: push and save too.
create or replace function public.push_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.last_message_at is distinct from old.last_message_at and new.last_message_at is not null and new.site_id is not null then
    perform push_and_save(notify_ids('messages', new.company_id, new.site_id, auth.uid()),
      'New message · ' || coalesce(nullif(new.title, ''), 'Conversation'),
      coalesce(nullif(new.last_update, ''), 'New message'), '/chat/' || new.id);
  end if;
  return new;
end;
$$;
