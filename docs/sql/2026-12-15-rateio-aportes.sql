-- Sacramento ERP — Rateio de Despesas e Aportes dos Sócios
-- 15/12/2026
--
-- O que muda (não apaga nem altera nenhum dado existente):
-- 1) rateio_participantes: quem aporta e ainda NÃO está no quadro de sócios
--    (ex.: futuro sócio que já divide as despesas). Os sócios ativos continuam
--    vindo de "socios"; esta tabela só completa a lista do rateio.
-- 2) rateio_aportes_mes: o que foi combinado em cada mês (valor por sócio
--    arredondado, data do aporte e observação para o relatório).
-- Mesmas regras de acesso das demais tabelas (cada empresa só vê o que é dela).
--
-- Pode ser executado mais de uma vez sem problema.

begin;

create table if not exists public.rateio_participantes (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id),
  nome text not null,
  cpf text,
  percentual_rateio numeric(7,4) not null default 0 check (percentual_rateio >= 0 and percentual_rateio <= 100),
  ativo boolean not null default true,
  observacao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists rateio_participantes_cliente_idx on public.rateio_participantes (cliente_id);

create table if not exists public.rateio_aportes_mes (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id),
  competencia text not null check (competencia ~ '^\d{4}-\d{2}$'),
  valor_por_socio numeric(14,2),
  data_aporte date,
  observacao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (cliente_id, competencia)
);

do $$
declare t text;
begin
  foreach t in array array['rateio_participantes','rateio_aportes_mes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists tenant_leitura on public.%I', t);
    execute format('drop policy if exists tenant_inserir on public.%I', t);
    execute format('drop policy if exists tenant_atualizar on public.%I', t);
    execute format('drop policy if exists tenant_excluir on public.%I', t);
    execute format('create policy tenant_leitura on public.%I for select to authenticated using ((select public.app_is_master()) or cliente_id = any ((select public.app_empresas_legiveis())::bigint[]))', t);
    execute format('create policy tenant_inserir on public.%I for insert to authenticated with check (public.app_is_master() or cliente_id = public.app_cliente_id())', t);
    execute format('create policy tenant_atualizar on public.%I for update to authenticated using (public.app_is_master() or cliente_id = public.app_cliente_id()) with check (public.app_is_master() or cliente_id = public.app_cliente_id())', t);
    execute format('create policy tenant_excluir on public.%I for delete to authenticated using (public.app_is_master() or cliente_id = public.app_cliente_id())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

commit;
