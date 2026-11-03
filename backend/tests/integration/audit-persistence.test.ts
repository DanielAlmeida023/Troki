import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { testDatabase } from '../helpers/database.js';
import { migrateAll } from '../../src/shared/db/migrate.js';
import { loadMigrations } from '../../src/shared/db/migration-files.js';
import { PostgresUnitOfWork } from '../../src/shared/db/supabase-admin.js';
import { PostgresSearchRepository } from '../../src/modules/search/infrastructure/PostgresSearchRepository.js';
import { searchSchema } from '../../src/shared/contracts/marketplace-contracts.js';

describe('Auditoría: migración sin pérdida, relaciones y búsqueda real', () => {
  let database: Awaited<ReturnType<typeof testDatabase>>;
  let uow: PostgresUnitOfWork;
  const owner = randomUUID();
  const other = randomUUID();
  const sessionHash = 'existing-session';
  async function item(title: string, description = '', ownerId = owner) {
    const id = randomUUID();
    const now = new Date();
    await database.pool.query(
      `INSERT INTO items(id,owner_id,title,description,category,condition,specs,operational_checklist,unit_price_tl,is_solidarity_donation,preferred_safe_point,quantity_total,quantity_available,created_at,last_activity_at,expires_at)
      VALUES($1,$2,$3,$4,'BATAS','BUENO','{"size":"M"}','{"functional":true,"safe":true,"clean":true}',36,false,'TINKUY',1,1,$5,$5,$6)`,
      [id, ownerId, title, description, now, new Date(now.getTime() + 86400000)],
    );
    return id;
  }
  beforeAll(async () => {
    database = await testDatabase({ initialOnly: true });
    await database.pool.query(
      `INSERT INTO users(id,google_sub,email,full_name,is_freshman) VALUES($1,'old-user','old@pucp.edu.pe','Existing User',false),($2,'other-user','other@pucp.edu.pe','Other User',false)`,
      [owner, other],
    );
    await database.pool.query(
      'INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,$3)',
      [sessionHash, owner, new Date(Date.now() + 86400000)],
    );
    uow = new PostgresUnitOfWork(database.pool);
  });
  afterAll(async () => {
    await database?.stop();
  });
  it('actualiza una base v1 con datos sin reescribirla y es repetible', async () => {
    const original = (
      await database.pool.query<{ checksum: string }>(
        'SELECT checksum FROM schema_migrations WHERE version=1',
      )
    ).rows[0]!.checksum;
    await migrateAll(database.pool, await loadMigrations());
    await migrateAll(database.pool, await loadMigrations());
    expect((await database.pool.query('SELECT id FROM users WHERE id=$1', [owner])).rowCount).toBe(
      1,
    );
    expect(
      (
        await database.pool.query(
          'SELECT oidc_token_hash,oidc_expires_at FROM sessions WHERE token_hash=$1',
          [sessionHash],
        )
      ).rows[0],
    ).toEqual({ oidc_token_hash: null, oidc_expires_at: null });
    expect(
      (await database.pool.query('SELECT checksum FROM schema_migrations WHERE version=1')).rows[0]!
        .checksum,
    ).toBe(original);
    const currentMigrations = await loadMigrations();
    expect(
      (
        await database.pool.query('SELECT version FROM schema_migrations ORDER BY version')
      ).rows.map((r) => r.version),
    ).toEqual(currentMigrations.map((m) => m.version));
  });
  it('falla atómicamente una migración y no oculta ni registra el cambio parcial', async () => {
    const migrations = await loadMigrations();
    const nextVersion = migrations[migrations.length - 1]!.version + 1;
    await expect(
      migrateAll(database.pool, [
        ...migrations,
        {
          version: nextVersion,
          sql: 'CREATE TABLE audit_partial(id integer); SELECT no_such_audit_function();',
        },
      ]),
    ).rejects.toMatchObject({ code: '42883' });
    expect(
      (await database.pool.query("SELECT to_regclass('public.audit_partial') AS relation")).rows[0]!
        .relation,
    ).toBeNull();
    expect(
      (await database.pool.query('SELECT version FROM schema_migrations WHERE version=$1', [nextVersion])).rowCount,
    ).toBe(0);
    await expect(migrateAll(database.pool, [migrations[1]!, migrations[0]!])).rejects.toThrow(
      'ascendentes',
    );
  });
  it('rechaza enlazar una foto ajena aunque se omita la validación de repositorio', async () => {
    const itemId = await item('Bata propia');
    const imageId = randomUUID();
    await database.pool.query(
      'INSERT INTO item_images(id,owner_id,storage_key,size_bytes) VALUES($1,$2,$3,100)',
      [imageId, other, `${imageId}.webp`],
    );
    await expect(
      uow.run({ userId: owner }, (tx) =>
        tx.query('INSERT INTO item_photo_links(item_id,image_id,position) VALUES($1,$2,0)', [
          itemId,
          imageId,
        ]),
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });
  it('rechaza compromisos enlazados a una necesidad distinta de la oferta', async () => {
    const needA = randomUUID();
    const needB = randomUUID();
    const offer = randomUUID();
    const now = new Date();
    for (const id of [needA, needB])
      await database.pool.query(
        `INSERT INTO needs(id,owner_id,title,description,category,specs,preferred_safe_point,quantity_needed,quantity_pending,created_at,expires_at) VALUES($1,$2,'Necesito bata','','BATAS','{"size":"M"}','TINKUY',1,1,$3,$4)`,
        [id, owner, now, new Date(now.getTime() + 86400000)],
      );
    await database.pool.query(
      `INSERT INTO need_offers(id,need_id,seller_id,quantity_offered,condition,specs,operational_checklist,unit_price_tl,is_solidarity_donation,created_at) VALUES($1,$2,$3,1,'BUENO','{"size":"M"}','{"functional":true,"safe":true,"clean":true}',36,false,$4)`,
      [offer, needA, other, now],
    );
    await expect(
      database.pool.query(
        "INSERT INTO need_commitments(escrow_id,need_id,offer_id,quantity,status,created_at) VALUES($1,$2,$3,1,'COMMITTED',$4)",
        [randomUUID(), needB, offer, now],
      ),
    ).rejects.toMatchObject({ code: '23503' });
  });
  it('busca erratas de una palabra en descripciones largas sin depender de su longitud', async () => {
    const id = await item(
      'Calculadora científica',
      Array.from({ length: 30 }, (_, i) => `Información académica del material número ${i}`).join(
        ' ',
      ),
    );
    const found = await uow.run({}, (tx) =>
      new PostgresSearchRepository(tx, new Date()).items(searchSchema.parse({ q: 'calcladora' })),
    );
    expect(found.data.map((v) => (v as { id: string }).id)).toContain(id);
  });
  it('interpreta % y _ literalmente y no los convierte en un filtro universal', async () => {
    await item('Título normal sin símbolos');
    for (const q of ['%', '_']) {
      const found = await uow.run({}, (tx) =>
        new PostgresSearchRepository(tx, new Date()).items(searchSchema.parse({ q })),
      );
      expect(found.total).toBe(0);
    }
    const literal = await item('Bata al 100%');
    const result = await uow.run({}, (tx) =>
      new PostgresSearchRepository(tx, new Date()).items(searchSchema.parse({ q: '%' })),
    );
    expect(result.data.map((v) => (v as { id: string }).id)).toEqual([literal]);
  });
  it('conserva el error SQL original si también falla ROLLBACK y descarta la conexión rota', async () => {
    await expect(
      uow.run({ system: true }, async (tx) => {
        const pid = (await tx.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!
          .pid;
        return Promise.all([
          tx.query('SELECT pg_sleep(10)'),
          database.pool.query('SELECT pg_terminate_backend($1)', [pid]),
        ]);
      }),
    ).rejects.toMatchObject({ code: '57P01' });
    expect(
      await uow.run(
        {},
        async (tx) => (await tx.query<{ ok: number }>('SELECT 1 AS ok')).rows[0]!.ok,
      ),
    ).toBe(1);
  });
  it('admite un Punto Seguro autorizado nuevo sin modificar enums del cliente', async () => {
    await database.pool.query(
      "INSERT INTO safe_points(code,label) VALUES('BIBLIOTECA','Biblioteca')",
    );
    const id = await item('Bata en biblioteca');
    await database.pool.query("UPDATE items SET preferred_safe_point='BIBLIOTECA' WHERE id=$1", [
      id,
    ]);
    const result = await uow.run({}, (tx) =>
      new PostgresSearchRepository(tx, new Date()).items(
        searchSchema.parse({ preferredSafePoint: 'BIBLIOTECA' }),
      ),
    );
    expect(result.data.map((value) => (value as { id: string }).id)).toEqual([id]);
  });
  it('proyecta solo publicaciones públicas aunque el llamador pida fechas pasadas o contexto interno', async () => {
    const paused = await item('privado pausado');
    const expired = await item('privado caducado');
    const empty = await item('privado agotado');
    await database.pool.query("UPDATE items SET status='PAUSED' WHERE id=$1", [paused]);
    await database.pool.query("UPDATE items SET expires_at=now()-interval '1 second' WHERE id=$1", [
      expired,
    ]);
    await database.pool.query(
      'UPDATE items SET quantity_available=0,quantity_reserved=1 WHERE id=$1',
      [empty],
    );
    const result = await uow.run({ system: true }, (tx) =>
      new PostgresSearchRepository(tx, new Date('2000-01-01')).items(
        searchSchema.parse({ q: 'privado' }),
      ),
    );
    expect(result.data).toEqual([]);
    const fields = await uow.run({}, (tx) =>
      new PostgresSearchRepository(tx, new Date()).items(searchSchema.parse({})),
    );
    for (const row of fields.data) {
      expect(row).not.toHaveProperty('email');
      expect(row).not.toHaveProperty('full_name');
      expect(row).not.toHaveProperty('google_sub');
    }
    for (const role of ['anon', 'authenticated']) {
      const permissions = await database.pool.query<{ allowed: boolean }>(
        "SELECT has_function_privilege($1,'troki_search.catalog_page(text,timestamptz,text,text,text,text,text,integer,integer,integer,integer,integer)','EXECUTE') AS allowed",
        [role],
      );
      expect(permissions.rows[0]!.allowed).toBe(false);
    }
    await expect(
      uow.run({}, (tx) =>
        tx.query(
          "SELECT troki_search.catalog_page('users',now(),'',NULL,NULL,NULL,NULL,NULL,NULL,NULL,20,0)",
        ),
      ),
    ).rejects.toMatchObject({ code: '22023' });
    await expect(
      uow.run({}, (tx) =>
        tx.query(
          "SELECT troki_search.catalog_page('items',now(),'',NULL,NULL,NULL,NULL,NULL,NULL,NULL,100000,0)",
        ),
      ),
    ).rejects.toMatchObject({ code: '22023' });
  });
  it('no resuelve ayudantes privilegiados desde un esquema público sombreado', async () => {
    await database.pool
      .query(`CREATE FUNCTION public.unaccent(regdictionary,text) RETURNS text LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'shadow unaccent executed'; END $$;
      CREATE FUNCTION public.word_similarity(text,text) RETURNS real LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'shadow similarity executed'; END $$;`);
    try {
      const result = await uow.run({}, (tx) =>
        new PostgresSearchRepository(tx, new Date()).items(searchSchema.parse({ q: 'calcladora' })),
      );
      expect(result.total).toBeGreaterThan(0);
      expect(
        (await database.pool.query("SELECT rolbypassrls FROM pg_roles WHERE rolname='troki_app'"))
          .rows[0]!.rolbypassrls,
      ).toBe(false);
      expect(
        (
          await database.pool.query(
            "SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='public.items'::regclass",
          )
        ).rows[0],
      ).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
    } finally {
      await database.pool.query(
        'DROP FUNCTION public.unaccent(regdictionary,text); DROP FUNCTION public.word_similarity(text,text)',
      );
    }
  });
  it('ejecuta realmente los índices GIN dentro de la proyección restringida para artículos y necesidades', async () => {
    await database.pool.query(
      `INSERT INTO items(owner_id,title,description,category,condition,specs,operational_checklist,unit_price_tl,is_solidarity_donation,preferred_safe_point,quantity_total,quantity_available,created_at,last_activity_at,expires_at)
      SELECT $1,'Material genérico '||n,'Contenido académico común de muestra '||n,'BATAS','BUENO','{"size":"M"}','{"functional":true,"safe":true,"clean":true}',36,false,'TINKUY',1,1,now(),now(),now()+interval '1 day' FROM generate_series(1,4000) n`,
      [owner],
    );
    const target = await item('Calculadora científica');
    await database.pool.query(
      `INSERT INTO needs(owner_id,title,description,category,specs,preferred_safe_point,quantity_needed,quantity_pending,created_at,expires_at)
      SELECT $1,'Necesidad genérica '||n,'Contenido académico común de muestra '||n,'BATAS','{"size":"M"}','TINKUY',1,1,now(),now()+interval '1 day' FROM generate_series(1,4000) n`,
      [owner],
    );
    await database.pool.query(
      `INSERT INTO needs(owner_id,title,description,category,specs,preferred_safe_point,quantity_needed,quantity_pending,created_at,expires_at)
      VALUES($1,'Calculadora científica solicitada','','BATAS','{"size":"M"}','TINKUY',1,1,now(),now()+interval '1 day')`,
      [owner],
    );
    // Flush the bulk fixture's GIN pending lists and collect planner statistics.
    await database.pool.query('VACUUM ANALYZE items');
    await database.pool.query('VACUUM ANALYZE needs');
    const client = await database.pool.connect();
    const plans: string[] = [];
    const capture = (notice: { message?: string }) => {
      if (notice.message) plans.push(notice.message);
    };
    client.on('notice', capture);
    try {
      await client.query("LOAD 'auto_explain'");
      await client.query('BEGIN');
      await client.query(
        'SET LOCAL auto_explain.log_min_duration=0; SET LOCAL auto_explain.log_nested_statements=on; SET LOCAL auto_explain.log_format=json; SET LOCAL auto_explain.log_level=notice; SET LOCAL enable_seqscan=off',
      );
      await client.query('SET LOCAL ROLE troki_app');
      for (const kind of ['items', 'needs']) {
        const result = await client.query<{ result: { data: { id: string }[] } }>(
          'SELECT troki_search.catalog_page($1,now(),$2,NULL,NULL,NULL,NULL,NULL,NULL,NULL,20,0) AS result',
          [kind, 'calcladora'],
        );
        expect(result.rows[0]!.result.data.length).toBeGreaterThan(0);
        if (kind === 'items')
          expect(result.rows[0]!.result.data.map((row) => row.id)).toContain(target);
      }
    } finally {
      await client.query('ROLLBACK');
      client.removeListener('notice', capture);
      client.release();
    }
    const output = plans.join('\n');
    expect(output).toMatch(/"Index Name":\s*"items_trgm"/);
    expect(output).toMatch(/"Index Name":\s*"needs_trgm"/);
    await mkdir('test-results', { recursive: true });
    await writeFile(
      'test-results/search-gin-plan.json',
      JSON.stringify(
        plans
          .filter((plan) => plan.includes('plan:\n{'))
          .map((plan) => JSON.parse(plan.slice(plan.indexOf('{')))),
        null,
        2,
      ),
    );
  });
});
