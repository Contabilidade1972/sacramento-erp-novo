-- Atendimentos clínicos (fonoaudiologia e afins): pacientes, sessões e envio do mês para a contabilidade emitir a NFS-e.
-- LGPD: pacientes e sessões (dados de saúde) só a própria clínica lê. A contabilidade recebe apenas o "envio" (dados da nota).

create or replace function public.lic_modulos_todos()
returns text[] language sql immutable set search_path = public, pg_temp as
$$ select array['dashboard','financeiro','contabil_fiscal','cadastros','comunicacao','catalogo_estoque','escritorio_rh','tecnologia_pd','transporte','auditoria','atendimentos']::text[] $$;

create table if not exists public.atend_config (
  cliente_id bigint primary key references public.clientes_contratantes(id) on delete cascade,
  profissional text, registro_conselho text, texto_modelo text,
  servicos jsonb not null default '[]'::jsonb,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.atend_pacientes (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  nome text not null, cpf text, data_nascimento date,
  resp_nome text not null, resp_cpf text not null, resp_parentesco text, resp_email text, resp_telefone text,
  resp2_nome text, resp2_cpf text, resp2_telefone text,
  cep text, logradouro text, numero text, complemento text, bairro text, municipio text, uf text,
  plano_saude text, carteirinha text, hipotese_cid text, observacoes text,
  servico_padrao text, valor_sessao numeric(12,2) not null default 0, texto_nota text,
  consentimento_em date,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now(),
  unique (id, cliente_id)
);
-- tipo 'empresa': cliente pessoa jurídica (nome = razão social, resp_cpf = CNPJ, valor_sessao = valor mensal usual)
alter table public.atend_pacientes add column if not exists tipo text not null default 'paciente' check (tipo in ('paciente','empresa'));
create index if not exists atend_pacientes_cliente on public.atend_pacientes (cliente_id, nome);

create table if not exists public.atend_remessas (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id) on delete cascade,
  paciente_id bigint not null references public.atend_pacientes(id),
  competencia text not null check (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  tomador jsonb not null, paciente_nome text not null, texto_nota text not null,
  quantidade int not null, valor_total numeric(12,2) not null,
  status text not null default 'enviada' check (status in ('enviada','emitida','devolvida')),
  numero_nota text, motivo_devolucao text,
  enviado_em timestamptz not null default now(), enviado_por text,
  atualizado_em timestamptz not null default now(), atualizado_por text
);
create index if not exists atend_remessas_cliente on public.atend_remessas (cliente_id, status);

create table if not exists public.atend_sessoes (
  id bigint generated always as identity primary key,
  cliente_id bigint not null,
  paciente_id bigint not null,
  data date not null, hora_inicio time not null, hora_fim time not null,
  servico text not null, descricao text,
  valor numeric(12,2) not null default 0 check (valor >= 0),
  situacao text not null default 'realizada' check (situacao in ('realizada','falta','cancelada')),
  remessa_id bigint references public.atend_remessas(id),
  criado_em timestamptz not null default now(), criado_por text,
  check (hora_fim > hora_inicio),
  foreign key (paciente_id, cliente_id) references public.atend_pacientes (id, cliente_id)
);
create index if not exists atend_sessoes_cliente on public.atend_sessoes (cliente_id, data);
create unique index if not exists atend_sessoes_unica on public.atend_sessoes (paciente_id, data, hora_inicio) where situacao <> 'cancelada';

-- sessão já enviada para nota não pode ser alterada nem excluída (só as funções abaixo mexem no vínculo)
create or replace function public.atend_trg_sessao() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if coalesce(current_setting('atend.interno', true), '') = '1' then return coalesce(new, old); end if;
  if tg_op in ('UPDATE','DELETE') and old.remessa_id is not null then
    raise exception 'Este atendimento já foi enviado para a nota fiscal e não pode ser alterado. Cancele o envio primeiro.';
  end if;
  if tg_op in ('INSERT','UPDATE') and new.remessa_id is not null then
    raise exception 'O envio para a contabilidade só pode ser feito pelo botão de fechamento do mês.';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists atend_sessao_trava on public.atend_sessoes;
create trigger atend_sessao_trava before insert or update or delete on public.atend_sessoes for each row execute function public.atend_trg_sessao();

do $$ declare t text; begin
  foreach t in array array['atend_config','atend_pacientes','atend_sessoes','atend_remessas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach t in array array['atend_config','atend_pacientes','atend_sessoes'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists tenant_isolamento on public.%I', t);
    execute format('create policy tenant_isolamento on public.%I for all to authenticated using (public.app_is_master() or cliente_id = public.app_cliente_id()) with check (public.app_is_master() or cliente_id = public.app_cliente_id())', t);
  end loop;
end $$;
grant select on public.atend_remessas to authenticated;
drop policy if exists remessa_leitura on public.atend_remessas;
create policy remessa_leitura on public.atend_remessas for select to authenticated
  using (public.app_is_master() or cliente_id = public.app_cliente_id() or public.nfse_pode_emitir(cliente_id));

create or replace function public.atend_enviar(p_paciente bigint, p_competencia text, p_texto text, p_sessoes bigint[])
returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare p record; q int; tot numeric(12,2); rid bigint; quem text := coalesce(auth.jwt() ->> 'email', '');
begin
  select * into p from atend_pacientes where id = p_paciente for update;
  if not found or not (app_is_master() or coalesce(p.cliente_id = app_cliente_id(), false)) then raise exception 'Paciente não encontrado.'; end if;
  if p.tipo <> 'paciente' then raise exception 'Para empresa, use a aba Empresas.'; end if;
  if coalesce(trim(p.resp_nome),'') = '' or length(regexp_replace(coalesce(p.resp_cpf,''), '\D', '', 'g')) <> 11 then
    raise exception 'Complete o nome e o CPF do responsável no cadastro do paciente.'; end if;
  if coalesce(trim(p_texto),'') = '' or length(p_texto) > 2000 then raise exception 'O texto da nota precisa ter de 1 a 2000 caracteres.'; end if;
  select count(*), coalesce(sum(valor),0) into q, tot from atend_sessoes
   where id = any(p_sessoes) and paciente_id = p.id and situacao = 'realizada' and remessa_id is null
     and to_char(data,'YYYY-MM') = p_competencia and data <= (now() at time zone 'America/Sao_Paulo')::date;
  if q = 0 or q <> coalesce(array_length(p_sessoes,1),0) then raise exception 'A lista de atendimentos mudou. Atualize a tela e confira de novo.'; end if;
  if tot <= 0 then raise exception 'O valor total está zerado. Informe o valor das sessões.'; end if;
  insert into atend_remessas (cliente_id, paciente_id, competencia, tomador, paciente_nome, texto_nota, quantidade, valor_total, enviado_por, atualizado_por)
  values (p.cliente_id, p.id, p_competencia,
          jsonb_build_object('documento', p.resp_cpf, 'nome', p.resp_nome, 'email', p.resp_email, 'cep', p.cep, 'logradouro', p.logradouro,
                             'numero', p.numero, 'complemento', p.complemento, 'bairro', p.bairro, 'municipio', p.municipio, 'uf', p.uf),
          p.nome, trim(p_texto), q, tot, quem, quem) returning id into rid;
  perform set_config('atend.interno', '1', true);
  update atend_sessoes set remessa_id = rid where id = any(p_sessoes);
  perform set_config('atend.interno', '', true);
  return rid;
end $$;

-- nota para empresa: um valor por mês, sem lançar sessões
create or replace function public.atend_enviar_empresa(p_empresa bigint, p_competencia text, p_texto text, p_valor numeric)
returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare p record; rid bigint; quem text := coalesce(auth.jwt() ->> 'email', '');
begin
  select * into p from atend_pacientes where id = p_empresa and tipo = 'empresa';
  if not found or not (app_is_master() or coalesce(p.cliente_id = app_cliente_id(), false)) then raise exception 'Empresa não encontrada.'; end if;
  if length(regexp_replace(upper(coalesce(p.resp_cpf,'')), '[^0-9A-Z]', '', 'g')) <> 14 then raise exception 'Complete o CNPJ no cadastro da empresa.'; end if;
  if coalesce(trim(p_texto),'') = '' or length(p_texto) > 2000 then raise exception 'O texto da nota precisa ter de 1 a 2000 caracteres.'; end if;
  if coalesce(p_valor,0) <= 0 then raise exception 'Informe o valor da nota.'; end if;
  insert into atend_remessas (cliente_id, paciente_id, competencia, tomador, paciente_nome, texto_nota, quantidade, valor_total, enviado_por, atualizado_por)
  values (p.cliente_id, p.id, p_competencia,
          jsonb_build_object('documento', p.resp_cpf, 'nome', p.resp_nome, 'email', p.resp_email, 'cep', p.cep, 'logradouro', p.logradouro,
                             'numero', p.numero, 'complemento', p.complemento, 'bairro', p.bairro, 'municipio', p.municipio, 'uf', p.uf, 'tipo', 'empresa'),
          p.nome, trim(p_texto), 1, round(p_valor, 2), quem, quem) returning id into rid;
  return rid;
end $$;
revoke execute on function public.atend_enviar_empresa(bigint, text, text, numeric) from public, anon;
grant execute on function public.atend_enviar_empresa(bigint, text, text, numeric) to authenticated, service_role;

-- p_acao: 'emitida' (contabilidade/quem emite) ou 'devolver' (quem emite; a clínica só enquanto a nota não saiu)
create or replace function public.atend_marcar(p_remessa bigint, p_acao text, p_numero text default null, p_motivo text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; emite boolean; quem text := coalesce(auth.jwt() ->> 'email', '');
begin
  select * into r from atend_remessas where id = p_remessa for update;
  if not found then raise exception 'Envio não encontrado.'; end if;
  emite := coalesce(nfse_pode_emitir(r.cliente_id), false);
  if p_acao = 'emitida' then
    if not emite then raise exception 'Sem permissão para marcar esta nota.'; end if;
    if r.status <> 'enviada' then raise exception 'Este envio não está aguardando nota.'; end if;
    if coalesce(trim(p_numero),'') = '' then raise exception 'Informe o número da nota.'; end if;
    update atend_remessas set status = 'emitida', numero_nota = trim(p_numero), atualizado_em = now(), atualizado_por = quem where id = r.id;
  elsif p_acao = 'devolver' then
    if not (emite or (coalesce(r.cliente_id = app_cliente_id(), false) and r.status = 'enviada')) then raise exception 'Sem permissão para cancelar este envio.'; end if;
    if r.status = 'devolvida' then raise exception 'Este envio já foi cancelado.'; end if;
    update atend_remessas set status = 'devolvida', motivo_devolucao = nullif(trim(coalesce(p_motivo,'')),''), atualizado_em = now(), atualizado_por = quem where id = r.id;
    perform set_config('atend.interno', '1', true);
    update atend_sessoes set remessa_id = null where remessa_id = r.id;
    perform set_config('atend.interno', '', true);
  else raise exception 'Ação inválida.';
  end if;
end $$;

revoke execute on function public.atend_trg_sessao() from public, anon, authenticated;
revoke execute on function public.atend_enviar(bigint, text, text, bigint[]) from public, anon;
revoke execute on function public.atend_marcar(bigint, text, text, text) from public, anon;
grant execute on function public.atend_enviar(bigint, text, text, bigint[]) to authenticated, service_role;
grant execute on function public.atend_marcar(bigint, text, text, text) to authenticated, service_role;
