-- Canonicalize new order numbers to the ARTS APPAREL brand.
-- Existing order numbers are intentionally preserved for tracking compatibility.
create or replace function app_private.canonicalize_order_number_prefix()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.order_number is not null and new.order_number like 'RTS-%' then
    new.order_number := 'ARTS-' || substr(new.order_number, 5);
  end if;
  return new;
end;
$$;

drop trigger if exists zz_orders_canonicalize_order_number on public.orders;
create trigger zz_orders_canonicalize_order_number
before insert or update of order_number on public.orders
for each row
execute function app_private.canonicalize_order_number_prefix();
