-- Registro dos envios ao eSocial (por enquanto só ao ambiente de testes: produção restrita).
-- Quem grava é o servidor (/api/esocial); a tela só lê. Nada de senha ou certificado é guardado aqui.
create table if not exists public.esocial_envios (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_contratantes(id),
  ambiente text not null default 'producao_restrita' check (ambiente in ('producao_restrita','producao')),
  grupo int not null,
  eventos jsonb not null default '[]'::jsonb,      -- [{ tipo, id, descricao }]
  protocolo text,
  status text not null default 'enviado',           -- enviado | processado | erro
  cd_resposta text,
  desc_resposta text,
  retorno jsonb,                                    -- ocorrências e recibos por evento
  criado_por text,
  criado_em timestamptz not null default now(),
  consultado_em timestamptz
);
create index if not exists esocial_envios_cliente_idx on public.esocial_envios (cliente_id, criado_em desc);
alter table public.esocial_envios enable row level security;
drop policy if exists tenant_leitura on public.esocial_envios;
create policy tenant_leitura on public.esocial_envios for select using (app_is_master() or cliente_id = app_cliente_id());
