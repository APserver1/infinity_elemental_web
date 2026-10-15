CREATE TABLE IF NOT EXISTS public.ie_posts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 180),
 subtitle text NOT NULL DEFAULT '' CHECK(char_length(subtitle)<=240),
 description text NOT NULL DEFAULT '' CHECK(char_length(description)<=1200),
 banner_url text NOT NULL DEFAULT '', banner_focus integer NOT NULL DEFAULT 50 CHECK(banner_focus BETWEEN 0 AND 100),
 author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL, author_name text NOT NULL DEFAULT '',
 category text NOT NULL DEFAULT 'Novedades' CHECK(category IN ('Noticias','Novedades','Curiosidades','Guías','Comunidad','Otros')),
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
 sections jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(sections)='array' AND pg_column_size(sections)<=5242880),
 revision integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz,
 CHECK(status='draft' OR (published_at IS NOT NULL AND banner_url<>'' AND char_length(description)>0))
);
CREATE INDEX IF NOT EXISTS ie_posts_published_idx ON public.ie_posts(published_at DESC) WHERE status='published';
CREATE OR REPLACE FUNCTION public.ie_post_metadata() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  NEW.author_name=COALESCE((SELECT COALESCE(NULLIF(nickname,''),NULLIF(display_name,'')) FROM public.ie_profiles WHERE id=NEW.author_id),'Equipo Infinity Elemental');
  NEW.revision=1;
 ELSE
  NEW.author_id=OLD.author_id;
  NEW.author_name=OLD.author_name;
  NEW.revision=OLD.revision+1;
 END IF;
 NEW.updated_at=now();
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.ie_post_metadata() FROM PUBLIC;
CREATE TRIGGER ie_post_metadata_before_write BEFORE INSERT OR UPDATE ON public.ie_posts FOR EACH ROW EXECUTE FUNCTION public.ie_post_metadata();
ALTER TABLE public.ie_posts ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.ie_posts TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.ie_posts TO authenticated;
CREATE POLICY ie_posts_public_read ON public.ie_posts FOR SELECT TO anon,authenticated USING(status='published' OR public.ie_is_admin());
CREATE POLICY ie_posts_admin ON public.ie_posts FOR ALL TO authenticated USING(public.ie_is_admin()) WITH CHECK(public.ie_is_admin());
NOTIFY pgrst,'reload schema';
