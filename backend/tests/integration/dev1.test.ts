import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { createHandler } from '../../src/http/handler.js';
import { testClient, serveTestHandler } from '../helpers/http.js';
import { createContainer, type Container } from '../../src/core/container.js';
import { MockEscrowService, MockWalletService } from '../../src/core/integration-adapters.js';
import {
  CategoryEnum,
  EscrowStatus,
  ItemCondition,
  type AcceptNeedOfferEscrowDTO,
} from '../../src/shared/contracts/exchange-contracts.js';
import type { SqlClient } from '../../src/shared/db/unit-of-work.js';
import { AppError } from '../../src/shared/contracts/error-contracts.js';
import {
  createItemSchema,
  publishNeedSchema,
  submitOfferSchema,
} from '../../src/shared/contracts/marketplace-contracts.js';
import { migrate } from '../../src/shared/db/migrate.js';
import { testDatabase } from '../helpers/database.js';
import type { Item } from '../../src/modules/catalog/domain/entities/Item.js';
import type { Need } from '../../src/modules/needs/domain/entities/Need.js';
import type { NeedOffer } from '../../src/modules/needs/domain/entities/NeedOffer.js';
import { createRuntime } from '../../src/runtime.js';
class TransactionalFakeEscrow extends MockEscrowService {
  reject = false;
  throwAfterWrite = false;
  override forTransaction(tx: SqlClient) {
    const create = this.createFromNeedOffer.bind(this);
    const rejected = () => this.reject;
    const throws = () => this.throwAfterWrite;
    return {
      ...this,
      createFromItemRequest: this.createFromItemRequest.bind(this),
      getEscrowState: this.getEscrowState.bind(this),
      async createFromNeedOffer(dto: AcceptNeedOfferEscrowDTO) {
        const result = await create(dto);
        await tx.query('INSERT INTO test_escrows(id,offer_id,quantity) VALUES($1,$2,$3)', [
          result.escrowId,
          dto.offerId,
          dto.acceptedQuantity,
        ]);
        if (throws()) throw new AppError(422, 'INSUFFICIENT_FUNDS', 'Saldo insuficiente.');
        return rejected()
          ? { ...result, success: false, errorMessage: 'Saldo insuficiente.' }
          : result;
      },
    };
  }
}
describe('Dev 1: API y persistencia PostgreSQL 16 real', () => {
  let database: Awaited<ReturnType<typeof testDatabase>>;
  let app: ReturnType<typeof testClient>;
  let c: Container;
  const escrow = new TransactionalFakeEscrow();
  const bytes = new Map<string, Buffer>();
  const clock = {
    value: new Date(),
    now() {
      return this.value;
    },
  };
  const initial = clock.value;
  type Login = { id: string; cookie: string; csrf: string; token: string };
  let buyer: Login;
  let seller: Login;
  let outsider: Login;
  async function login(email: string): Promise<Login> {
    const challenge = await app.inject({ method: 'POST', url: '/api/v1/auth/challenge' });
    expect(challenge.statusCode).toBe(200);
    const authCookie = challenge.cookies.map((v) => `${v.name}=${v.value}`).join('; ');
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/callback',
      headers: { cookie: authCookie },
      payload: { idToken: email, csrfToken: challenge.json().csrfToken },
    });
    expect(response.statusCode, response.body).toBe(200);
    const token = response.cookies.find((v) => v.name === 'troki_session')!.value;
    return {
      id: response.json().user.id,
      cookie: `troki_session=${token}`,
      csrf: response.json().csrfToken,
      token,
    };
  }
  const headers = (u: Login) => ({ cookie: u.cookie, 'x-csrf-token': u.csrf });
  async function image(owner: Login) {
    const id = randomUUID();
    await database.pool.query(
      'INSERT INTO item_images(id,owner_id,storage_key,size_bytes) VALUES($1,$2,$3,100)',
      [id, owner.id, `${id}.webp`],
    );
    return id;
  }
  async function item(owner = seller, overrides: Record<string, unknown> = {}): Promise<Item> {
    const input = createItemSchema.parse({
      title: 'Bata laboratorio química',
      category: 'BATAS',
      condition: 'EXCELENTE',
      specs: { size: 'M' },
      operationalChecklist: { functional: true, safe: true, clean: true },
      quantityTotal: 3,
      preferredSafePoint: 'TINKUY',
      imageIds: [await image(owner)],
      ...overrides,
    });
    return c.catalog.create(owner.id, input);
  }
  async function need(qty = 3, owner = buyer): Promise<Need> {
    return c.needs.publish(
      owner.id,
      publishNeedSchema.parse({
        title: 'Necesito batas de laboratorio',
        category: 'BATAS',
        specs: { size: 'M' },
        preferredSafePoint: 'TINKUY',
        quantityNeeded: qty,
      }),
    );
  }
  async function offer(n: Need, qty = 1, donation = false, owner = seller): Promise<NeedOffer> {
    return c.needs.submitOffer(
      owner.id,
      n.id,
      submitOfferSchema.parse({
        quantityOffered: qty,
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: donation,
      }),
    );
  }
  beforeAll(async () => {
    database = await testDatabase();
    await database.pool.query(
      'CREATE TABLE test_escrows(id uuid PRIMARY KEY,offer_id uuid UNIQUE,quantity integer); ALTER TABLE test_escrows ENABLE ROW LEVEL SECURITY; GRANT ALL ON test_escrows TO troki_app; CREATE POLICY test_access ON test_escrows TO troki_app USING(true) WITH CHECK(true)',
    );
    c = createContainer({
      pool: database.pool,
      googleClientId: 'test',
      clock,
      escrow,
      wallet: new MockWalletService(40),
      storage: {
        async put(k, b) {
          bytes.set(k, b);
        },
        async read(k) {
          return bytes.get(k)!;
        },
        async delete(k) {
          bytes.delete(k);
        },
      },
      identity: {
        async verify(email) {
          if (email === 'invalid') throw new AppError(401, 'INVALID_ID_TOKEN', 'Invalid');
          return { sub: email, email, name: 'Alumno de prueba' };
        },
      },
    });
    app = testClient(
      createHandler({
        container: c,
        secureCookies: false,
        origin: 'http://localhost:3000',
        cronSecret: 'test-secret-12345678901234567890123',
      }),
    );
    const year = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      timeZone: 'America/Lima',
    }).format(initial);
    buyer = await login(`${year}1234@pucp.edu.pe`);
    seller = await login('regular@pucp.edu.pe');
    outsider = await login('otro@pucp.edu.pe');
  });
  afterAll(async () => {
    await app?.close();
    await database?.stop();
  });
  it('usa PostgreSQL 16, migraciones idempotentes y detecta alteración', async () => {
    expect((await database.pool.query('SHOW server_encoding')).rows[0].server_encoding).toBe(
      'UTF8',
    );
    expect((await database.pool.query('SHOW server_version')).rows[0].server_version).toMatch(
      /^16\./,
    );
    await migrate(database.pool, database.sql);
    await expect(migrate(database.pool, database.sql + '\n--changed')).rejects.toThrow(
      'modificada',
    );
  });
  it('persiste texto Unicode completo', async () => {
    const unicode = await item(seller, {
      title: 'Bata química ♻️',
      description: 'Material reutilizable 記号',
    });
    expect((await c.catalog.get(unicode.id)).title).toBe('Bata química ♻️');
    expect((await c.catalog.get(unicode.id)).description).toContain('記号');
  });
  it('sesiones persistidas, perfil privado, CSRF, origen y logout revocable', async () => {
    const me = await app.inject({ url: '/api/v1/auth/me', headers: { cookie: buyer.cookie } });
    expect(me.json().user).toMatchObject({ id: buyer.id, is_freshman: true, role: 'ROLE_STUDENT' });
    const denied = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { cookie: buyer.cookie },
    });
    expect(denied.statusCode).toBe(403);
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/api/v1/auth/logout',
          headers: { ...headers(buyer), origin: 'https://evil.example' },
        })
      ).statusCode,
    ).toBe(403);
    const transient = await login('logout@pucp.edu.pe');
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/api/v1/auth/logout',
          headers: headers(transient),
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (await app.inject({ url: '/api/v1/auth/me', headers: { cookie: transient.cookie } }))
        .statusCode,
    ).toBe(401);
    expect(
      (await database.pool.query('SELECT token_hash FROM sessions')).rows.every(
        (r) => r.token_hash !== buyer.token,
      ),
    ).toBe(true);
    const replay = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/callback',
      headers: { cookie: 'troki_auth_challenge=madeup' },
      payload: { idToken: 'invalid', csrfToken: 'madeup' },
    });
    expect(replay.statusCode).toBe(401);
  });
  it('consume el desafío una vez, conserva identidad y rechaza desafío caducado', async () => {
    const challenge = await c.auth.challenge();
    const first = await c.auth.callback('identity@pucp.edu.pe', challenge.secret);
    await expect(c.auth.callback('identity@pucp.edu.pe', challenge.secret)).rejects.toMatchObject({
      status: 401,
    });
    const next = await c.auth.challenge();
    expect((await c.auth.callback('identity@pucp.edu.pe', next.secret)).user.id).toBe(
      first.user.id,
    );
    const expired = await c.auth.challenge();
    clock.value = new Date(initial.getTime() + 600001);
    await expect(c.auth.callback('identity@pucp.edu.pe', expired.secret)).rejects.toMatchObject({
      status: 401,
    });
    clock.value = initial;
  });
  it('procesa foto con EXIF a WebP <300 KB sin metadatos y comprueba acceso', async () => {
    const jpeg = await sharp({
      create: { width: 100, height: 100, channels: 3, background: '#c44' },
    })
      .withExif({ IFD0: { Artist: 'PRIVATE NAME' }, IFD3: { GPSLatitudeRef: 'N' } })
      .jpeg()
      .toBuffer();
    expect((await sharp(jpeg).metadata()).exif).toBeDefined();
    const boundary = 'troki-test-boundary';
    const multipart = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="photo.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`,
      ),
      jpeg,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/items/images',
      headers: { ...headers(seller), 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: multipart,
    });
    expect(response.statusCode, response.body).toBe(201);
    expect(response.json().sizeBytes).toBeLessThan(300000);
    const owned = await app.inject({
      url: response.json().url,
      headers: { cookie: seller.cookie },
    });
    expect(owned.statusCode).toBe(200);
    const metadata = await sharp(owned.rawPayload).metadata();
    expect(metadata.format).toBe('webp');
    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
    expect(metadata.icc).toBeUndefined();
    expect((await app.inject({ url: response.json().url })).statusCode).toBe(404);
    const i = await item(seller, { imageIds: [response.json().id] });
    expect((await app.inject({ url: response.json().url })).statusCode).toBe(200);
    await c.catalog.pause(seller.id, i.id);
    expect((await app.inject({ url: response.json().url })).statusCode).toBe(404);
    await expect(c.images.upload(seller.id, Buffer.from('not-an-image'))).rejects.toMatchObject({
      status: 422,
    });
    const storedBeforeFailure = bytes.size;
    await expect(c.images.upload(randomUUID(), jpeg)).rejects.toMatchObject({ code: '23503' });
    expect(bytes.size).toBe(storedBeforeFailure);
  });
  it('crea, consulta, edita, pausa y reactiva un artículo mediante HTTP', async () => {
    const body = {
      title: 'Libro de cálculo vectorial',
      category: 'LIBROS',
      condition: 'BUENO',
      specs: { format: 'FISICO' },
      operationalChecklist: { functional: true, safe: true, clean: true },
      quantityTotal: 2,
      preferredSafePoint: 'CIA',
      imageIds: [await image(seller)],
    };
    const create = await app.inject({
      method: 'POST',
      url: '/api/v1/items',
      headers: headers(seller),
      payload: body,
    });
    expect(create.statusCode, create.body).toBe(201);
    const id = create.json().id;
    expect(create.json().unit_price_tl).toBe(36);
    expect((await app.inject({ url: `/api/v1/items/${id}` })).statusCode).toBe(200);
    // RLS hides rows from UPDATE by non-owners before the service can lock them.
    expect(
      (
        await app.inject({
          method: 'PATCH',
          url: `/api/v1/items/${id}`,
          headers: headers(outsider),
          payload: { title: 'Ataque' },
        })
      ).statusCode,
    ).toBe(404);
    const edit = await app.inject({
      method: 'PATCH',
      url: `/api/v1/items/${id}`,
      headers: headers(seller),
      payload: {
        title: 'Libro revisado',
        description: 'Edición física',
        specs: { format: 'ANILLADO' },
        condition: 'FUNCIONAL',
        operationalChecklist: { functional: true, safe: true, clean: true },
        preferredSafePoint: 'TINKUY',
        quantityTotal: 4,
        customPriceTL: 28,
        imageIds: [await image(seller)],
      },
    });
    expect(edit.statusCode, edit.body).toBe(200);
    expect(edit.json()).toMatchObject({ unit_price_tl: 28, quantity_available: 4 });
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/v1/items/${id}/pause`,
          headers: headers(seller),
        })
      ).statusCode,
    ).toBe(204);
    expect((await app.inject({ url: `/api/v1/items/${id}` })).statusCode).toBe(404);
    expect(
      (
        await app.inject({
          method: 'PATCH',
          url: `/api/v1/items/${id}`,
          headers: headers(seller),
          payload: { status: 'ACTIVE' },
        })
      ).statusCode,
    ).toBe(200);
    // Intento de eliminación por usuario ajeno -> rechazado (403 o 404 por RLS)
    const outsiderDel = await app.inject({
      method: 'DELETE',
      url: `/api/v1/items/${id}`,
      headers: headers(outsider),
    });
    expect([403, 404]).toContain(outsiderDel.statusCode);
    // Eliminación exitosa por el autor si no fue solicitado -> 204
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/v1/items/${id}`,
          headers: headers(seller),
        })
      ).statusCode,
    ).toBe(204);
    // Ya no existe -> 404
    expect((await app.inject({ url: `/api/v1/items/${id}` })).statusCode).toBe(404);
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/api/v1/items',
          headers: headers(seller),
          payload: { ...body, ownerId: outsider.id },
        })
      ).statusCode,
    ).toBe(422);
  });
  it('rechaza fotos ajenas/reutilizadas y permite donación solo a 0 TL', async () => {
    await expect(item(seller, { imageIds: [await image(outsider)] })).rejects.toMatchObject({
      code: 'INVALID_IMAGES',
    });
    const i = await item();
    await expect(item(seller, { imageIds: i.image_ids })).rejects.toMatchObject({
      code: 'IMAGE_ALREADY_USED',
    });
    const donated = await item(seller, { isSolidarityDonation: true });
    expect(donated.unit_price_tl).toBe(0);
    await expect(
      item(seller, { isSolidarityDonation: true, customPriceTL: 1 }),
    ).rejects.toMatchObject({ code: 'PRICE_OUTSIDE_BAND' });
    expect(
      (await c.catalog.patch(seller.id, donated.id, { isSolidarityDonation: false })).unit_price_tl,
    ).toBe(45);
  });
  it('reservas y restitución concurrentes preservan el stock', async () => {
    const i = await item(seller, { quantityTotal: 3 });
    const results = await Promise.allSettled(
      [1, 2, 3, 4].map(() =>
        c.db.run({ system: true }, (tx: SqlClient) => c.catalog.reserveInTransaction(tx, i.id, 1)),
      ),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect(await c.catalog.checkStockAvailability(i.id, 1)).toEqual({
      isAvailable: false,
      currentStock: 0,
    });
    await expect(c.catalog.patch(seller.id, i.id, { customPriceTL: 40 })).rejects.toMatchObject({
      code: 'ACTIVE_RESERVATIONS',
    });
    await c.catalog.pause(seller.id, i.id);
    await c.catalog.restoreStockOnCancellation(i.id, 1);
    await c.db.run({ system: true }, (tx: SqlClient) => c.catalog.completeInTransaction(tx, i.id, 2));
    const updated = await c.catalog.get(i.id, seller.id);
    expect(updated).toMatchObject({
      quantity_total: 3,
      quantity_available: 1,
      quantity_reserved: 0,
      quantity_delivered: 2,
    });
    await expect(c.catalog.patch(seller.id, i.id, { quantityTotal: 1 })).rejects.toMatchObject({
      code: 'INVALID_STOCK',
    });
    await expect(c.catalog.restoreStockOnCancellation(i.id, 1)).rejects.toMatchObject({
      code: 'STOCK_CONFLICT',
    });
    await expect(c.catalog.checkStockAvailability(i.id, 0)).rejects.toMatchObject({ status: 422 });
  });
  it('RLS aísla perfiles, fotos y publicaciones pausadas sin filtros de aplicación', async () => {
    for (const role of ['anon', 'authenticated']) {
      const permissions = await database.pool.query<{ can_read: boolean; can_truncate: boolean }>(
        "SELECT has_table_privilege($1,'public.items','SELECT') AS can_read, has_table_privilege($1,'public.items','TRUNCATE') AS can_truncate",
        [role],
      );
      expect(permissions.rows[0]).toEqual({ can_read: false, can_truncate: false });
    }
    const paused = await item();
    await c.catalog.pause(seller.id, paused.id);
    const visible = await c.db.run({ userId: outsider.id }, async (tx: SqlClient) => ({
      users: (await tx.query('SELECT id,email FROM users')).rows,
      items: (await tx.query('SELECT id FROM items WHERE id=$1', [paused.id])).rows,
      photos: (await tx.query('SELECT id FROM item_images WHERE owner_id=$1', [seller.id])).rows,
    }));
    expect(visible.users).toHaveLength(1);
    expect(visible.users[0]!.id).toBe(outsider.id);
    expect(visible.items).toEqual([]);
    expect(visible.photos).toEqual([]);
    await expect(
      c.db.run({ userId: outsider.id }, (tx: SqlClient) =>
        tx.query(
          "INSERT INTO users(google_sub,email,full_name,is_freshman) VALUES('forged','forged@pucp.edu.pe','Forged',true)",
        ),
      ),
    ).rejects.toMatchObject({ code: '42501' });
  });
  it('publica necesidad sin billetera y ofrece cobertura parcial mediante HTTP', async () => {
    const published = await app.inject({
      method: 'POST',
      url: '/api/v1/needs',
      headers: headers(buyer),
      payload: {
        title: 'Necesito batas M',
        category: 'BATAS',
        specs: { size: 'M' },
        preferredSafePoint: 'TINKUY',
        quantityNeeded: 3,
      },
    });
    expect(published.statusCode, published.body).toBe(201);
    const id = published.json().id;
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/needs/${id}/offers`,
      headers: headers(seller),
      payload: {
        quantityOffered: 1,
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
      },
    });
    expect(response.statusCode, response.body).toBe(201);
    const accepted = await app.inject({
      method: 'POST',
      url: '/api/v1/needs/accept-offer',
      headers: headers(buyer),
      payload: { needId: id, offerId: response.json().id, acceptedQuantity: 1 },
    });
    expect(accepted.statusCode, accepted.body).toBe(200);
    expect(accepted.json().need).toMatchObject({
      quantity_pending: 2,
      quantity_committed: 1,
      quantity_received: 0,
    });
    expect(
      (
        await app.inject({ url: `/api/v1/needs/${id}/offers`, headers: { cookie: buyer.cookie } })
      ).json().data,
    ).toHaveLength(1);
    expect((await app.inject({ url: '/api/v1/needs' })).statusCode).toBe(200);
    expect((await app.inject({ url: `/api/v1/needs/${id}` })).statusCode).toBe(200);
  });
  it('la aceptación es idempotente y concurrente sin sobrecompromiso', async () => {
    const n = await need(3);
    const a = await offer(n, 2);
    const b = await offer(n, 2, false, outsider);
    const results = await Promise.allSettled(
      [a, b].map((o) =>
        c.needs.acceptOffer(buyer.id, true, { needId: n.id, offerId: o.id, acceptedQuantity: 2 }),
      ),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const success = results.find((r) => r.status === 'fulfilled')!;
    if (success.status !== 'fulfilled') throw new Error('No success');
    const winner = results[0]?.status === 'fulfilled' ? a : b;
    expect(
      (
        await c.needs.acceptOffer(buyer.id, true, {
          needId: n.id,
          offerId: winner.id,
          acceptedQuantity: 2,
        })
      ).escrowId,
    ).toBe(success.value.escrowId);
    expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
      quantity_needed: 3,
      quantity_pending: 1,
      quantity_committed: 2,
    });
    await expect(offer(await c.needs.get(n.id, buyer.id), 2)).rejects.toMatchObject({
      code: 'EXCESS_QUANTITY',
    });
  });
  it('rollback abarca Escrow y cantidades tanto ante rechazo como excepción', async () => {
    for (const mode of ['reject', 'throw'] as const) {
      const n = await need();
      const o = await offer(n);
      escrow.reject = mode === 'reject';
      escrow.throwAfterWrite = mode === 'throw';
      await expect(
        c.needs.acceptOffer(buyer.id, true, { needId: n.id, offerId: o.id, acceptedQuantity: 1 }),
      ).rejects.toMatchObject({ status: 422 });
      expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
        quantity_pending: 3,
        quantity_committed: 0,
      });
      expect(
        (await database.pool.query('SELECT * FROM test_escrows WHERE offer_id=$1', [o.id]))
          .rowCount,
      ).toBe(0);
      escrow.reject = false;
      escrow.throwAfterWrite = false;
    }
  });
  it('restituye o liquida cantidades exactamente una vez dentro de la transacción de Dev 2', async () => {
    const n = await need(2);
    const o = await offer(n, 2);
    const accepted = await c.needs.acceptOffer(buyer.id, true, {
      needId: n.id,
      offerId: o.id,
      acceptedQuantity: 2,
    });
    await expect(
      c.db.run({ system: true }, async (tx: SqlClient) => {
        await c.needs.settleInTransaction(tx, accepted.escrowId!, 'CANCELLED');
        throw new AppError(422, 'TEST_LEDGER_FAILURE', 'Simulated ledger failure');
      }),
    ).rejects.toMatchObject({ code: 'TEST_LEDGER_FAILURE' });
    expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
      quantity_pending: 0,
      quantity_committed: 2,
    });
    await Promise.all(
      [1, 2].map(() =>
        c.db.run({ system: true }, (tx: SqlClient) =>
          c.needs.settleInTransaction(tx, accepted.escrowId!, 'CANCELLED'),
        ),
      ),
    );
    expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
      quantity_pending: 2,
      quantity_committed: 0,
      quantity_received: 0,
    });
    await expect(
      c.db.run({ system: true }, (tx: SqlClient) =>
        c.needs.settleInTransaction(tx, accepted.escrowId!, 'COMPLETED'),
      ),
    ).rejects.toMatchObject({ code: 'CONFLICTING_SETTLEMENT' });
    const second = await offer(n, 2);
    const complete = await c.needs.acceptOffer(buyer.id, true, {
      needId: n.id,
      offerId: second.id,
      acceptedQuantity: 2,
    });
    await c.db.run({ system: true }, (tx: SqlClient) =>
      c.needs.settleInTransaction(tx, complete.escrowId!, 'COMPLETED'),
    );
    expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
      status: 'FULFILLED',
      quantity_pending: 0,
      quantity_committed: 0,
      quantity_received: 2,
    });
  });
  it('rechaza autoofertas, tallas incompatibles, cantidades excesivas y donaciones a regulares', async () => {
    const n = await need();
    await expect(offer(n, 1, false, buyer)).rejects.toMatchObject({ code: 'SELF_OFFER' });
    await expect(
      c.needs.submitOffer(
        seller.id,
        n.id,
        submitOfferSchema.parse({
          quantityOffered: 1,
          condition: 'BUENO',
          specs: { size: 'L' },
          operationalChecklist: { functional: true, safe: true, clean: true },
        }),
      ),
    ).rejects.toMatchObject({ code: 'SPEC_MISMATCH' });
    const regularNeed = await need(1, outsider);
    const donation = await offer(regularNeed, 1, true);
    await expect(
      c.needs.acceptOffer(outsider.id, false, {
        needId: regularNeed.id,
        offerId: donation.id,
        acceptedQuantity: 1,
      }),
    ).rejects.toMatchObject({ code: 'FRESHMAN_REQUIRED' });
    const gift = await offer(n, 1, true);
    expect(
      (
        await c.needs.acceptOffer(buyer.id, true, {
          needId: n.id,
          offerId: gift.id,
          acceptedQuantity: 1,
        })
      ).status,
    ).toBe(EscrowStatus.LOCKED_72H);
  });
  it('caduca a los 60 días, no antes, y conserva compromisos activos', async () => {
    const i = await item();
    const n = await need();
    const o = await offer(n);
    const a = await c.needs.acceptOffer(buyer.id, true, {
      needId: n.id,
      offerId: o.id,
      acceptedQuantity: 1,
    });
    clock.value = new Date(initial.getTime() + 59 * 86400000);
    await c.expiry.run();
    expect((await c.catalog.get(i.id, seller.id)).status).toBe('ACTIVE');
    clock.value = new Date(initial.getTime() + 60 * 86400000);
    const result = await c.expiry.run();
    expect(result.itemsExpired).toBeGreaterThan(0);
    expect((await c.catalog.get(i.id, seller.id)).status).toBe('EXPIRED');
    expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
      status: 'EXPIRED',
      quantity_committed: 1,
    });
    await c.db.run({ system: true }, (tx: SqlClient) =>
      c.needs.settleInTransaction(tx, a.escrowId!, 'CANCELLED'),
    );
    expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
      status: 'EXPIRED',
      quantity_pending: 3,
      quantity_committed: 0,
    });
    expect((await c.expiry.run()).itemsExpired).toBe(0);
    clock.value = initial;
    // The worker correctly removed all sessions at the advanced clock time.
    const year = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      timeZone: 'America/Lima',
    }).format(initial);
    buyer = await login(`${year}1234@pucp.edu.pe`);
    seller = await login('regular@pucp.edu.pe');
    outsider = await login('otro@pucp.edu.pe');
  });
  it('pagina 10 publicaciones con total real, sin propias ni duplicados y conserva filtros', async () => {
    const q = 'paginacion' + randomUUID().replaceAll('-', '');
    for (let i = 0; i < 21; i++) await item(seller, {title: q + ' ' + i, isSolidarityDonation: i === 20});
    for (let i = 0; i < 3; i++) await item(buyer, {title: q + ' propia ' + i});
    const read = async (page: number, filter = '') => {
      const response = await app.inject({url: '/api/v1/search/items?q=' + q + '&pageSize=10&page=' + page + filter, headers: {cookie: buyer.cookie}});
      expect(response.statusCode, response.body).toBe(200);
      return response.json();
    };
    const pages = await Promise.all([read(1), read(2), read(3)]);
    expect(pages.map(p => p.data.length)).toEqual([10, 10, 1]);
    expect(pages.map(p => p.total)).toEqual([21, 21, 21]);
    const rows = pages.flatMap(p => p.data);
    expect(new Set(rows.map(row => row.id)).size).toBe(21);
    expect(rows.every(row => row.owner_id !== buyer.id)).toBe(true);
    expect((await read(4)).data).toHaveLength(0);
    expect((await read(1, '&category=BATAS')).total).toBe(21);
    expect((await read(1, '&category=LIBROS')).total).toBe(0);
    expect((await read(1, '&maxTL=0')).total).toBe(1);
    const anonymous = await app.inject({url: '/api/v1/search/items?q=' + q + '&pageSize=10'});
    expect(anonymous.json().total).toBe(24);
  });
  it('búsqueda tolera tildes y errores, combina filtros y usa saldo disponible', async () => {
    await item(seller, {
      title: 'Química experimental singular',
      customPriceTL: 40,
      preferredSafePoint: 'CIA',
    });
    await item(seller, {
      title: 'Química experimental singular',
      customPriceTL: 50,
      preferredSafePoint: 'CIA',
    });
    const search = await app.inject({
      url: '/api/v1/search/items?q=quimica&category=BATAS&condition=EXCELENTE&size=M&preferredSafePoint=CIA&minTL=39&maxTL=51&affordable=true&pageSize=1',
      headers: { cookie: buyer.cookie },
    });
    expect(search.statusCode, search.body).toBe(200);
    expect(search.json().total).toBe(1);
    expect(search.json().data[0]!.unit_price_tl).toBe(40);
    expect(JSON.stringify(search.json())).not.toContain('@pucp.edu.pe');
    const typo = await app.inject({
      url: '/api/v1/search/items?q=quimca%20experimental%20singular',
    });
    expect(typo.json().total).toBe(2);
    expect((await app.inject({ url: '/api/v1/search/items?affordable=true' })).statusCode).toBe(
      401,
    );
    expect((await app.inject({ url: '/api/v1/search/items?minTL=100&maxTL=10' })).statusCode).toBe(
      422,
    );
    expect((await app.inject({ url: '/api/v1/search/categories' })).json().data).toHaveLength(6);
    expect(
      (await app.inject({ url: '/api/v1/search/needs?category=BATAS&size=M' })).statusCode,
    ).toBe(200);
    expect((await app.inject({ url: '/api/v1/search/needs?minTL=0' })).statusCode).toBe(400);
  });
  it('tasación HTTP, simulación y errores RFC 7807 sin filtrar SQL', async () => {
    const calculate = await app.inject({
      method: 'POST',
      url: '/api/v1/valuation/calculate',
      payload: { category: CategoryEnum.BATAS, condition: ItemCondition.BUENO },
    });
    expect(calculate.json().unitPriceTL).toBe(36);
    const simulate = await app.inject({
      method: 'POST',
      url: '/api/v1/valuation/simulate',
      payload: { category: 'BATAS' },
    });
    expect(simulate.json().scenarios).toHaveLength(3);
    const error = await app.inject({ url: '/api/v1/items/not-a-uuid' });
    expect(error.statusCode).toBe(422);
    expect(error.headers['content-type']).toContain('application/problem+json');
    expect(error.json()).toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 422,
      instance: '/api/v1/items/not-a-uuid',
    });
    expect((await app.inject({ url: '/missing' })).statusCode).toBe(404);
    expect((await app.inject({ url: '/api/v1/internal/expire' })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          url: '/api/v1/internal/expire',
          headers: { authorization: 'Bearer test-secret-12345678901234567890123' },
        })
      ).statusCode,
    ).toBe(200);
    expect((await app.inject({ url: '/health' })).json().status).toBe('ok');
  });
  it('arranca por TCP, recupera datos en otra instancia y devuelve 503 si Dev 2 no está conectado', async () => {
    const n = await need();
    const o = await offer(n);
    const names = [
      'DATABASE_URL',
      'GOOGLE_CLIENT_ID',
      'APP_ORIGIN',
      'INTEGRATION_MODE',
      'STORAGE_DRIVER',
      'NODE_ENV',
      'CRON_SECRET',
    ] as const;
    const saved = Object.fromEntries(names.map((key) => [key, process.env[key]]));
    Object.assign(process.env, {
      DATABASE_URL: database.url,
      GOOGLE_CLIENT_ID: 'test',
      APP_ORIGIN: 'http://localhost:3000',
      INTEGRATION_MODE: 'unavailable',
      STORAGE_DRIVER: 'local',
      NODE_ENV: 'test',
    });
    delete process.env.CRON_SECRET;
    let runtime: Awaited<ReturnType<typeof createRuntime>> | undefined;
    let server: Awaited<ReturnType<typeof serveTestHandler>> | undefined;
    try {
      runtime = await createRuntime();
      server = await serveTestHandler(runtime.handler);
      const address = server.address;
      const response = await fetch(`${address}/api/v1/search/categories`);
      expect(response.status).toBe(200);
      expect((await response.json()).data).toHaveLength(6);
      expect((await runtime.container.auth.authenticate(buyer.token)).id).toBe(buyer.id);
      await expect(
        runtime.container.needs.acceptOffer(buyer.id, true, {
          needId: n.id,
          offerId: o.id,
          acceptedQuantity: 1,
        }),
      ).rejects.toMatchObject({ status: 503, code: 'ESCROW_NOT_CONFIGURED' });
      const affordable = await fetch(`${address}/api/v1/search/items?affordable=true`, {
        headers: { Authorization: `Bearer ${buyer.token}` },
      });
      expect(affordable.status).toBe(503);
      expect((await affordable.json()).code).toBe('WALLET_NOT_CONFIGURED');
      expect(await c.needs.get(n.id, buyer.id)).toMatchObject({
        quantity_pending: 3,
        quantity_committed: 0,
      });
    } finally {
      await server?.close();
      await runtime?.close();
      for (const key of names) {
        if (saved[key] === undefined) delete process.env[key];
        else process.env[key] = saved[key];
      }
    }
  });
});
