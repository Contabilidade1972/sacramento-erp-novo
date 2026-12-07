-- Senha do certificado A1 guardada CRIPTOGRAFADA (AES-256-GCM, chave só no servidor), para o envio ao eSocial
-- não pedir a senha toda vez (mesmo comportamento dos sistemas contábeis com A1).
-- Sem nenhuma política de acesso: o navegador não lê nem grava esta tabela; só o servidor (/api) com a chave de serviço.
create table if not exists public.certificados_senhas (
  certificado_id bigint primary key references public.certificados_digitais(id) on delete cascade,
  cliente_id bigint not null references public.clientes_contratantes(id),
  senha_cifrada text not null,
  guardada_por text,
  guardada_em timestamptz not null default now()
);
alter table public.certificados_senhas enable row level security;
revoke all on public.certificados_senhas from anon, authenticated;
