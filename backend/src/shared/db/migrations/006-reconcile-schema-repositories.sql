-- ============================================================================
-- Migration 006: Schema Reconciliation with Backend Repositories (P0-01 .. P0-04)
-- Idempotent, robust, backwards-compatible DDL for PostgreSQL 16
-- ============================================================================

-- 1. ESCROWS: Add check-in timestamps and dynamic QR fallback code (P0-01)
ALTER TABLE public.escrows ADD COLUMN IF NOT EXISTS checked_in_buyer_at timestamptz;
ALTER TABLE public.escrows ADD COLUMN IF NOT EXISTS checked_in_seller_at timestamptz;
ALTER TABLE public.escrows ADD COLUMN IF NOT EXISTS fallback_code text;

CREATE INDEX IF NOT EXISTS idx_escrows_fallback_code ON public.escrows(fallback_code) WHERE fallback_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_escrows_buyer_seller ON public.escrows(buyer_id, seller_id);
CREATE INDEX IF NOT EXISTS idx_escrows_status_expires ON public.escrows(status, expires_at);

-- 2. MEETINGS: Reconcile safe_point_id vs safe_point_code (P0-02)
ALTER TABLE public.meetings ALTER COLUMN safe_point_code DROP NOT NULL;
ALTER TABLE public.meetings ADD COLUMN IF NOT EXISTS safe_point_id text REFERENCES public.safe_points(code);

UPDATE public.meetings
SET safe_point_id = safe_point_code
WHERE safe_point_id IS NULL AND safe_point_code IS NOT NULL;

UPDATE public.meetings
SET safe_point_code = safe_point_id
WHERE safe_point_code IS NULL AND safe_point_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.troki_sync_meeting_safe_point()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.safe_point_id IS NOT NULL AND NEW.safe_point_id IS DISTINCT FROM OLD.safe_point_id THEN
      NEW.safe_point_code := NEW.safe_point_id;
    ELSIF NEW.safe_point_code IS NOT NULL AND NEW.safe_point_code IS DISTINCT FROM OLD.safe_point_code THEN
      NEW.safe_point_id := NEW.safe_point_code;
    ELSIF NEW.safe_point_id IS NULL AND NEW.safe_point_code IS NOT NULL THEN
      NEW.safe_point_id := NEW.safe_point_code;
    ELSIF NEW.safe_point_code IS NULL AND NEW.safe_point_id IS NOT NULL THEN
      NEW.safe_point_code := NEW.safe_point_id;
    END IF;
  ELSE
    IF NEW.safe_point_id IS NULL AND NEW.safe_point_code IS NOT NULL THEN
      NEW.safe_point_id := NEW.safe_point_code;
    ELSIF NEW.safe_point_code IS NULL AND NEW.safe_point_id IS NOT NULL THEN
      NEW.safe_point_code := NEW.safe_point_id;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_sync_meeting_safe_point ON public.meetings;
CREATE TRIGGER trg_sync_meeting_safe_point
  BEFORE INSERT OR UPDATE ON public.meetings
  FOR EACH ROW EXECUTE FUNCTION public.troki_sync_meeting_safe_point();

CREATE INDEX IF NOT EXISTS idx_meetings_safe_point_id ON public.meetings(safe_point_id);

-- 3. USER BADGES: Relational table for gamification achievements (P0-03)
CREATE TABLE IF NOT EXISTS public.user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  badge_id text NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'award',
  awarded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_badges_user_badge UNIQUE (user_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON public.user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON public.user_badges(badge_id);

-- Backfill from user_impact_profiles.badges jsonb if any records exist
INSERT INTO public.user_badges (user_id, badge_id, name, description, icon, awarded_at)
SELECT
  uip.user_id,
  b->>'id' AS badge_id,
  COALESCE(b->>'name', 'Insignia Troki') AS name,
  COALESCE(b->>'description', '') AS description,
  COALESCE(b->>'icon', 'award') AS icon,
  COALESCE((b->>'awardedAt')::timestamptz, now()) AS awarded_at
FROM public.user_impact_profiles uip,
     jsonb_array_elements(CASE WHEN jsonb_typeof(uip.badges) = 'array' THEN uip.badges ELSE '[]'::jsonb END) AS b
WHERE b->>'id' IS NOT NULL
ON CONFLICT (user_id, badge_id) DO NOTHING;

-- RLS & Grants for user_badges
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'troki_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_badges TO troki_app;
  END IF;
END $$;

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_badges_access ON public.user_badges;
CREATE POLICY user_badges_access ON public.user_badges
  FOR ALL TO troki_app
  USING (troki_system() OR user_id = troki_uid())
  WITH CHECK (troki_system() OR user_id = troki_uid());

DO $$ DECLARE web_role text; BEGIN
  FOR web_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    IF to_regclass('public.user_badges') IS NOT NULL THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.user_badges FROM %I', web_role);
    END IF;
  END LOOP;
END $$;
REVOKE ALL PRIVILEGES ON public.user_badges FROM PUBLIC;

-- 4. AUDIT LOGS: Add created_at and synchronize with timestamp (P0-04)
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.audit_logs ALTER COLUMN timestamp DROP DEFAULT;
ALTER TABLE public.audit_logs ALTER COLUMN created_at DROP DEFAULT;

UPDATE public.audit_logs
SET created_at = timestamp
WHERE created_at IS NULL AND timestamp IS NOT NULL;

UPDATE public.audit_logs
SET timestamp = created_at
WHERE timestamp IS NULL AND created_at IS NOT NULL;

CREATE OR REPLACE FUNCTION public.troki_sync_audit_logs_timestamp()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      NEW.timestamp := NEW.created_at;
    ELSIF NEW.timestamp IS DISTINCT FROM OLD.timestamp THEN
      NEW.created_at := NEW.timestamp;
    END IF;
  ELSE
    -- INSERT branch
    IF NEW.created_at IS NOT NULL AND NEW.timestamp IS NULL THEN
      NEW.timestamp := NEW.created_at;
    ELSIF NEW.timestamp IS NOT NULL AND NEW.created_at IS NULL THEN
      NEW.created_at := NEW.timestamp;
    ELSIF NEW.created_at IS NULL AND NEW.timestamp IS NULL THEN
      NEW.created_at := now();
      NEW.timestamp := NEW.created_at;
    ELSIF NEW.created_at IS DISTINCT FROM NEW.timestamp THEN
      NEW.timestamp := NEW.created_at;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_sync_audit_logs_timestamp ON public.audit_logs;
CREATE TRIGGER trg_sync_audit_logs_timestamp
  BEFORE INSERT OR UPDATE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.troki_sync_audit_logs_timestamp();

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- 5. USER INFRACTIONS: Reconcile singular/plural and suspension columns (P0-04)
ALTER TABLE public.user_infractions ADD COLUMN IF NOT EXISTS infraction_count integer DEFAULT 0 CHECK (infraction_count >= 0);
ALTER TABLE public.user_infractions ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;
ALTER TABLE public.user_infractions ADD COLUMN IF NOT EXISTS updated_at timestamptz;
ALTER TABLE public.user_infractions ALTER COLUMN last_infraction_at DROP DEFAULT;
ALTER TABLE public.user_infractions ALTER COLUMN updated_at DROP DEFAULT;

UPDATE public.user_infractions
SET infraction_count = infractions_count
WHERE (infraction_count IS NULL OR infraction_count = 0) AND infractions_count > 0;

UPDATE public.user_infractions
SET infractions_count = infraction_count
WHERE (infractions_count IS NULL OR infractions_count = 0) AND infraction_count > 0;

UPDATE public.user_infractions
SET updated_at = last_infraction_at
WHERE updated_at IS NULL AND last_infraction_at IS NOT NULL;

UPDATE public.user_infractions
SET last_infraction_at = updated_at
WHERE last_infraction_at IS NULL AND updated_at IS NOT NULL;

UPDATE public.user_infractions
SET is_suspended = true
WHERE (COALESCE(infraction_count, 0) >= 3 OR COALESCE(infractions_count, 0) >= 3) AND NOT is_suspended;

CREATE OR REPLACE FUNCTION public.troki_sync_user_infractions()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.infraction_count IS DISTINCT FROM OLD.infraction_count THEN
      NEW.infractions_count := NEW.infraction_count;
    ELSIF NEW.infractions_count IS DISTINCT FROM OLD.infractions_count THEN
      NEW.infraction_count := NEW.infractions_count;
    END IF;

    IF NEW.updated_at IS DISTINCT FROM OLD.updated_at THEN
      NEW.last_infraction_at := NEW.updated_at;
    ELSIF NEW.last_infraction_at IS DISTINCT FROM OLD.last_infraction_at THEN
      NEW.updated_at := NEW.last_infraction_at;
    END IF;
  ELSE
    -- INSERT branch
    IF NEW.infraction_count IS NOT NULL AND (NEW.infractions_count IS NULL OR NEW.infractions_count = 0) THEN
      NEW.infractions_count := NEW.infraction_count;
    ELSIF NEW.infractions_count IS NOT NULL AND (NEW.infraction_count IS NULL OR NEW.infraction_count = 0) THEN
      NEW.infraction_count := NEW.infractions_count;
    ELSIF NEW.infraction_count IS NULL AND NEW.infractions_count IS NULL THEN
      NEW.infraction_count := 0;
      NEW.infractions_count := 0;
    ELSIF NEW.infraction_count IS DISTINCT FROM NEW.infractions_count THEN
      NEW.infractions_count := NEW.infraction_count;
    END IF;

    IF NEW.updated_at IS NOT NULL AND NEW.last_infraction_at IS NULL THEN
      NEW.last_infraction_at := NEW.updated_at;
    ELSIF NEW.last_infraction_at IS NOT NULL AND NEW.updated_at IS NULL THEN
      NEW.updated_at := NEW.last_infraction_at;
    ELSIF NEW.updated_at IS NULL AND NEW.last_infraction_at IS NULL THEN
      NEW.updated_at := now();
      NEW.last_infraction_at := NEW.updated_at;
    ELSIF NEW.updated_at IS DISTINCT FROM NEW.last_infraction_at THEN
      NEW.last_infraction_at := NEW.updated_at;
    END IF;
  END IF;

  -- Domain suspension rule: user is suspended if either count reaches >= 3
  IF COALESCE(NEW.infraction_count, 0) >= 3 OR COALESCE(NEW.infractions_count, 0) >= 3 THEN
    NEW.is_suspended := true;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_sync_user_infractions ON public.user_infractions;
CREATE TRIGGER trg_sync_user_infractions
  BEFORE INSERT OR UPDATE ON public.user_infractions
  FOR EACH ROW EXECUTE FUNCTION public.troki_sync_user_infractions();
