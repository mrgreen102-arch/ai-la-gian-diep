-- Schema cho game "Ai là Gián Điệp" trên Supabase
-- Chạy script này trong Supabase SQL Editor (hoặc qua CLI/API)

create table if not exists public.rooms (
  code text primary key,
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished')),
  settings jsonb not null default '{}'::jsonb,
  round integer not null default 0,
  game_number integer not null default 0,
  turn_order jsonb not null default '[]'::jsonb,
  votes jsonb not null default '{}'::jsonb,
  pending_white_hat_guess jsonb,
  last_white_hat_guess jsonb,
  last_round_result jsonb,
  round_history jsonb not null default '[]'::jsonb,
  used_word_pair_ids jsonb not null default '[]'::jsonb,
  current_word_pair_id text,
  current_category_label text,
  -- Các cột nhạy cảm: chỉ đọc/ghi từ Next.js server bằng service_role key
  current_civilian_word text,
  current_spy_word text,
  current_swapped_ab boolean not null default false,
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.room_players (
  id uuid primary key,
  room_code text not null references public.rooms(code) on delete cascade,
  name text not null,
  avatar_color text not null,
  is_host boolean not null default false,
  joined_at bigint not null,
  -- Vai trò và từ khóa bí mật: chỉ đọc/ghi từ server cho tới khi ván kết thúc
  role text check (role is null or role in ('civilian', 'spy', 'white_hat')),
  word text,
  is_eliminated boolean not null default false,
  eliminated_round integer
);

create index if not exists idx_room_players_room_code_joined
  on public.room_players(room_code, joined_at);

-- Ngăn tạo trùng tên người chơi (không phân biệt hoa/thường) trong cùng một phòng
create unique index if not exists idx_room_players_unique_name
  on public.room_players (room_code, lower(name));

-- Bảng tín hiệu đồng bộ công khai (KHÔNG chứa từ khóa hay vai trò)
-- Dùng với Supabase Realtime Postgres Changes để báo client tải lại state riêng của mình
create table if not exists public.room_sync_signals (
  room_code text primary key references public.rooms(code) on delete cascade,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

-- Bật Row Level Security để khóa truy cập trực tiếp vào dữ liệu mật từ client
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.room_sync_signals enable row level security;

-- Không cấp SELECT cho anon/authenticated trên rooms & room_players
-- (Mọi thao tác đọc/ghi đi qua Next.js API Route dùng SUPABASE_SERVICE_ROLE_KEY)

-- Chỉ cho phép client lắng nghe Postgres Changes trên bảng tín hiệu công khai room_sync_signals
drop policy if exists "Allow public read of room sync signals" on public.room_sync_signals;
create policy "Allow public read of room sync signals"
  on public.room_sync_signals
  for select
  to anon, authenticated
  using (true);

-- Cấp quyền truy cập bảng cho service_role (server) và khóa anon/authenticated trên bảng mật
grant usage on schema public to anon, authenticated, service_role;

grant all privileges on table public.rooms to service_role;
grant all privileges on table public.room_players to service_role;
grant all privileges on table public.room_sync_signals to service_role;

revoke all on table public.rooms from anon, authenticated;
revoke all on table public.room_players from anon, authenticated;

grant select on table public.room_sync_signals to anon, authenticated;

-- Bật Realtime replication cho room_sync_signals
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'room_sync_signals'
  ) then
    alter publication supabase_realtime add table public.room_sync_signals;
  end if;
end $$;
