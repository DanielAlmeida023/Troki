import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { IdentityAuthService, hashSecret } from '../../src/modules/auth/IdentityAuthService.js';
import { PostgresUnitOfWork } from '../../src/shared/db/supabase-admin.js';
import { testDatabase } from '../helpers/database.js';
import { migrateAll } from '../../src/shared/db/migrate.js';
import { loadMigrations } from '../../src/shared/db/migration-files.js';
import { ImageService } from '../../src/modules/catalog/ImageService.js';
describe('Credencial bearer OIDC revocable sobre PostgreSQL', () => {
  let database: Awaited<ReturnType<typeof testDatabase>>;
  let service: IdentityAuthService;
  let db: PostgresUnitOfWork;
  const base = new Date();
  const clock = {
    value: base,
    now() {
      return this.value;
    },
  };
  const year = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    timeZone: 'America/Lima',
  }).format(base);
  let providerExpiry = new Date(base.getTime() + 60000);
  beforeAll(async () => {
    database = await testDatabase();
    await migrateAll(database.pool, await loadMigrations());
    db = new PostgresUnitOfWork(database.pool);
    service = new IdentityAuthService(
      db,
      {
        async verify() {
          return {
            sub: 'academic-sub',
            email: `${year}1234@pucp.edu.pe`,
            name: 'Alumno',
            expiresAt: providerExpiry,
          };
        },
      },
      clock,
    );
  });
  afterAll(async () => {
    await database?.stop();
  });
  it('acepta bearer verificado en callback y conserva el mínimo TTL y solo hashes', async () => {
    const challenge = await service.challenge();
    const session = await service.callback('verified-jwt-1', challenge.secret);
    expect(session.expiresAt).toEqual(providerExpiry);
    expect(await service.authenticate('verified-jwt-1')).toEqual(
      await service.authenticate(session.token),
    );
    const rows = await database.pool.query(
      'SELECT token_hash,oidc_token_hash,oidc_expires_at FROM sessions',
    );
    expect(rows.rows[0]).toMatchObject({
      token_hash: hashSecret(session.token),
      oidc_token_hash: hashSecret('verified-jwt-1'),
      oidc_expires_at: providerExpiry,
    });
    expect(JSON.stringify(rows.rows)).not.toContain('verified-jwt-1');
    await service.logout('verified-jwt-1');
    await expect(service.authenticate(session.token)).rejects.toMatchObject({ status: 401 });
    await expect(service.authenticate('verified-jwt-1')).rejects.toMatchObject({ status: 401 });
  });
  it('rechaza bearer no registrado, caducidad exacta y expiración entregada por un adaptador inválido', async () => {
    await expect(service.authenticate('jwt-not-registered')).rejects.toMatchObject({ status: 401 });
    const challenge = await service.challenge();
    const session = await service.callback('verified-jwt-2', challenge.secret);
    clock.value = providerExpiry;
    await expect(service.authenticate('verified-jwt-2')).rejects.toMatchObject({ status: 401 });
    await expect(service.authenticate(session.token)).rejects.toMatchObject({ status: 401 });
    const expired = await service.challenge();
    await expect(service.callback('expired-jwt', expired.secret)).rejects.toMatchObject({
      code: 'INVALID_ID_TOKEN',
    });
    clock.value = base;
  });
  it('logout por cookie también revoca el bearer y recalcula elegibilidad con año actual', async () => {
    providerExpiry = new Date(base.getTime() + 120000);
    const challenge = await service.challenge();
    const session = await service.callback('verified-jwt-3', challenge.secret);
    expect(
      await db.run({ userId: session.user.id }, (tx) =>
        service.isFreshmanInTransaction(tx, session.user.id),
      ),
    ).toBe(true);
    clock.value = new Date(`${Number(year) + 1}-01-01T05:00:00Z`);
    expect(
      await db.run({ userId: session.user.id }, (tx) =>
        service.isFreshmanInTransaction(tx, session.user.id),
      ),
    ).toBe(false);
    clock.value = base;
    await service.logout(session.token);
    await expect(service.authenticate('verified-jwt-3')).rejects.toMatchObject({ status: 401 });
    await expect(
      db.run({ system: true }, (tx) =>
        service.isFreshmanInTransaction(tx, '00000000-0000-4000-8000-000000000000'),
      ),
    ).rejects.toMatchObject({ status: 401 });
  });
  it('solo firma una foto privada después de autorizar a su dueño en PostgreSQL', async () => {
    const challenge = await service.challenge();
    const session = await service.callback('verified-jwt-image', challenge.secret);
    let signatures = 0;
    const images = new ImageService(
      db,
      {
        async put() {},
        async read() {
          return Buffer.from('webp');
        },
        async delete() {},
        async createSignedReadUrl(key) {
          signatures++;
          return `https://storage.example/${key}?signed=1`;
        },
      },
      {
        async sanitize() {
          return Buffer.from('webp');
        },
      },
      clock,
    );
    const photo = await images.upload(session.user.id, Buffer.from('raw'));
    await expect(images.resolveRead(photo.id)).rejects.toMatchObject({ status: 404 });
    expect(signatures).toBe(0);
    expect(await images.resolveRead(photo.id, session.user.id)).toEqual({
      signedUrl: expect.stringContaining('?signed=1'),
    });
    expect(signatures).toBe(1);
    const local = new ImageService(
      db,
      {
        async put() {},
        async read() {
          return Buffer.from('webp');
        },
        async delete() {},
      },
      {
        async sanitize() {
          return Buffer.from('webp');
        },
      },
      clock,
    );
    expect(await local.resolveRead(photo.id, session.user.id)).toEqual({
      body: Buffer.from('webp'),
    });
  });
});
