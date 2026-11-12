-- ============================================================================
-- Migración 005: Endurecimiento de Seguridad RLS, Trigger Append-Only en Ledger,
-- Unificación de Catálogo de Puntos Seguros y Tabla de Notificaciones
-- ============================================================================

-- 1. Inmutabilidad estricta (Append-Only) en ledger_entries (ADR-002, RNF-SEC-006)
-- y alineación de CHECK constraint en escrows.status ('EXPIRED' / 'EXPIRED_72H')
ALTER TABLE public.escrows DROP CONSTRAINT IF EXISTS escrows_status_check;
ALTER TABLE public.escrows ADD CONSTRAINT escrows_status_check CHECK (status IN (
  'LOCKED_72H', 'MEETING_SCHEDULED', 'CHECKED_IN_ONE', 'CHECKED_IN_BOTH',
  'COMPLETED', 'CANCELLED_FREE', 'CANCELLED_LATE', 'CANCELLED_NO_SHOW',
  'EXPIRED', 'EXPIRED_72H', 'REJECTED_PHYSICAL', 'DISPUTED'
));

CREATE OR REPLACE FUNCTION public.troki_prevent_ledger_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Las entradas del libro mayor (ledger_entries) son inmutables (append-only hash chain)'
    USING ERRCODE = '23514';
END $$;

DROP TRIGGER IF EXISTS ledger_entries_immutable ON public.ledger_entries;
CREATE TRIGGER ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW EXECUTE FUNCTION public.troki_prevent_ledger_mutation();

REVOKE UPDATE, DELETE ON public.ledger_entries FROM troki_app;

-- 2. Unificación del catálogo de Puntos Seguros entre Dev 1 y Dev 2
INSERT INTO public.safe_points (code, label) VALUES
  ('SP-BIB-CENTRAL', 'Biblioteca Central - Hall de Ingreso'),
  ('SP-MAC-EXT', 'Complejo Mac Gregor - Explanada Principal'),
  ('SP-TINKUY-CAF', 'Tinkuy - Patio de Comidas Central'),
  ('SP-CIA-LOBBY', 'Complejo de Innovación Académica (CIA) - Lobby'),
  ('SP-PAB-Z', 'Pabellón Z (EEGGCC) - Entrada Principal'),
  ('BIBLIOTECA_CENTRAL', 'Biblioteca Central - Hall de Ingreso'),
  ('MAC_GREGOR', 'Complejo Mac Gregor - Explanada Principal'),
  ('PABELLON_Z', 'Pabellón Z (EEGGCC) - Entrada Principal')
ON CONFLICT (code) DO NOTHING;

-- 3. Endurecimiento de políticas RLS (Principio de Mínimo Privilegio)
DROP POLICY IF EXISTS ledger_entries_access ON public.ledger_entries;
CREATE POLICY ledger_entries_access ON public.ledger_entries
  FOR ALL TO troki_app
  USING (
    troki_system()
    OR EXISTS (
      SELECT 1 FROM public.wallets w
      WHERE w.id = wallet_id AND w.user_id = troki_uid()
    )
  )
  WITH CHECK (
    troki_system()
    OR EXISTS (
      SELECT 1 FROM public.wallets w
      WHERE w.id = wallet_id AND w.user_id = troki_uid()
    )
  );

DROP POLICY IF EXISTS meetings_access ON public.meetings;
CREATE POLICY meetings_access ON public.meetings
  FOR ALL TO troki_app
  USING (
    troki_system()
    OR proposer_id = troki_uid()
    OR EXISTS (
      SELECT 1 FROM public.escrows e
      WHERE e.id = escrow_id AND (e.buyer_id = troki_uid() OR e.seller_id = troki_uid())
    )
  )
  WITH CHECK (
    troki_system()
    OR proposer_id = troki_uid()
    OR EXISTS (
      SELECT 1 FROM public.escrows e
      WHERE e.id = escrow_id AND (e.buyer_id = troki_uid() OR e.seller_id = troki_uid())
    )
  );

DROP POLICY IF EXISTS dispute_reports_access ON public.dispute_reports;
CREATE POLICY dispute_reports_access ON public.dispute_reports
  FOR ALL TO troki_app
  USING (
    troki_system()
    OR reporter_user_id = troki_uid()
    OR reported_user_id = troki_uid()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = troki_uid() AND u.role IN ('ROLE_MODERATOR', 'ROLE_ADMIN')
    )
  )
  WITH CHECK (
    troki_system()
    OR reporter_user_id = troki_uid()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = troki_uid() AND u.role IN ('ROLE_MODERATOR', 'ROLE_ADMIN')
    )
  );

DROP POLICY IF EXISTS audit_logs_access ON public.audit_logs;
CREATE POLICY audit_logs_access ON public.audit_logs
  FOR ALL TO troki_app
  USING (
    troki_system()
    OR performed_by = troki_uid()::text
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = troki_uid() AND u.role IN ('ROLE_MODERATOR', 'ROLE_ADMIN')
    )
  )
  WITH CHECK (troki_system() OR performed_by = troki_uid()::text);

-- 4. Tabla de Notificaciones Internas (Módulo Transversal de Notificaciones)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  reference_id text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO troki_app;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notifications_access ON public.notifications;
CREATE POLICY notifications_access ON public.notifications
  FOR ALL TO troki_app
  USING (troki_system() OR user_id = troki_uid())
  WITH CHECK (troki_system() OR user_id = troki_uid());

DO $$ DECLARE web_role text; BEGIN
  FOR web_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    IF to_regclass('public.notifications') IS NOT NULL THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.notifications FROM %I', web_role);
    END IF;
  END LOOP;
END $$;
REVOKE ALL PRIVILEGES ON public.notifications FROM PUBLIC;
