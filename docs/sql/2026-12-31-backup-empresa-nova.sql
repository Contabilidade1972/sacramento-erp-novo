-- Empresa nova já entra na cópia diária de segurança (8 cópias).
-- Pode ser executado mais de uma vez. Não altera a configuração de quem já tem.
create or replace function public.backup_config_nova_empresa()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.backup_config (cliente_id, ativo, frequencia, manter)
  values (new.id, true, 'diario', 8)
  on conflict (cliente_id) do nothing;
  return new;
end $$;

revoke all on function public.backup_config_nova_empresa() from public, anon, authenticated;

drop trigger if exists trg_backup_config_nova_empresa on public.clientes_contratantes;
create trigger trg_backup_config_nova_empresa
  after insert on public.clientes_contratantes
  for each row execute function public.backup_config_nova_empresa();

-- Garante as que já existem e ainda não têm configuração.
insert into public.backup_config (cliente_id, ativo, frequencia, manter)
select id, true, 'diario', 8 from public.clientes_contratantes
on conflict (cliente_id) do nothing;
