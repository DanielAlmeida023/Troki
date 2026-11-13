import { describe, it, expect, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import { createContainer, AppContainer, PostgresContainer } from '../../src/core/container.js';
import { createHandler } from '../../src/http/handler.js';
import { testClient } from '../helpers/http.js';
import type { Item } from '../../src/modules/catalog/domain/entities/Item.js';
import { CategoryEnum, ItemCondition } from '../../src/shared/contracts/exchange-contracts.js';

describe('Milestone 2: Real Persistence, User Identity & Catalog Filtering', () => {
  let inMemory: AppContainer;
  let container: PostgresContainer;
  let app: ReturnType<typeof testClient>;
  let itemsStore: Item[];

  const studentUser = {
    id: crypto.randomUUID(),
    email: '20261111@pucp.edu.pe',
    fullName: 'Estudiante Cachimbo PUCP',
    is_freshman: true,
    role: 'ROLE_STUDENT' as const,
  };

  const sellerUser = {
    id: crypto.randomUUID(),
    email: '20242222@pucp.edu.pe',
    fullName: 'Estudiante Vendedor PUCP',
    is_freshman: false,
    role: 'ROLE_STUDENT' as const,
  };

  const studentToken = 'token-student-m2';
  const sellerToken = 'token-seller-m2';

  beforeEach(() => {
    inMemory = createContainer();
    itemsStore = [
      {
        id: crypto.randomUUID(),
        owner_id: studentUser.id,
        title: 'Bata de Laboratorio Cachimbo',
        description: 'Bata talla M usada un ciclo',
        category: CategoryEnum.BATAS,
        condition: ItemCondition.EXCELENTE,
        specs: { size: 'M' },
        operational_checklist: { functional: true, safe: true, clean: true },
        unit_price_tl: 35,
        is_solidarity_donation: false,
        preferred_safe_point: 'CIA',
        quantity_total: 1,
        quantity_available: 1,
        quantity_reserved: 0,
        quantity_delivered: 0,
        status: 'ACTIVE' as const,
        created_at: new Date(),
        last_activity_at: new Date(),
        expires_at: new Date(Date.now() + 86400000),
        image_ids: [],
      },
      {
        id: crypto.randomUUID(),
        owner_id: sellerUser.id,
        title: 'Calculadora Científica Casio',
        description: 'Calculadora científica en buen estado',
        category: CategoryEnum.CALCULADORAS,
        condition: ItemCondition.BUENO,
        specs: { model: 'fx-991LAX' },
        operational_checklist: { functional: true, safe: true, clean: true },
        unit_price_tl: 110,
        is_solidarity_donation: false,
        preferred_safe_point: 'TINKUY',
        quantity_total: 1,
        quantity_available: 1,
        quantity_reserved: 0,
        quantity_delivered: 0,
        status: 'ACTIVE' as const,
        created_at: new Date(),
        last_activity_at: new Date(),
        expires_at: new Date(Date.now() + 86400000),
        image_ids: [],
      },
    ];

    container = {
      ...inMemory,
      images: {} as unknown as PostgresContainer['images'],
      needs: {} as unknown as PostgresContainer['needs'],
      expiry: {} as unknown as PostgresContainer['expiry'],
      escrowPort: {} as unknown as PostgresContainer['escrowPort'],
      db: {
        run: async (_actor: any, work: any) => work({}),
      } as unknown as PostgresContainer['db'],
      valuation: {} as unknown as PostgresContainer['valuation'],
      simulation: false,
      integrationMode: 'configured',
      auth: {
        authenticate: async (token: string) => {
          if (token === studentToken) return studentUser;
          if (token === sellerToken) return sellerUser;
          return undefined;
        },
      } as unknown as PostgresContainer['auth'],
      catalog: {
        listByOwner: async (ownerId: string) => {
          return itemsStore.filter((i) => i.owner_id === ownerId);
        },
        get: async (id: string) => {
          const item = itemsStore.find((i) => i.id === id);
          if (!item) throw new Error('Item not found');
          return item;
        },
      } as unknown as PostgresContainer['catalog'],
      search: {
        items: async (input: any, userId?: string) => {
          let filtered = itemsStore.filter((i) => i.status === 'ACTIVE');
          if (userId) {
            filtered = filtered.filter((i) => i.owner_id !== userId);
          }
          if (input.q) {
            filtered = filtered.filter((i) => i.title.toLowerCase().includes(input.q.toLowerCase()));
          }
          return { data: filtered, page: 1, pageSize: 20, total: filtered.length };
        },
        needs: async () => ({ data: [], page: 1, pageSize: 20, total: 0 }),
        categories: async () => [],
      } as unknown as PostgresContainer['search'],
    };

    app = testClient(
      createHandler({
        container,
        origin: 'http://localhost:3000',
        secureCookies: false,
      }),
    );
  });

  describe('1. Catalog & Own Listings Exclusion (P1-06 / F-12)', () => {
    it('GET /api/v1/items/my requires authentication', async () => {
      const res = await app.inject({ url: '/api/v1/items/my' });
      expect(res.statusCode).toBe(401);
    });

    it('GET /api/v1/items/my returns published items of studentUser', async () => {
      const res = await app.inject({
        url: '/api/v1/items/my',
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect(res.statusCode).toBe(200);
      const json = res.json();
      expect(json.total).toBe(1);
      expect((json.data as any)[0].title).toBe('Bata de Laboratorio Cachimbo');
      expect((json.data as any)[0].owner_id).toBe(studentUser.id);
    });

    it('GET /api/v1/items/my returns published items of sellerUser', async () => {
      const res = await app.inject({
        url: '/api/v1/items/my',
        headers: { authorization: `Bearer ${sellerToken}` },
      });
      expect(res.statusCode).toBe(200);
      const json = res.json();
      expect(json.total).toBe(1);
      expect((json.data as any)[0].title).toBe('Calculadora Científica Casio');
    });

    it('GET /api/v1/search/items strictly excludes own items of studentUser', async () => {
      const res = await app.inject({
        url: '/api/v1/search/items',
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect(res.statusCode).toBe(200);
      const json = res.json();
      expect(json.total).toBe(1);
      // Only the seller's calculator is visible, student's bata is excluded
      expect((json.data as any)[0].owner_id).toBe(sellerUser.id);
      expect((json.data as any).some((i: any) => i.owner_id === studentUser.id)).toBe(false);
    });

    it('GET /api/v1/search/items without user returns all public items', async () => {
      const res = await app.inject({
        url: '/api/v1/search/items',
      });
      expect(res.statusCode).toBe(200);
      const json = res.json();
      expect(json.total).toBe(2);
    });
  });

  describe('2. Claims Book Real Persistence (P2-03 / F-29)', () => {
    it('POST /api/v1/governance/claims creates and returns permanent claim code REC-YYYY-XXXX', async () => {
      const payload = {
        claimantName: 'Juan Pérez Quispe',
        studentCode: '20261111',
        email: '20261111@pucp.edu.pe',
        claimType: 'RECLAMO',
        details: 'El artículo recibido no concuerda con las fotos publicadas en el catálogo.',
        request: 'Solicito mediación del comité de gobernanza.',
      };

      const res = await app.inject({
        url: '/api/v1/governance/claims',
        method: 'POST',
        headers: { authorization: `Bearer ${studentToken}` },
        payload,
      });

      expect(res.statusCode).toBe(201);
      const json = res.json();
      expect(json.claimCode).toMatch(/^REC-\d{4}-\d{4}$/);
      expect(json.status).toBe('PENDING');
      expect(json.registeredAt).toBeDefined();

      // Retrieve claim by code
      const getRes = await app.inject({
        url: `/api/v1/governance/claims/${json.claimCode}`,
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect(getRes.statusCode).toBe(200);
      const getJson = getRes.json();
      expect((getJson as any).claim.claimCode).toBe(json.claimCode);
      expect((getJson as any).claim.claimantName).toBe('Juan Pérez Quispe');
    });

    it('POST /api/v1/governance/claims validates required fields', async () => {
      const res = await app.inject({
        url: '/api/v1/governance/claims',
        method: 'POST',
        payload: {
          claimantName: '',
          studentCode: '123', // too short
          email: 'invalid-email',
          claimType: 'INVALID_TYPE',
          details: 'abc', // too short
        },
      });
      expect(res.statusCode).toBe(422);
    });
  });

  describe('3. Favorites Persistence (F-14 / RF-SRCH-010)', () => {
    it('manages favorites list and toggles favorite status', async () => {
      const itemId = itemsStore[1]!.id; // Casio calculator

      // Initially empty
      const initial = await app.inject({
        url: '/api/v1/items/favorites',
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect(initial.statusCode).toBe(200);
      expect((initial.json() as any).itemIds).toHaveLength(0);

      // Add to favorites via POST /api/v1/items/favorites
      const addRes = await app.inject({
        url: '/api/v1/items/favorites',
        method: 'POST',
        headers: { authorization: `Bearer ${studentToken}` },
        payload: { itemId },
      });
      expect(addRes.statusCode).toBe(200);
      expect((addRes.json() as any).saved).toBe(true);

      // Verify it appears in list
      const afterAdd = await app.inject({
        url: '/api/v1/items/favorites',
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect((afterAdd.json() as any).itemIds).toContain(itemId);

      // Toggle off via POST /api/v1/items/favorites
      const removeRes = await app.inject({
        url: '/api/v1/items/favorites',
        method: 'POST',
        headers: { authorization: `Bearer ${studentToken}` },
        payload: { itemId },
      });
      expect(removeRes.statusCode).toBe(200);
      expect((removeRes.json() as any).saved).toBe(false);

      // Verify it is no longer in list
      const afterRemove = await app.inject({
        url: '/api/v1/items/favorites',
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect((afterRemove.json() as any).itemIds).not.toContain(itemId);
    });

    it('supports DELETE /api/v1/items/:id/favorite', async () => {
      const itemId = itemsStore[0]!.id;

      // Add
      await app.inject({
        url: `/api/v1/items/${itemId}/favorite`,
        method: 'POST',
        headers: { authorization: `Bearer ${studentToken}` },
      });

      // Delete
      const del = await app.inject({
        url: `/api/v1/items/${itemId}/favorite`,
        method: 'DELETE',
        headers: { authorization: `Bearer ${studentToken}` },
      });
      expect(del.statusCode).toBe(200);
      expect((del.json() as any).saved).toBe(false);
    });
  });

  describe('4. Real Meeting Scheduling Validation (P2-04 / F-20 / F-21)', () => {
    it('rejects proposing a meeting in the past with ERR_INVALID_SCHEDULE_TIME', async () => {
      // Seed wallet and create escrow
      await inMemory.creditSeedBonusUseCase.execute(studentUser.id);
      inMemory.itemStockReader.addItem({
        id: itemsStore[1]!.id,
        sellerId: sellerUser.id,
        title: 'Calculadora Científica',
        category: 'CALCULADORAS' as any,
        unitPriceTL: 10,
        isSolidarityDonation: false,
        quantityAvailable: 1,
      });

      const escrowRes = await inMemory.requestItemEscrowUseCase.execute({
        buyerId: studentUser.id,
        itemId: itemsStore[1]!.id,
        requestedQuantity: 1,
      });

      // Propose with past datetime
      const pastTime = new Date(Date.now() - 3600000).toISOString();
      const res = await app.inject({
        url: '/api/v1/coordination/propose',
        method: 'POST',
        headers: { authorization: `Bearer ${studentToken}` },
        payload: {
          escrowId: escrowRes.escrowId,
          safePointId: 'SP-BIB-CENTRAL',
          scheduledAt: pastTime,
          attire: { color: 'AZUL', upper: 'POLO' },
        },
      });

      expect(res.statusCode).toBe(422);
      expect(res.body).toContain('ERR_INVALID_SCHEDULE_TIME');
    });

    it('accepts proposing a meeting with valid future schedule', async () => {
      await inMemory.creditSeedBonusUseCase.execute(studentUser.id);
      const itemId = crypto.randomUUID();
      inMemory.itemStockReader.addItem({
        id: itemId,
        sellerId: sellerUser.id,
        title: 'Calculadora de Prueba',
        category: 'CALCULADORAS' as any,
        unitPriceTL: 10,
        isSolidarityDonation: false,
        quantityAvailable: 1,
      });

      const escrowRes = await inMemory.requestItemEscrowUseCase.execute({
        buyerId: studentUser.id,
        itemId,
        requestedQuantity: 1,
      });

      const futureTime = new Date(Date.now() + 7200000).toISOString();
      const res = await app.inject({
        url: '/api/v1/coordination/propose',
        method: 'POST',
        headers: { authorization: `Bearer ${studentToken}` },
        payload: {
          escrowId: escrowRes.escrowId,
          safePointId: 'SP-BIB-CENTRAL',
          scheduledAt: futureTime,
          attire: { color: 'AZUL', upper: 'POLO' },
        },
      });

      expect(res.statusCode).toBe(201);
      const json = res.json();
      expect(json.meetingId).toBeDefined();
      expect(json.scheduledAt).toBe(futureTime);
    });
  });
});
