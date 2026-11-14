import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createContainer, type Container } from '../../src/core/container.js';
import type { SqlClient } from '../../src/shared/db/unit-of-work.js';
import { testDatabase } from '../helpers/database.js';
import {
  createItemSchema,
  patchItemSchema,
  publishNeedSchema,
  submitOfferSchema,
} from '../../src/shared/contracts/marketplace-contracts.js';
import { CategoryEnum, ItemCondition } from '../../src/shared/contracts/exchange-contracts.js';
import { PostgresValuationEngine } from '../../src/modules/valuation/infrastructure/PostgresValuationEngine.js';
import { PostgresTransactionalEscrowPort } from '../../src/modules/escrow/usecases/PostgresTransactionalEscrowPort.js';

describe('Auditoría dominio contra PostgreSQL real', () => {
  let database: Awaited<ReturnType<typeof testDatabase>>;
  let c: Container;
  let regular: string;
  let freshman: string;
  let seller: string;
  const clock = {
    value: new Date(),
    now() {
      return this.value;
    },
  };
  beforeAll(async () => {
    database = await testDatabase();
    c = createContainer({ pool: database.pool, googleClientId: 'test', clock, simulation: true });
    const currentYear = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      timeZone: 'America/Lima',
    }).format(clock.now());
    const ids = await database.pool.query<{ id: string }>(
      `INSERT INTO users(google_sub,email,full_name,is_freshman) VALUES
      ('regular','regular@pucp.edu.pe','Regular',true),('freshman',$1,'Freshman',false),('seller','seller@pucp.edu.pe','Seller',false) RETURNING id`,
      [`${currentYear}1234@pucp.edu.pe`],
    );
    [regular, freshman, seller] = ids.rows.map((r) => r.id) as [string, string, string];
  });
  afterAll(async () => {
    await database?.stop();
  });
  async function image() {
    const id = randomUUID();
    await database.pool.query(
      'INSERT INTO item_images(id,owner_id,storage_key,size_bytes) VALUES($1,$2,$3,100)',
      [id, seller, `${id}.webp`],
    );
    return id;
  }
  async function donation(buyer: string) {
    const need = await c.needs.publish(
      buyer,
      publishNeedSchema.parse({
        title: 'Necesito bata M',
        category: 'BATAS',
        specs: { size: 'M' },
        quantityNeeded: 1,
        preferredSafePoint: 'TINKUY',
      }),
    );
    const offer = await c.needs.submitOffer(
      seller,
      need.id,
      submitOfferSchema.parse({
        quantityOffered: 1,
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: true,
      }),
    );
    return { needId: need.id, offerId: offer.id, acceptedQuantity: 1 };
  }
  it('un PATCH de título no borra descripción ni convierte una donación en venta', async () => {
    const item = await c.catalog.create(
      seller,
      createItemSchema.parse({
        title: 'Bata solidaria',
        description: 'Conservar esta descripción',
        category: 'BATAS',
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'TINKUY',
        isSolidarityDonation: true,
        imageIds: [await image()],
      }),
    );
    expect(patchItemSchema.parse({ title: 'Bata solidaria editada' })).toEqual({
      title: 'Bata solidaria editada',
    });
    const changed = await c.catalog.patch(seller, item.id, { title: 'Bata solidaria editada' });
    expect(changed).toMatchObject({
      description: 'Conservar esta descripción',
      is_solidarity_donation: true,
      unit_price_tl: 0,
    });
    await c.catalog.pause(seller, item.id);
    const reactivated = await c.catalog.patch(seller, item.id, { status: 'ACTIVE' });
    expect(reactivated).toMatchObject({
      description: 'Conservar esta descripción',
      is_solidarity_donation: true,
      unit_price_tl: 0,
      status: 'ACTIVE',
    });
  });
  it('permite a un estudiante regular aceptar una donación', async () => {
    const payload = await donation(regular);
    expect((await c.needs.acceptOffer(regular, false, payload)).success).toBe(true);
    expect(await c.needs.get(payload.needId, regular)).toMatchObject({quantity_pending:0,quantity_committed:1});
  });
  it('permite solicitar una donación del catálogo sin ser cachimbo ni tener saldo', async () => {
    await database.pool.query('UPDATE users SET is_freshman=false WHERE id=$1', [regular]);
    const item = await c.catalog.create(seller, createItemSchema.parse({
      title:'Bata donada para estudiantes', category:'BATAS', condition:'BUENO', specs:{size:'M'},
      operationalChecklist:{functional:true,safe:true,clean:true}, quantityTotal:1,
      preferredSafePoint:'TINKUY', isSolidarityDonation:true, imageIds:[await image()],
    }));
    const result = await c.db.run({system:true}, tx => new PostgresTransactionalEscrowPort().forTransaction(tx).createFromItemRequest({itemId:item.id,buyerId:regular,requestedQuantity:1}));
    expect(result.success).toBe(true);
    const escrow = (await database.pool.query('SELECT total_amount_tl,is_solidarity_donation FROM escrows WHERE id=$1', [result.escrowId])).rows[0];
    expect(escrow.total_amount_tl).toBe(0);
    expect(escrow.is_solidarity_donation).toBe(true);
    const wallet = (await database.pool.query('SELECT balance_available,balance_locked FROM wallets WHERE user_id=$1', [regular])).rows[0];
    expect(Number(wallet.balance_available)).toBe(0);
    expect(Number(wallet.balance_locked)).toBe(0);
  });
  it('también permite aceptar la donación a un cachimbo', async () => {
    const payload = await donation(freshman);
    expect((await c.needs.acceptOffer(freshman, false, payload)).success).toBe(true);
    expect(await c.needs.get(payload.needId, freshman)).toMatchObject({
      quantity_pending: 0,
      quantity_committed: 1,
    });
  });
  it('no admite cantidades negativas internas aunque el llamador sea un módulo de confianza', async () => {
    const payload = await donation(freshman);
    expect(() =>
      c.needs.acceptOffer(freshman, true, { ...payload, acceptedQuantity: -1 }),
    ).toThrow();
    expect(await c.needs.get(payload.needId, freshman)).toMatchObject({
      quantity_pending: 1,
      quantity_committed: 0,
    });
  });
  it('permite reponer stock con reservas activas preservando términos y cantidades comprometidas', async () => {
    const item = await c.catalog.create(
      seller,
      createItemSchema.parse({
        title: 'Batas disponibles',
        category: 'BATAS',
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 2,
        preferredSafePoint: 'TINKUY',
      }),
    );
    await c.db.run({ system: true }, (tx: SqlClient) => c.catalog.reserveInTransaction(tx, item.id, 1));
    const replenished = await c.catalog.patch(seller, item.id, {
      quantityTotal: 4,
      title: 'Más batas disponibles',
    });
    expect(replenished).toMatchObject({
      quantity_total: 4,
      quantity_available: 3,
      quantity_reserved: 1,
      quantity_delivered: 0,
    });
    await expect(c.catalog.patch(seller, item.id, { customPriceTL: 40 })).rejects.toMatchObject({
      code: 'ACTIVE_RESERVATIONS',
    });
    expect(() => c.catalog.patch(seller, item.id, { quantityTotal: 0 })).toThrow();
  });
  it('la tasación, catálogo y ofertas usan el mismo tabulador persistido que categorías', async () => {
    await database.pool.query("UPDATE categories SET base_price_tl=80 WHERE code='BATAS'");
    try {
      const input = {
        category: CategoryEnum.BATAS,
        condition: ItemCondition.BUENO,
        isSolidarityDonation: false,
      };
      expect(await c.valuation.execute(input)).toMatchObject({
        suggestedPriceTL: 64,
        unitPriceTL: 64,
      });
      expect(
        (await c.search.categories()).find(
          (category) => (category as { code?: string }).code === 'BATAS',
        ),
      ).toMatchObject({ base_price_tl: 80 });
      const item = await c.catalog.create(
        seller,
        createItemSchema.parse({
          title: 'Bata tasación actual',
          category: 'BATAS',
          condition: 'BUENO',
          specs: { size: 'M' },
          operationalChecklist: { functional: true, safe: true, clean: true },
          quantityTotal: 1,
          preferredSafePoint: 'TINKUY',
        }),
      );
      expect(item.unit_price_tl).toBe(64);
      expect(
        (await c.catalog.patch(seller, item.id, { condition: ItemCondition.EXCELENTE }))
          .unit_price_tl,
      ).toBe(80);
      const need = await c.needs.publish(
        regular,
        publishNeedSchema.parse({
          title: 'Necesito bata actual',
          category: 'BATAS',
          specs: { size: 'M' },
          quantityNeeded: 1,
          preferredSafePoint: 'TINKUY',
        }),
      );
      const offer = await c.needs.submitOffer(
        seller,
        need.id,
        submitOfferSchema.parse({
          quantityOffered: 1,
          condition: 'BUENO',
          specs: { size: 'M' },
          operationalChecklist: { functional: true, safe: true, clean: true },
        }),
      );
      expect(offer.unit_price_tl).toBe(64);
    } finally {
      await database.pool.query("UPDATE categories SET base_price_tl=45 WHERE code='BATAS'");
    }
  });
  it('la tasación dentro de una transacción no abre otra ni pierde parámetros aún no confirmados', async () => {
    const tx = await database.pool.connect();
    try {
      await tx.query('BEGIN');
      await tx.query("UPDATE categories SET base_price_tl=70 WHERE code='BATAS'");
      const result = await new PostgresValuationEngine(c.db).execute(
        {
          category: CategoryEnum.BATAS,
          condition: ItemCondition.BUENO,
          isSolidarityDonation: false,
        },
        tx,
      );
      expect(result.unitPriceTL).toBe(56);
    } finally {
      await tx.query('ROLLBACK');
      tx.release();
    }
    expect(
      (
        await c.valuation.execute({
          category: CategoryEnum.BATAS,
          condition: ItemCondition.BUENO,
          isSolidarityDonation: false,
        })
      ).unitPriceTL,
    ).toBe(36);
  });
});
