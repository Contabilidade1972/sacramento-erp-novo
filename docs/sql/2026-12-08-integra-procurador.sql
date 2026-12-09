-- Integra Contador com PROCURADOR (procurações do e-CAC dadas a um CPF, ex.: o contador responsável).
-- O e-CPF A1 do procurador fica cifrado, como o e-CNPJ do contratante; a tela só vê CPF, nome e validade.
alter table public.integra_contador_config add column if not exists procurador_cpf text;
alter table public.integra_contador_config add column if not exists procurador_nome text;
alter table public.integra_contador_config add column if not exists procurador_pfx_enc text;
alter table public.integra_contador_config add column if not exists procurador_senha_enc text;
alter table public.integra_contador_config add column if not exists procurador_validade date;
alter table public.integra_contador_config add column if not exists procurador_status text;
alter table public.integra_contador_config add column if not exists procurador_erro text;

drop function if exists public.integra_config_listar(bigint);
create function public.integra_config_listar(p_cliente bigint)
returns table(id bigint, cnpj_contratante text, validade date, status text, ultimo_teste_em timestamptz, ultimo_erro text, criado_em timestamptz,
              procurador_cpf text, procurador_nome text, procurador_validade date, procurador_status text, procurador_erro text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.banco_pode_gerir(p_cliente) then
    raise exception 'Sem permissão para ver a integração com a Receita desta empresa.';
  end if;
  return query
    select c.id, c.cnpj_contratante, c.validade, c.status, c.ultimo_teste_em, c.ultimo_erro, c.criado_em,
           c.procurador_cpf, c.procurador_nome, c.procurador_validade, c.procurador_status, c.procurador_erro
      from public.integra_contador_config c where c.cliente_id = p_cliente;
end $$;
revoke execute on function public.integra_config_listar(bigint) from public, anon;
grant execute on function public.integra_config_listar(bigint) to authenticated, service_role;
