-- Minimal stand-in for Supabase plus the pre-cab schema from the repo migrations.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('test.uid', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth, public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated;
CREATE PUBLICATION supabase_realtime;

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger LANGUAGE plpgsql
  AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY, display_name text, avatar_url text, bio text, mobile_number text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);

CREATE TABLE public.listings (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), seller_id uuid NOT NULL, title text);
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Listings are viewable by everyone" ON public.listings FOR SELECT USING (true);

CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL, seller_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can select conversations" ON public.conversations FOR SELECT USING (buyer_id = auth.uid() OR seller_id = auth.uid());
CREATE POLICY "Members can update conversations" ON public.conversations FOR UPDATE USING (buyer_id = auth.uid() OR seller_id = auth.uid());
CREATE POLICY "Users can create conversations" ON public.conversations FOR INSERT WITH CHECK (buyer_id = auth.uid());

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL, content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.is_conversation_participant(conv_id uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$ SELECT EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conv_id AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())) $$;
CREATE POLICY "Participants can view messages" ON public.messages FOR SELECT USING (public.is_conversation_participant(conversation_id));
CREATE POLICY "Participants can send messages" ON public.messages FOR INSERT WITH CHECK (public.is_conversation_participant(conversation_id) AND sender_id = auth.uid());

CREATE FUNCTION public.get_safe_profile(profile_user_id uuid, requesting_user_id uuid)
  RETURNS TABLE(id uuid, display_name text, bio text, avatar_url text, created_at timestamptz)
  LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN RETURN; END $$;
CREATE FUNCTION public.mark_messages_read(conversation_id uuid, user_id uuid) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN END $$;
CREATE FUNCTION public.delete_product_image_from_storage(image_url text) RETURNS void
  LANGUAGE sql SECURITY DEFINER AS $$ SELECT $$;
CREATE FUNCTION public.get_user_conversations(user_id uuid) RETURNS void LANGUAGE sql SECURITY DEFINER AS $$ SELECT $$;
