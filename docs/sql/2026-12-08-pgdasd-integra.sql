-- PGDAS-D pelo Integra Contador: registro de cada cálculo oficial, transmissão e DAS emitido.
-- Quem grava é o servidor (/api/pgdasd, com a chave de serviço); as telas só leem.
-- Leitura: a própria empresa, a contabilidade vinculada e o Master (mesma regra das apurações).
create table if not exists public.pgdasd_declaracoes (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  competencia text not null check (competencia ~ '^\d{4}-\d{2}$'),
  operacao text not null check (operacao in ('calculo','transmissao','das','consulta')),
  ok boolean not null default true,
  numero_declaracao text,
  data_transmissao timestamptz,
  tipo_declaracao int,
  valores jsonb,                 -- { "IRPJ": 10.5, ... } devolvidos pela Receita
  mensagens jsonb,               -- [{ codigo, texto }]
  numero_das text,
  das_vencimento date,
  das_valor numeric(14,2),
  recibo_pdf text,               -- PDFs em base64, como a Receita devolve
  declaracao_pdf text,
  das_pdf text,
  maed_pdf text,
  maed_darf_pdf text,
  escritorio_id bigint references public.clientes_contratantes(id),
  criado_por text,
  criado_em timestamptz not null default now()
);
create index if not exists pgdasd_declaracoes_idx on public.pgdasd_declaracoes (cliente_id, competencia, criado_em desc);
alter table public.pgdasd_declaracoes enable row level security;
drop policy if exists pgdasd_leitura on public.pgdasd_declaracoes;
create policy pgdasd_leitura on public.pgdasd_declaracoes for select to authenticated
  using (public.app_is_master() or cliente_id = any (public.app_empresas_legiveis()));
revoke insert, update, delete on public.pgdasd_declaracoes from anon, authenticated;
grant select on public.pgdasd_declaracoes to authenticated;
grant all on public.pgdasd_declaracoes to service_role;
