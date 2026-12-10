-- Histórico do eSocial: eventos já enviados, baixados do governo ("download cirúrgico"), um por linha.
-- Quem grava é o servidor (/api/esocial-historico); as telas só leem.
create table if not exists public.esocial_historico (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  id_evento text not null,
  nr_recibo text,
  tipo text,                -- evtRemun, evtPgtos, evtAdmissao, evtDeslig, evtTSVInicio, evtFechaEvPer...
  per_apur text,
  cpf text,
  resumo jsonb,
  xml text,
  baixado_por text,
  baixado_em timestamptz not null default now(),
  unique (cliente_id, id_evento)
);
create index if not exists esocial_historico_idx on public.esocial_historico (cliente_id, tipo, per_apur);
alter table public.esocial_historico enable row level security;
drop policy if exists esocial_historico_leitura on public.esocial_historico;
create policy esocial_historico_leitura on public.esocial_historico for select to authenticated
  using (public.app_is_master() or cliente_id = any (public.app_empresas_legiveis()));
revoke insert, update, delete on public.esocial_historico from anon, authenticated;
grant select on public.esocial_historico to authenticated;
grant all on public.esocial_historico to service_role;
