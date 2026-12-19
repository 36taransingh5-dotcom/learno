-- Asserts that row-level security keeps facilitators' groups apart.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.org'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.org');

-- The signup trigger created both facilitator rows.
do $$ begin
  assert (select count(*) from public.facilitators) = 2, 'signup trigger did not create facilitators';
end $$;

-- Server (service role) sets up data for facilitator A.
insert into public.groups (id, facilitator_id, name) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'A group');
insert into public.pupils (id, group_id, code, display_label) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'ACD347', 'Pupil 1');
insert into public.templates (id, topic_id, difficulty, generator_key) values
  ('30000000-0000-0000-0000-000000000001', 4, 1, 'fractions.check-fixture');
insert into public.mastery (pupil_id, topic_id, score, attempts_count) values
  ('20000000-0000-0000-0000-000000000001', 4, 0.6, 2);
insert into public.attempts (pupil_id, template_id, params, answer_given, correct, context) values
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '{}', '1/2', true, 'diagnostic');
insert into public.sessions (id, pupil_id, type) values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'diagnostic');
insert into public.session_items (session_id, position, template_id, topic_id, difficulty, params) values
  ('40000000-0000-0000-0000-000000000001', 1, '30000000-0000-0000-0000-000000000001', 4, 1, '{}');
insert into public.ai_cache (cache_key, kind, output) values (repeat('a', 64), 'hint', '{"text":"x","steps":[]}');
insert into public.demo_accounts (user_id) values ('00000000-0000-0000-0000-00000000000b');

-- Privacy constraints reject names.
do $$ begin
  begin
    insert into public.pupils (group_id, code, display_label)
      values ('10000000-0000-0000-0000-000000000001', 'ACD349', 'Jamie Smith');
    raise exception 'display_label accepted a name';
  exception when check_violation then null;
  end;
  begin
    insert into public.pupils (group_id, code, display_label)
      values ('10000000-0000-0000-0000-000000000001', 'ABC0O1', 'Pupil 2');
    raise exception 'code accepted lookalike characters';
  exception when check_violation then null;
  end;
end $$;

-- Facilitator A sees their data.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  assert (select count(*) from public.groups) = 1, 'A cannot see own group';
  assert (select count(*) from public.pupils) = 1, 'A cannot see own pupil';
  assert (select count(*) from public.mastery) = 1, 'A cannot see own mastery';
  assert (select count(*) from public.attempts) = 1, 'A cannot see own attempts';
  assert (select count(*) from public.topics) = 12, 'topics not readable';
  assert (select count(*) from public.facilitators) = 1, 'A sees other facilitators';
  assert (select count(*) from public.ai_logs) = 0, 'ai_logs visible';
  assert (select count(*) from public.ai_cache) = 0, 'ai_cache visible';
  assert (select count(*) from public.demo_accounts) = 0, 'demo_accounts visible';
  assert (select count(*) from public.session_items) = 1, 'A cannot see own session items';
end $$;

-- A cannot mark or unmark demo accounts (server only).
do $$ begin
  begin
    insert into public.demo_accounts (user_id) values ('00000000-0000-0000-0000-00000000000a');
    raise exception 'A could insert into demo_accounts';
  exception when insufficient_privilege then null;
  end;
end $$;

-- A can open the post-test and assign a topic for their own group.
update public.groups set post_test_open = true, assigned_topic_id = 4
  where id = '10000000-0000-0000-0000-000000000001';
do $$ begin
  assert (select post_test_open from public.groups where id = '10000000-0000-0000-0000-000000000001'), 'A cannot open post-test';
end $$;

-- A cannot write results directly (only the server can).
do $$ begin
  begin
    insert into public.mastery (pupil_id, topic_id) values ('20000000-0000-0000-0000-000000000001', 5);
    raise exception 'facilitator could write mastery';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.session_items (session_id, position, template_id, topic_id, difficulty, params)
      values ('40000000-0000-0000-0000-000000000001', 2, '30000000-0000-0000-0000-000000000001', 4, 1, '{}');
    raise exception 'facilitator could write session items';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Facilitator B sees nothing of A's.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  assert (select count(*) from public.groups) = 0, 'B sees A''s group';
  assert (select count(*) from public.pupils) = 0, 'B sees A''s pupil';
  assert (select count(*) from public.mastery) = 0, 'B sees A''s mastery';
  assert (select count(*) from public.attempts) = 0, 'B sees A''s attempts';
  assert (select count(*) from public.session_items) = 0, 'B sees A''s session items';
end $$;
-- B cannot change A's group settings (the update matches no rows).
update public.groups set post_test_open = false where id = '10000000-0000-0000-0000-000000000001';

-- B cannot add a pupil to A's group or create a group for A.
do $$ begin
  begin
    insert into public.pupils (group_id, code, display_label)
      values ('10000000-0000-0000-0000-000000000001', 'ACD777', 'Pupil 9');
    raise exception 'B added a pupil to A''s group';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.groups (facilitator_id, name) values ('00000000-0000-0000-0000-00000000000a', 'sneaky');
    raise exception 'B created a group for A';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Anonymous visitors see nothing.
reset role;
set role anon;
do $$ begin
  assert (select count(*) from public.pupils) = 0, 'anon sees pupils';
  assert (select count(*) from public.topics) = 0, 'anon sees topics';
end $$;
reset role;
do $$ begin
  assert (select post_test_open from public.groups where id = '10000000-0000-0000-0000-000000000001'), 'B changed A''s group';
end $$;

-- Deleting the group removes all its pupils' data (end-of-pilot deletion).
delete from public.groups where id = '10000000-0000-0000-0000-000000000001';
do $$ begin
  assert (select count(*) from public.pupils) = 0, 'pupils not deleted with group';
  assert (select count(*) from public.attempts) = 0, 'attempts not deleted with group';
  assert (select count(*) from public.mastery) = 0, 'mastery not deleted with group';
  assert (select count(*) from public.session_items) = 0, 'session items not deleted with group';
end $$;

select 'RLS checks passed' as result;
