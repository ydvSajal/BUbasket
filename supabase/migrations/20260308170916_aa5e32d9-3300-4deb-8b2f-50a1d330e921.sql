
-- Cab conversations table
CREATE TABLE public.cab_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cab_ride_id uuid REFERENCES public.cab_rides(id) ON DELETE SET NULL,
  user1_id uuid NOT NULL,
  user2_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(cab_ride_id, user1_id, user2_id)
);

ALTER TABLE public.cab_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view cab conversations" ON public.cab_conversations
  FOR SELECT USING (user1_id = auth.uid() OR user2_id = auth.uid());

CREATE POLICY "Users can create cab conversations" ON public.cab_conversations
  FOR INSERT WITH CHECK (user1_id = auth.uid() OR user2_id = auth.uid());

CREATE POLICY "Members can update cab conversations" ON public.cab_conversations
  FOR UPDATE USING (user1_id = auth.uid() OR user2_id = auth.uid());

CREATE POLICY "Members can delete cab conversations" ON public.cab_conversations
  FOR DELETE USING (user1_id = auth.uid() OR user2_id = auth.uid());

-- Cab messages table
CREATE TABLE public.cab_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.cab_conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);

ALTER TABLE public.cab_messages ENABLE ROW LEVEL SECURITY;

-- Helper function to check cab conversation participation
CREATE OR REPLACE FUNCTION public.is_cab_conversation_participant(conv_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cab_conversations c
    WHERE c.id = conv_id
      AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
  );
$$;

CREATE POLICY "Participants can view cab messages" ON public.cab_messages
  FOR SELECT USING (is_cab_conversation_participant(conversation_id));

CREATE POLICY "Participants can send cab messages" ON public.cab_messages
  FOR INSERT WITH CHECK (is_cab_conversation_participant(conversation_id) AND sender_id = auth.uid());

CREATE POLICY "Participants can update cab messages" ON public.cab_messages
  FOR UPDATE USING (is_cab_conversation_participant(conversation_id));

CREATE POLICY "Senders can delete own cab messages" ON public.cab_messages
  FOR DELETE USING (sender_id = auth.uid());

-- Update cab_conversations timestamp on new message
CREATE OR REPLACE FUNCTION public.update_cab_conversation_timestamp()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $$
BEGIN
  UPDATE public.cab_conversations
  SET updated_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_cab_message_created
  AFTER INSERT ON public.cab_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_cab_conversation_timestamp();

-- Function to start or get a cab conversation
CREATE OR REPLACE FUNCTION public.start_cab_conversation(p_cab_ride_id uuid, p_other_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_conv_id uuid;
  v_u1 uuid;
  v_u2 uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF v_user_id = p_other_user_id THEN
    RAISE EXCEPTION 'Cannot chat with yourself';
  END IF;

  -- Normalize ordering so uniqueness works regardless of who initiates
  IF v_user_id < p_other_user_id THEN
    v_u1 := v_user_id; v_u2 := p_other_user_id;
  ELSE
    v_u1 := p_other_user_id; v_u2 := v_user_id;
  END IF;

  -- Check existing
  SELECT id INTO v_conv_id FROM public.cab_conversations
  WHERE cab_ride_id = p_cab_ride_id AND user1_id = v_u1 AND user2_id = v_u2;

  IF v_conv_id IS NOT NULL THEN
    RETURN v_conv_id;
  END IF;

  INSERT INTO public.cab_conversations (cab_ride_id, user1_id, user2_id)
  VALUES (p_cab_ride_id, v_u1, v_u2)
  RETURNING id INTO v_conv_id;

  RETURN v_conv_id;
END;
$$;
