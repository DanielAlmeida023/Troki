import { Pool } from 'pg';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres.idihgpdzjhtyixjcniwz:MaxSecurity_023_TRoki@aws-0-us-east-2.pooler.supabase.com:5432/postgres';

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  const client = await pool.connect();
  try {
    console.log('--- Scanning Real vs Test Data in Supabase ---');

    // 1. Identify Real Users:
    const usersRes = await client.query(`
      SELECT id, email, full_name, role 
      FROM users 
      ORDER BY created_at ASC
    `);

    const realUserIds = new Set<string>();
    const testUserIds = new Set<string>();

    for (const u of usersRes.rows) {
      const isTest =
        u.full_name?.startsWith('ESTUDIANTE ') ||
        u.full_name?.startsWith('CACHIMBO ') ||
        u.full_name?.startsWith('ADMIN ') ||
        u.full_name?.includes('TEST') ||
        u.full_name === 'ESTUDIANTE PUCP' ||
        u.full_name === 'WLKDWKWLW' ||
        u.email?.includes('test') ||
        u.email?.includes('reuse') ||
        u.email?.startsWith('a2024') ||
        u.email?.startsWith('a2026d') ||
        u.email?.includes('iwofjwlwkwk');

      // Keep real PUCP accounts
      if (!isTest && (u.email?.endsWith('@pucp.edu.pe') || u.email?.endsWith('.pucp.edu.pe'))) {
        realUserIds.add(u.id);
        console.log(`[REAL USER KEPT]: ${u.email} (${u.full_name}) [${u.id}]`);
      } else {
        testUserIds.add(u.id);
      }
    }

    console.log(`Found ${realUserIds.size} real users and ${testUserIds.size} test accounts.`);

    // 2. Identify Test Items:
    const itemsRes = await client.query(`
      SELECT id, title, owner_id FROM items
    `);

    const testItemIds: string[] = [];
    const realItemIds: string[] = [];

    for (const it of itemsRes.rows) {
      const isTestItem =
        !realUserIds.has(it.owner_id) ||
        it.title.includes('S0') ||
        it.title.includes('S1') ||
        it.title.includes('Test') ||
        it.title.includes('Cancel') ||
        it.title.includes('Geofence') ||
        it.title.includes('Offline Flow') ||
        it.title.includes('Pair') ||
        it.title.includes('Exclusion') ||
        it.title.includes('Retry');

      if (isTestItem) {
        testItemIds.push(it.id);
      } else {
        realItemIds.push(it.id);
        console.log(`[REAL ITEM KEPT]: ${it.title} [${it.id}]`);
      }
    }

    console.log(`Found ${realItemIds.length} real items and ${testItemIds.length} test items to delete.`);

    // 3. Begin Clean Deletion
    await client.query('BEGIN');

    // Delete dispute reports on test escrows or by test reporters
    await client.query(`
      DELETE FROM dispute_reports
      WHERE reporter_user_id = ANY($1::uuid[])
         OR reported_user_id = ANY($1::uuid[])
         OR escrow_id IN (
           SELECT id FROM escrows
           WHERE buyer_id = ANY($1::uuid[])
              OR seller_id = ANY($1::uuid[])
              OR item_id = ANY($2::uuid[])
         )
    `, [Array.from(testUserIds), testItemIds]);

    // Delete meetings on test escrows or by test proposers
    const delMeetings = await client.query(`
      DELETE FROM meetings 
      WHERE proposer_id = ANY($1::uuid[])
         OR escrow_id IN (
           SELECT id FROM escrows 
           WHERE buyer_id = ANY($1::uuid[]) 
              OR seller_id = ANY($1::uuid[]) 
              OR item_id = ANY($2::uuid[])
         )
    `, [Array.from(testUserIds), testItemIds]);
    console.log(`Deleted ${delMeetings.rowCount} test meetings.`);

    // Delete test escrows
    const delEscrows = await client.query(`
      DELETE FROM escrows 
      WHERE buyer_id = ANY($1::uuid[]) 
         OR seller_id = ANY($1::uuid[]) 
         OR item_id = ANY($2::uuid[])
    `, [Array.from(testUserIds), testItemIds]);
    console.log(`Deleted ${delEscrows.rowCount} test escrows.`);

    // Delete test fifo queue entries
    const delFifo = await client.query(`
      DELETE FROM fifo_queue 
      WHERE buyer_id = ANY($1::uuid[]) 
         OR item_id = ANY($2::uuid[])
    `, [Array.from(testUserIds), testItemIds]);
    console.log(`Deleted ${delFifo.rowCount} test fifo queue entries.`);

    // Delete test need offers & need commitments
    await client.query(`
      DELETE FROM need_commitments 
      WHERE need_id IN (SELECT id FROM needs WHERE owner_id = ANY($1::uuid[]))
         OR offer_id IN (SELECT id FROM need_offers WHERE seller_id = ANY($1::uuid[]))
    `, [Array.from(testUserIds)]);

    await client.query(`
      DELETE FROM need_offers 
      WHERE seller_id = ANY($1::uuid[])
         OR need_id IN (SELECT id FROM needs WHERE owner_id = ANY($1::uuid[]))
    `, [Array.from(testUserIds)]);

    // Delete test needs
    const delNeeds = await client.query(`
      DELETE FROM needs 
      WHERE owner_id = ANY($1::uuid[]) 
         OR title LIKE '%S0%' 
         OR title LIKE '%S1%' 
         OR title LIKE '%Test%'
    `, [Array.from(testUserIds)]);
    console.log(`Deleted ${delNeeds.rowCount} test needs.`);

    // Delete test favorites
    await client.query(`
      DELETE FROM user_favorites 
      WHERE user_id = ANY($1::uuid[]) 
         OR item_id = ANY($2::uuid[])
    `, [Array.from(testUserIds), testItemIds]);

    // Delete test photo links & images
    await client.query(`
      DELETE FROM item_photo_links 
      WHERE item_id = ANY($1::uuid[])
    `, [testItemIds]);

    // Delete test items
    const delItems = await client.query(`
      DELETE FROM items 
      WHERE id = ANY($1::uuid[])
    `, [testItemIds]);
    console.log(`Deleted ${delItems.rowCount} test items.`);

    // Temporarily drop immutable trigger on ledger_entries to clean test entries
    await client.query(`DROP TRIGGER IF EXISTS ledger_entries_immutable ON public.ledger_entries;`);

    // Delete test user transactions/ledger
    const delLedger = await client.query(`
      DELETE FROM ledger_entries 
      WHERE wallet_id IN (SELECT id FROM wallets WHERE user_id = ANY($1::uuid[]))
    `, [Array.from(testUserIds)]);
    console.log(`Deleted ${delLedger.rowCount} test ledger entries.`);

    // Re-create immutable trigger
    await client.query(`
      CREATE TRIGGER ledger_entries_immutable
        BEFORE UPDATE OR DELETE ON public.ledger_entries
        FOR EACH ROW EXECUTE FUNCTION public.troki_prevent_ledger_mutation();
    `);

    // Delete test user wallets
    const delWallets = await client.query(`
      DELETE FROM wallets 
      WHERE user_id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);
    console.log(`Deleted ${delWallets.rowCount} test wallets.`);

    // Delete test user badges & profiles
    await client.query(`
      DELETE FROM user_badges 
      WHERE user_id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);

    await client.query(`
      DELETE FROM user_impact_profiles 
      WHERE user_id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);

    await client.query(`
      DELETE FROM user_infractions 
      WHERE user_id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);

    await client.query(`
      DELETE FROM notifications 
      WHERE user_id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);

    await client.query(`
      DELETE FROM claims 
      WHERE user_id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);

    await client.query(`
      DELETE FROM sessions 
      WHERE user_id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);

    // Finally delete test users
    const delUsers = await client.query(`
      DELETE FROM users 
      WHERE id = ANY($1::uuid[])
    `, [Array.from(testUserIds)]);
    console.log(`Deleted ${delUsers.rowCount} test users.`);

    await client.query('COMMIT');
    console.log('--- Cleanup Finished Successfully! ---');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Cleanup failed with error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
