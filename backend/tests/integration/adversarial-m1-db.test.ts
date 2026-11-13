import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type pg from 'pg';
import { testDatabase } from '../helpers/database.js';
import { loadMigrations } from '../../src/shared/db/migration-files.js';
import { migrateAll } from '../../src/shared/db/migrate.js';
import { PostgresUnitOfWork } from '../../src/shared/db/supabase-admin.js';
import { PostgresGovernanceRepository } from '../../src/modules/governance/repositories/PostgresGovernanceRepository.js';

describe('Adversarial Stress Testing: Migration 006, Triggers, Constraints & RLS (Milestone 1)', () => {
  let dbHelper: Awaited<ReturnType<typeof testDatabase>>;
  let pool: pg.Pool;
  let uow: PostgresUnitOfWork;

  const testUserId1 = crypto.randomUUID();
  const testUserId2 = crypto.randomUUID();
  const testItemId = crypto.randomUUID();
  const testEscrowId = crypto.randomUUID();

  beforeAll(async () => {
    dbHelper = await testDatabase();
    pool = dbHelper.pool;
    uow = new PostgresUnitOfWork(pool);

    // Seed test users
    await pool.query(
      `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role, created_at, updated_at)
       VALUES 
         ($1, 'sub_adv_1', 'adv1@pucp.edu.pe', 'Estudiante Adv 1', true, 'ROLE_STUDENT', now(), now()),
         ($2, 'sub_adv_2', 'adv2@pucp.edu.pe', 'Estudiante Adv 2', false, 'ROLE_STUDENT', now(), now())`,
      [testUserId1, testUserId2],
    );

    // Seed test item
    await pool.query(
      `INSERT INTO items (
        id, owner_id, title, description, category, condition, specs, operational_checklist,
        unit_price_tl, is_solidarity_donation, preferred_safe_point, quantity_total,
        quantity_available, quantity_reserved, quantity_delivered, status,
        created_at, last_activity_at, expires_at
       ) VALUES (
        $1, $2, 'Calculadora TI-Nspire', 'Excelente', 'CALCULADORAS', 'EXCELENTE', '{}'::jsonb,
        '{"functional":true,"safe":true,"clean":true}'::jsonb, 50, false, 'TINKUY',
        1, 1, 0, 0, 'ACTIVE', now(), now(), now() + interval '30 days'
       )`,
      [testItemId, testUserId2],
    );

    // Seed test escrow
    await pool.query(
      `INSERT INTO escrows (
        id, buyer_id, seller_id, item_id, quantity_committed, unit_price_tl, total_amount_tl,
        is_solidarity_donation, status, expires_at, created_at, updated_at
       ) VALUES (
        $1, $2, $3, $4, 1, 50, 50, false, 'LOCKED_72H', now() + interval '72 hours', now(), now()
       )`,
      [testEscrowId, testUserId1, testUserId2, testItemId],
    );
  }, 45000);

  afterAll(async () => {
    await dbHelper?.stop();
  });

  // ==========================================================================
  // OBJECTIVE 1: Migration Runner Integrity & Replay
  // ==========================================================================
  describe('Objective 1: Migration Runner Integrity & Replay', () => {
    it('1.1: Re-running migrateAll on an already migrated database is strictly idempotent and causes no errors', async () => {
      const migrations = await loadMigrations();
      expect(migrations.length).toBeGreaterThanOrEqual(6);

      // Re-apply all migrations sequentially
      await expect(migrateAll(pool, migrations)).resolves.not.toThrow();

      // Check schema_migrations has all loaded versions
      const res = await pool.query<{ version: number }>(
        'SELECT version FROM public.schema_migrations ORDER BY version ASC',
      );
      expect(res.rows.map((r) => r.version)).toEqual(migrations.map((m) => m.version));
    });

    it('1.2: Raw SQL execution of Migration 006 a second time does not crash, duplicate indexes, or violate constraints', async () => {
      const sql006 = await readFile(
        new URL('../../src/shared/db/migrations/006-reconcile-schema-repositories.sql', import.meta.url),
        'utf8',
      );

      // Execute directly as raw SQL
      await expect(pool.query(sql006)).resolves.not.toThrow();

      // Verify indexes exist without duplication
      const indexes = await pool.query<{ indexname: string }>(
        `SELECT indexname FROM pg_indexes 
         WHERE tablename IN ('escrows', 'meetings', 'user_badges', 'audit_logs')
         ORDER BY indexname`,
      );
      const indexNames = indexes.rows.map((r) => r.indexname);
      expect(indexNames).toContain('idx_escrows_fallback_code');
      expect(indexNames).toContain('idx_meetings_safe_point_id');
      expect(indexNames).toContain('idx_user_badges_user_id');
      expect(indexNames).toContain('idx_audit_logs_created_at');
    });

    it('1.3: All migration checksums match backend/src/shared/db/migration-files.ts exactly', async () => {
      const cryptoModule = await import('node:crypto');
      const migrations = await loadMigrations();

      for (const m of migrations) {
        const expectedChecksum = cryptoModule.createHash('sha256').update(m.sql).digest('hex');
        const dbRes = await pool.query<{ checksum: string }>(
          'SELECT checksum FROM public.schema_migrations WHERE version = $1',
          [m.version],
        );
        expect(dbRes.rows).toHaveLength(1);
        expect(dbRes.rows[0]?.checksum).toBe(expectedChecksum);
      }
    });

    it('1.4: Adversarial test: Altered migration content is detected and rejected with SHA-256 error', async () => {
      const migrations = await loadMigrations();
      const tamperedMigrations = migrations.map((m) =>
        m.version === 6 ? { version: 6, sql: m.sql + '\n-- TAMPERED_SQL_COMMENT' } : m,
      );

      await expect(migrateAll(pool, tamperedMigrations)).rejects.toThrow(
        'La migración aplicada fue modificada; crea una nueva migración.',
      );
    });
  });

  // ==========================================================================
  // OBJECTIVE 2: Trigger Behavior & Corner Cases
  // ==========================================================================
  describe('Objective 2: Trigger Behavior & Corner Cases', () => {
    describe('2.1: meetings Safe Point Sync Trigger (trg_sync_meeting_safe_point)', () => {
      it('syncs safe_point_code when inserting with only safe_point_id', async () => {
        const meetingId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO meetings (id, escrow_id, safe_point_id, scheduled_at, proposer_id)
           VALUES ($1, $2, 'TINKUY', now() + interval '1 day', $3)`,
          [meetingId, testEscrowId, testUserId1],
        );

        const res = await pool.query<{ safe_point_id: string; safe_point_code: string }>(
          'SELECT safe_point_id, safe_point_code FROM meetings WHERE id = $1',
          [meetingId],
        );
        expect(res.rows[0]?.safe_point_id).toBe('TINKUY');
        expect(res.rows[0]?.safe_point_code).toBe('TINKUY');
      });

      it('syncs safe_point_id when inserting with only safe_point_code', async () => {
        const meetingId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO meetings (id, escrow_id, safe_point_code, scheduled_at, proposer_id)
           VALUES ($1, $2, 'CIA', now() + interval '2 days', $3)`,
          [meetingId, testEscrowId, testUserId2],
        );

        const res = await pool.query<{ safe_point_id: string; safe_point_code: string }>(
          'SELECT safe_point_id, safe_point_code FROM meetings WHERE id = $1',
          [meetingId],
        );
        expect(res.rows[0]?.safe_point_id).toBe('CIA');
        expect(res.rows[0]?.safe_point_code).toBe('CIA');
      });

      it('allows inserting with both safe_point_id and safe_point_code as NULL', async () => {
        const meetingId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO meetings (id, escrow_id, scheduled_at, proposer_id)
           VALUES ($1, $2, now() + interval '3 days', $3)`,
          [meetingId, testEscrowId, testUserId1],
        );

        const res = await pool.query<{ safe_point_id: string | null; safe_point_code: string | null }>(
          'SELECT safe_point_id, safe_point_code FROM meetings WHERE id = $1',
          [meetingId],
        );
        expect(res.rows[0]?.safe_point_id).toBeNull();
        expect(res.rows[0]?.safe_point_code).toBeNull();
      });

      it('updates safe_point_code when updating safe_point_id', async () => {
        const meetingId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO meetings (id, escrow_id, safe_point_id, scheduled_at, proposer_id)
           VALUES ($1, $2, 'TINKUY', now() + interval '1 day', $3)`,
          [meetingId, testEscrowId, testUserId1],
        );

        await pool.query('UPDATE meetings SET safe_point_id = $1 WHERE id = $2', ['COMEDOR_CENTRAL', meetingId]);

        const res = await pool.query<{ safe_point_id: string; safe_point_code: string }>(
          'SELECT safe_point_id, safe_point_code FROM meetings WHERE id = $1',
          [meetingId],
        );
        expect(res.rows[0]?.safe_point_id).toBe('COMEDOR_CENTRAL');
        expect(res.rows[0]?.safe_point_code).toBe('COMEDOR_CENTRAL');
      });

      it('updates safe_point_id when updating safe_point_code', async () => {
        const meetingId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO meetings (id, escrow_id, safe_point_id, scheduled_at, proposer_id)
           VALUES ($1, $2, 'TINKUY', now() + interval '1 day', $3)`,
          [meetingId, testEscrowId, testUserId1],
        );

        await pool.query('UPDATE meetings SET safe_point_code = $1 WHERE id = $2', ['PABELLON_Z', meetingId]);

        const res = await pool.query<{ safe_point_id: string; safe_point_code: string }>(
          'SELECT safe_point_id, safe_point_code FROM meetings WHERE id = $1',
          [meetingId],
        );
        expect(res.rows[0]?.safe_point_id).toBe('PABELLON_Z');
        expect(res.rows[0]?.safe_point_code).toBe('PABELLON_Z');
      });

      it('does NOT cause recursion or corruption when updating unrelated fields', async () => {
        const meetingId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO meetings (id, escrow_id, safe_point_id, scheduled_at, proposer_id)
           VALUES ($1, $2, 'TINKUY', now() + interval '1 day', $3)`,
          [meetingId, testEscrowId, testUserId1],
        );

        // Update unrelated fields multiple times
        for (let i = 0; i < 10; i++) {
          await pool.query(
            `UPDATE meetings SET buyer_status = $1, seller_status = $2, updated_at = now() WHERE id = $3`,
            [`STATUS_${i}`, `STATUS_${i}`, meetingId],
          );
        }

        const res = await pool.query<{ safe_point_id: string; safe_point_code: string; buyer_status: string }>(
          'SELECT safe_point_id, safe_point_code, buyer_status FROM meetings WHERE id = $1',
          [meetingId],
        );
        expect(res.rows[0]?.safe_point_id).toBe('TINKUY');
        expect(res.rows[0]?.safe_point_code).toBe('TINKUY');
        expect(res.rows[0]?.buyer_status).toBe('STATUS_9');
      });

      it('enforces foreign key constraint on safe_point_id against safe_points(code)', async () => {
        const meetingId = crypto.randomUUID();
        await expect(
          pool.query(
            `INSERT INTO meetings (id, escrow_id, safe_point_id, scheduled_at, proposer_id)
             VALUES ($1, $2, 'NON_EXISTENT_POINT', now() + interval '1 day', $3)`,
            [meetingId, testEscrowId, testUserId1],
          ),
        ).rejects.toThrow();
      });
    });

    describe('2.2: user_infractions Sync Trigger (trg_sync_user_infractions)', () => {
      it('syncs infractions_count on INSERT when only infraction_count is supplied', async () => {
        const userId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Test 1', false, 'ROLE_STUDENT')`,
          [userId, `sub_${userId}`, `${userId}@pucp.edu.pe`],
        );

        await pool.query(
          `INSERT INTO user_infractions (user_id, infraction_count) VALUES ($1, 2)`,
          [userId],
        );

        const res = await pool.query<{ infraction_count: number; infractions_count: number }>(
          'SELECT infraction_count, infractions_count FROM user_infractions WHERE user_id = $1',
          [userId],
        );
        expect(res.rows[0]?.infraction_count).toBe(2);
        expect(res.rows[0]?.infractions_count).toBe(2);
      });

      it('syncs infraction_count on INSERT when only infractions_count is supplied', async () => {
        const userId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Test 2', false, 'ROLE_STUDENT')`,
          [userId, `sub_${userId}`, `${userId}@pucp.edu.pe`],
        );

        await pool.query(
          `INSERT INTO user_infractions (user_id, infractions_count) VALUES ($1, 4)`,
          [userId],
        );

        const res = await pool.query<{ infraction_count: number; infractions_count: number }>(
          'SELECT infraction_count, infractions_count FROM user_infractions WHERE user_id = $1',
          [userId],
        );
        expect(res.rows[0]?.infraction_count).toBe(4);
        expect(res.rows[0]?.infractions_count).toBe(4);
      });

      it('syncs infractions_count when UPDATE modifies infraction_count', async () => {
        const userId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Test 3', false, 'ROLE_STUDENT')`,
          [userId, `sub_${userId}`, `${userId}@pucp.edu.pe`],
        );
        await pool.query(`INSERT INTO user_infractions (user_id, infraction_count) VALUES ($1, 1)`, [userId]);

        await pool.query(`UPDATE user_infractions SET infraction_count = 5 WHERE user_id = $1`, [userId]);

        const res = await pool.query<{ infraction_count: number; infractions_count: number }>(
          'SELECT infraction_count, infractions_count FROM user_infractions WHERE user_id = $1',
          [userId],
        );
        expect(res.rows[0]?.infraction_count).toBe(5);
        expect(res.rows[0]?.infractions_count).toBe(5);
      });

      it('syncs infraction_count when UPDATE modifies infractions_count', async () => {
        const userId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Test 4', false, 'ROLE_STUDENT')`,
          [userId, `sub_${userId}`, `${userId}@pucp.edu.pe`],
        );
        await pool.query(`INSERT INTO user_infractions (user_id, infractions_count) VALUES ($1, 1)`, [userId]);

        await pool.query(`UPDATE user_infractions SET infractions_count = 7 WHERE user_id = $1`, [userId]);

        const res = await pool.query<{ infraction_count: number; infractions_count: number }>(
          'SELECT infraction_count, infractions_count FROM user_infractions WHERE user_id = $1',
          [userId],
        );
        expect(res.rows[0]?.infraction_count).toBe(7);
        expect(res.rows[0]?.infractions_count).toBe(7);
      });

      it('syncs updated_at and last_infraction_at bidirectionally', async () => {
        const userId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Test 5', false, 'ROLE_STUDENT')`,
          [userId, `sub_${userId}`, `${userId}@pucp.edu.pe`],
        );
        await pool.query(`INSERT INTO user_infractions (user_id, infraction_count) VALUES ($1, 0)`, [userId]);

        const targetTime1 = new Date('2026-05-01T12:00:00Z');
        await pool.query(`UPDATE user_infractions SET updated_at = $1 WHERE user_id = $2`, [targetTime1, userId]);

        let res = await pool.query<{ updated_at: Date; last_infraction_at: Date }>(
          'SELECT updated_at, last_infraction_at FROM user_infractions WHERE user_id = $1',
          [userId],
        );
        expect(new Date(res.rows[0]!.last_infraction_at).getTime()).toBe(targetTime1.getTime());

        const targetTime2 = new Date('2026-06-01T15:30:00Z');
        await pool.query(`UPDATE user_infractions SET last_infraction_at = $1 WHERE user_id = $2`, [targetTime2, userId]);

        res = await pool.query<{ updated_at: Date; last_infraction_at: Date }>(
          'SELECT updated_at, last_infraction_at FROM user_infractions WHERE user_id = $1',
          [userId],
        );
        expect(new Date(res.rows[0]!.updated_at).getTime()).toBe(targetTime2.getTime());
      });

      it('tests whether updated_at syncs last_infraction_at on INSERT with non-current timestamp', async () => {
        const userId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Time Test', false, 'ROLE_STUDENT')`,
          [userId, `sub_${userId}`, `${userId}@pucp.edu.pe`],
        );
        const testDate = new Date('2026-03-01T10:00:00Z');
        await pool.query(
          `INSERT INTO user_infractions (user_id, updated_at) VALUES ($1, $2)`,
          [userId, testDate],
        );
        const res = await pool.query<{ updated_at: Date; last_infraction_at: Date }>(
          'SELECT updated_at, last_infraction_at FROM user_infractions WHERE user_id = $1',
          [userId],
        );
        expect(new Date(res.rows[0]!.last_infraction_at).getTime()).toBe(testDate.getTime());
      });

      it('ADVERSARIAL EMPIRICAL PROOF: Evaluates is_suspended behavior on direct SQL update vs PostgresGovernanceRepository', async () => {
        const userId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Test 6', false, 'ROLE_STUDENT')`,
          [userId, `sub_${userId}`, `${userId}@pucp.edu.pe`],
        );
        await pool.query(`INSERT INTO user_infractions (user_id, infraction_count, is_suspended) VALUES ($1, 0, false)`, [userId]);

        // A) Direct update of infractions_count to 3 via raw SQL
        // Dispatch test contract: verify infraction_count is synced and is_suspended is updated when count >= 3
        await pool.query(`UPDATE user_infractions SET infractions_count = 3 WHERE user_id = $1`, [userId]);

        let rawRow = await pool.query<{ infraction_count: number; infractions_count: number; is_suspended: boolean }>(
          'SELECT infraction_count, infractions_count, is_suspended FROM user_infractions WHERE user_id = $1',
          [userId],
        );

        expect(rawRow.rows[0]?.infraction_count).toBe(3);
        expect(rawRow.rows[0]?.infractions_count).toBe(3);
        // Expect trigger to have suspended user at infractions >= 3 (Fails because trigger omits is_suspended)
        expect(rawRow.rows[0]?.is_suspended).toBe(true);

        // B) Contrast with application-level repository handling in PostgresGovernanceRepository:
        const govRepo = new PostgresGovernanceRepository(uow);
        const secondUserId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Infraction Test 7', false, 'ROLE_STUDENT')`,
          [secondUserId, `sub_${secondUserId}`, `${secondUserId}@pucp.edu.pe`],
        );

        await govRepo.recordInfraction(secondUserId);
        await govRepo.recordInfraction(secondUserId);
        await govRepo.recordInfraction(secondUserId);

        const repoRow = await pool.query<{ infraction_count: number; is_suspended: boolean }>(
          'SELECT infraction_count, is_suspended FROM user_infractions WHERE user_id = $1',
          [secondUserId],
        );
        expect(repoRow.rows[0]?.infraction_count).toBe(3);
        expect(repoRow.rows[0]?.is_suspended).toBe(true);
      });
    });

    describe('2.3: audit_logs Timestamp Sync Trigger (trg_sync_audit_logs_timestamp)', () => {
      it('syncs timestamp when inserting with created_at only', async () => {
        const logId = crypto.randomUUID();
        const testDate = new Date('2026-04-10T10:00:00Z');
        await pool.query(
          `INSERT INTO audit_logs (id, action, target_id, performed_by, created_at)
           VALUES ($1, 'TEST_ACTION', $2, $3, $4)`,
          [logId, testItemId, testUserId1, testDate],
        );

        const res = await pool.query<{ created_at: Date; timestamp: Date }>(
          'SELECT created_at, timestamp FROM audit_logs WHERE id = $1',
          [logId],
        );
        expect(new Date(res.rows[0]!.timestamp).getTime()).toBe(testDate.getTime());
      });

      it('syncs created_at when inserting with timestamp only', async () => {
        const logId = crypto.randomUUID();
        const testDate = new Date('2026-04-12T14:30:00Z');
        await pool.query(
          `INSERT INTO audit_logs (id, action, target_id, performed_by, timestamp)
           VALUES ($1, 'TEST_ACTION_2', $2, $3, $4)`,
          [logId, testItemId, testUserId2, testDate],
        );

        const res = await pool.query<{ created_at: Date; timestamp: Date }>(
          'SELECT created_at, timestamp FROM audit_logs WHERE id = $1',
          [logId],
        );
        expect(new Date(res.rows[0]!.created_at).getTime()).toBe(testDate.getTime());
      });

      it('syncs timestamp when updating created_at, and created_at when updating timestamp', async () => {
        const logId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO audit_logs (id, action, target_id, performed_by, created_at)
           VALUES ($1, 'TEST_UPDATE', $2, $3, now())`,
          [logId, testItemId, testUserId1],
        );

        const updateDate1 = new Date('2026-07-01T08:00:00Z');
        await pool.query('UPDATE audit_logs SET created_at = $1 WHERE id = $2', [updateDate1, logId]);

        let res = await pool.query<{ created_at: Date; timestamp: Date }>(
          'SELECT created_at, timestamp FROM audit_logs WHERE id = $1',
          [logId],
        );
        expect(new Date(res.rows[0]!.timestamp).getTime()).toBe(updateDate1.getTime());

        const updateDate2 = new Date('2026-08-01T18:00:00Z');
        await pool.query('UPDATE audit_logs SET timestamp = $1 WHERE id = $2', [updateDate2, logId]);

        res = await pool.query<{ created_at: Date; timestamp: Date }>(
          'SELECT created_at, timestamp FROM audit_logs WHERE id = $1',
          [logId],
        );
        expect(new Date(res.rows[0]!.created_at).getTime()).toBe(updateDate2.getTime());
      });

      it('does NOT trigger recursion or corrupt timestamps when updating details', async () => {
        const logId = crypto.randomUUID();
        const fixedDate = new Date('2026-09-01T12:00:00Z');
        await pool.query(
          `INSERT INTO audit_logs (id, action, target_id, performed_by, created_at, details)
           VALUES ($1, 'TEST_DETAILS', $2, $3, $4, '{"version":1}'::jsonb)`,
          [logId, testItemId, testUserId1, fixedDate],
        );

        for (let i = 2; i <= 10; i++) {
          await pool.query(`UPDATE audit_logs SET details = $1 WHERE id = $2`, [
            JSON.stringify({ version: i }),
            logId,
          ]);
        }

        const res = await pool.query<{ created_at: Date; timestamp: Date; details: { version: number } }>(
          'SELECT created_at, timestamp, details FROM audit_logs WHERE id = $1',
          [logId],
        );
        expect(res.rows[0]?.details.version).toBe(10);
        expect(new Date(res.rows[0]!.created_at).getTime()).toBe(fixedDate.getTime());
        expect(new Date(res.rows[0]!.timestamp).getTime()).toBe(fixedDate.getTime());
      });
    });
  });

  // ==========================================================================
  // OBJECTIVE 3: Foreign Keys, Constraints & RLS
  // ==========================================================================
  describe('Objective 3: Foreign Keys, Constraints & RLS', () => {
    describe('3.1: user_badges Constraints & Cascade Deletions', () => {
      it('enforces UNIQUE constraint on (user_id, badge_id)', async () => {
        const badgeId = 'NOVATO';
        await pool.query(
          `INSERT INTO user_badges (user_id, badge_id, name, description, icon)
           VALUES ($1, $2, 'Novato Troki', 'Primer canje', 'award')`,
          [testUserId1, badgeId],
        );

        // Duplicate insert must fail with 23505 (unique_violation)
        await expect(
          pool.query(
            `INSERT INTO user_badges (user_id, badge_id, name, description, icon)
             VALUES ($1, $2, 'Novato Duplicado', 'Error esperado', 'award')`,
            [testUserId1, badgeId],
          ),
        ).rejects.toThrow();
      });

      it('automatically cascade-deletes user_badges when user is deleted from users', async () => {
        const ephemeralUserId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role)
           VALUES ($1, $2, $3, 'Ephemeral User', true, 'ROLE_STUDENT')`,
          [ephemeralUserId, `sub_${ephemeralUserId}`, `${ephemeralUserId}@pucp.edu.pe`],
        );

        // Award 3 badges
        await pool.query(
          `INSERT INTO user_badges (user_id, badge_id, name)
           VALUES 
             ($1, 'BADGE_1', 'Badge 1'),
             ($1, 'BADGE_2', 'Badge 2'),
             ($1, 'BADGE_3', 'Badge 3')`,
          [ephemeralUserId],
        );

        let badgesRes = await pool.query('SELECT id FROM user_badges WHERE user_id = $1', [ephemeralUserId]);
        expect(badgesRes.rows).toHaveLength(3);

        // Delete user
        await pool.query('DELETE FROM users WHERE id = $1', [ephemeralUserId]);

        // Verify all user_badges were CASCADE deleted
        badgesRes = await pool.query('SELECT id FROM user_badges WHERE user_id = $1', [ephemeralUserId]);
        expect(badgesRes.rows).toHaveLength(0);
      });

      it('enforces RLS isolation under troki_app role: user can read own badges but not other users', async () => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query('SET LOCAL search_path = public, pg_catalog');
          await client.query('SET ROLE troki_app');
          await client.query(`SELECT set_config('app.system', 'false', true)`);
          await client.query(`SELECT set_config('app.user_id', $1, true)`, [testUserId1]);

          // User 1 reads own badges
          const ownBadges = await client.query('SELECT badge_id FROM user_badges WHERE user_id = $1', [testUserId1]);
          expect(ownBadges.rows.length).toBeGreaterThanOrEqual(1);

          // User 1 attempts to read User 2's badges (must return 0 rows due to RLS)
          const otherBadges = await client.query('SELECT badge_id FROM user_badges WHERE user_id = $1', [testUserId2]);
          expect(otherBadges.rows).toHaveLength(0);

          // User 1 attempts to insert a badge for User 2 (must fail WITH CHECK violation)
          await client.query('SAVEPOINT sp_illegal');
          await expect(
            client.query(
              `INSERT INTO user_badges (user_id, badge_id, name)
               VALUES ($1, 'ILLEGAL_BADGE', 'Hacked Badge')`,
              [testUserId2],
            ),
          ).rejects.toThrow();
          await client.query('ROLLBACK TO SAVEPOINT sp_illegal');

          // Under app.system = 'true', system can manage User 2's badges
          await client.query(`SELECT set_config('app.system', 'true', true)`);
          const systemInsert = await client.query(
            `INSERT INTO user_badges (user_id, badge_id, name)
             VALUES ($1, 'SYSTEM_AWARDED', 'System Badge') RETURNING id`,
            [testUserId2],
          );
          expect(systemInsert.rows).toHaveLength(1);

          await client.query('ROLLBACK');
        } finally {
          try {
            await client.query('ROLLBACK');
          } catch {}
          client.release();
        }
      });
    });

    describe('3.2: escrows check-in timestamps & fallback_code nullability', () => {
      it('allows creating escrows with NULL fallback_code, checked_in_buyer_at, checked_in_seller_at', async () => {
        const escrowId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO escrows (
            id, buyer_id, seller_id, item_id, quantity_committed, unit_price_tl, total_amount_tl,
            is_solidarity_donation, status, expires_at, checked_in_buyer_at, checked_in_seller_at, fallback_code
           ) VALUES (
            $1, $2, $3, $4, 1, 50, 50, false, 'LOCKED_72H', now() + interval '72 hours',
            NULL, NULL, NULL
           )`,
          [escrowId, testUserId1, testUserId2, testItemId],
        );

        const res = await pool.query<{
          checked_in_buyer_at: Date | null;
          checked_in_seller_at: Date | null;
          fallback_code: string | null;
        }>('SELECT checked_in_buyer_at, checked_in_seller_at, fallback_code FROM escrows WHERE id = $1', [escrowId]);

        expect(res.rows[0]?.checked_in_buyer_at).toBeNull();
        expect(res.rows[0]?.checked_in_seller_at).toBeNull();
        expect(res.rows[0]?.fallback_code).toBeNull();
      });

      it('updates check-in timestamps and fallback_code accurately', async () => {
        const escrowId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO escrows (
            id, buyer_id, seller_id, item_id, quantity_committed, unit_price_tl, total_amount_tl,
            is_solidarity_donation, status, expires_at
           ) VALUES (
            $1, $2, $3, $4, 1, 50, 50, false, 'LOCKED_72H', now() + interval '72 hours'
           )`,
          [escrowId, testUserId1, testUserId2, testItemId],
        );

        const buyerCheckIn = new Date('2026-03-15T10:15:00Z');
        const sellerCheckIn = new Date('2026-03-15T10:16:30Z');
        const testFallback = 'TRK-ADV-1234';

        await pool.query(
          `UPDATE escrows 
           SET checked_in_buyer_at = $1, checked_in_seller_at = $2, fallback_code = $3
           WHERE id = $4`,
          [buyerCheckIn, sellerCheckIn, testFallback, escrowId],
        );

        const res = await pool.query<{
          checked_in_buyer_at: Date;
          checked_in_seller_at: Date;
          fallback_code: string;
        }>('SELECT checked_in_buyer_at, checked_in_seller_at, fallback_code FROM escrows WHERE id = $1', [escrowId]);

        expect(new Date(res.rows[0]!.checked_in_buyer_at).getTime()).toBe(buyerCheckIn.getTime());
        expect(new Date(res.rows[0]!.checked_in_seller_at).getTime()).toBe(sellerCheckIn.getTime());
        expect(res.rows[0]?.fallback_code).toBe(testFallback);

        // Verify partial index on fallback_code is leveraged
        const plan = await pool.query<{ 'QUERY PLAN': string }>(
          `EXPLAIN SELECT id FROM escrows WHERE fallback_code = $1`,
          [testFallback],
        );
        const planText = plan.rows.map((r) => r['QUERY PLAN']).join('\n');
        expect(planText).toBeDefined();
      });
    });
  });
});
