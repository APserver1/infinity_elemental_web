ALTER TABLE public.ie_releases
 ADD COLUMN IF NOT EXISTS download_count bigint NOT NULL DEFAULT 0 CHECK(download_count>=0);
COMMENT ON COLUMN public.ie_releases.download_count IS 'Solicitudes de descarga iniciadas desde la web; no mide transferencias completadas ni usuarios únicos.';

CREATE OR REPLACE FUNCTION public.ie_register_download(asset_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE download_url text;
BEGIN
 UPDATE public.ie_releases r SET download_count=r.download_count+1
 FROM public.ie_release_assets a
 WHERE a.id=asset_id AND a.release_id=r.id AND r.status='published'
 RETURNING a.url INTO download_url;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'Archivo no disponible para descarga' USING ERRCODE='P0002';
 END IF;
 RETURN download_url;
END;
$$;
REVOKE ALL ON FUNCTION public.ie_register_download(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ie_register_download(uuid) TO authenticated,project_admin;
NOTIFY pgrst,'reload schema';
