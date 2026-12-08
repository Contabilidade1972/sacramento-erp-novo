-- Configurações Fiscais: os campos fiscais do cadastro da empresa só mudam por quem lança o fiscal
-- (a contabilidade vinculada, o Master ou a empresa com contabilidade própria). O servidor do sistema não é afetado.
-- A contabilidade vinculada pode salvar SÓ os campos fiscais do cliente (não mexe em nome, endereço, plano etc.).
create or replace function public.trg_bloqueio_campos_fiscais()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare c text; mudou text := null; k text;
  campos text[] := array['regime_tributario','simples_ibs_cbs','ambiente_emissao','inscricao_estadual','inscricao_municipal',
    'inscricao_st','suframa','nire','data_registro_junta','contador_nome','contador_cpf','contador_crc','contador_crc_uf',
    'contador_email','contador_fone','esocial_class_trib','esocial_fpas','esocial_cod_tercs','esocial_fap','cnae_principal','cnaes_secundarios'];
  extras text[] := array['municipio_ibge','porte_empresa','natureza_juridica_desc','data_inicio_ativ','situacao_cadastral',
    'capital_social_rf','telefone_fiscal','socios_rf','dados_receita_em','dados_receita_cnpj'];
begin
  if auth.uid() is null or public.app_is_master() then return new; end if;   -- servidor, painel do Supabase e Master
  if new.id is distinct from public.app_cliente_id() then
    -- contabilidade gravando no cadastro do cliente: só campos fiscais e dados vindos da Receita
    for k in select jsonb_object_keys(to_jsonb(new)) loop
      if not (k = any (campos) or k = any (extras)) and (to_jsonb(new) -> k) is distinct from (to_jsonb(old) -> k) then
        raise exception 'A contabilidade só altera os campos fiscais desta empresa (campo "%" não permitido).', k;
      end if;
    end loop;
    return new;
  end if;
  if public.contab_pode(new.id) then return new; end if;
  foreach c in array campos loop
    if (to_jsonb(new) -> c) is distinct from (to_jsonb(old) -> c) then mudou := c; exit; end if;
  end loop;
  if mudou is not null then
    raise exception 'O campo fiscal "%" é definido pela contabilidade desta empresa.', mudou;
  end if;
  return new;
end $$;

drop trigger if exists bloqueio_campos_fiscais on public.clientes_contratantes;
create trigger bloqueio_campos_fiscais before update on public.clientes_contratantes
  for each row execute function public.trg_bloqueio_campos_fiscais();
revoke execute on function public.trg_bloqueio_campos_fiscais() from public, anon, authenticated;

-- a contabilidade com "Escriturar" pode gravar no cadastro do cliente (limitado pelo gatilho acima aos campos fiscais)
drop policy if exists cc_atualizar_contabilidade on public.clientes_contratantes;
create policy cc_atualizar_contabilidade on public.clientes_contratantes for update to authenticated
  using (id <> public.app_cliente_id() and public.contab_pode(id))
  with check (id <> public.app_cliente_id() and public.contab_pode(id));
