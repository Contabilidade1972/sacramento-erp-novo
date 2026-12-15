-- Monitor da Receita: última leitura da Caixa Postal (lista, sem ciência), mensagens abertas (com ciência) e relatórios de Situação Fiscal.
-- Quem grava é o servidor (/api/receita); as telas só leem.
create table if not exists public.receita_monitor (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  tipo text not null check (tipo in ('caixa','caixa_msg','sitfis')),
  ok boolean not null default true,
  dados jsonb,
  pdf text,
  escritorio_id bigint references public.clientes_contratantes(id),
  criado_por text,
  criado_em timestamptz not null default now()
);
create index if not exists receita_monitor_idx on public.receita_monitor (cliente_id, tipo, criado_em desc);
alter table public.receita_monitor enable row level security;
drop policy if exists receita_monitor_leitura on public.receita_monitor;
create policy receita_monitor_leitura on public.receita_monitor for select to authenticated
  using (public.app_is_master() or cliente_id = any (public.app_empresas_legiveis()));
revoke insert, update, delete on public.receita_monitor from anon, authenticated;
grant select on public.receita_monitor to authenticated;
grant all on public.receita_monitor to service_role;
