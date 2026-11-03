-- Migration 004: Dev 2 Financial, Escrow, Coordination, Gamification & Governance Schema

-- 1. Extend safe_points with coordinates and totem secrets
ALTER TABLE safe_points ADD COLUMN IF NOT EXISTS latitude numeric(9,6);
ALTER TABLE safe_points ADD COLUMN IF NOT EXISTS longitude numeric(9,6);
ALTER TABLE safe_points ADD COLUMN IF NOT EXISTS totem_secret text;

-- Insert or update PUCP official safe points
INSERT INTO safe_points (code, label, latitude, longitude, totem_secret)
VALUES
  ('SP-BIB-CENTRAL', 'Biblioteca Central - Hall de Ingreso', -12.069400, -77.080100, 'TOTEM_SECRET_BIB_CENTRAL_2026'),
  ('SP-MAC-EXT', 'Complejo Mac Gregor - Explanada Principal', -12.071200, -77.081500, 'TOTEM_SECRET_MAC_GREGOR_2026'),
  ('SP-TINKUY-CAF', 'Tinkuy - Patio de Comidas Central', -12.068800, -77.079200, 'TOTEM_SECRET_TINKUY_2026'),
  ('SP-CIA-LOBBY', 'Complejo de Innovación Académica (CIA) - Lobby', -12.069800, -77.078800, 'TOTEM_SECRET_CIA_2026'),
  ('SP-PAB-Z', 'Pabellón Z (EEGGCC) - Entrada Principal', -12.070500, -77.079600, 'TOTEM_SECRET_PAB_Z_2026')
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  totem_secret = EXCLUDED.totem_secret;

-- Update existing codes if present
UPDATE safe_points SET latitude = -12.068800, longitude = -77.079200, totem_secret = 'TOTEM_SECRET_TINKUY_2026' WHERE code = 'TINKUY' AND latitude IS NULL;
UPDATE safe_points SET latitude = -12.069800, longitude = -77.078800, totem_secret = 'TOTEM_SECRET_CIA_2026' WHERE code = 'CIA' AND latitude IS NULL;
UPDATE safe_points SET latitude = -12.069100, longitude = -77.079500, totem_secret = 'TOTEM_SECRET_COMEDOR_2026' WHERE code = 'COMEDOR_CENTRAL' AND latitude IS NULL;

-- 2. Wallets (M6)
CREATE TABLE IF NOT EXISTS wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id),
  balance_available integer NOT NULL DEFAULT 0 CHECK (balance_available >= 0),
  balance_locked integer NOT NULL DEFAULT 0 CHECK (balance_locked >= 0),
  seed_claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Ledger Entries (M6 - Immutable Hash-Chain)
CREATE TABLE IF NOT EXISTS ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id uuid NOT NULL REFERENCES wallets(id),
  transaction_type text NOT NULL,
  amount integer NOT NULL,
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  reference_id text,
  previous_hash text NOT NULL,
  current_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Escrows (M7)
CREATE TABLE IF NOT EXISTS escrows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES users(id),
  seller_id uuid NOT NULL REFERENCES users(id),
  item_id uuid REFERENCES items(id),
  need_id uuid REFERENCES needs(id),
  offer_id uuid REFERENCES need_offers(id),
  quantity_committed integer NOT NULL CHECK (quantity_committed > 0),
  unit_price_tl integer NOT NULL CHECK (unit_price_tl BETWEEN 0 AND 150),
  total_amount_tl integer NOT NULL CHECK (total_amount_tl >= 0),
  is_solidarity_donation boolean NOT NULL DEFAULT false,
  status text NOT NULL CHECK (status IN (
    'LOCKED_72H','MEETING_SCHEDULED','CHECKED_IN_ONE','CHECKED_IN_BOTH',
    'COMPLETED','CANCELLED_FREE','CANCELLED_LATE','CANCELLED_NO_SHOW',
    'EXPIRED','REJECTED_PHYSICAL','DISPUTED'
  )),
  expires_at timestamptz NOT NULL,
  meeting_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. FIFO Waiting Queue (M7)
CREATE TABLE IF NOT EXISTS fifo_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES items(id),
  buyer_id uuid NOT NULL REFERENCES users(id),
  requested_quantity integer NOT NULL CHECK (requested_quantity > 0),
  queued_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'WAITING' CHECK (status IN ('WAITING','FULFILLED','CANCELLED'))
);

-- 6. Meetings / Coordination (M8)
CREATE TABLE IF NOT EXISTS meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  escrow_id uuid NOT NULL REFERENCES escrows(id),
  safe_point_code text NOT NULL REFERENCES safe_points(code),
  scheduled_at timestamptz NOT NULL,
  proposer_id uuid NOT NULL REFERENCES users(id),
  buyer_attire jsonb,
  seller_attire jsonb,
  buyer_status text NOT NULL DEFAULT 'INITIAL',
  seller_status text NOT NULL DEFAULT 'INITIAL',
  is_confirmed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. User Impact Profiles (M10 - Gamification & ACV)
CREATE TABLE IF NOT EXISTS user_impact_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id),
  total_exchanges integer NOT NULL DEFAULT 0 CHECK (total_exchanges >= 0),
  cachimbo_exchanges integer NOT NULL DEFAULT 0 CHECK (cachimbo_exchanges >= 0),
  total_co2e_saved_kg numeric(10,2) NOT NULL DEFAULT 0.00,
  total_water_saved_liters numeric(10,2) NOT NULL DEFAULT 0.00,
  total_waste_diverted_kg numeric(10,2) NOT NULL DEFAULT 0.00,
  badges jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Governance & Dispute Reports (M11)
CREATE TABLE IF NOT EXISTS dispute_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  escrow_id uuid NOT NULL REFERENCES escrows(id),
  reporter_user_id uuid NOT NULL REFERENCES users(id),
  reported_user_id uuid NOT NULL REFERENCES users(id),
  category text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','RESOLVED_REFUND','RESOLVED_DISMISSED','RESOLVED_SANCTIONED')),
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Audit Logs (M11)
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  target_id text NOT NULL,
  performed_by text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  timestamp timestamptz NOT NULL DEFAULT now()
);

-- 10. User Infractions Counter (M11)
CREATE TABLE IF NOT EXISTS user_infractions (
  user_id uuid PRIMARY KEY REFERENCES users(id),
  infractions_count integer NOT NULL DEFAULT 0 CHECK (infractions_count >= 0),
  last_infraction_at timestamptz NOT NULL DEFAULT now()
);

-- Permissions & RLS Configuration
GRANT SELECT, INSERT, UPDATE, DELETE ON
  wallets, ledger_entries, escrows, fifo_queue, meetings, user_impact_profiles, dispute_reports, audit_logs, user_infractions
TO troki_app;

ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets FORCE ROW LEVEL SECURITY;
CREATE POLICY wallets_access ON wallets FOR ALL TO troki_app
  USING (troki_system() OR user_id = troki_uid())
  WITH CHECK (troki_system() OR user_id = troki_uid());

ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY ledger_access ON ledger_entries FOR ALL TO troki_app
  USING (true)
  WITH CHECK (troki_system());

ALTER TABLE escrows ENABLE ROW LEVEL SECURITY;
ALTER TABLE escrows FORCE ROW LEVEL SECURITY;
CREATE POLICY escrows_access ON escrows FOR ALL TO troki_app
  USING (troki_system() OR buyer_id = troki_uid() OR seller_id = troki_uid())
  WITH CHECK (troki_system() OR buyer_id = troki_uid() OR seller_id = troki_uid());

ALTER TABLE fifo_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE fifo_queue FORCE ROW LEVEL SECURITY;
CREATE POLICY fifo_access ON fifo_queue FOR ALL TO troki_app
  USING (true)
  WITH CHECK (troki_system() OR buyer_id = troki_uid());

ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings FORCE ROW LEVEL SECURITY;
CREATE POLICY meetings_access ON meetings FOR ALL TO troki_app
  USING (true)
  WITH CHECK (troki_system());

ALTER TABLE user_impact_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_impact_profiles FORCE ROW LEVEL SECURITY;
CREATE POLICY impact_access ON user_impact_profiles FOR ALL TO troki_app
  USING (true)
  WITH CHECK (troki_system() OR user_id = troki_uid());

ALTER TABLE dispute_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispute_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY dispute_access ON dispute_reports FOR ALL TO troki_app
  USING (troki_system() OR reporter_user_id = troki_uid() OR reported_user_id = troki_uid())
  WITH CHECK (troki_system() OR reporter_user_id = troki_uid());

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY audit_access ON audit_logs FOR ALL TO troki_app
  USING (true)
  WITH CHECK (troki_system());

ALTER TABLE user_infractions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_infractions FORCE ROW LEVEL SECURITY;
CREATE POLICY infractions_access ON user_infractions FOR ALL TO troki_app
  USING (true)
  WITH CHECK (troki_system());
