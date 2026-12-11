-- Apuração do Lucro Presumido (IRPJ/CSLL trimestral e PIS/Cofins cumulativos mensais).
-- Uma linha por empresa e trimestre (periodo = 'AAAA-T1'..'AAAA-T4'); o detalhe guarda a entrada e a memória de cálculo.
-- Leitura: a empresa, a contabilidade vinculada e o Master. Gravação: só quem lança o fiscal da empresa (contab_pode).
create table if not exists public.lucro_presumido_apuracoes (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  periodo text not null check (periodo ~ '^\d{4}-T[1-4]$'),
  receita numeric(16,2) not null default 0,
  irpj numeric(14,2) not null default 0,
  csll numeric(14,2) not null default 0,
  pis numeric(14,2) not null default 0,
  cofins numeric(14,2) not null default 0,
  detalhe jsonb,
  atualizado_por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (cliente_id, periodo)
);
alter table public.lucro_presumido_apuracoes enable row level security;
drop policy if exists lp_leitura on public.lucro_presumido_apuracoes;
drop policy if exists lp_inserir on public.lucro_presumido_apuracoes;
drop policy if exists lp_atualizar on public.lucro_presumido_apuracoes;
drop policy if exists lp_excluir on public.lucro_presumido_apuracoes;
create policy lp_leitura on public.lucro_presumido_apuracoes for select to authenticated
  using (public.app_is_master() or cliente_id = any (public.app_empresas_legiveis()));
create policy lp_inserir on public.lucro_presumido_apuracoes for insert to authenticated with check (public.contab_pode(cliente_id));
create policy lp_atualizar on public.lucro_presumido_apuracoes for update to authenticated using (public.contab_pode(cliente_id)) with check (public.contab_pode(cliente_id));
create policy lp_excluir on public.lucro_presumido_apuracoes for delete to authenticated using (public.contab_pode(cliente_id));
grant select, insert, update, delete on public.lucro_presumido_apuracoes to authenticated;
grant all on public.lucro_presumido_apuracoes to service_role;
