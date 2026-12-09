-- Aplicar DESPUÉS de desplegar la web que ya no lee ie_release_assets.url.
-- La URL deja de ser legible desde la API pública: la web solo la obtiene con
-- ie_register_download, así cada descarga hecha desde la web queda contada.
-- (Un enlace directo que alguien copie y comparta no pasa por la web ni se cuenta.)
REVOKE SELECT ON public.ie_release_assets FROM anon, authenticated;
GRANT SELECT (id, release_id, name, platform, size, created_at)
  ON public.ie_release_assets TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
