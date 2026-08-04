DROP POLICY IF EXISTS "recipient marks read" ON public.messages;
CREATE POLICY "recipient marks read" ON public.messages
  FOR UPDATE TO authenticated USING (
    sender_id <> auth.uid()
    AND EXISTS (SELECT 1 FROM public.conversations c
                 WHERE c.id = conversation_id AND auth.uid() IN (c.user_a, c.user_b))
  ) WITH CHECK (
    sender_id <> auth.uid()
    AND EXISTS (SELECT 1 FROM public.conversations c
                 WHERE c.id = conversation_id AND auth.uid() IN (c.user_a, c.user_b))
  );

DROP POLICY IF EXISTS "organizer validates tickets" ON public.tickets;
CREATE POLICY "organizer validates tickets" ON public.tickets
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin')
  );