-- Histórico do Simples Nacional trazido da Receita (declarações do PGDAS-D já entregues).
-- Uma linha por empresa e mês: receita (mercado interno e externo) e folha de salários, como a própria declaração informa.
-- Serve para o RBT12 e a folha (FS12) dos meses em que não há notas no sistema.
-- Leitura: a empresa, a contabilidade vinculada e o Master. Gravação: só pela função abaixo (quem lança o fiscal da empresa).
create table if not exists public.simples_historico (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  competencia text not null check (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  receita_interna numeric(14,2) not null default 0,
  receita_externa numeric(14,2) not null default 0,
  folha numeric(14,2),
  numero_declaracao text,                 -- declaração de onde veio o valor
  periodo_fonte text,                     -- PA da declaração lida (AAAA-MM)
  origem text not null default 'receita', -- 'receita' (lido da declaração)
  atualizado_por text,
  atualizado_em timestamptz not null default now(),
  unique (cliente_id, competencia)
);
alter table public.simples_historico enable row level security;
drop policy if exists simples_historico_leitura on public.simples_historico;
create policy simples_historico_leitura on public.simples_historico for select to authenticated
  using (public.app_is_master() or cliente_id = any (public.app_empresas_legiveis()));
revoke insert, update, delete on public.simples_historico from anon, authenticated;
grant select on public.simples_historico to authenticated;
grant all on public.simples_historico to service_role;

-- p_linhas: [{ "competencia":"2025-01", "interno":10000, "externo":0, "folha":3000, "numero":"...", "fonte":"2025-12" }, ...]
create or replace function public.simples_historico_salvar(p_cliente bigint, p_linhas jsonb)
returns int language plpgsql security definer set search_path to 'public' as $$
declare v jsonb; n int := 0;
begin
  if not public.contab_pode(p_cliente) then raise exception 'Sem permissão para gravar o histórico desta empresa.'; end if;
  if jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) > 600 then raise exception 'Lista inválida.'; end if;
  for v in select * from jsonb_array_elements(p_linhas) loop
    if (v->>'competencia') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Mês inválido: %', v->>'competencia'; end if;
    if coalesce((v->>'interno')::numeric, 0) < 0 or coalesce((v->>'externo')::numeric, 0) < 0 then raise exception 'Valor negativo em %', v->>'competencia'; end if;
    insert into simples_historico (cliente_id, competencia, receita_interna, receita_externa, folha, numero_declaracao, periodo_fonte, atualizado_por)
    values (p_cliente, v->>'competencia', coalesce((v->>'interno')::numeric, 0), coalesce((v->>'externo')::numeric, 0),
            nullif(v->>'folha','')::numeric, left(v->>'numero', 20), left(v->>'fonte', 7), public.contab_email())
    on conflict (cliente_id, competencia) do update
      set receita_interna = excluded.receita_interna, receita_externa = excluded.receita_externa,
          folha = coalesce(excluded.folha, simples_historico.folha), numero_declaracao = coalesce(excluded.numero_declaracao, simples_historico.numero_declaracao),
          periodo_fonte = excluded.periodo_fonte, atualizado_por = excluded.atualizado_por, atualizado_em = now();
    n := n + 1;
  end loop;
  insert into contab_log (cliente_id, acao, detalhe, usuario)
  values (p_cliente, 'fiscal:historico_simples', jsonb_build_object('meses', n), public.contab_email());
  return n;
end $$;
revoke all on function public.simples_historico_salvar(bigint, jsonb) from public, anon;
grant execute on function public.simples_historico_salvar(bigint, jsonb) to authenticated;

create or replace function public.simples_historico_excluir(p_cliente bigint)
returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if not public.contab_pode(p_cliente) then raise exception 'Sem permissão.'; end if;
  delete from simples_historico where cliente_id = p_cliente; get diagnostics n = row_count;
  insert into contab_log (cliente_id, acao, detalhe, usuario) values (p_cliente, 'fiscal:historico_simples_apagado', jsonb_build_object('meses', n), public.contab_email());
  return n;
end $$;
revoke all on function public.simples_historico_excluir(bigint) from public, anon;
grant execute on function public.simples_historico_excluir(bigint) to authenticated;
