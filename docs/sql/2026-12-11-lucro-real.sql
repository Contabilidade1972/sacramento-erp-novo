-- Apurações do Lucro Real: estimativa mensal, lucro real trimestral, ajuste anual e PIS/Cofins não cumulativos.
-- periodo: 'AAAA-MM' (estimativa e piscofins), 'AAAA-Tn' (trimestral), 'AAAA' (anual). O detalhe guarda a entrada e a memória de cálculo.
-- Leitura: a empresa, a contabilidade vinculada e o Master. Gravação: só quem lança o fiscal da empresa (contab_pode).
create table if not exists public.lucro_real_apuracoes (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  tipo text not null check (tipo in ('estimativa','trimestral','anual','piscofins')),
  periodo text not null check (periodo ~ '^\d{4}(-\d{2}|-T[1-4])?$'),
  irpj numeric(14,2) not null default 0,
  csll numeric(14,2) not null default 0,
  pis numeric(14,2) not null default 0,
  cofins numeric(14,2) not null default 0,
  detalhe jsonb,
  atualizado_por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (cliente_id, tipo, periodo)
);
alter table public.lucro_real_apuracoes enable row level security;
drop policy if exists lr_leitura on public.lucro_real_apuracoes;
drop policy if exists lr_inserir on public.lucro_real_apuracoes;
drop policy if exists lr_atualizar on public.lucro_real_apuracoes;
drop policy if exists lr_excluir on public.lucro_real_apuracoes;
create policy lr_leitura on public.lucro_real_apuracoes for select to authenticated
  using (public.app_is_master() or cliente_id = any (public.app_empresas_legiveis()));
create policy lr_inserir on public.lucro_real_apuracoes for insert to authenticated with check (public.contab_pode(cliente_id));
create policy lr_atualizar on public.lucro_real_apuracoes for update to authenticated using (public.contab_pode(cliente_id)) with check (public.contab_pode(cliente_id));
create policy lr_excluir on public.lucro_real_apuracoes for delete to authenticated using (public.contab_pode(cliente_id));
grant select, insert, update, delete on public.lucro_real_apuracoes to authenticated;
grant all on public.lucro_real_apuracoes to service_role;
