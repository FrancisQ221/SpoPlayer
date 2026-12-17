-- ====================================================================
-- SpoPlayer DB Optimization Migration v3
-- Aplicar en Supabase Dashboard -> SQL Editor
-- ====================================================================

-- 1. Índices compuestos para evitar sorts en memoria en likes y playlists
CREATE INDEX IF NOT EXISTS idx_playlist_tracks_playlist_pos
  ON public.playlist_tracks(playlist_id, position);

CREATE INDEX IF NOT EXISTS idx_likes_user_created
  ON public.likes(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_listening_sessions_host
  ON public.listening_sessions(host_id, updated_at DESC);

-- 2. Catálogo compartido normalizado (opcional para reducir duplicación futura de JSONB)
CREATE TABLE IF NOT EXISTS public.tracks_catalog (
  id TEXT PRIMARY KEY,
  track_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.tracks_catalog ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tracks_catalog' AND policyname = 'Read tracks catalog'
  ) THEN
    CREATE POLICY "Read tracks catalog"
      ON public.tracks_catalog FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tracks_catalog' AND policyname = 'Authenticated upsert tracks catalog'
  ) THEN
    CREATE POLICY "Authenticated upsert tracks catalog"
      ON public.tracks_catalog FOR ALL
      USING (auth.role() = 'authenticated')
      WITH CHECK (auth.role() = 'authenticated');
  END IF;
END $$;

-- 3. Trigger automático de updated_at en playlists
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS playlists_updated_at ON public.playlists;
CREATE TRIGGER playlists_updated_at
  BEFORE UPDATE ON public.playlists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Limpieza de sesiones Jam inactivas (> 24h) cuando se crea o actualiza una sesión
CREATE OR REPLACE FUNCTION public.cleanup_stale_listening_sessions()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM public.listening_sessions
  WHERE updated_at < timezone('utc', now()) - INTERVAL '24 hours';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_cleanup_stale_sessions ON public.listening_sessions;
CREATE TRIGGER trg_cleanup_stale_sessions
  AFTER INSERT ON public.listening_sessions
  FOR EACH STATEMENT EXECUTE FUNCTION public.cleanup_stale_listening_sessions();
