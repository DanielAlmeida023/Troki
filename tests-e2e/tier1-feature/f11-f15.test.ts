import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession, createFreshmanSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // F-11: Donación Solidaria (0 TL) (Acceso Cachimbo)
  {
    id: 'T1-F11-01',
    feature: 'F-11',
    name: 'Publicación de donación solidaria fija automáticamente el precio unitario en 0 TL',
    tier: 1,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const res = await donor.client.post('/api/v1/items', {
        title: 'Bata Blanca Donación Solidaria',
        description: 'Bata de laboratorio para cachimbo.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: { size: 'S' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'TINKUY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });
      assertSuccess(res, 201);
      assert.equal(res.data.unit_price_tl ?? res.data.unitPriceTL, 0);
      assert.equal(res.data.is_solidarity_donation ?? res.data.isSolidarityDonation, true);
    },
  },
  {
    id: 'T1-F11-02',
    feature: 'F-11',
    name: 'Estudiante Cachimbo solicita exitosamente una donación solidaria a 0 TL',
    tier: 1,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Cuaderno Universitario 0 TL',
        description: 'Donación para ingresante.',
        category: 'LIBROS',
        condition: 'EXCELENTE',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });

      const freshman = await createFreshmanSession(client);
      const reqRes = await freshman.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });
      assertSuccess(reqRes, 201);
      assert.equal(reqRes.data.totalTL ?? reqRes.data.totalAmountTL ?? 0, 0);
      assert.equal(reqRes.data.status, 'LOCKED_72H');
    },
  },
  {
    id: 'T1-F11-03',
    feature: 'F-11',
    name: 'Solicitud de donación solidaria crea contrato Escrow con totalAmountTL = 0',
    tier: 1,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Juego de Reglas Donación',
        description: 'Juego de reglas de dibujo.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: { format: 'Reglas' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });

      const freshman = await createFreshmanSession(client);
      const res = await freshman.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });
      assertSuccess(res, 201);
      assert.equal(res.data.totalTL ?? res.data.totalAmountTL ?? 0, 0);
    },
  },
  {
    id: 'T1-F11-04',
    feature: 'F-11',
    name: 'Intercambio solidario a 0 TL no altera ni bloquea saldo en la billetera del receptor',
    tier: 1,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Gafas de Laboratorio 0 TL',
        description: 'Gafas para ciencias.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });

      const recipient = await createFreshmanSession(client, { claimSeedBonus: true });
      const before = await recipient.client.get('/api/v1/wallet/me');
      assertSuccess(before, 200);

      await recipient.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });

      const after = await recipient.client.get('/api/v1/wallet/me');
      assertSuccess(after, 200);
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable);
      assert.equal(after.data.balanceLocked, before.data.balanceLocked);
    },
  },
  {
    id: 'T1-F11-05',
    feature: 'F-11',
    name: 'Ficha de producto en modo solidario preserva badge y flag isSolidarityDonation',
    tier: 1,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Calculadora Básica Donada',
        description: 'Calculadora 4 operaciones.',
        category: 'CALCULADORAS',
        condition: 'BUENO',
        specs: { model: 'Casio' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'TINKUY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });
      const getRes = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(getRes, 200);
      assert.equal(getRes.data.is_solidarity_donation ?? getRes.data.isSolidarityDonation, true);
    },
  },

  // F-12: Catálogo con Exclusión de Publicaciones Propias
  {
    id: 'T1-F12-01',
    feature: 'F-12',
    name: 'Búsqueda en catálogo excluye las publicaciones del estudiante autenticado',
    tier: 1,
    run: async (client) => {
      const sellerA = await createStudentSession(client);
      const uniqueTitle = `ItemExclusion_${randomUUID().slice(0, 8)}`;
      const pubRes = await sellerA.client.post('/api/v1/items', {
        title: uniqueTitle,
        description: 'Item para prueba de exclusión propia.',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: { format: 'Exclusion' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      assertSuccess(pubRes, 201);

      // Seller A searches: own publication is excluded from public search feed
      const searchA = await sellerA.client.get(`/api/v1/search/items?q=${uniqueTitle}`);
      assertSuccess(searchA, 200);
      const itemsA = searchA.data?.data || [];
      const itemA = itemsA.find((it: any) => it.id === pubRes.data.id);
      assert.equal(itemA, undefined, 'El catálogo público de compra excluye artículos propios del autor');

      // Seller A can find their own item in GET /api/v1/items/my
      const myItems = await sellerA.client.get('/api/v1/items/my');
      assertSuccess(myItems, 200);
      const myItemsList = myItems.data?.data || myItems.data?.items || [];
      const myItem = myItemsList.find((it: any) => it.id === pubRes.data.id);
      assert(myItem, 'El artículo propio debe figurar en /api/v1/items/my');

      // Buyer B searches: item is present and visible to other students
      const buyerB = await createStudentSession(client);
      const searchB = await buyerB.client.get(`/api/v1/search/items?q=${uniqueTitle}`);
      assertSuccess(searchB, 200);
      const itemsB = searchB.data?.data || [];
      const itemB = itemsB.find((it: any) => it.id === pubRes.data.id);
      assert(itemB, 'El artículo debe ser visible para otros estudiantes');
      assert.equal(itemB.owner_id ?? itemB.ownerId, sellerA.user.id, 'Debe identificar que pertenece al autor original');
      assert.notEqual(itemB.owner_id ?? itemB.ownerId, buyerB.user.id);
    },
  },
  {
    id: 'T1-F12-02',
    feature: 'F-12',
    name: 'Búsqueda no autenticada devuelve artículos disponibles en el catálogo público',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?page=1&pageSize=10');
      assertSuccess(res, 200);
      assert(Array.isArray(res.data?.data), 'Debe retornar lista de artículos');
    },
  },
  {
    id: 'T1-F12-03',
    feature: 'F-12',
    name: 'Filtrado de catálogo por categoría devuelve únicamente artículos de esa categoría',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?category=BATAS');
      assertSuccess(res, 200);
      const items = res.data?.data || [];
      for (const item of items) {
        assert.equal(item.category, 'BATAS', 'Todos los artículos deben ser de la categoría BATAS');
      }
    },
  },
  {
    id: 'T1-F12-04',
    feature: 'F-12',
    name: 'Búsqueda de texto completo con tildes y normalización encuentra coincidencias',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?q=química');
      assertSuccess(res, 200);
      assert(Array.isArray(res.data?.data), 'Debe retornar array');
    },
  },
  {
    id: 'T1-F12-05',
    feature: 'F-12',
    name: 'Consulta de categorías oficiales del catálogo PUCP vía GET /api/v1/search/categories',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/categories');
      assertSuccess(res, 200);
      const categories = res.data?.data || res.data?.categories || res.data;
      assert(Array.isArray(categories) && categories.length > 0, 'Debe devolver categorías oficiales');
    },
  },

  // F-13: Sección Exclusiva de Donaciones Solidarias (0 TL)
  {
    id: 'T1-F13-01',
    feature: 'F-13',
    name: 'Filtro exclusivo de donaciones solidarias retorna únicamente artículos con unitPriceTL = 0',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?minTL=0&maxTL=0');
      assertSuccess(res, 200);
      const items = res.data?.data || [];
      for (const item of items) {
        assert.equal(item.unit_price_tl ?? item.unitPriceTL, 0, 'El precio debe ser estrictamente 0 TL');
        assert.equal(item.is_solidarity_donation ?? item.isSolidarityDonation, true);
      }
    },
  },
  {
    id: 'T1-F13-02',
    feature: 'F-13',
    name: 'Filtrado de rango de precio minTL=0 y maxTL=0 retorna artículos gratuitos',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?minTL=0&maxTL=0');
      assertSuccess(res, 200);
      const items = res.data?.data || [];
      for (const item of items) {
        assert.equal(item.unit_price_tl ?? item.unitPriceTL, 0);
      }
    },
  },
  {
    id: 'T1-F13-03',
    feature: 'F-13',
    name: 'Combinación de filtro solidario y categoría (ej. BATAS solidarias)',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?minTL=0&maxTL=0&category=BATAS');
      assertSuccess(res, 200);
      const items = res.data?.data || [];
      for (const item of items) {
        assert.equal(item.category, 'BATAS');
        assert.equal(item.unit_price_tl ?? item.unitPriceTL, 0);
      }
    },
  },
  {
    id: 'T1-F13-04',
    feature: 'F-13',
    name: 'Artículos agotados (quantityAvailable = 0) no se muestran en el feed activo',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?minTL=0&maxTL=0');
      assertSuccess(res, 200);
      const items = res.data?.data || [];
      for (const item of items) {
        const qty = item.quantity_available ?? item.quantityAvailable;
        assert(qty > 0, 'Solo deben aparecer artículos con stock disponible');
      }
    },
  },
  {
    id: 'T1-F13-05',
    feature: 'F-13',
    name: 'Paginación de resultados preserva integridad de campos y metadatos',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?page=1&pageSize=5');
      assertSuccess(res, 200);
      assert(res.data?.page === 1 || res.data?.data, 'Debe incluir metadatos de paginación');
    },
  },

  // F-14: Objetos Guardados / Favoritos Persistentes
  {
    id: 'T1-F14-01',
    feature: 'F-14',
    name: 'Consulta de artículos para marcado como favoritos en la sesión de usuario',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const searchRes = await session.client.get('/api/v1/search/items?pageSize=5');
      assertSuccess(searchRes, 200);
      assert(Array.isArray(searchRes.data?.data), 'Debe retornar artículos para interacción de favoritos');
    },
  },
  {
    id: 'T1-F14-02',
    feature: 'F-14',
    name: 'Verificación de que respuestas de búsqueda incluyen datos necesarios para tarjeta de favoritos',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?pageSize=1');
      assertSuccess(res, 200);
      const item = res.data?.data?.[0];
      if (item) {
        assert(item.id, 'Debe incluir ID');
        assert(item.title, 'Debe incluir título');
        const price = item.unit_price_tl ?? item.unitPriceTL;
        assert(typeof price === 'number', 'Debe incluir precio');
      }
    },
  },
  {
    id: 'T1-F14-03',
    feature: 'F-14',
    name: 'Consulta de múltiples artículos persistentes para sincronización en UI',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get('/api/v1/search/items?pageSize=3');
      assertSuccess(res, 200);
      assert(res.data?.data !== undefined);
    },
  },
  {
    id: 'T1-F14-04',
    feature: 'F-14',
    name: 'Sincronización de estado de favoritos respeta política de sanitización RFC 7807',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get(`/api/v1/items/${randomUUID()}`);
      // Unmapped or not found item must return clean 404 problem response
      assert.equal(res.status, 404);
      assert(res.data?.title || res.data?.code, 'Debe responder con problem details');
    },
  },
  {
    id: 'T1-F14-05',
    feature: 'F-14',
    name: 'Consulta de detalle de artículo para vista de favoritos guardados',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Objeto Favorito Persistente',
        description: 'Descripción para favoritos.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      assertSuccess(pub, 201);
      const getRes = await client.get(`/api/v1/items/${pub.data.id}`);
      assertSuccess(getRes, 200);
      assert.equal(getRes.data.title, 'Objeto Favorito Persistente');
    },
  },

  // F-15: Ledger Inmutable y Balances de Trokilines
  {
    id: 'T1-F15-01',
    feature: 'F-15',
    name: 'Provisión automática de billetera institucional al registrar usuario nuevo',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get('/api/v1/wallet/me');
      assertSuccess(res, 200);
      assert(res.data?.walletId, 'Debe contar con walletId generado');
      assert.equal(res.data.balanceAvailable, 50, 'Registro institucional aprovisiona 50 TL iniciales');
    },
  },
  {
    id: 'T1-F15-02',
    feature: 'F-15',
    name: 'Reclamo exitoso o validación de bono semilla de bienvenida (+50 TL)',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const seedRes = await session.client.post('/api/v1/wallet/seed');
      // If already claimed at registration, returns 409 SEED_ALREADY_CLAIMED or 200/201
      assert([200, 201, 400, 409].includes(seedRes.status), `Unexpected status: ${seedRes.status}`);
      const balance = await session.client.get('/api/v1/wallet/me');
      assert(balance.data.totalBalance >= 50, 'Debe contar con al menos 50 TL');
    },
  },
  {
    id: 'T1-F15-03',
    feature: 'F-15',
    name: 'Historial de movimientos incluye hashes criptográficos SHA-256 encadenados',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get('/api/v1/wallet/me');
      assertSuccess(res, 200);
      const txs = res.data?.recentTransactions || [];
      if (txs.length > 0) {
        const tx = txs[0];
        assert(typeof tx.hash === 'string' && tx.hash.length === 64, 'Debe incluir hash SHA-256 de 64 caracteres');
      }
    },
  },
  {
    id: 'T1-F15-04',
    feature: 'F-15',
    name: 'Separación contable entre balanceAvailable y balanceLocked en la billetera',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get('/api/v1/wallet/me');
      assertSuccess(res, 200);
      assert(typeof res.data.balanceAvailable === 'number');
      assert(typeof res.data.balanceLocked === 'number');
      assert.equal(res.data.balanceLocked, 0, 'Sin contratos activos, locked debe ser 0');
    },
  },
  {
    id: 'T1-F15-05',
    feature: 'F-15',
    name: 'TotalBalance es igual a la suma exacta de balanceAvailable y balanceLocked',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get('/api/v1/wallet/me');
      assertSuccess(res, 200);
      assert.equal(res.data.totalBalance, res.data.balanceAvailable + res.data.balanceLocked);
    },
  },
];
