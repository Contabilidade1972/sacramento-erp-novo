-- Emissão de NFS-e pela contabilidade para os clientes (escritório emitindo em nome do cliente, com o certificado do cliente).
-- Pode emitir: o Master, o administrador da própria empresa (regra antiga, banco_pode_gerir) ou a contabilidade
-- vinculada com as permissões "Emitir nota fiscal" e "Usar certificado digital" (Quem Acessou Minha Empresa).
create or replace function public.nfse_pode_emitir(p_cliente bigint)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(public.banco_pode_gerir(p_cliente), false)
      or exists (select 1 from public.vinculos_contador v
                 where v.empresa_cliente_id = p_cliente and v.contador_cliente_id = public.app_cliente_id()
                   and lower(coalesce(v.status,'')) = 'ativo' and coalesce(v.pode_visualizar,false)
                   and coalesce(v.pode_emitir_nf,false) and coalesce(v.pode_usar_certificado,false))
$$;
revoke execute on function public.nfse_pode_emitir(bigint) from public, anon;
grant execute on function public.nfse_pode_emitir(bigint) to authenticated, service_role;

-- quem emitiu cada nota (o próprio cliente ou a contabilidade)
alter table public.nfse_nacional_emitidas add column if not exists emitido_por text;
drop policy if exists nfse_nac_ver on public.nfse_nacional_emitidas;
create policy nfse_nac_ver on public.nfse_nacional_emitidas for select to authenticated using (public.nfse_pode_emitir(cliente_id));

-- modelos de nota por cliente (tomador + serviço + valor), com dia do mês para notas recorrentes
create table if not exists public.nfse_modelos (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  nome text not null,
  nota jsonb not null,
  dia_recorrente smallint check (dia_recorrente between 1 and 31),
  ativo boolean not null default true,
  ultima_emissao date,
  criado_por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists nfse_modelos_cliente on public.nfse_modelos (cliente_id);
alter table public.nfse_modelos enable row level security;
drop policy if exists nm_leitura on public.nfse_modelos;
drop policy if exists nm_inserir on public.nfse_modelos;
drop policy if exists nm_atualizar on public.nfse_modelos;
drop policy if exists nm_excluir on public.nfse_modelos;
create policy nm_leitura on public.nfse_modelos for select to authenticated using (public.nfse_pode_emitir(cliente_id));
create policy nm_inserir on public.nfse_modelos for insert to authenticated with check (public.nfse_pode_emitir(cliente_id));
create policy nm_atualizar on public.nfse_modelos for update to authenticated using (public.nfse_pode_emitir(cliente_id)) with check (public.nfse_pode_emitir(cliente_id));
create policy nm_excluir on public.nfse_modelos for delete to authenticated using (public.nfse_pode_emitir(cliente_id));
grant select, insert, update, delete on public.nfse_modelos to authenticated;
grant all on public.nfse_modelos to service_role;
