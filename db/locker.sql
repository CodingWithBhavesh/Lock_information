-- One-time cutover from the original Lock_information schema. Run atomically.
create schema locker;
revoke all on schema locker from public;
grant usage on schema locker to anon,authenticated;
alter table public.email enable row level security;
alter table public.notes enable row level security;
revoke all on public.email,public.notes from public,anon,authenticated;
alter table public.email rename column password to password_hash;
alter table public.email add column revision int not null default 1;
do $$ begin
 if exists(select from public.email where octet_length(password_hash)>72 or password_hash='') then raise exception 'Review existing password lengths'; end if;
 if exists(select from public.email group by lower(trim(email)),password_hash having count(*)>1) then raise exception 'Duplicate credentials'; end if;
end $$;
update public.email set password_hash=extensions.crypt(password_hash,extensions.gen_salt('bf',10));
create index locker_email on public.email(lower(trim(email)));
create table locker.limits(bucket text primary key, expires timestamptz, hits integer);
revoke all on locker.limits from public,anon,authenticated;
alter table locker.limits enable row level security;

create function locker.perform_action(op text,addr text,pw text,body text,person text,ver int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 k text:=lower(trim(addr));
 item public.email%rowtype;
 attempts int;
begin
 if op is null or op not in ('open','create','save') or coalesce(length(k),0) not between 1 and 320
 or coalesce(octet_length(pw),0) not between 1 and 72 then return '{"error":"invalid"}'; end if;
 if op in ('create','save') and (coalesce(trim(body),'')='' or length(body)>100000) then return '{"error":"body"}'; end if;
 if op='create' and (length(pw)<10 or coalesce(length(trim(person)),0) not between 1 and 100 or k !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$') then return '{"error":"invalid"}'; end if;
 delete from locker.limits where expires<=now();
 insert into locker.limits values(k,now()+interval '5 minutes',1)
 on conflict(bucket) do update set hits=locker.limits.hits+1 returning hits into attempts;
 if attempts>15 then return '{"error":"limit"}'; end if;
 select * into item from public.email where lower(trim(email))=k
 and password_hash=extensions.crypt(pw,password_hash) limit 1;
 if op='create' then
  if found then return '{"error":"exists"}'; end if;
  if (select count(*) from public.email where lower(trim(email))=k)>=20 then return '{"error":"capacity"}'; end if;
  insert into public.email(full_name,email,password_hash,note)
  values(trim(person),k,extensions.crypt(pw,extensions.gen_salt('bf',10)),body) returning * into item;
 elsif not found then return '{"error":"credentials"}';
 elsif op='save' then
  update public.email set note=body,updated_at=now(),revision=revision+1
  where id=item.id and revision=ver returning * into item;
  if not found then return '{"error":"conflict"}'; end if;
 end if;
 return jsonb_build_object('note',item.note,'revision',item.revision,'updated',item.updated_at);
end $$;
create function public.locker_action(op text,addr text,pw text,body text,person text,ver int)
returns jsonb language sql security invoker set search_path='' as $$
 select locker.perform_action(op,addr,pw,body,person,ver)
$$;
revoke all on function locker.perform_action(text,text,text,text,text,int),public.locker_action(text,text,text,text,text,int) from public;
grant execute on function locker.perform_action(text,text,text,text,text,int),public.locker_action(text,text,text,text,text,int) to anon,authenticated;
