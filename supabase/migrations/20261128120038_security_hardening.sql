-- Security hardening. Safe to run more than once.
BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Profiles: owners only. Everyone else goes through get_safe_profile().
--    Drops every SELECT policy, whatever it is called on the live database.
-- ---------------------------------------------------------------------------
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies
           WHERE schemaname = 'public' AND tablename = 'profiles' AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.profiles', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

-- ---------------------------------------------------------------------------
-- 2. Blocking, enforced by the database.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_blocked(checker_id uuid, target_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blocked_users b
    WHERE auth.uid() IN (checker_id, target_id)
      AND ((b.blocker_id = checker_id AND b.blocked_id = target_id)
        OR (b.blocker_id = target_id AND b.blocked_id = checker_id))
  );
$$;

DROP POLICY IF EXISTS "Blocked users cannot send messages" ON public.messages;
CREATE POLICY "Blocked users cannot send messages" ON public.messages
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (NOT EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id AND public.is_blocked(c.buyer_id, c.seller_id)
  ));

DROP POLICY IF EXISTS "Blocked users cannot send cab messages" ON public.cab_messages;
CREATE POLICY "Blocked users cannot send cab messages" ON public.cab_messages
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (NOT EXISTS (
    SELECT 1 FROM public.cab_conversations c
    WHERE c.id = conversation_id AND public.is_blocked(c.user1_id, c.user2_id)
  ));

-- A buyer may only open a chat with the real seller of the listing.
DROP POLICY IF EXISTS "Buyers must target the listing seller" ON public.conversations;
CREATE POLICY "Buyers must target the listing seller" ON public.conversations
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.listings l
            WHERE l.id = listing_id AND l.seller_id = conversations.seller_id)
    AND NOT public.is_blocked(buyer_id, seller_id)
  );

-- Cab chats are created only through start_cab_conversation().
DROP POLICY IF EXISTS "Users can create cab conversations" ON public.cab_conversations;

CREATE OR REPLACE FUNCTION public.start_cab_conversation(p_cab_ride_id uuid, p_other_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_conv_id uuid;
  v_u1 uuid := LEAST(auth.uid(), p_other_user_id);
  v_u2 uuid := GREATEST(auth.uid(), p_other_user_id);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF v_user_id = p_other_user_id THEN
    RAISE EXCEPTION 'Cannot chat with yourself';
  END IF;
  IF public.is_blocked(v_user_id, p_other_user_id) THEN
    RAISE EXCEPTION 'You cannot message this user';
  END IF;

  SELECT id INTO v_conv_id FROM public.cab_conversations
  WHERE cab_ride_id = p_cab_ride_id AND user1_id = v_u1 AND user2_id = v_u2;
  IF v_conv_id IS NOT NULL THEN
    RETURN v_conv_id;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.cab_rides
                 WHERE id = p_cab_ride_id AND user_id = p_other_user_id AND is_active) THEN
    RAISE EXCEPTION 'Ride not available';
  END IF;

  INSERT INTO public.cab_conversations (cab_ride_id, user1_id, user2_id)
  VALUES (p_cab_ride_id, v_u1, v_u2)
  RETURNING id INTO v_conv_id;
  RETURN v_conv_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Participants may change read receipts and timestamps, nothing else.
-- ---------------------------------------------------------------------------
REVOKE UPDATE ON public.messages, public.cab_messages,
                 public.conversations, public.cab_conversations FROM anon, authenticated;
GRANT UPDATE (read_at)    ON public.messages, public.cab_messages TO authenticated;
GRANT UPDATE (updated_at) ON public.conversations, public.cab_conversations TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. Functions identify the caller with auth.uid(), never with a parameter.
-- ---------------------------------------------------------------------------
-- requesting_user_id is kept so existing callers keep working. It is ignored.
CREATE OR REPLACE FUNCTION public.get_safe_profile(profile_user_id uuid, requesting_user_id uuid)
RETURNS TABLE(id uuid, display_name text, bio text, avatar_url text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
  SELECT p.id, p.display_name, p.bio, p.avatar_url, p.created_at
  FROM public.profiles p
  WHERE p.id = profile_user_id
    AND (
      p.id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.conversations c
                 WHERE (c.buyer_id = auth.uid() AND c.seller_id = p.id)
                    OR (c.seller_id = auth.uid() AND c.buyer_id = p.id))
      OR EXISTS (SELECT 1 FROM public.cab_conversations cc
                 WHERE (cc.user1_id = auth.uid() AND cc.user2_id = p.id)
                    OR (cc.user2_id = auth.uid() AND cc.user1_id = p.id))
    );
$$;

CREATE OR REPLACE FUNCTION public.mark_messages_read(conversation_id uuid, user_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  IF NOT public.is_conversation_participant(mark_messages_read.conversation_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;
  UPDATE public.messages m
  SET read_at = now()
  WHERE m.conversation_id = mark_messages_read.conversation_id
    AND m.sender_id <> auth.uid()
    AND m.read_at IS NULL;
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Cab rides: signed-in users only, no departed or blocked rides.
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_cab_rides();
CREATE FUNCTION public.get_cab_rides()
RETURNS TABLE(
  id uuid, user_id uuid, user_name text, user_avatar text,
  origin text, destination text, ride_date date, ride_time time,
  seats_available integer, contact_number text, note text, created_at timestamptz,
  rating_avg numeric, rating_count bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
  SELECT cr.id, cr.user_id,
         COALESCE(p.display_name, 'Anonymous'), p.avatar_url,
         cr.origin, cr.destination, cr.ride_date, cr.ride_time,
         cr.seats_available, cr.contact_number, cr.note, cr.created_at,
         r.rating_avg, r.rating_count
  FROM public.cab_rides cr
  LEFT JOIN public.profiles p ON p.id = cr.user_id
  LEFT JOIN LATERAL (
    SELECT round(avg(ur.rating), 1) AS rating_avg, count(*) AS rating_count
    FROM public.user_ratings ur
    WHERE ur.rated_user_id = cr.user_id
  ) r ON true
  WHERE auth.uid() IS NOT NULL
    AND cr.is_active
    AND cr.ride_date + cr.ride_time > (now() AT TIME ZONE 'Asia/Kolkata')
    AND NOT public.is_blocked(auth.uid(), cr.user_id)
  ORDER BY cr.ride_date, cr.ride_time;
$$;

-- ---------------------------------------------------------------------------
-- 6. Ratings: only for someone who has actually replied to you.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Ratings require a chat with the rated user" ON public.user_ratings;
CREATE POLICY "Ratings require a chat with the rated user" ON public.user_ratings
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.cab_messages m
    JOIN public.cab_conversations c ON c.id = m.conversation_id
    WHERE m.sender_id = rated_user_id
      AND auth.uid() IN (c.user1_id, c.user2_id)
  ));
REVOKE UPDATE ON public.user_ratings FROM anon, authenticated;
GRANT UPDATE (rating, review) ON public.user_ratings TO authenticated;
ALTER POLICY "Anyone can view ratings" ON public.user_ratings TO authenticated;

-- ---------------------------------------------------------------------------
-- 7. Function permissions. Supabase grants EXECUTE to anon by default.
--    Loops by name so every overload is covered and missing ones are skipped.
-- ---------------------------------------------------------------------------
DO $$
DECLARE f record;
BEGIN
  -- Not called by the app. Triggers still reach them because they run as owner.
  FOR f IN SELECT oid::regprocedure AS sig FROM pg_proc
           WHERE pronamespace = 'public'::regnamespace AND proname IN (
             'delete_product_image_from_storage', 'cleanup_orphaned_product_images',
             'cleanup_orphaned_avatars', 'get_user_conversations',
             'get_conversation_messages', 'get_safe_profiles',
             'get_seller_display_info', 'get_anonymized_seller_info',
             'are_conversation_participants', 'start_conversation')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
  END LOOP;

  -- Signed-in users only.
  FOR f IN SELECT oid::regprocedure AS sig FROM pg_proc
           WHERE pronamespace = 'public'::regnamespace AND proname IN (
             'get_cab_rides', 'get_safe_profile', 'mark_messages_read', 'is_blocked',
             'start_cab_conversation', 'get_listing_with_seller')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 8. Live updates for cab chat.
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                 WHERE pubname = 'supabase_realtime'
                   AND schemaname = 'public' AND tablename = 'cab_messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.cab_messages;
  END IF;
END $$;

COMMIT;
