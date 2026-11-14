-- Migration 008: Allow item deletion by owner when uncommitted and unreserved

-- 1. Grant DELETE policy for items owned by current user
DROP POLICY IF EXISTS items_delete ON public.items;
CREATE POLICY items_delete ON public.items
  FOR DELETE TO troki_app
  USING (troki_system() OR owner_id = troki_uid());

-- 2. Allow item owner to clean up favorites on item deletion
DROP POLICY IF EXISTS user_favorites_item_owner_delete ON public.user_favorites;
CREATE POLICY user_favorites_item_owner_delete ON public.user_favorites
  FOR DELETE TO troki_app
  USING (troki_system() OR EXISTS (
    SELECT 1 FROM public.items WHERE id = item_id AND owner_id = troki_uid()
  ));

-- 3. Ensure fifo_queue cascades on item deletion
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fifo_queue_item_id_fkey'
  ) THEN
    ALTER TABLE public.fifo_queue DROP CONSTRAINT fifo_queue_item_id_fkey;
  END IF;
  ALTER TABLE public.fifo_queue
    ADD CONSTRAINT fifo_queue_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.items(id) ON DELETE CASCADE;
END $$;
