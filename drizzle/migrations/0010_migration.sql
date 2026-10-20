create table public.private_messages(
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid(),
  recipient_id uuid not null,
  body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.private_messages to authenticated;
grant all on public.private_messages to service_role;
alter table public.private_messages enable row level security;
create policy "pm read own" on public.private_messages for select to authenticated using (auth.uid() in (sender_id, recipient_id));
create policy "pm send" on public.private_messages for insert to authenticated with check (sender_id = auth.uid() and recipient_id <> auth.uid() and not public.is_silenced(auth.uid()));
create policy "pm mark read" on public.private_messages for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy "pm delete own" on public.private_messages for delete to authenticated using (auth.uid() in (sender_id, recipient_id));
create index on public.private_messages(recipient_id, created_at desc);