-- Sacramento ERP — Segurança: escrita contábil/fiscal só pela contabilidade
-- 10/12/2026
--
-- O que muda (não apaga nenhum dado):
-- 1) apuracoes_impostos, lancamentos_contabeis e configuracoes_fiscais:
--    gravar, alterar e excluir passa a exigir contab_pode(cliente_id)
--    (Master, contabilidade vinculada com permissão de contabilizar, ou
--    empresa com contabilidade própria). Antes qualquer usuário da própria
--    empresa conseguia gravar direto no banco, sem passar pela tela.
--    A leitura continua igual.
-- 2) esocial_envios, pro_labore e assinaturas_documentos: as regras valiam
--    também para visitantes sem login (papel "public"); passam a valer só
--    para quem está logado.
-- 3) Funções de gatilho (preenchem códigos/regras da folha) deixam de poder
--    ser chamadas de fora; os gatilhos continuam funcionando normalmente.
--
-- Pode ser executado mais de uma vez sem problema.

begin;

-- 1) Escrita contábil/fiscal só pela contabilidade
do $$
declare t text;
begin
  foreach t in array array['apuracoes_impostos','lancamentos_contabeis','configuracoes_fiscais'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists tenant_inserir on public.%I', t);
      execute format('drop policy if exists tenant_atualizar on public.%I', t);
      execute format('drop policy if exists tenant_excluir on public.%I', t);
      execute format('create policy tenant_inserir on public.%I for insert to authenticated with check (public.contab_pode(cliente_id))', t);
      execute format('create policy tenant_atualizar on public.%I for update to authenticated using (public.contab_pode(cliente_id)) with check (public.contab_pode(cliente_id))', t);
      execute format('create policy tenant_excluir on public.%I for delete to authenticated using (public.contab_pode(cliente_id))', t);
    end if;
  end loop;
end $$;

-- 2) Regras só para usuários logados
do $$
begin
  if exists (select 1 from pg_policies where schemaname='public' and tablename='esocial_envios' and policyname='tenant_leitura') then
    alter policy tenant_leitura on public.esocial_envios to authenticated;
  end if;
  if exists (select 1 from pg_policies where schemaname='public' and tablename='pro_labore' and policyname='tenant_isolamento') then
    alter policy tenant_isolamento on public.pro_labore to authenticated;
  end if;
  if exists (select 1 from pg_policies where schemaname='public' and tablename='assinaturas_documentos' and policyname='tenant_isolamento') then
    alter policy tenant_isolamento on public.assinaturas_documentos to authenticated;
  end if;
end $$;

-- 3) Funções de gatilho fora do alcance da API
do $$
declare f text;
begin
  foreach f in array array['public.centro_custo_preenche_codigo()','public.folha_regra_competencia()','public.folha_regra_filhos()'] loop
    if to_regprocedure(f) is not null then
      execute format('revoke execute on function %s from public, anon, authenticated', f);
    end if;
  end loop;
end $$;

commit;

-- Conferência (deve mostrar contab_pode nas 9 regras e nenhuma regra com "public"):
-- select tablename, policyname, cmd, roles, coalesce(qual, with_check)
--   from pg_policies
--  where schemaname='public'
--    and tablename in ('apuracoes_impostos','lancamentos_contabeis','configuracoes_fiscais','esocial_envios','pro_labore','assinaturas_documentos')
--  order by 1, 3;
