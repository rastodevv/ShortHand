-- -------- Storage: delivered .md and .zip files (PLAN.md Phase 4) --------
-- Private bucket. Files live at <user id>/<generation id>/<file>. The server uploads them;
-- users can only download files in their own folder; admins can download any.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('generations', 'generations', false, 5242880, array['text/markdown', 'application/zip'])
on conflict (id) do nothing;

create policy "download own generations, or admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'generations'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );
