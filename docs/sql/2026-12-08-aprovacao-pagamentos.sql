-- Aprovação de pagamentos (contas a pagar)
-- Quem aprovou e quando. Só o administrador da empresa (ou o Master) aprova ou desfaz.
-- O servidor carimba a data/hora e o e-mail de quem aprovou (não dá para forjar pela tela).

alter table public.contas_pagar add column if not exists aprovado_em timestamptz;
alter table public.contas_pagar add column if not exists aprovado_por text;

create or replace function public.trg_aprovacao_pagamento()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new; -- rotinas internas / importações do servidor
  end if;
  if tg_op = 'INSERT' then
    if new.aprovado_em is not null or new.aprovado_por is not null then
      if public.app_is_master() or public.app_is_admin() then
        new.aprovado_em := now();
        new.aprovado_por := coalesce(auth.jwt() ->> 'email', 'usuário');
      else
        new.aprovado_em := null; new.aprovado_por := null;
      end if;
    end if;
    return new;
  end if;
  if new.aprovado_em is distinct from old.aprovado_em or new.aprovado_por is distinct from old.aprovado_por then
    if not (public.app_is_master() or public.app_is_admin()) then
      raise exception 'Somente o administrador da empresa pode aprovar ou desfazer a aprovação de pagamentos.';
    end if;
    if new.aprovado_em is not null then
      new.aprovado_em := now();
      new.aprovado_por := coalesce(auth.jwt() ->> 'email', 'usuário');
    else
      new.aprovado_por := null;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.trg_aprovacao_pagamento() from public, anon, authenticated;

drop trigger if exists trg_aprovacao_pagamento on public.contas_pagar;
create trigger trg_aprovacao_pagamento
before insert or update on public.contas_pagar
for each row execute function public.trg_aprovacao_pagamento();
