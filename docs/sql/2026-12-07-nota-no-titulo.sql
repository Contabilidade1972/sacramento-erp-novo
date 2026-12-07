-- Sacramento ERP — 07/12/2026
-- Título do financeiro guarda a nota fiscal a que se refere (número e parcela).
-- Só ACRESCENTA colunas opcionais (vazias). Não altera nem apaga nenhum dado existente.
alter table public.contas_pagar   add column if not exists nota_numero  text;
alter table public.contas_pagar   add column if not exists nota_parcela text;
alter table public.contas_receber add column if not exists nota_numero  text;
alter table public.contas_receber add column if not exists nota_parcela text;
comment on column public.contas_pagar.nota_numero    is 'Número da nota fiscal do título (opcional; usado na exportação contábil)';
comment on column public.contas_pagar.nota_parcela   is 'Parcela da nota fiscal (opcional)';
comment on column public.contas_receber.nota_numero  is 'Número da nota fiscal do título (opcional; usado na exportação contábil)';
comment on column public.contas_receber.nota_parcela is 'Parcela da nota fiscal (opcional)';
