-- مطبخ دودو — تقوية خادمية اختيارية (مراجعة قبل التطبيق)
-- لا تطبّق هذا الملف عشوائيًا. خذ نسخة احتياطية من قاعدة البيانات والسياسات أولًا،
-- وراجع أسماء الأعمدة والأنواع في مشروع Supabase، وجرّب في وقت هادئ.
-- هذا الملف لم يُطبّق في نسخة 20270101r؛ الموقع يعمل بالسياسات الحالية المختبرة كزائر.

begin;

-- 1) تحقق خادمي من طلب العميل: رقم مصري، حالة pending للزائر، سطور محدودة،
--    وإجمالي محسوب من أسعار menu_items الحالية لا من قيمة يرسلها العميل.
create or replace function public.validate_customer_order()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  line jsonb;
  extra_id integer;
  item_price numeric;
  extra_price numeric;
  computed numeric := 0;
  qty numeric;
begin
  if auth.uid() is null and new.status <> 'pending' then
    raise exception 'customer orders must start pending';
  end if;
  if new.customer_phone !~ '^01[0125][0-9]{8}$' then
    raise exception 'invalid Egyptian mobile';
  end if;
  if jsonb_typeof(new.items) <> 'array'
     or jsonb_array_length(new.items) < 1
     or jsonb_array_length(new.items) > 100 then
    raise exception 'invalid order items';
  end if;

  for line in select value from jsonb_array_elements(new.items)
  loop
    qty := coalesce((line->>'qty')::numeric, 0);
    if qty <= 0 or qty > 99 then
      raise exception 'invalid quantity';
    end if;
    select price into item_price
      from public.menu_items
     where sort_order = (line->>'id')::integer
       and is_available is distinct from false
     limit 1;
    if item_price is null then
      raise exception 'unavailable or unknown item';
    end if;
    computed := computed + item_price * qty;

    if jsonb_typeof(coalesce(line->'extraIds', '[]'::jsonb)) = 'array' then
      for extra_id in select value::integer from jsonb_array_elements_text(line->'extraIds')
      loop
        select price into extra_price
          from public.menu_items
         where sort_order = extra_id
           and category = 'الإضافات'
           and is_available is distinct from false
         limit 1;
        if extra_price is null then
          raise exception 'unavailable or unknown extra';
        end if;
        computed := computed + extra_price * qty;
      end loop;
    end if;
  end loop;

  -- لا نثق في total القادم من العميل.
  new.total := computed;
  return new;
end;
$$;

drop trigger if exists validate_customer_order_trigger on public.orders;
create trigger validate_customer_order_trigger
before insert on public.orders
for each row execute function public.validate_customer_order();

-- 2) خصم مخزون مرة واحدة خادميًا. بعد تطبيق العمود والدالة، عدّل العميل ليستدعي
--    claim_order_stock قبل الخصم المحلي؛ الدالة ترجع true لجهاز واحد فقط.
alter table public.orders
  add column if not exists stock_applied_at timestamptz,
  add column if not exists status_updated_at timestamptz not null default now();

create or replace function public.claim_order_stock(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  claimed integer;
begin
  if auth.uid() is null then
    raise exception 'admin authentication required';
  end if;
  update public.orders
     set stock_applied_at = now()
   where id = p_order_id
     and stock_applied_at is null;
  get diagnostics claimed = row_count;
  return claimed = 1;
end;
$$;

revoke all on function public.claim_order_stock(uuid) from public, anon;
grant execute on function public.claim_order_stock(uuid) to authenticated;

-- 3) تحديث حالة مشروط بوقت آخر تعديل حتى لا تكتب حالة معلقة قديمة فوق أحدث.
create or replace function public.update_order_status(
  p_order_id uuid,
  p_status text,
  p_seen_updated_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  changed integer;
begin
  if auth.uid() is null then
    raise exception 'admin authentication required';
  end if;
  if p_status not in ('pending','preparing','ready','completed','cancelled') then
    raise exception 'invalid status';
  end if;
  update public.orders
     set status = p_status,
         status_updated_at = now()
   where id = p_order_id
     and status_updated_at <= p_seen_updated_at;
  get diagnostics changed = row_count;
  return changed = 1;
end;
$$;

revoke all on function public.update_order_status(uuid, text, timestamptz) from public, anon;
grant execute on function public.update_order_status(uuid, text, timestamptz) to authenticated;

commit;
