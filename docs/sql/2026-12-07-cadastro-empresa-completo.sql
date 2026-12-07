-- Cadastro da empresa no padrão dos sistemas contábeis: registro na Junta, atividade, contador responsável,
-- parâmetros do eSocial (guardados por empresa) e quadro societário com quotas e capital.
alter table public.clientes_contratantes
  add column if not exists nire text,
  add column if not exists data_registro_junta date,
  add column if not exists inscricao_st text,
  add column if not exists suframa text,
  add column if not exists ramo_atividade text,
  add column if not exists objeto_social text,
  add column if not exists cliente_desde date,
  add column if not exists contador_nome text,
  add column if not exists contador_cpf text,
  add column if not exists contador_crc text,
  add column if not exists contador_crc_uf text,
  add column if not exists contador_email text,
  add column if not exists contador_fone text,
  add column if not exists esocial_class_trib text,
  add column if not exists esocial_fpas text,
  add column if not exists esocial_cod_tercs text,
  add column if not exists esocial_fap text;
alter table public.socios
  add column if not exists qualificacao text,
  add column if not exists responsavel_legal boolean not null default false,
  add column if not exists quotas numeric(18,2),
  add column if not exists capital_integralizado numeric(14,2),
  add column if not exists capital_a_integralizar numeric(14,2);
