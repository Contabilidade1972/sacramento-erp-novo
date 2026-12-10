-- DCTFWeb pelo Integra Contador: registro de cada consulta, guia (DARF) e transmissão.
-- Quem grava é o servidor (/api/dctfweb, com a chave de serviço); as telas só leem.
-- Leitura: a própria empresa, a contabilidade vinculada e o Master (mesma regra do PGDAS-D).
create table if not exists public.dctfweb_registros (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  competencia text not null check (competencia ~ '^\d{4}-\d{2}$'),
  categoria int not null default 40,          -- 40 geral mensal, 41 13º salário
  operacao text not null check (operacao in ('recibo','completa','guia','guia_andamento','previa','transmitir')),
  ok boolean not null default true,
  numero_recibo text,
  transmitida_em timestamptz,
  mensagens jsonb,                            -- [{ codigo, texto }]
  pdf text,                                   -- PDF em base64, como a Receita devolve (recibo, declaração ou DARF)
  escritorio_id bigint references public.clientes_contratantes(id),
  criado_por text,
  criado_em timestamptz not null default now()
);
create index if not exists dctfweb_registros_idx on public.dctfweb_registros (cliente_id, competencia, criado_em desc);
alter table public.dctfweb_registros enable row level security;
drop policy if exists dctfweb_leitura on public.dctfweb_registros;
create policy dctfweb_leitura on public.dctfweb_registros for select to authenticated
  using (public.app_is_master() or cliente_id = any (public.app_empresas_legiveis()));
revoke insert, update, delete on public.dctfweb_registros from anon, authenticated;
grant select on public.dctfweb_registros to authenticated;
grant all on public.dctfweb_registros to service_role;
