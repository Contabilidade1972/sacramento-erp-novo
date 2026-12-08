-- Bloqueio do Contábil e do Fiscal: só a contabilidade lança; a empresa consulta.
-- Quem pode liberar a empresa para lançar ela mesma ("contabilidade própria"): o Master ou a contabilidade vinculada.

-- 1) Chave "contabilidade própria" por empresa (fechada para as telas; só as funções abaixo leem e gravam)
create table if not exists public.contab_controle (
  empresa_id bigint primary key references public.clientes_contratantes(id) on delete cascade,
  contabil_propria boolean not null default false,
  motivo text,
  alterado_por text,
  alterado_em timestamptz not null default now()
);
alter table public.contab_controle enable row level security;
revoke all on public.contab_controle from anon, authenticated;

-- 2) Quem pode lançar no Contábil/Fiscal de uma empresa
create or replace function public.contab_pode(p_cliente bigint)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when public.app_is_master() then true
    -- a contabilidade vinculada, com a permissão "Escriturar"
    when exists (select 1 from public.vinculos_contador v
                 where v.empresa_cliente_id = p_cliente and v.contador_cliente_id = public.app_cliente_id()
                   and lower(coalesce(v.status,'')) = 'ativo' and coalesce(v.pode_visualizar,false) and coalesce(v.pode_contabilizar,false)) then true
    -- a própria empresa: só se for uma contabilidade (cuida dos próprios livros) ou se a contabilidade própria foi liberada
    when p_cliente = public.app_cliente_id() then
         coalesce((select c.contabil_propria from public.contab_controle c where c.empresa_id = p_cliente),
                  exists (select 1 from public.licenca_contabilidade l where l.empresa_id = p_cliente))
    else false
  end
$$;

-- 3) Situação de uma empresa (para as telas)
create or replace function public.contab_modo(p_empresa bigint)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare eh_contab boolean; propria boolean; nomes text; pode_alterar boolean;
begin
  if not (public.app_is_master() or p_empresa = public.app_cliente_id()
          or exists (select 1 from public.vinculos_contador v where v.empresa_cliente_id = p_empresa and v.contador_cliente_id = public.app_cliente_id() and lower(coalesce(v.status,'')) = 'ativo')) then
    raise exception 'Sem permissão para ver esta empresa.';
  end if;
  eh_contab := exists (select 1 from public.licenca_contabilidade l where l.empresa_id = p_empresa);
  propria := coalesce((select c.contabil_propria from public.contab_controle c where c.empresa_id = p_empresa), eh_contab);
  select string_agg(coalesce(nullif(btrim(c.nome_fantasia),''), c.razao_social), ', ') into nomes
    from public.vinculos_contador v join public.clientes_contratantes c on c.id = v.contador_cliente_id
   where v.empresa_cliente_id = p_empresa and lower(coalesce(v.status,'')) = 'ativo' and coalesce(v.pode_contabilizar,false);
  pode_alterar := public.app_is_master() or (public.app_is_admin() and exists (select 1 from public.vinculos_contador v
                  where v.empresa_cliente_id = p_empresa and v.contador_cliente_id = public.app_cliente_id() and lower(coalesce(v.status,'')) = 'ativo'));
  return jsonb_build_object('empresa_eh_contabilidade', eh_contab, 'contabil_propria', propria,
                            'contabilidades_que_lancam', nomes, 'pode_alterar', pode_alterar,
                            'voce_pode_lancar', public.contab_pode(p_empresa));
end $$;

-- 4) Liberar ou bloquear a contabilidade própria (Master ou administrador da contabilidade vinculada)
create or replace function public.contab_definir_propria(p_empresa bigint, p_valor boolean, p_motivo text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare em text := public.contab_email();
begin
  if p_valor is null then raise exception 'Valor inválido.'; end if;
  if not (public.app_is_master() or (public.app_is_admin() and exists (select 1 from public.vinculos_contador v
          where v.empresa_cliente_id = p_empresa and v.contador_cliente_id = public.app_cliente_id() and lower(coalesce(v.status,'')) = 'ativo'))) then
    raise exception 'Somente o administrador Master ou a contabilidade vinculada pode mudar quem lança a contabilidade e o fiscal desta empresa.';
  end if;
  insert into public.contab_controle (empresa_id, contabil_propria, motivo, alterado_por, alterado_em)
  values (p_empresa, p_valor, nullif(btrim(coalesce(p_motivo,'')),''), em, now())
  on conflict (empresa_id) do update set contabil_propria = excluded.contabil_propria, motivo = excluded.motivo,
                                        alterado_por = excluded.alterado_por, alterado_em = now();
  insert into public.contab_log (cliente_id, acao, detalhe, usuario)
  values (p_empresa, 'contabil_propria', jsonb_build_object('liberada', p_valor, 'motivo', p_motivo), em);
end $$;

-- 5) A empresa não mexe mais na permissão "Escriturar"; só o Master ou a contabilidade. Na empresa, só o administrador mexe nas demais.
create or replace function public.vinculo_alterar(p_vinculo bigint, p_campo text, p_valor boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v public.vinculos_contador%rowtype; em text := public.contab_email(); eh_contab boolean;
begin
  select * into v from public.vinculos_contador where id = p_vinculo;
  if not found then raise exception 'Vínculo não encontrado.'; end if;
  if p_campo not in ('pode_visualizar','pode_trocar_documentos','pode_emitir_nf','pode_usar_certificado','pode_contabilizar') then raise exception 'Permissão inválida.'; end if;
  if p_valor is null then raise exception 'Valor inválido.'; end if;
  eh_contab := public.app_is_admin() and public.app_cliente_id() = v.contador_cliente_id;
  if p_campo = 'pode_contabilizar' then
    if not (public.app_is_master() or eh_contab) then
      raise exception 'A permissão "Escriturar" é controlada pela contabilidade ou pelo administrador Master.';
    end if;
  elsif not (public.app_is_master() or (public.app_is_admin() and public.app_cliente_id() = v.empresa_cliente_id)) then
    raise exception 'Somente o administrador da empresa (ou o Master) pode alterar as permissões da contabilidade.';
  end if;
  if p_campo = 'pode_visualizar' and not p_valor then
    update public.vinculos_contador set pode_visualizar = false, pode_trocar_documentos = false, pode_emitir_nf = false,
           pode_usar_certificado = false, pode_contabilizar = false, concedido_por = em, concedido_em = now() where id = p_vinculo;
  else
    if p_valor and p_campo <> 'pode_visualizar' and not coalesce(v.pode_visualizar, false) then
      raise exception 'Ative primeiro a permissão "Visualizar dados e relatórios".';
    end if;
    execute format('update public.vinculos_contador set %I = $1, concedido_por = $2, concedido_em = now() where id = $3', p_campo) using p_valor, em, p_vinculo;
  end if;
  insert into public.contab_log(cliente_id, acao, detalhe, usuario)
  values (v.empresa_cliente_id, 'vinculo_permissao', jsonb_build_object('vinculo', p_vinculo, 'contabilidade', v.contador_cliente_id, 'permissao', p_campo, 'valor', p_valor), em);
end $$;

-- 6) De-para da exportação contábil: só quem pode lançar grava
drop policy if exists tenant_inserir on public.exportacao_depara;
drop policy if exists tenant_atualizar on public.exportacao_depara;
drop policy if exists tenant_excluir on public.exportacao_depara;
create policy tenant_inserir on public.exportacao_depara for insert to authenticated with check (public.contab_pode(cliente_id));
create policy tenant_atualizar on public.exportacao_depara for update to authenticated using (public.contab_pode(cliente_id)) with check (public.contab_pode(cliente_id));
create policy tenant_excluir on public.exportacao_depara for delete to authenticated using (public.contab_pode(cliente_id));

revoke execute on function public.contab_modo(bigint) from public, anon;
revoke execute on function public.contab_definir_propria(bigint, boolean, text) from public, anon;
grant execute on function public.contab_modo(bigint) to authenticated, service_role;
grant execute on function public.contab_definir_propria(bigint, boolean, text) to authenticated, service_role;
