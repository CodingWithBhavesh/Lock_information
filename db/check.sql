set local role anon;
do $$
declare a text:=gen_random_uuid()::text||'@example.com'; p text:=gen_random_uuid()::text;
begin
 if has_table_privilege('anon','public.email','select') then raise exception 'direct access'; end if;
 assert public.locker_action('create',upper(a),p,'one','Test',null)->>'note'='one';
 assert public.locker_action('create',a,p,'two','Test',null)->>'error'='exists';
 assert public.locker_action('open',a,'bad',null,null,null)->>'error'='credentials';
 assert public.locker_action('open',a,p,null,null,null)->>'note'='one';
 assert public.locker_action('save',a,p,'two',null,1)->>'revision'='2';
 assert public.locker_action('save',a,p,'three',null,1)->>'error'='conflict';
 assert public.locker_action('open',a,p,null,null,null)->>'note'='two';
 for i in 8..16 loop perform public.locker_action('open',a,'bad',null,null,null); end loop;
 assert public.locker_action('open',a,p,null,null,null)->>'error'='limit';
end $$;
