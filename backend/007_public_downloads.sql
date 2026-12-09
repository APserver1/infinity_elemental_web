-- Descargas públicas: cualquiera puede descargar desde la web sin iniciar sesión,
-- y cada descarga iniciada desde la web suma al contador.
GRANT EXECUTE ON FUNCTION public.ie_register_download(uuid) TO anon, authenticated, project_admin;
NOTIFY pgrst, 'reload schema';
