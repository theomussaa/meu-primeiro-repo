-- ================================================================
-- Social Media Management Platform - Schema Supabase
-- Executar no SQL Editor do Supabase
-- ================================================================

-- Habilitar extensões necessárias
create extension if not exists "uuid-ossp";

-- ────────────────────────────────────────────────────────────────
-- Tabela: Contas Instagram ligadas
-- ────────────────────────────────────────────────────────────────
create table if not exists instagram_accounts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  instagram_account_id text not null unique,
  username text not null,
  name text,
  profile_picture_url text,
  followers_count integer default 0,
  page_id text,
  page_name text,
  access_token text not null, -- Encriptado em produção
  token_expires_at timestamptz,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_instagram_accounts_user_id on instagram_accounts(user_id);

-- ────────────────────────────────────────────────────────────────
-- Tabela: Posts do Instagram
-- ────────────────────────────────────────────────────────────────
create table if not exists instagram_posts (
  id uuid primary key default uuid_generate_v4(),
  instagram_account_id uuid not null references instagram_accounts(id) on delete cascade,
  post_id text not null unique,
  caption text,
  media_type text, -- IMAGE, VIDEO, CAROUSEL_ALBUM
  media_url text,
  thumbnail_url text,
  permalink text,
  like_count integer default 0,
  comments_count integer default 0,
  posted_at timestamptz,
  synced_at timestamptz default now()
);

create index idx_instagram_posts_account_id on instagram_posts(instagram_account_id);
create index idx_instagram_posts_posted_at on instagram_posts(posted_at desc);

-- ────────────────────────────────────────────────────────────────
-- Tabela: Comentários (com análise de IA)
-- ────────────────────────────────────────────────────────────────
create table if not exists instagram_comments (
  id uuid primary key default uuid_generate_v4(),
  instagram_account_id uuid not null references instagram_accounts(id) on delete cascade,
  comment_id text not null unique,
  post_id text not null,
  author_username text,
  text text not null,
  -- Análise de IA
  sentiment text check (sentiment in ('positivo', 'negativo', 'neutro', 'misto')),
  category text check (category in ('elogio', 'reclamação', 'pergunta', 'spam', 'outro')),
  priority text check (priority in ('alta', 'média', 'baixa')) default 'média',
  requires_response boolean default false,
  -- Estado de resposta
  responded_at timestamptz,
  commented_at timestamptz,
  synced_at timestamptz default now()
);

create index idx_instagram_comments_account_id on instagram_comments(instagram_account_id);
create index idx_instagram_comments_post_id on instagram_comments(post_id);
create index idx_instagram_comments_requires_response on instagram_comments(requires_response);
create index idx_instagram_comments_priority on instagram_comments(priority);

-- ────────────────────────────────────────────────────────────────
-- Tabela: Respostas enviadas
-- ────────────────────────────────────────────────────────────────
create table if not exists responses_sent (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  instagram_account_id uuid not null references instagram_accounts(id) on delete cascade,
  comment_id text,          -- Para respostas a comentários
  recipient_id text,        -- Para mensagens diretas
  message text not null,
  type text not null check (type in ('comment_reply', 'direct_message')),
  sent_at timestamptz default now()
);

create index idx_responses_sent_user_id on responses_sent(user_id);
create index idx_responses_sent_account_id on responses_sent(instagram_account_id);

-- ────────────────────────────────────────────────────────────────
-- Tabela: Configurações da marca por conta
-- ────────────────────────────────────────────────────────────────
create table if not exists brand_settings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  instagram_account_id uuid not null references instagram_accounts(id) on delete cascade,
  brand_tone text default 'profissional e amigável',
  language text default 'pt',
  custom_instructions text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, instagram_account_id)
);

-- ────────────────────────────────────────────────────────────────
-- Tabela: Log de uso da IA (para análise e billing)
-- ────────────────────────────────────────────────────────────────
create table if not exists ai_usage_log (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null, -- 'suggest_reply', 'analyze_comment'
  input_length integer,
  output_count integer,
  created_at timestamptz default now()
);

create index idx_ai_usage_log_user_id on ai_usage_log(user_id);

-- ────────────────────────────────────────────────────────────────
-- Row Level Security (RLS) - Segurança ao nível da linha
-- ────────────────────────────────────────────────────────────────

-- instagram_accounts: cada utilizador só vê as suas contas
alter table instagram_accounts enable row level security;

create policy "users_own_accounts" on instagram_accounts
  for all using (auth.uid() = user_id);

-- instagram_posts: via contas do utilizador
alter table instagram_posts enable row level security;

create policy "users_own_posts" on instagram_posts
  for all using (
    instagram_account_id in (
      select id from instagram_accounts where user_id = auth.uid()
    )
  );

-- instagram_comments: via contas do utilizador
alter table instagram_comments enable row level security;

create policy "users_own_comments" on instagram_comments
  for all using (
    instagram_account_id in (
      select id from instagram_accounts where user_id = auth.uid()
    )
  );

-- responses_sent
alter table responses_sent enable row level security;

create policy "users_own_responses" on responses_sent
  for all using (auth.uid() = user_id);

-- brand_settings
alter table brand_settings enable row level security;

create policy "users_own_brand_settings" on brand_settings
  for all using (auth.uid() = user_id);

-- ai_usage_log
alter table ai_usage_log enable row level security;

create policy "users_own_ai_usage" on ai_usage_log
  for all using (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────────
-- Trigger: atualiza updated_at automaticamente
-- ────────────────────────────────────────────────────────────────
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger tr_instagram_accounts_updated_at
  before update on instagram_accounts
  for each row execute function update_updated_at();

create trigger tr_brand_settings_updated_at
  before update on brand_settings
  for each row execute function update_updated_at();
