
-- Mafia Night Online
-- Database setup for Supabase

create extension if not exists pgcrypto;

-- Rooms table
create table if not exists public.rooms (
    id uuid primary key default gen_random_uuid(),
    code text unique not null,
    host_id uuid not null,
    status text not null default 'waiting',
    created_at timestamptz not null default now()
);

-- Players table
create table if not exists public.players (
    id uuid primary key default gen_random_uuid(),
    room_id uuid not null
        references public.rooms(id) on delete cascade,
    user_id uuid not null,
    nickname text not null,
    is_host boolean not null default false,
    joined_at timestamptz not null default now(),
    unique (room_id, user_id)
);

create index if not exists players_room_id_idx
on public.players(room_id);

-- Enable Row Level Security
alter table public.rooms enable row level security;
alter table public.players enable row level security;

-- Remove old policies if they exist
drop policy if exists "rooms_read" on public.rooms;
drop policy if exists "rooms_insert" on public.rooms;
drop policy if exists "rooms_update" on public.rooms;

drop policy if exists "players_read" on public.players;
drop policy if exists "players_insert" on public.players;
drop policy if exists "players_update" on public.players;
drop policy if exists "players_delete" on public.players;

-- Room policies
create policy "rooms_read"
on public.rooms
for select
to authenticated
using (true);

create policy "rooms_insert"
on public.rooms
for insert
to authenticated
with check (host_id = auth.uid());

create policy "rooms_update"
on public.rooms
for update
to authenticated
using (host_id = auth.uid())
with check (host_id = auth.uid());

-- Player policies
create policy "players_read"
on public.players
for select
to authenticated
using (true);

create policy "players_insert"
on public.players
for insert
to authenticated
with check (user_id = auth.uid());

create policy "players_update"
on public.players
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "players_delete"
on public.players
for delete
to authenticated
using (user_id = auth.uid());

-- Enable realtime
alter publication supabase_realtime
add table public.rooms;

alter publication supabase_realtime
add table public.players;
