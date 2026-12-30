-- Atendimentos: catálogo (tipos, descrições e textos da nota) e logotipo da clínica
alter table public.atend_config add column if not exists logo text;

create table if not exists public.atend_catalogo (
  id bigint generated always as identity primary key,
  cliente_id bigint references public.clientes_contratantes(id) on delete cascade, -- vazio = padrão do sistema
  tipo text not null check (tipo in ('atendimento','descricao','texto')),
  publico text not null default 'paciente' check (publico in ('paciente','empresa')),
  codigo text, nome text not null, texto text, valor numeric(12,2) not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create unique index if not exists atend_catalogo_nome on public.atend_catalogo (coalesce(cliente_id,0), tipo, publico, lower(nome));
alter table public.atend_catalogo enable row level security;
revoke all on public.atend_catalogo from anon, authenticated;
grant all on public.atend_catalogo to service_role;
grant select, insert, update, delete on public.atend_catalogo to authenticated;
drop policy if exists catalogo_leitura on public.atend_catalogo;
create policy catalogo_leitura on public.atend_catalogo for select to authenticated
  using (cliente_id is null or public.app_is_master() or cliente_id = public.app_cliente_id());
drop policy if exists catalogo_escrita on public.atend_catalogo;
create policy catalogo_escrita on public.atend_catalogo for all to authenticated
  using (cliente_id is not null and (public.app_is_master() or cliente_id = public.app_cliente_id()))
  with check (cliente_id is not null and (public.app_is_master() or cliente_id = public.app_cliente_id()));

-- Padrões: códigos TUSS (ANS, tabela 22) de fonoaudiologia
insert into public.atend_catalogo (tipo, codigo, nome) values
 ('atendimento','50000586','Consulta individual ambulatorial de fonoaudiologia'),
 ('atendimento','50000594','Consulta individual domiciliar de fonoaudiologia'),
 ('atendimento','50000608','Consulta individual hospitalar de fonoaudiologia'),
 ('atendimento','50000616','Sessão individual ambulatorial de fonoaudiologia'),
 ('atendimento','50000624','Sessão individual domiciliar de fonoaudiologia'),
 ('atendimento','50000632','Sessão individual hospitalar de fonoaudiologia'),
 ('atendimento','50000640','Sessão de fonoaudiologia em grupo'),
 ('atendimento','50000659','Orientação fonoaudiológica aos pais/escolar/cuidador'),
 ('atendimento','50000667','Análise acústica da voz por fonoaudiólogo'),
 ('atendimento','50000675','Avaliação do processamento auditivo central por fonoaudiólogo'),
 ('descricao','LC 116 04.08.03 · NBS 1.2301.99.00','Fonoaudiologia'),
 ('descricao',null,'Atendimento fonoaudiológico em ambiente clínico, conforme prescrição médica'),
 ('descricao',null,'Terapia fonoaudiológica'),
 ('descricao',null,'Supervisão em fonoaudiologia')
on conflict do nothing;

-- Padrões: textos baseados no formato das notas já emitidas (sem dados pessoais)
insert into public.atend_catalogo (tipo, publico, nome, texto) values
 ('texto','paciente','Declaração de sessões','Declaro, para os devidos fins, que o paciente {paciente} realizou, no mês de {mes} de {ano}, sessões de Fonoaudiologia nas datas: {datas_duracao}. Total de sessões: {quantidade}. Valor total: R$ {valor_total}. Responsável: {responsavel}. Fonoaudióloga: {profissional} - {registro}'),
 ('texto','paciente','Serviços realizados com horas','Realizados serviços de Fonoaudiologia referentes a {paciente}, nas datas abaixo: {datas_duracao}. Serviços realizados pela profissional {profissional}, {registro}, sendo R$ {valor_hora} por hora. Total de horas: {total_horas}. Valor total: R$ {valor_total}.'),
 ('texto','paciente','Com diagnóstico (CID)','Realizados serviços de Fonoaudiologia referentes a {paciente}, mediante diagnóstico CID {cid}, nas datas abaixo: {datas_duracao}. Profissional: {profissional}, {registro}. Total de horas: {total_horas}. Valor total: R$ {valor_total}.'),
 ('texto','paciente','Conforme prescrição médica','Valor referente aos atendimentos fonoaudiológicos de {paciente}, CPF {cpf_paciente}, data de nascimento {nascimento}, nos dias {datas_duracao}. Atendimento realizado em ambiente clínico conforme prescrição médica. Valor por hora: R$ {valor_hora}. Valor total: R$ {valor_total}. {profissional} - {registro}'),
 ('texto','empresa','Atendimento e supervisão','O montante refere-se aos serviços de atendimento e supervisão em Fonoaudiologia no mês de {mes} de {ano}. {profissional} - {registro}'),
 ('texto','empresa','Serviços prestados no mês','O montante refere-se aos serviços prestados no mês de {mes} de {ano}. {profissional} - {registro}')
on conflict do nothing;
