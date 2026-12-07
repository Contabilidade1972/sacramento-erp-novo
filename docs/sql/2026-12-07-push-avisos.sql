-- Notificações no celular/computador (Web Push). Tudo é gravado pelo servidor (/api/push); o navegador não lê estas tabelas.
-- A chave de envio (VAPID) é gerada pelo próprio servidor e guardada CRIPTOGRAFADA (ninguém digita nem vê).
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  vapid_publica text not null,
  vapid_privada_cifrada text not null,
  criado_em timestamptz not null default now()
);
create table if not exists public.push_inscricoes (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  email text,
  cliente_id bigint references public.clientes_contratantes(id),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  aparelho text,
  criado_em timestamptz not null default now(),
  ultimo_envio timestamptz,
  falhas int not null default 0
);
create table if not exists public.push_enviados (
  id bigint generated always as identity primary key,
  cliente_id bigint,
  chave text not null,             -- evita repetir o mesmo aviso no mesmo dia
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  unique (cliente_id, chave, dia)
);
alter table public.push_config enable row level security;
alter table public.push_inscricoes enable row level security;
alter table public.push_enviados enable row level security;
revoke all on public.push_config, public.push_inscricoes, public.push_enviados from anon, authenticated;
