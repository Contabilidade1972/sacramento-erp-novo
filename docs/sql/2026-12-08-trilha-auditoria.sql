-- Trilha de auditoria feita pelo servidor (não dá para apagar nem forjar pela tela)
-- 1) O registro passa a guardar a empresa (cliente_id), o código do registro e o que mudou.
-- 2) A trilha cobre as principais telas de cadastro e movimento.

alter table public.logs_auditoria add column if not exists registro_id text;

create or replace function public.fn_gerar_log_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  novo jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end;
  velho jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end;
  r jsonb := coalesce(novo, velho);
  emp bigint;
  quem text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::json->>'email', 'Sistema');
  resumo text;
  mudou text;
begin
  emp := case when coalesce(case when tg_table_name = 'clientes_contratantes' then r->>'id' else r->>'cliente_id' end, '') ~ '^[0-9]+$'
              then (case when tg_table_name = 'clientes_contratantes' then r->>'id' else r->>'cliente_id' end)::bigint end;
  resumo := concat_ws(' · ',
    nullif(coalesce(r->>'descricao', r->>'nome', r->>'razao_social', r->>'cliente_nome', r->>'fornecedor_nome', r->>'observacao', r->>'competencia'), ''),
    case when coalesce(r->>'valor', '') ~ '^-?[0-9]+(\.[0-9]+)?$' then 'R$ ' || replace(replace(replace(to_char((r->>'valor')::numeric, 'FM999,999,990.00'), ',', '#'), '.', ','), '#', '.') end,
    nullif(r->>'status', ''));
  if tg_op = 'UPDATE' then
    select string_agg(k, ', ' order by k) into mudou
      from jsonb_object_keys(novo) k
     where k not in ('updated_at', 'created_at') and (novo->k) is distinct from (velho->k);
    if mudou is null then return new; end if;  -- nada mudou de fato
  end if;
  insert into public.logs_auditoria (acao, modulo, usuario, detalhes, created_at, cliente_id, registro_id)
  values (tg_op, tg_table_name, quem,
          case tg_op when 'INSERT' then 'Incluído: ' when 'UPDATE' then 'Alterado (' || mudou || '): ' else 'Excluído: ' end || coalesce(resumo, 'registro ' || coalesce(r->>'id', '')),
          now(), emp, r->>'id');
  return coalesce(new, old);
exception when others then
  -- a auditoria nunca pode impedir o usuário de salvar
  return coalesce(new, old);
end;
$$;

revoke all on function public.fn_gerar_log_auditoria() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['contas_pagar','contas_receber','transferencias','parceiros','produtos','faturas','orcamentos',
                           'centros_custo','contas_bancarias','colaboradores_rh','folha_competencias','pro_labore','socios',
                           'cte_documentos','clientes_contratantes','usuarios']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists trg_log_auditoria on public.%I', t);
      execute format('drop trigger if exists trg_auditoria on public.%I', t);
      execute format('drop trigger if exists %I on public.%I', 'trg_auditoria_' || t, t);
      execute format('create trigger trg_log_auditoria after insert or update or delete on public.%I for each row execute function public.fn_gerar_log_auditoria()', t);
    end if;
  end loop;
end $$;
