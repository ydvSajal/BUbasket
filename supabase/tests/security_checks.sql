\set ON_ERROR_STOP on
-- A = ride owner, B = rider, C = stranger
INSERT INTO auth.users SELECT ('00000000-0000-0000-0000-00000000000' || n)::uuid FROM generate_series(1,3) n;
INSERT INTO public.profiles (id, display_name, mobile_number)
  SELECT id, 'user' || right(id::text, 1), '999' FROM auth.users;
INSERT INTO public.cab_rides (id, user_id, origin, destination, ride_date, ride_time, contact_number) VALUES
 ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'x', 'y', current_date + 2, '10:00', '999'),
 ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'x', 'y', current_date - 1, '10:00', '999');

-- Runs a statement and fails the test unless it is rejected.
CREATE FUNCTION pg_temp.must_fail(sql text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE sql; EXCEPTION WHEN OTHERS THEN RETURN; END;
  RAISE EXCEPTION 'SHOULD HAVE FAILED: %', sql;
END $$;
CREATE FUNCTION pg_temp.expect(ok boolean, label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FAILED: %', label; END IF;
  RAISE NOTICE 'ok: %', label;
END $$;

-- anon
SET ROLE anon;
SELECT pg_temp.must_fail('SELECT * FROM public.get_cab_rides()');
SELECT pg_temp.must_fail($q$SELECT public.delete_product_image_from_storage('x')$q$);
SELECT pg_temp.must_fail($q$SELECT public.get_user_conversations('00000000-0000-0000-0000-000000000001')$q$);
SELECT pg_temp.expect((SELECT count(*) FROM public.profiles) = 0, 'anon reads no profiles');
RESET ROLE;

-- B
SET test.uid = '00000000-0000-0000-0000-000000000002';
SET ROLE authenticated;
SELECT pg_temp.expect((SELECT count(*) FROM public.profiles) = 1, 'user reads only own profile');
SELECT pg_temp.expect((SELECT count(*) FROM public.get_cab_rides()) = 1, 'departed ride hidden');
SELECT pg_temp.expect((SELECT count(*) FROM public.get_safe_profile('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001')) = 0, 'spoofed requester ignored');
SELECT pg_temp.must_fail($q$INSERT INTO public.cab_conversations (user1_id, user2_id) VALUES ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003')$q$);
SELECT pg_temp.must_fail($q$SELECT public.start_cab_conversation('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')$q$);
SELECT public.start_cab_conversation('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001') AS conv \gset
SELECT pg_temp.expect((SELECT count(*) FROM public.get_safe_profile('00000000-0000-0000-0000-000000000001', NULL)) = 1, 'cab peer name visible');
INSERT INTO public.cab_messages (conversation_id, sender_id, content) VALUES (:'conv', auth.uid(), 'hi');
SELECT pg_temp.must_fail($q$INSERT INTO public.user_ratings (rater_id, rated_user_id, rating) VALUES (auth.uid(), '00000000-0000-0000-0000-000000000001', 5)$q$);
RESET ROLE;

-- A replies, cannot edit B's text, can mark it read
SET test.uid = '00000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
SELECT pg_temp.must_fail($q$UPDATE public.cab_messages SET content = 'forged'$q$);
SELECT pg_temp.must_fail($q$UPDATE public.cab_conversations SET user2_id = '00000000-0000-0000-0000-000000000003'$q$);
UPDATE public.cab_messages SET read_at = now() WHERE conversation_id = :'conv' AND sender_id <> auth.uid();
INSERT INTO public.cab_messages (conversation_id, sender_id, content) VALUES (:'conv', auth.uid(), 'yo');
SELECT pg_temp.expect((SELECT count(*) FROM public.cab_messages WHERE read_at IS NOT NULL) = 1, 'read receipt works');
SELECT pg_temp.expect((SELECT updated_at = max(m.created_at) FROM public.cab_conversations c JOIN public.cab_messages m ON m.conversation_id = c.id GROUP BY updated_at), 'timestamp trigger works');
RESET ROLE;

-- B can now rate A, then blocks A
SET test.uid = '00000000-0000-0000-0000-000000000002';
SET ROLE authenticated;
INSERT INTO public.user_ratings (rater_id, rated_user_id, rating) VALUES (auth.uid(), '00000000-0000-0000-0000-000000000001', 4);
SELECT pg_temp.expect((SELECT rating_avg = 4 AND rating_count = 1 FROM public.get_cab_rides()), 'rating shown on ride');
INSERT INTO public.blocked_users (blocker_id, blocked_id) VALUES (auth.uid(), '00000000-0000-0000-0000-000000000001');
SELECT pg_temp.expect((SELECT count(*) FROM public.get_cab_rides()) = 0, 'blocked ride hidden');
RESET ROLE;

SET test.uid = '00000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
SELECT pg_temp.must_fail(format($q$INSERT INTO public.cab_messages (conversation_id, sender_id, content) VALUES (%L, auth.uid(), 'again')$q$, :'conv'));
RESET ROLE;

-- C cannot probe blocks or read the chat
SET test.uid = '00000000-0000-0000-0000-000000000003';
SET ROLE authenticated;
SELECT pg_temp.expect(NOT public.is_blocked('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002'), 'third party cannot probe blocks');
SELECT pg_temp.expect((SELECT count(*) FROM public.cab_messages) = 0, 'stranger sees no messages');
RESET ROLE;

-- Marketplace chat
INSERT INTO public.listings (id, seller_id, title) VALUES ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'book');
SET test.uid = '00000000-0000-0000-0000-000000000002';
SET ROLE authenticated;
SELECT pg_temp.must_fail($q$INSERT INTO public.conversations (listing_id, buyer_id, seller_id) VALUES ('20000000-0000-0000-0000-000000000001', auth.uid(), '00000000-0000-0000-0000-000000000001')$q$);
INSERT INTO public.conversations (listing_id, buyer_id, seller_id) VALUES ('20000000-0000-0000-0000-000000000001', auth.uid(), '00000000-0000-0000-0000-000000000003');
INSERT INTO public.messages (conversation_id, sender_id, content) SELECT id, auth.uid(), 'still for sale?' FROM public.conversations;
UPDATE public.conversations SET updated_at = now();
SELECT pg_temp.must_fail($q$UPDATE public.messages SET content = 'x'$q$);
RESET ROLE;
SET test.uid = '00000000-0000-0000-0000-000000000003';
SET ROLE authenticated;
SELECT public.mark_messages_read(id, auth.uid()) FROM public.conversations;
SELECT pg_temp.expect((SELECT bool_and(read_at IS NOT NULL) FROM public.messages), 'marketplace read receipt works');
RESET ROLE;
\echo ALL CHECKS PASSED
