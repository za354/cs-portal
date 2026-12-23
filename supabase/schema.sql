-- CS Portal schema. Run once in Supabase: SQL Editor -> New query.
create table public.stages (id int primary key check (id between 1 and 4), name_en text not null, name_ar text not null);
insert into public.stages values (1,'First Stage','المرحلة الأولى'),(2,'Second Stage','المرحلة الثانية'),(3,'Third Stage','المرحلة الثالثة'),(4,'Fourth Stage','المرحلة الرابعة');

-- "Users": private profile for each Supabase Auth account
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '' check (length(full_name) <= 100),
  email text,
  role text not null default 'student' check (role in ('admin','editor','student')),
  stage_id int references public.stages,
  created_at timestamptz not null default now()
);

create function public.my_role() returns text language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;
create function public.is_admin() returns boolean language sql stable as $$ select coalesce(public.my_role() = 'admin', false) $$;
create function public.is_staff() returns boolean language sql stable as $$ select coalesce(public.my_role() in ('admin','editor'), false) $$;

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  stage_id int not null references public.stages,
  name text not null check (length(name) between 2 and 120),
  name_ar text,
  description text not null default '',
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects on delete cascade,
  stage_id int references public.stages,
  title text not null check (length(title) between 2 and 160),
  description text not null default '',
  type text not null check (type in ('lecture','notes','video','channel','link','practice','download','book','summary','research','seminar','project_ref')),
  url text check (url ~ '^(https?://|samples/)'),
  file_path text,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create function public.sync_stage() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.subject_id is not null then select stage_id into new.stage_id from subjects where id = new.subject_id; end if;
  return new;
end $$;
create trigger sync_stage before insert or update on public.resources for each row execute function public.sync_stage();
-- "Lectures" are resources of type lecture; this view respects the caller's RLS
create view public.lectures with (security_invoker = true) as select * from public.resources where type = 'lecture';

create table public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 80),
  description text not null default '',
  sort_order int not null default 0
);
create table public.path_items (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.learning_paths on delete cascade,
  level text not null check (level in ('beginner','intermediate','advanced')),
  kind text not null check (kind in ('video','resource','exercise','project')),
  title text not null check (length(title) between 2 and 160),
  description text not null default '',
  url text check (url ~ '^https?://'),
  sort_order int not null default 0
);
create table public.path_progress (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  item_id uuid not null references public.path_items on delete cascade,
  primary key (user_id, item_id)
);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects on delete cascade,
  title text not null check (length(title) between 2 and 120),
  duration_minutes int not null default 5 check (duration_minutes between 1 and 180),
  question_count int not null default 5 check (question_count between 1 and 100),
  published boolean not null default true
);
-- Only admins can read questions, so students cannot look up answers
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes on delete cascade,
  prompt text not null check (length(prompt) >= 3),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  correct_index int not null,
  explanation text not null default '',
  check (correct_index >= 0 and correct_index < jsonb_array_length(options))
);
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  quiz_id uuid not null references public.quizzes on delete cascade,
  question_ids uuid[] not null,
  expires_at timestamptz not null,
  submitted boolean not null default false
);
create table public.quiz_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  quiz_id uuid not null references public.quizzes on delete cascade,
  quiz_title text not null,
  score int not null,
  total int not null,
  review jsonb not null,
  created_at timestamptz not null default now()
);

create function public.start_quiz(p_quiz uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare q quizzes; ids uuid[]; att uuid; secs int;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  select * into q from quizzes where id = p_quiz and published;
  if not found then raise exception 'Quiz not available'; end if;
  select array_agg(id) into ids from (select id from questions where quiz_id = q.id order by random() limit q.question_count) s;
  if ids is null then raise exception 'This quiz has no questions yet'; end if;
  secs := q.duration_minutes * 60;
  insert into quiz_attempts(user_id, quiz_id, question_ids, expires_at)
    values (auth.uid(), q.id, ids, now() + make_interval(secs => secs)) returning id into att;
  return jsonb_build_object('attempt_id', att, 'title', q.title, 'seconds', secs, 'questions',
    (select jsonb_agg(jsonb_build_object('id', x.id, 'prompt', x.prompt, 'options', x.options) order by array_position(ids, x.id))
     from questions x where x.id = any(ids)));
end $$;

create function public.submit_quiz(p_attempt uuid, p_answers jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare a quiz_attempts; rev jsonb; sc int; tot int; t text; late boolean;
begin
  select * into a from quiz_attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found then raise exception 'Attempt not found'; end if;
  if a.submitted then raise exception 'This attempt was already submitted'; end if;
  late := now() > a.expires_at + interval '30 seconds';
  if late then p_answers := '{}'::jsonb; end if;
  select jsonb_agg(jsonb_build_object('prompt', x.prompt, 'options', x.options, 'correct', x.correct_index,
           'chosen', (p_answers ->> x.id::text)::int, 'explanation', x.explanation) order by array_position(a.question_ids, x.id)),
         count(*) filter (where (p_answers ->> x.id::text)::int = x.correct_index), count(*)
    into rev, sc, tot from questions x where x.id = any(a.question_ids);
  select title into t from quizzes where id = a.quiz_id;
  update quiz_attempts set submitted = true where id = a.id;
  insert into quiz_results(user_id, quiz_id, quiz_title, score, total, review) values (a.user_id, a.quiz_id, t, sc, tot, coalesce(rev,'[]'));
  return jsonb_build_object('score', sc, 'total', tot, 'late', late, 'review', coalesce(rev,'[]'));
end $$;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  author_name text not null default '',
  title text not null check (length(title) between 3 and 120),
  description text not null check (length(description) between 20 and 3000),
  category text not null check (category in ('Web','Mobile','AI','Data','Security','Networking','Desktop','Other')),
  github_url text check (github_url ~ '^https://github\.com/[^ ]+$'),
  screenshot_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 160),
  body text not null default '',
  category text not null default 'news' check (category in ('news','academic','workshop','activity','conference','event')),
  important boolean not null default false,
  event_date date,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete cascade, -- null = everyone
  title text not null,
  important boolean not null default false,
  link text not null default '/news',
  announcement_id uuid references public.announcements on delete cascade,
  created_at timestamptz not null default now()
);
create table public.notification_reads (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  notification_id uuid not null references public.notifications on delete cascade,
  primary key (user_id, notification_id)
);

create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  resource_id uuid not null references public.resources on delete cascade,
  primary key (user_id, resource_id)
);

create table public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null check (kind in ('task','assignment','exam','study','note')),
  title text not null check (length(title) between 1 and 160),
  details text not null default '',
  due_at timestamptz,
  weekday int check (weekday between 0 and 6),
  start_time time,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.profiles on delete set null,
  name text not null check (length(name) between 2 and 100),
  email text not null check (email ~ '^[^@ ]+@[^@ ]+\.[^@ ]+$' and length(email) <= 200),
  kind text not null check (kind in ('contact','suggestion','broken_link','resource_request')),
  message text not null check (length(message) between 10 and 3000),
  status text not null default 'new' check (status in ('new','resolved')),
  created_at timestamptz not null default now()
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  action text not null, entity text not null, title text not null default '',
  created_at timestamptz not null default now()
);

-- ---------- triggers ----------
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare s text := new.raw_user_meta_data ->> 'stage_id';
begin
  -- role is never taken from sign-up data
  insert into profiles(id, email, full_name, stage_id) values (new.id, new.email,
    left(coalesce(new.raw_user_meta_data ->> 'full_name',''),100), case when s in ('1','2','3','4') then s::int end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.guard_profile() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.role <> old.role or new.id <> old.id or new.email is distinct from old.email) then
    raise exception 'Not allowed to change this field';
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

create function public.set_author() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name into new.author_name from profiles where id = new.user_id;
  new.author_name := coalesce(nullif(new.author_name,''), 'Student');
  return new;
end $$;
create trigger set_author before insert on public.projects for each row execute function public.set_author();

create function public.notify_announcement() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.published and (tg_op = 'INSERT' or not old.published) then
    insert into notifications(title, important, announcement_id) values (new.title, new.important, new.id);
  elsif not new.published then
    delete from notifications where announcement_id = new.id;
  else
    update notifications set title = new.title, important = new.important where announcement_id = new.id;
  end if;
  return new;
end $$;
create trigger notify_announcement after insert or update on public.announcements for each row execute function public.notify_announcement();

create function public.notify_project() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> old.status and new.status <> 'pending' then
    insert into notifications(user_id, title, link) values (new.user_id, 'Your project "' || new.title || '" was ' || new.status, '/projects');
  end if;
  return new;
end $$;
create trigger notify_project after update on public.projects for each row execute function public.notify_project();

create function public.log_activity() returns trigger language plpgsql security definer set search_path = public as $$
declare r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin
  insert into activity_log(action, entity, title) values (lower(tg_op), tg_table_name, coalesce(r->>'title', r->>'name', r->>'full_name', r->>'kind', ''));
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','subjects','resources','quizzes','projects','announcements','feedback'] loop
    execute format('create trigger log_activity after insert or update or delete on public.%I for each row execute function public.log_activity()', t);
  end loop;
end $$;

create function public.admin_stats() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Administrators only'; end if;
  return jsonb_build_object(
    'students', (select count(*) from profiles where role = 'student'),
    'resources', (select count(*) from resources),
    'subjects', (select count(*) from subjects),
    'announcements', (select count(*) from announcements where published),
    'pending_projects', (select count(*) from projects where status = 'pending'),
    'new_feedback', (select count(*) from feedback where status = 'new'));
end $$;

-- ---------- Row Level Security ----------
do $$ declare t text; begin
  foreach t in array array['stages','profiles','subjects','resources','learning_paths','path_items','path_progress','quizzes','questions','quiz_attempts','quiz_results','projects','announcements','notifications','notification_reads','favorites','study_tasks','feedback','activity_log'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy read on public.stages for select using (true);
create policy read on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy edit on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy read on public.subjects for select using (published or public.is_staff());
create policy staff on public.subjects for all using (public.is_staff()) with check (public.is_staff());
create policy read on public.resources for select using (public.is_staff() or (published and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.published))));
create policy staff on public.resources for all using (public.is_staff()) with check (public.is_staff());
create policy read on public.learning_paths for select using (true);
create policy staff on public.learning_paths for all using (public.is_staff()) with check (public.is_staff());
create policy read on public.path_items for select using (true);
create policy staff on public.path_items for all using (public.is_staff()) with check (public.is_staff());

create policy own on public.path_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.study_tasks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.notification_reads for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy read on public.quizzes for select using (published or public.is_admin());
create policy admin on public.quizzes for all using (public.is_admin()) with check (public.is_admin());
create policy admin on public.questions for all using (public.is_admin()) with check (public.is_admin());
create policy read on public.quiz_results for select using (user_id = auth.uid());
-- quiz_attempts: no policies, only the quiz functions touch it

create policy read on public.projects for select using (status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy submit on public.projects for insert with check (user_id = auth.uid() and status = 'pending');
create policy review on public.projects for update using (public.is_admin()) with check (public.is_admin());
create policy remove on public.projects for delete using (public.is_admin() or (user_id = auth.uid() and status <> 'approved'));

create policy read on public.announcements for select using (published or public.is_admin());
create policy admin on public.announcements for all using (public.is_admin()) with check (public.is_admin());
create policy read on public.notifications for select using (user_id is null or user_id = auth.uid());

create policy send on public.feedback for insert with check (status = 'new' and (user_id is null or user_id = auth.uid()));
create policy admin_read on public.feedback for select using (public.is_admin());
create policy admin_edit on public.feedback for update using (public.is_admin()) with check (public.is_admin());
create policy admin_del on public.feedback for delete using (public.is_admin());
create policy admin on public.activity_log for select using (public.is_admin());

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('materials','materials', true, 26214400, array['application/pdf','application/zip','image/png','image/jpeg','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation']),
 ('screenshots','screenshots', true, 3145728, array['image/png','image/jpeg','image/webp']);
create policy "staff manage materials" on storage.objects for all to authenticated
  using (bucket_id = 'materials' and public.is_staff()) with check (bucket_id = 'materials' and public.is_staff());
create policy "upload own screenshot" on storage.objects for insert to authenticated
  with check (bucket_id = 'screenshots' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read own screenshot" on storage.objects for select to authenticated
  using (bucket_id = 'screenshots' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "delete own screenshot" on storage.objects for delete to authenticated
  using (bucket_id = 'screenshots' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
