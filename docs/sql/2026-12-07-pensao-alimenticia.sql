-- Sacramento ERP — 07/12/2026
-- Pensão alimentícia no cadastro do funcionário (desconto automático na folha).
-- Só ACRESCENTA colunas opcionais (vazias). Não altera nem apaga nenhum dado existente.
alter table public.colaboradores_rh add column if not exists pensao_tipo text;
alter table public.colaboradores_rh add column if not exists pensao_percentual numeric;
alter table public.colaboradores_rh add column if not exists pensao_valor numeric;
alter table public.colaboradores_rh add column if not exists pensao_beneficiario text;
alter table public.colaboradores_rh add column if not exists pensao_beneficiario_cpf text;
