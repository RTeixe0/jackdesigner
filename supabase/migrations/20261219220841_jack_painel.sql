-- Apenas em projeto novo e dedicado, com Storage habilitado.
begin;
create table public.jd_session (
  id text primary key check(id ~ '^[a-f0-9]{64}$'),
  expires bigint not null
);
create index jd_session_expires on public.jd_session(expires);
create table public.jd_photo (
  id uuid primary key,
  title text not null check(char_length(trim(title)) between 1 and 80),
  service text not null check(service ~ '^[a-z0-9-]{1,80}$'),
  created timestamptz not null default now(),
  published boolean not null default false
);
create index jd_photo_newest on public.jd_photo(created desc,id) where published;
create table public.jd_daily (
  day date not null,
  kind text not null check(kind in ('visita','orcamento','whatsapp')),
  total bigint not null check(total > 0),
  primary key(day,kind)
);
create table public.jd_limits (
  bucket text primary key check(bucket ~ '^[a-f0-9]{64}$'),
  until_ms bigint not null,
  total integer not null check(total > 0)
);
create index jd_limits_expiry on public.jd_limits(until_ms);

-- Sem políticas para visitantes. Só o backend usa a chave secreta.
alter table public.jd_session enable row level security;
alter table public.jd_photo enable row level security;
alter table public.jd_daily enable row level security;
alter table public.jd_limits enable row level security;
revoke all on public.jd_session,public.jd_photo,public.jd_daily,public.jd_limits
  from public, anon, authenticated, service_role;
grant select, insert, delete on public.jd_session to service_role;
grant select, insert (id,title,service), update (published), delete on public.jd_photo to service_role;
grant select, insert, update (total) on public.jd_daily to service_role;
grant select, insert, update (total), delete on public.jd_limits to service_role;

create function public.jd_count(p_kind text)
returns void language sql security invoker set search_path = '' as $$
  insert into public.jd_daily(day,kind,total)
  values ((now() at time zone 'America/Sao_Paulo')::date,p_kind,1)
  on conflict(day,kind) do update set total=jd_daily.total+1;
$$;
create function public.jd_hit(p_bucket text, p_until bigint)
returns integer language plpgsql security invoker set search_path = '' as $$
declare hits integer;
begin
  delete from public.jd_limits where until_ms <= floor(extract(epoch from now())*1000)::bigint;
  insert into public.jd_limits(bucket,until_ms,total) values(p_bucket,p_until,1)
  on conflict(bucket) do update set total=jd_limits.total+1 returning total into hits;
  return hits;
end;
$$;
revoke all on function public.jd_count(text),public.jd_hit(text,bigint) from public,anon,authenticated;
grant execute on function public.jd_count(text),public.jd_hit(text,bigint) to service_role;

-- Nenhuma política de leitura ou escrita pública em storage.objects.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('jd-webp','jd-webp',false,750000,array['image/webp']);
commit;
