-- Soʻrov yuborgan manzil (IPv6 da /64 tarmoq) ning bugungi hashi
create or replace function ichki.manzil() returns text language plpgsql stable set search_path = '' as $f$
declare h json; a text; i inet;
begin
  begin h := nullif(current_setting('request.headers', true), '')::json; exception when others then h := null; end;
  a := trim(coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), ''));
  begin i := a::inet; if family(i) = 6 then i := network(set_masklen(i, 64)); end if; a := i::text; exception when others then a := 'nomalum'; end;
  return encode(sha256(convert_to((select t from ichki.tuz) || current_date::text || a, 'UTF8')), 'hex');
end $f$;

-- Bitta ruxsat olish: avval manzil boʻyicha, keyin umumiy kunlik chegara
create or replace function ichki.ruxsat(p_tur text, p_ip int, p_jami int) returns boolean language plpgsql set search_path = '' as $f$
declare k text := p_tur || ':' || ichki.manzil(); c int;
begin
  insert into ichki.cheklov as x (kun, kalit, n) values (current_date, k, 1)
    on conflict (kun, kalit) do update set n = x.n + 1 where x.n < p_ip returning n into c;
  if c is null then return false; end if;
  insert into ichki.cheklov as x (kun, kalit, n) values (current_date, p_tur, 1)
    on conflict (kun, kalit) do update set n = x.n + 1 where x.n < p_jami returning n into c;
  if c is null then return false; end if;
  if c = 1 then delete from ichki.cheklov where kun < current_date - 1; end if;
  return true;
end $f$;

-- 2 ta muhim raqamgacha yaxlitlash: umumiy natijadan bitta xonadonni ajratib olish qiyinlashadi
create or replace function ichki.yaxlit(v numeric) returns numeric language sql immutable set search_path = '' as $f$
  select case when v is null or v <= 0 then v else trim_scale(round(v, 1 - floor(log(v))::int)) end
$f$;
revoke all on all functions in schema ichki from public, anon, authenticated;

create or replace function public.ping(p_id uuid, p_region text, p_city text, p_platform text, p_crops text[], p_area numeric, p_ai integer default 0, p_voice integer default 0)
returns void language plpgsql security definer set search_path = public, pg_temp as $f$
declare rg text; ct text; pl text; cr text[]; ar numeric; ai int; vo int;
begin
  if p_id is null then return; end if;
  select j.region, case when p_city = any (j.cities) then p_city end into rg, ct from ichki.joylar j where j.region = p_region;
  pl := case when p_platform = 'apk' then 'apk' else 'web' end;
  select coalesce(array_agg(distinct c), '{}') into cr from unnest(p_crops[1:30]) c where c in ('pomidor', 'kartoshka', 'bodring', 'qalampir', 'piyoz', 'sarimsoq', 'sabzi', 'karam', 'lavlagi', 'makka', 'tarvuz', 'qovoq');
  ar := case when p_area > 0 and p_area <= 2000000 then round(p_area) when p_area > 2000000 then 2000000 else 0 end;
  ai := least(greatest(coalesce(p_ai, 0), 0), 100); vo := least(greatest(coalesce(p_voice, 0), 0), 100);
  -- hisoblagichlar kuniga bir marta qoʻshiladi (ilova ham kuniga bir marta yuboradi)
  update devices d set
    days_active = d.days_active + (d.last_seen::date < current_date)::int,
    ai_questions = least(d.ai_questions + case when d.last_seen::date < current_date then ai else 0 end, 100000),
    voice_questions = least(d.voice_questions + case when d.last_seen::date < current_date then vo else 0 end, 100000),
    last_seen = now(), region = rg, city = ct, platform = pl, crops = cr, area_m2 = ar
  where d.id = p_id;
  if found then return; end if;
  if not ichki.ruxsat('ping', 30, 1000) then raise exception 'limit' using errcode = '54000'; end if;
  insert into devices (id, region, city, platform, crops, area_m2, ai_questions, voice_questions) values (p_id, rg, ct, pl, cr, ar, ai, vo) on conflict (id) do nothing;
end $f$;

-- Panelda sinov kodi oʻrniga shu ochiq raqam chiqadi: u bilan natija yuborib boʻlmaydi
alter table public.sinovlar add column if not exists id uuid not null default gen_random_uuid() unique;

create or replace function public.sinov_yarat(p_nom text, p_region text, p_city text)
returns text language plpgsql security definer set search_path = public, pg_temp as $f$
declare c text; b bytea; a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; n text := trim(regexp_replace(coalesce(p_nom, ''), '\s+', ' ', 'g')); rg text; ct text;
begin
  if char_length(n) not between 3 and 80 then raise exception 'nom' using errcode = '22023'; end if;
  if not ichki.ruxsat('sinov', 5, 300) then raise exception 'limit' using errcode = '54000'; end if;
  select j.region, case when p_city = any (j.cities) then p_city end into rg, ct from ichki.joylar j where j.region = p_region;
  loop
    b := uuid_send(gen_random_uuid());
    select string_agg(substr(a, 1 + get_byte(b, i) % 32, 1), '') into c from generate_series(0, 5) i;
    begin
      insert into sinovlar (code, nom, region, city) values (c, n, rg, ct); return c;
    exception when unique_violation then null; end;
  end loop;
end $f$;

create or replace function public.sinov_yubor(p_code text, p_hid uuid, p_yil integer, p_i numeric[], p_o numeric[])
returns boolean language plpgsql security definer set search_path = public, pg_temp as $f$
declare k text := upper(p_code); q numeric[]; m numeric;
begin
  if p_hid is null or array_length(p_i, 1) is distinct from 4 or array_length(p_o, 1) is distinct from 4 or p_yil is null or p_yil not between 2025 and extract(year from now())::int + 1 then raise exception 'format' using errcode = '22023'; end if;
  foreach q slice 1 in array array[p_i, p_o] loop
    m := q[1];
    if coalesce(m, 0) not between 1 and 1000000 then raise exception 'maydon' using errcode = '22023'; end if;
    -- 1 kv.m ga: suv 20 000 litr, xarajat 1 mln soʻm, hosil 100 kg dan oshmaydi
    if coalesce(q[2], 0) not between 0 and m * 20000 or coalesce(q[3], 0) not between 0 and m * 1000000 or coalesce(q[4], 0) not between 0 and m * 100 then raise exception 'qiymat' using errcode = '22023'; end if;
  end loop;
  if not exists (select 1 from sinovlar where code = k) then return false; end if;
  -- mavjud qatnashchi natijasini doim yangilay oladi; cheklov faqat yangi xonadonga
  if not exists (select 1 from sinov_natija where code = k and hid = p_hid and yil = p_yil) then
    if (select count(*) from sinov_natija where code = k) >= 1000 or not ichki.ruxsat('natija:' || k, 6, 300) then raise exception 'limit' using errcode = '54000'; end if;
  end if;
  insert into sinov_natija (code, hid, yil, i_m2, i_suv, i_xar, i_kg, o_m2, o_suv, o_xar, o_kg, updated_at)
  values (k, p_hid, p_yil, p_i[1], p_i[2], p_i[3], p_i[4], p_o[1], p_o[2], p_o[3], p_o[4], now())
  on conflict (code, hid, yil) do update set i_m2 = excluded.i_m2, i_suv = excluded.i_suv, i_xar = excluded.i_xar, i_kg = excluded.i_kg,
    o_m2 = excluded.o_m2, o_suv = excluded.o_suv, o_xar = excluded.o_xar, o_kg = excluded.o_kg, updated_at = now();
  return true;
end $f$;

-- p_code: 6 belgili sinov kodi yoki paneldagi ochiq raqam (id)
create or replace function public.sinov_holat(p_code text)
returns json language sql stable security definer set search_path = public, pg_temp as $f$
  with s as (select * from sinovlar where code = upper(p_code) or id::text = lower(p_code)),
  y as (select max(n.yil) yil from sinov_natija n join s on s.code = n.code),
  r as (select n.* from sinov_natija n join s on s.code = n.code join y on y.yil = n.yil),
  m as (
    select 'suv' k, count(*) n, sum(i_suv) / nullif(sum(i_m2), 0) * 100 i, sum(o_suv) / nullif(sum(o_m2), 0) * 100 o from r where i_suv > 0 and o_suv > 0
    union all select 'xarajat', count(*), sum(i_xar) / nullif(sum(i_m2), 0) * 100, sum(o_xar) / nullif(sum(o_m2), 0) * 100 from r where i_xar > 0 and o_xar > 0
    union all select 'hosil', count(*), sum(i_kg) / nullif(sum(i_m2), 0) * 100, sum(o_kg) / nullif(sum(o_m2), 0) * 100 from r where i_kg > 0 and o_kg > 0)
  select json_build_object('code', case when s.code = upper(p_code) then s.code end, 'nom', s.nom, 'region', s.region, 'city', s.city, 'yil', (select yil from y), 'xonadon', (select count(*) from r),
    'olchov', (select json_agg(json_build_object('k', k, 'n', n, 'i', case when n >= 5 then ichki.yaxlit(i) end, 'o', case when n >= 5 then ichki.yaxlit(o) end)) from m)) from s;
$f$;

-- Panel: «code» maydonida endi kod emas, ochiq raqam. Sinov kamida 3 xonadon yozgandan keyin koʻrinadi
create or replace function public.panel(p_region text default null)
returns json language sql stable security definer set search_path = public, pg_temp as $f$
  with d as (select * from devices where region is not null and city is not null and (p_region is null or region = p_region)),
  t as (select region, city, count(*) n, count(*) filter (where last_seen > now() - interval '30 days') faol, sum(area_m2) m2 from d group by 1, 2),
  e as (select region, city, json_object_agg(c, n) ek from (select region, city, c, count(*) n from d, unnest(crops) c group by 1, 2, 3) q group by 1, 2),
  x as (select code, count(distinct hid) n from sinov_natija group by code having count(distinct hid) >= 3)
  select json_build_object('tuman', coalesce((select json_agg(json_build_object('region', t.region, 'city', t.city, 'n', t.n, 'faol', t.faol,
      'm2', case when t.n >= 3 then round(t.m2) end, 'ekin', case when t.n >= 3 then e.ek end) order by t.n desc) from t left join e using (region, city)), '[]'),
    'sinov', coalesce((select json_agg(json_build_object('code', s.id, 'nom', s.nom, 'region', s.region, 'city', s.city, 'n', s.n) order by s.created_at desc)
      from (select v.*, x.n from sinovlar v join x using (code) where p_region is null or v.region = p_region order by v.created_at desc limit 200) s), '[]'));
$f$;

revoke all on function public.ping(uuid, text, text, text, text[], numeric, integer, integer), public.sinov_yarat(text, text, text), public.sinov_yubor(text, uuid, integer, numeric[], numeric[]), public.sinov_holat(text), public.panel(text) from public, authenticated;
grant execute on function public.ping(uuid, text, text, text, text[], numeric, integer, integer), public.sinov_yarat(text, text, text), public.sinov_yubor(text, uuid, integer, numeric[], numeric[]), public.sinov_holat(text), public.panel(text) to anon;

-- Kelajakda yaratiladigan jadvallar oʻz-oʻzidan hammaga ochilib qolmasin
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
