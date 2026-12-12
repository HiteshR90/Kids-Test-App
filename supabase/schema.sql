-- Kids test app: run this once in Supabase → SQL Editor → New query → Run.
-- The tables are locked (RLS on, no policies). The app can only reach data
-- through the four functions below, and each one needs the family code.

create extension if not exists pgcrypto;

create table if not exists public.families (
  code text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  family_code text not null references public.families(code) on delete cascade,
  child text not null check (child in ('ishaan', 'kanika')),
  subject text not null check (char_length(subject) between 1 and 60),
  test_date date not null,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists tests_family_date on public.tests (family_code, test_date);

alter table public.families enable row level security;
alter table public.tests enable row level security;

create or replace function public.check_family(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_code is null or not exists (select 1 from families where code = p_code) then
    raise exception 'bad family code';
  end if;
end $$;

create or replace function public.list_tests(p_code text)
returns setof public.tests
language plpgsql security definer set search_path = public as $$
begin
  perform check_family(p_code);
  return query select * from tests where family_code = p_code
    order by test_date, created_at;
end $$;

create or replace function public.add_test(p_code text, p_child text, p_subject text, p_date date, p_note text)
returns public.tests
language plpgsql security definer set search_path = public as $$
declare r tests;
begin
  perform check_family(p_code);
  insert into tests (family_code, child, subject, test_date, note)
  values (p_code, p_child, trim(p_subject), p_date, nullif(trim(coalesce(p_note, '')), ''))
  returning * into r;
  return r;
end $$;

create or replace function public.update_test(p_code text, p_id uuid, p_child text, p_subject text, p_date date, p_note text)
returns public.tests
language plpgsql security definer set search_path = public as $$
declare r tests;
begin
  perform check_family(p_code);
  update tests set child = p_child, subject = trim(p_subject), test_date = p_date,
    note = nullif(trim(coalesce(p_note, '')), '')
  where id = p_id and family_code = p_code
  returning * into r;
  return r;
end $$;

create or replace function public.delete_test(p_code text, p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform check_family(p_code);
  delete from tests where id = p_id and family_code = p_code;
end $$;

-- Only the app's four functions are callable from the browser.
revoke all on function public.check_family(text) from public, anon, authenticated;
revoke all on function public.list_tests(text) from public;
revoke all on function public.add_test(text, text, text, date, text) from public;
revoke all on function public.update_test(text, uuid, text, text, date, text) from public;
revoke all on function public.delete_test(text, uuid) from public;
grant execute on function public.list_tests(text) to anon, authenticated;
grant execute on function public.add_test(text, text, text, date, text) to anon, authenticated;
grant execute on function public.update_test(text, uuid, text, text, date, text) to anon, authenticated;
grant execute on function public.delete_test(text, uuid) to anon, authenticated;

-- Create your family code and the first known test (Ishaan, Hindi, Mon 14 Dec 2026).
-- The result row shows the code: copy it, you need it for the link.
with fam as (
  insert into public.families (code)
  values (encode(gen_random_bytes(12), 'hex'))
  returning code
), seed as (
  insert into public.tests (family_code, child, subject, test_date)
  select code, 'ishaan', 'Hindi', date '2026-12-14' from fam
)
select code as your_family_code from fam;
