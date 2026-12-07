-- Pró-labore dos sócios: a aba Pró-labore da Folha/RH gravava numa tabela que não existia (perdia tudo ao recarregar).
create table if not exists public.pro_labore (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id),
  competencia text not null,            -- rótulo usado na tela: "dezembro de 2026"
  competencia_iso text not null,        -- AAAA-MM (eSocial e ordenação)
  socio_id bigint,
  nome text not null,
  cpf text,
  dependentes int not null default 0,
  valor_bruto numeric(14,2) not null,
  inss numeric(14,2) not null default 0,
  irrf numeric(14,2) not null default 0,
  liquido numeric(14,2) not null default 0,
  criado_por text,
  criado_em timestamptz not null default now(),
  unique (cliente_id, competencia_iso, cpf)
);
create index if not exists pro_labore_cliente_idx on public.pro_labore (cliente_id, competencia_iso);
alter table public.pro_labore enable row level security;
drop policy if exists tenant_isolamento on public.pro_labore;
create policy tenant_isolamento on public.pro_labore for all using (app_is_master() or cliente_id = app_cliente_id()) with check (app_is_master() or cliente_id = app_cliente_id());
-- Data de nascimento do sócio: o eSocial pede no S-1200 do pró-labore (infoComplem) quando o sócio não tem S-2300.
alter table public.socios add column if not exists data_nascimento date;
