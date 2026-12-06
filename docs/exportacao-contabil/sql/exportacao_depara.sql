-- =====================================================================
-- Pacote SQL: cadastro de de-para da Exportação contábil (tela exportar_contabil.html)
--
-- O que muda: cria UMA tabela nova, public.exportacao_depara, com os códigos que cada
-- empresa usa no sistema contábil do escritório (contas, históricos, acumuladores,
-- espécies, impostos, filial e configurações). Nenhuma tabela existente é alterada
-- e nenhum dado é apagado.
--
-- Regras de acesso (RLS): as mesmas da tabela contas_pagar, copiadas automaticamente
-- no passo 2 (cada empresa só vê e altera o próprio de-para, pelo cliente_id).
--
-- NÃO EXECUTAR sem o "pode publicar" do Luciano. Aplicar primeiro na homologação
-- (se existir) e depois na produção.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0) CONSULTA PRÉVIA (só leitura): as regras que serão copiadas.
--    Conferir o resultado antes de seguir.
-- ---------------------------------------------------------------------
select policyname, permissive, cmd, roles, qual, with_check
  from pg_policies
 where schemaname = 'public' and tablename = 'contas_pagar'
 order by policyname;

-- ---------------------------------------------------------------------
-- 1) TABELA
-- ---------------------------------------------------------------------
begin;

create table if not exists public.exportacao_depara (
    id             bigint generated always as identity primary key,
    cliente_id     bigint not null references public.clientes_contratantes (id),
    tipo           text   not null check (tipo in ('conta', 'historico', 'acumulador', 'especie', 'imposto', 'filial', 'config')),
    chave          text   not null,               -- o que é no Sacramento (ex.: 1.1.01.01.001, saida:5102, ICMS)
    codigo         text   not null default '',    -- o código no sistema contábil do escritório
    rotulo         text,                          -- descrição (ex.: texto do histórico)
    atualizado_por text,
    criado_em      timestamptz not null default now(),
    atualizado_em  timestamptz not null default now(),
    constraint exportacao_depara_unico unique (cliente_id, tipo, chave)
);

comment on table public.exportacao_depara is 'De-para por empresa da Exportação contábil (leiaute com separador).';

create or replace function public.exportacao_depara_tocar() returns trigger
language plpgsql as $$
begin
    new.atualizado_em := now();
    return new;
end $$;

drop trigger if exists exportacao_depara_tocar on public.exportacao_depara;
create trigger exportacao_depara_tocar before update on public.exportacao_depara
    for each row execute function public.exportacao_depara_tocar();

-- ---------------------------------------------------------------------
-- 2) REGRAS DE ACESSO: as mesmas de contas_pagar
-- ---------------------------------------------------------------------
alter table public.exportacao_depara enable row level security;

do $$
declare
    p record;
    n int := 0;
begin
    for p in select * from pg_policies where schemaname = 'public' and tablename = 'contas_pagar' loop
        execute format('create policy %I on public.exportacao_depara as %s for %s to %s %s %s',
            p.policyname, p.permissive, p.cmd, array_to_string(p.roles, ', '),
            case when p.qual is not null then 'using (' || p.qual || ')' else '' end,
            case when p.with_check is not null then 'with check (' || p.with_check || ')' else '' end);
        n := n + 1;
    end loop;
    if n = 0 then
        raise exception 'contas_pagar não tem regras de acesso: nada foi criado.';
    end if;
end $$;

grant select, insert, update, delete on public.exportacao_depara to authenticated;

commit;

-- ---------------------------------------------------------------------
-- 3) CONFERÊNCIA (só leitura): devem aparecer as mesmas regras da consulta 0.
-- ---------------------------------------------------------------------
select policyname, permissive, cmd, roles, qual, with_check
  from pg_policies
 where schemaname = 'public' and tablename = 'exportacao_depara'
 order by policyname;

-- ---------------------------------------------------------------------
-- DESFAZER (só se precisar voltar atrás e a tabela ainda não tiver de-para real):
--   drop table if exists public.exportacao_depara;
--   drop function if exists public.exportacao_depara_tocar();
-- ---------------------------------------------------------------------
