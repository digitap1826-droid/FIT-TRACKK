begin;
create role forge_app nologin nobypassrls;
grant forge_app to current_user;
grant usage on schema public to forge_app;
create table public.journals(
 owner text primary key,
 revision bigint not null check(revision>0),
 payload jsonb not null check(jsonb_typeof(payload)='object' and payload ?& array['moves','logs','plans','lb','name']));
create table public.profiles(owner text primary key references public.journals on delete cascade, display_name text not null);
create table public.preferences(owner text primary key references public.journals on delete cascade, pounds boolean not null);
create table public.exercises(owner text references public.journals on delete cascade,id text,details jsonb not null,primary key(owner,id));
create table public.workout_sessions(owner text references public.journals on delete cascade,id uuid,session_date date not null,details jsonb not null,primary key(owner,id));
create index session_dates on public.workout_sessions(owner,session_date);
create table public.workout_exercises(owner text,session_id uuid,exercise text,position int not null,
 primary key(owner,session_id,exercise),foreign key(owner,session_id) references public.workout_sessions on delete cascade,
 foreign key(owner,exercise) references public.exercises on delete cascade);
create index exercise_history on public.workout_exercises(owner,exercise);
create table public.workout_sets(owner text,session_id uuid,exercise text,position int,kg numeric not null check(kg>=0),reps int not null check(reps>=0),completed boolean not null,warmup boolean not null,
 primary key(owner,session_id,exercise,position),foreign key(owner,session_id,exercise) references public.workout_exercises on delete cascade);
create table public.workout_templates(owner text references public.journals on delete cascade,id uuid,details jsonb not null,primary key(owner,id));
create table public.template_exercises(owner text,template_id uuid,exercise text,position int,sets jsonb not null,
 primary key(owner,template_id,exercise),foreign key(owner,template_id) references public.workout_templates on delete cascade,
 foreign key(owner,exercise) references public.exercises on delete cascade);
do $$
declare t text;
begin
foreach t in array array['journals','profiles','preferences','exercises','workout_sessions','workout_exercises','workout_sets','workout_templates','template_exercises'] loop
 execute format('alter table public.%I add created_at timestamptz default now(), add updated_at timestamptz default now(), enable row level security',t);
 execute format('revoke all on public.%I from public,forge_app',t);
 execute format('grant select on public.%I to forge_app',t);
 execute format('create policy own_rows on public.%I for all to forge_app using(owner=(select current_setting(''app.uid'',true))) with check(owner=(select current_setting(''app.uid'',true)))',t);
end loop;
end $$;
grant delete,insert(owner,payload,revision),update(payload,revision) on public.journals to forge_app;
-- Materialize private reporting tables in the same transaction as the journal.
create function public.project_journal() returns trigger language plpgsql security definer set search_path='' as $$
declare u text:=new.owner; j jsonb:=new.payload; s jsonb; b jsonb; i int;
begin
 if tg_op='UPDATE' and new.revision<>old.revision+1 then raise exception 'stale revision'; end if;
 new.updated_at:=now();
 insert into public.profiles(owner,display_name) values(u,j->>'name') on conflict(owner) do update set display_name=excluded.display_name,updated_at=now();
 insert into public.preferences(owner,pounds) values(u,(j->>'lb')::boolean) on conflict(owner) do update set pounds=excluded.pounds,updated_at=now();
 delete from public.workout_sessions where owner=u;
 delete from public.workout_templates where owner=u;
 delete from public.exercises where owner=u;
 insert into public.exercises(owner,id,details) select u,value->>'id',value from jsonb_array_elements(j->'moves');
 for s in select value from jsonb_array_elements(j->'logs') loop
 insert into public.workout_sessions(owner,id,session_date,details) values(u,(s->>'id')::uuid,(s->>'date')::date,s-'blocks');
 for b,i in select value,ordinality from jsonb_array_elements(s->'blocks') with ordinality loop
 insert into public.workout_exercises(owner,session_id,exercise,position) values(u,(s->>'id')::uuid,b->>'id',i);
 insert into public.workout_sets(owner,session_id,exercise,position,kg,reps,completed,warmup)
 select u,(s->>'id')::uuid,b->>'id',ordinality,(value->>'kg')::numeric,(value->>'reps')::int,(value->>'done')::boolean,(value->>'warm')::boolean from jsonb_array_elements(b->'sets') with ordinality;
 end loop;
 end loop;
 for s in select value from jsonb_array_elements(j->'plans') loop
 insert into public.workout_templates(owner,id,details) values(u,(s->>'id')::uuid,s-'blocks');
 insert into public.template_exercises(owner,template_id,exercise,position,sets)
 select u,(s->>'id')::uuid,value->>'id',ordinality,value->'sets' from jsonb_array_elements(s->'blocks') with ordinality;
 end loop;
 return new;
end $$;
revoke all on function public.project_journal() from public,forge_app;
create trigger journal_projection after insert or update on public.journals for each row execute function public.project_journal();
create function public.touch_journal() returns trigger language plpgsql set search_path='' as $$begin new.updated_at=now();return new;end$$;
create trigger journal_time before update on public.journals for each row execute function public.touch_journal();
commit;
