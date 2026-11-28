CREATE TRIGGER on_listing_delete
  BEFORE DELETE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_listing_deletion();