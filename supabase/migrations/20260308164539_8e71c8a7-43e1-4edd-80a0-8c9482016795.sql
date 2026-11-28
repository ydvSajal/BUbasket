
-- Cab rides table for cab sharing feature
CREATE TABLE public.cab_rides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  ride_date DATE NOT NULL,
  ride_time TIME NOT NULL,
  seats_available INTEGER NOT NULL DEFAULT 1 CHECK (seats_available >= 1 AND seats_available <= 6),
  contact_number TEXT,
  note TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cab_rides ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can view active rides
CREATE POLICY "Anyone can view active cab rides"
ON public.cab_rides
FOR SELECT
TO authenticated
USING (is_active = true);

-- Users can view their own rides (active or not)
CREATE POLICY "Users can view own cab rides"
ON public.cab_rides
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Users can insert their own rides
CREATE POLICY "Users can create cab rides"
ON public.cab_rides
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Users can update their own rides
CREATE POLICY "Users can update own cab rides"
ON public.cab_rides
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Users can delete their own rides
CREATE POLICY "Users can delete own cab rides"
ON public.cab_rides
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Updated_at trigger
CREATE TRIGGER update_cab_rides_updated_at
  BEFORE UPDATE ON public.cab_rides
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to get cab rides with display names
CREATE OR REPLACE FUNCTION public.get_cab_rides()
RETURNS TABLE(
  id UUID,
  user_id UUID,
  user_name TEXT,
  user_avatar TEXT,
  origin TEXT,
  destination TEXT,
  ride_date DATE,
  ride_time TIME,
  seats_available INTEGER,
  contact_number TEXT,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cr.id,
    cr.user_id,
    COALESCE(p.display_name, 'Anonymous') as user_name,
    p.avatar_url as user_avatar,
    cr.origin,
    cr.destination,
    cr.ride_date,
    cr.ride_time,
    cr.seats_available,
    cr.contact_number,
    cr.note,
    cr.created_at
  FROM public.cab_rides cr
  LEFT JOIN public.profiles p ON cr.user_id = p.id
  WHERE cr.is_active = true
    AND cr.ride_date >= CURRENT_DATE
  ORDER BY cr.ride_date ASC, cr.ride_time ASC;
END;
$$;
