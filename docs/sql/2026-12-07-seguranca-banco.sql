-- Blindagem apontada pelo verificador de segurança do Supabase (07/12/2026).
-- 1) A visão do calendário fiscal rodava com os poderes do dono e podia ser lida SEM LOGIN (nomes das empresas e obrigações).
--    Passa a respeitar as regras de acesso de quem consulta, e quem não está logado perde o acesso.
alter view public.vw_calendario_fiscal set (security_invoker = true);
revoke all on public.vw_calendario_fiscal from anon;
-- 2) Funções com poderes especiais (SECURITY DEFINER) deixam de poder ser chamadas por quem não está logado.
--    Usuários logados e o servidor continuam podendo (as funções já conferem a empresa de quem chama).
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated, service_role', f.sig);
  end loop;
end $$;
-- 3) Caminho de busca fixo nas funções que não tinham (evita uma função falsa "passar na frente").
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('contab_chave','app_aplicar_rls','app_desfazer_rls','app_trancar_tudo','contab_email','contab_grupo',
             'fn_gerar_log_auditoria','lic_situacao','lic_cm_so_master','lic_modulos_fixos','lic_modulos_todos','lic_hoje','exportacao_depara_tocar') loop
    execute format('alter function %s set search_path = public, pg_temp', f.sig);
  end loop;
end $$;
-- 4) Funções internas que não conferem quem chama: só o servidor e as outras funções do banco usam.
--    ana_auditoria devolvia achados de TODAS as empresas para qualquer usuário logado; lic_log deixava gravar eventos de licença falsos.
revoke execute on function public.ana_auditoria() from authenticated;
revoke execute on function public.lic_log(bigint, text, jsonb) from authenticated;
revoke execute on function public.lic_modulos_da_empresa(bigint) from authenticated;
revoke execute on function public.centro_custo_proximo_codigo(bigint) from authenticated;
