-- Skin del jugador asociada a su cuenta. La usan la web (perfil), el launcher
-- (Ajustes -> Jugador) y el juego, que la recibe del launcher al iniciar.
--
-- La imagen es un PNG de 64x64 (la plantilla de res://textures/entidades/
-- player_male.png) guardado en base64. Pesa unos pocos KB, así que vive en la
-- propia fila: no hace falta un bucket ni URLs firmadas, y el launcher puede
-- leerla con la API REST igual que el perfil.
--
-- Cada jugador escribe solo su fila. Cualquier usuario con sesión puede leer las
-- skins (en el juego son visibles para los demás jugadores; el multijugador las
-- usará para los avatares remotos).
CREATE TABLE IF NOT EXISTS public.ie_player_skins (
 user_id uuid PRIMARY KEY
  DEFAULT (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid
  REFERENCES auth.users(id) ON DELETE CASCADE,
 png_base64 text NOT NULL,
 model text NOT NULL DEFAULT 'player_male' CHECK (model IN ('player_male')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.ie_player_skins IS 'Skin (PNG 64x64 en base64) de cada jugador.';

-- Comprueba en el servidor que el contenido es de verdad un PNG de 64x64 y que
-- no supera 64 KB. Un base64 inválido devuelve false en lugar de un error.
CREATE OR REPLACE FUNCTION public.ie_skin_png_ok(data text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=public,pg_temp AS $$
DECLARE
 raw bytea;
BEGIN
 IF data IS NULL OR length(data) > 90000 THEN
  RETURN false;
 END IF;
 raw := decode(data, 'base64');
 RETURN octet_length(raw) BETWEEN 33 AND 65536
  AND substring(raw FROM 1 FOR 8) = '\x89504e470d0a1a0a'::bytea
  AND substring(raw FROM 13 FOR 4) = 'IHDR'::bytea
  AND substring(raw FROM 17 FOR 4) = '\x00000040'::bytea
  AND substring(raw FROM 21 FOR 4) = '\x00000040'::bytea;
EXCEPTION WHEN OTHERS THEN
 RETURN false;
END;
$$;

ALTER TABLE public.ie_player_skins DROP CONSTRAINT IF EXISTS ie_player_skins_png_check;
ALTER TABLE public.ie_player_skins ADD CONSTRAINT ie_player_skins_png_check CHECK (public.ie_skin_png_ok(png_base64));

CREATE OR REPLACE FUNCTION public.ie_player_skins_touch() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 NEW.updated_at := now();
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS ie_player_skins_touch ON public.ie_player_skins;
CREATE TRIGGER ie_player_skins_touch BEFORE INSERT OR UPDATE ON public.ie_player_skins
 FOR EACH ROW EXECUTE FUNCTION public.ie_player_skins_touch();

ALTER TABLE public.ie_player_skins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ie_player_skins FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.ie_player_skins TO authenticated;
-- user_id se incluye porque los upsert (ON CONFLICT DO UPDATE) lo reescriben;
-- la política ie_skin_edit impide que deje de ser el del propio jugador.
GRANT UPDATE (user_id, png_base64, model) ON public.ie_player_skins TO authenticated;

DROP POLICY IF EXISTS ie_skin_read ON public.ie_player_skins;
CREATE POLICY ie_skin_read ON public.ie_player_skins FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS ie_skin_create ON public.ie_player_skins;
CREATE POLICY ie_skin_create ON public.ie_player_skins FOR INSERT TO authenticated
 WITH CHECK (user_id=(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid);
DROP POLICY IF EXISTS ie_skin_edit ON public.ie_player_skins;
CREATE POLICY ie_skin_edit ON public.ie_player_skins FOR UPDATE TO authenticated
 USING (user_id=(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid)
 WITH CHECK (user_id=(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid);
DROP POLICY IF EXISTS ie_skin_delete ON public.ie_player_skins;
CREATE POLICY ie_skin_delete ON public.ie_player_skins FOR DELETE TO authenticated
 USING (user_id=(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid);

REVOKE ALL ON FUNCTION public.ie_skin_png_ok(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ie_skin_png_ok(text) TO anon, authenticated, project_admin;
NOTIFY pgrst, 'reload schema';
