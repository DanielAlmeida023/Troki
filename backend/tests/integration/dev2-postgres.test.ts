import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import crypto from 'node:crypto';
import type pg from 'pg';
import { testDatabase } from '../helpers/database.js';
import { PostgresUnitOfWork } from '../../src/shared/db/supabase-admin.js';
import { PostgresEscrowRepository } from '../../src/modules/escrow/repositories/PostgresEscrowRepository.js';
import { EscrowContract } from '../../src/modules/escrow/domain/EscrowContract.js';
import { EscrowStatus, PredefinedMeetingStatus } from '../../src/shared/contracts/exchange-contracts.js';
import { PostgresMeetingRepository } from '../../src/modules/coordination/repositories/PostgresMeetingRepository.js';
import { MeetingSchedule } from '../../src/modules/coordination/domain/MeetingSchedule.js';
import { PostgresImpactRepository } from '../../src/modules/gamification/repositories/PostgresImpactRepository.js';
import { UserImpactProfile } from '../../src/modules/gamification/domain/ImpactRecord.js';
import { BadgeId, BADGE_DEFINITIONS } from '../../src/modules/gamification/domain/Badge.js';
import { PostgresGovernanceRepository } from '../../src/modules/governance/repositories/PostgresGovernanceRepository.js';
import { AuditLog } from '../../src/modules/governance/domain/AuditLog.js';

describe('PostgreSQL 16 Schema Reconciliation Integration (Milestone 1)', () => {
  let dbHelper: Awaited<ReturnType<typeof testDatabase>>;
  let pool: pg.Pool;
  let uow: PostgresUnitOfWork;

  const buyerId = crypto.randomUUID();
  const sellerId = crypto.randomUUID();
  const itemId = crypto.randomUUID();

  beforeAll(async () => {
    dbHelper = await testDatabase();
    pool = dbHelper.pool;
    uow = new PostgresUnitOfWork(pool);

    // Seed required users and items for foreign keys
    await pool.query(
      `INSERT INTO users (id, google_sub, email, full_name, is_freshman, role, created_at, updated_at)
       VALUES 
         ($1, 'sub_buyer', 'buyer@pucp.edu.pe', 'Comprador PUCP', true, 'ROLE_STUDENT', now(), now()),
         ($2, 'sub_seller', 'seller@pucp.edu.pe', 'Vendedor PUCP', false, 'ROLE_STUDENT', now(), now())`,
      [buyerId, sellerId],
    );

    await pool.query(
      `INSERT INTO items (
        id, owner_id, title, description, category, condition, specs, operational_checklist,
        unit_price_tl, is_solidarity_donation, preferred_safe_point, quantity_total,
        quantity_available, quantity_reserved, quantity_delivered, status,
        created_at, last_activity_at, expires_at
       ) VALUES (
        $1, $2, 'Cálculo Stewart', 'Buen estado', 'LIBROS', 'BUENO', '{}'::jsonb,
        '{"functional":true,"safe":true,"clean":true}'::jsonb, 15, false, 'TINKUY',
        2, 2, 0, 0, 'ACTIVE', now(), now(), now() + interval '30 days'
       )`,
      [itemId, sellerId],
    );
  }, 45000);

  afterAll(async () => {
    await dbHelper?.stop();
  });

  describe('P0-01: Escrows Schema Reconciliation (checked_in_buyer_at, checked_in_seller_at, fallback_code)', () => {
    it('successfully persists and retrieves escrow records with dynamic QR check-ins and fallback code', async () => {
      const escrowRepo = new PostgresEscrowRepository(uow);
      const escrowId = crypto.randomUUID();
      const nowIso = new Date().toISOString();
      const expiresIso = new Date(Date.now() + 72 * 3600000).toISOString();

      const escrow = new EscrowContract({
        id: escrowId,
        buyerId,
        sellerId,
        itemId,
        quantityCommitted: 1,
        unitPriceTL: 15,
        totalAmountTL: 15,
        isSolidarityDonation: false,
        status: EscrowStatus.LOCKED_72H,
        expiresAt: expiresIso,
        createdAt: nowIso,
        updatedAt: nowIso,
        checkedInBuyerAt: nowIso,
        checkedInSellerAt: undefined,
        fallbackCode: 'TRK-987654',
      });

      await escrowRepo.create(escrow);

      const retrieved = await escrowRepo.findById(escrowId);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.id).toBe(escrowId);
      expect(retrieved!.fallbackCode).toBe('TRK-987654');
      expect(retrieved!.checkedInBuyerAt).toBeDefined();
      expect(retrieved!.checkedInSellerAt).toBeUndefined();

      // Verify the partial index on fallback_code is functional
      const directQuery = await pool.query<{ fallback_code: string }>(
        'SELECT fallback_code FROM escrows WHERE fallback_code = $1',
        ['TRK-987654'],
      );
      expect(directQuery.rows).toHaveLength(1);
      expect(directQuery.rows[0]?.fallback_code).toBe('TRK-987654');
    });
  });

  describe('P0-02: Meetings Safe Point Reconciliation (safe_point_id vs safe_point_code sync)', () => {
    it('creates meeting using safe_point_id and automatically synchronizes safe_point_code via trigger', async () => {
      const meetingRepo = new PostgresMeetingRepository(uow);
      const escrowId = crypto.randomUUID();
      const meetingId = crypto.randomUUID();
      const nowIso = new Date().toISOString();
      const scheduledIso = new Date(Date.now() + 86400000).toISOString();

      // Create an escrow for this meeting
      await pool.query(
        `INSERT INTO escrows (id, buyer_id, seller_id, item_id, quantity_committed, unit_price_tl, total_amount_tl, is_solidarity_donation, status, expires_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 1, 15, 15, false, 'LOCKED_72H', now() + interval '72 hours', now(), now())`,
        [escrowId, buyerId, sellerId, itemId],
      );

      const meeting = new MeetingSchedule({
        id: meetingId,
        escrowId,
        safePointId: 'TINKUY',
        scheduledAt: scheduledIso,
        proposerId: buyerId,
        buyerStatus: PredefinedMeetingStatus.STATUS_ON_WAY,
        sellerStatus: PredefinedMeetingStatus.STATUS_ON_WAY,
        isConfirmed: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      await meetingRepo.create(meeting);

      const retrieved = await meetingRepo.findById(meetingId);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.safePointId).toBe('TINKUY');

      // Verify trigger synchronized safe_point_code in the DB row
      const dbRow = await pool.query<{ safe_point_id: string; safe_point_code: string }>(
        'SELECT safe_point_id, safe_point_code FROM meetings WHERE id = $1',
        [meetingId],
      );
      expect(dbRow.rows[0]?.safe_point_id).toBe('TINKUY');
      expect(dbRow.rows[0]?.safe_point_code).toBe('TINKUY');

      // Verify reverse synchronization when updating safe_point_code directly
      await pool.query('UPDATE meetings SET safe_point_code = $1, safe_point_id = NULL WHERE id = $2', [
        'PABELLON_Z',
        meetingId,
      ]);
      const updatedRow = await pool.query<{ safe_point_id: string; safe_point_code: string }>(
        'SELECT safe_point_id, safe_point_code FROM meetings WHERE id = $1',
        [meetingId],
      );
      expect(updatedRow.rows[0]?.safe_point_id).toBe('PABELLON_Z');
      expect(updatedRow.rows[0]?.safe_point_code).toBe('PABELLON_Z');
    });
  });

  describe('P0-03: User Badges Relational Table Persistence', () => {
    it('persists badges into public.user_badges and retrieves profile with mapped badges', async () => {
      const impactRepo = new PostgresImpactRepository(uow);
      const profile = UserImpactProfile.createDefault(buyerId);
      profile.totalExchanges = 5;
      profile.cachimboExchanges = 2;
      profile.totalCo2eSavedKg = 12.5;
      profile.totalWaterSavedLiters = 250;
      profile.totalWasteDivertedKg = 3.2;

      const def1 = BADGE_DEFINITIONS[BadgeId.NOVATO];
      const def2 = BADGE_DEFINITIONS[BadgeId.MENTOR_CACHIMBO];
      profile.badges.set(BadgeId.NOVATO, {
        id: BadgeId.NOVATO,
        name: def1.name,
        description: def1.description,
        icon: def1.icon,
        awardedAt: new Date().toISOString(),
      });
      profile.badges.set(BadgeId.MENTOR_CACHIMBO, {
        id: BadgeId.MENTOR_CACHIMBO,
        name: def2.name,
        description: def2.description,
        icon: def2.icon,
        awardedAt: new Date().toISOString(),
      });

      await impactRepo.saveUserProfile(profile);

      const retrieved = await impactRepo.getUserProfile(buyerId);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.totalExchanges).toBe(5);
      expect(retrieved!.totalCo2eSavedKg).toBe(12.5);
      expect(retrieved!.badges.size).toBe(2);
      expect(retrieved!.badges.has(BadgeId.NOVATO)).toBe(true);
      expect(retrieved!.badges.has(BadgeId.MENTOR_CACHIMBO)).toBe(true);

      // Verify table user_badges contains the relational rows
      const dbBadges = await pool.query<{ badge_id: string; name: string }>(
        'SELECT badge_id, name FROM user_badges WHERE user_id = $1 ORDER BY badge_id',
        [buyerId],
      );
      expect(dbBadges.rows).toHaveLength(2);
      expect(dbBadges.rows.map((r) => r.badge_id)).toEqual(['MENTOR_CACHIMBO', 'NOVATO']);
    });
  });

  describe('P0-04: Governance Audit Logs & User Infractions Reconciliation', () => {
    it('persists audit logs with created_at synchronized with timestamp', async () => {
      const govRepo = new PostgresGovernanceRepository(uow);
      const logId = crypto.randomUUID();
      const historicalIso = new Date('2026-01-15T10:00:00.000Z').toISOString();

      const log = new AuditLog({
        id: logId,
        action: 'ESCROW_COMPLETED',
        targetId: itemId,
        performedBy: buyerId,
        details: { amountTL: 15, rating: 5 },
        timestamp: historicalIso,
      });

      await govRepo.saveAuditLog(log);

      const dbLog = await pool.query<{ id: string; created_at: Date; timestamp: Date }>(
        'SELECT id, created_at, timestamp FROM audit_logs WHERE id = $1',
        [logId],
      );
      expect(dbLog.rows).toHaveLength(1);
      expect(dbLog.rows[0]?.created_at).toBeDefined();
      expect(dbLog.rows[0]?.timestamp).toBeDefined();
      // Non-self-certifying: Assert exact historical timestamp parity across both columns
      expect(new Date(dbLog.rows[0]!.created_at).getTime()).toBe(new Date(historicalIso).getTime());
      expect(new Date(dbLog.rows[0]!.timestamp).getTime()).toBe(new Date(historicalIso).getTime());

      // Reverse verification: Insert with timestamp only and verify created_at sync
      const reverseLogId = crypto.randomUUID();
      const reverseIso = new Date('2026-02-20T16:45:00.000Z').toISOString();
      await pool.query(
        `INSERT INTO audit_logs (id, action, target_id, performed_by, details, timestamp)
         VALUES ($1, 'REVERSE_TEST', $2, $3, '{}'::jsonb, $4)`,
        [reverseLogId, itemId, buyerId, reverseIso],
      );
      const reverseDbLog = await pool.query<{ id: string; created_at: Date; timestamp: Date }>(
        'SELECT id, created_at, timestamp FROM audit_logs WHERE id = $1',
        [reverseLogId],
      );
      expect(new Date(reverseDbLog.rows[0]!.created_at).getTime()).toBe(new Date(reverseIso).getTime());
      expect(new Date(reverseDbLog.rows[0]!.timestamp).getTime()).toBe(new Date(reverseIso).getTime());
    });

    it('records infractions, synchronizes infraction_count/infractions_count, and sets is_suspended at >= 3', async () => {
      const govRepo = new PostgresGovernanceRepository(uow);
      const targetUserId = sellerId;

      // Initial count should be 0
      const initialCount = await govRepo.getInfractionsCount(targetUserId);
      expect(initialCount).toBe(0);

      // Record 1st infraction
      const count1 = await govRepo.recordInfraction(targetUserId);
      expect(count1).toBe(1);

      const row = await pool.query<{
        infraction_count: number;
        infractions_count: number;
        is_suspended: boolean;
        updated_at: Date;
        last_infraction_at: Date;
      }>('SELECT * FROM user_infractions WHERE user_id = $1', [targetUserId]);

      expect(row.rows[0]?.infraction_count).toBe(1);
      expect(row.rows[0]?.infractions_count).toBe(1);
      expect(row.rows[0]?.is_suspended).toBe(false);

      // Record 2nd infraction
      const count2 = await govRepo.recordInfraction(targetUserId);
      expect(count2).toBe(2);

      // Record 3rd infraction (should trigger suspension is_suspended = true)
      const count3 = await govRepo.recordInfraction(targetUserId);
      expect(count3).toBe(3);

      const suspendedRow = await pool.query<{
        infraction_count: number;
        infractions_count: number;
        is_suspended: boolean;
      }>('SELECT infraction_count, infractions_count, is_suspended FROM user_infractions WHERE user_id = $1', [
        targetUserId,
      ]);

      expect(suspendedRow.rows[0]?.infraction_count).toBe(3);
      expect(suspendedRow.rows[0]?.infractions_count).toBe(3);
      expect(suspendedRow.rows[0]?.is_suspended).toBe(true);

      const finalCount = await govRepo.getInfractionsCount(targetUserId);
      expect(finalCount).toBe(3);
    });
  });
});

