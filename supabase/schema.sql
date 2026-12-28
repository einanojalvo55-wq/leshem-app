-- גיבוי ההתקדמות. אין גישה ישירה לטבלה: רק דרך שתי הפונקציות, ורק עם הקוד הסודי.
create table public.progress (
  code_hash bytea primary key,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 65536),
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
revoke all on public.progress from anon, authenticated;

create function public.progress_load(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select data from public.progress where code_hash = sha256(convert_to(p_code, 'UTF8'));
$$;

create function public.progress_save(p_code text, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_code !~ '^[A-Z2-9]{20}$' then raise exception 'bad code'; end if;
  insert into public.progress (code_hash, data) values (sha256(convert_to(p_code, 'UTF8')), p_data)
  on conflict (code_hash) do update set data = excluded.data, updated_at = now();
end $$;

revoke all on function public.progress_load(text), public.progress_save(text, jsonb) from public, authenticated;
grant execute on function public.progress_load(text), public.progress_save(text, jsonb) to anon;
