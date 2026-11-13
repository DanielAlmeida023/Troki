import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession } from '../helpers/auth.js';
import { assertProblem, assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // BVA F-11: Donación Solidaria (0 TL) (Acceso Cachimbo)
  {
    id: 'T2-F11-01',
    feature: 'F-11',
    name: 'Rechazo de publicación solidaria si se especifica un precio mayor a 0 TL',
    tier: 2,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const res = await donor.client.post('/api/v1/items', {
        title: 'Bata Invalida Solidaria',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: true,
        customPriceTL: 15, // Conflict: solidarity must be 0 TL
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F11-02',
    feature: 'F-11',
    name: 'Rechazo de publicación solidaria con stock total igual a 0',
    tier: 2,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const res = await donor.client.post('/api/v1/items', {
        title: 'Bata Solidaria Stock Cero',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 0,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F11-03',
    feature: 'F-11',
    name: 'Rechazo de solicitud de donación solidaria sobre artículo con precio comercial',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Comercial Normal',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const buyer = await createStudentSession(client);
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true, // Mismatch with item.isSolidarityDonation
      });
      assert([400, 409, 422].includes(res.status), `Unexpected status: ${res.status}`);
    },
  },
  {
    id: 'T2-F11-04',
    feature: 'F-11',
    name: 'Solicitud de donación solidaria sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/escrow/request', {
        itemId: randomUUID(),
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F11-05',
    feature: 'F-11',
    name: 'El propietario del artículo no puede solicitar su propia donación solidaria (403)',
    tier: 2,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Bata Auto Donacion',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });

      const selfReq = await donor.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });
      assertProblem(selfReq, undefined, 403);
    },
  },

  // BVA F-12: Catálogo con Exclusión de Publicaciones Propias
  {
    id: 'T2-F12-01',
    feature: 'F-12',
    name: 'Rechazo de paginación inválida con page = 0 o negativo con error 422',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?page=0');
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F12-02',
    feature: 'F-12',
    name: 'Rechazo de pageSize negativo o superior al límite máximo con error 422',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?pageSize=-5');
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F12-03',
    feature: 'F-12',
    name: 'Inyección de SQL en parámetro de búsqueda q es sanitizada sin exponer tablas internas',
    tier: 2,
    run: async (client) => {
      const sqli = "calculadora' OR 1=1; SELECT * FROM pg_catalog.pg_tables; --";
      const res = await client.get(`/api/v1/search/items?q=${encodeURIComponent(sqli)}`);
      assert([200, 400, 422].includes(res.status));
      assert(!res.rawText.includes('pg_catalog'));
      assert(!res.rawText.includes('syntax error'));
    },
  },
  {
    id: 'T2-F12-04',
    feature: 'F-12',
    name: 'Rango de precios invertido (minTL > maxTL) responde error o resultado vacío',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?minTL=100&maxTL=10');
      assert([200, 400, 422].includes(res.status));
      if (res.status === 200) {
        assert.deepEqual(res.data?.data, []);
      }
    },
  },
  {
    id: 'T2-F12-05',
    feature: 'F-12',
    name: 'Búsqueda con sesión corrupta degrada limpiamente a modo público sin fallar',
    tier: 2,
    run: async (client) => {
      const corruptClient = client.clone({ token: 'jwt_corrupto_expirado_999' });
      const res = await corruptClient.get('/api/v1/search/items?pageSize=5');
      assert([200, 401].includes(res.status));
      assert(!res.rawText.includes('Postgres'));
    },
  },

  // BVA F-13: Sección Exclusiva de Donaciones Solidarias (0 TL)
  {
    id: 'T2-F13-01',
    feature: 'F-13',
    name: 'Parámetro booleano malformado (onlySolidarity=invalido) responde 422',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?onlySolidarity=quizas');
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F13-02',
    feature: 'F-13',
    name: 'Consulta con categoría inexistente en sección 0 TL retorna array vacío sin error 500',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?onlySolidarity=true&category=NO_EXISTE');
      assert([200, 400, 422].includes(res.status));
      if (res.status === 200) {
        assert.deepEqual(res.data?.data, []);
      }
    },
  },
  {
    id: 'T2-F13-03',
    feature: 'F-13',
    name: 'Paginación más allá del total disponible retorna array vacío con metadatos íntegros',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?minTL=0&maxTL=0&page=9999');
      assertSuccess(res, 200);
      assert.deepEqual(res.data?.data, []);
    },
  },
  {
    id: 'T2-F13-04',
    feature: 'F-13',
    name: 'Inyección de tags HTML o XSS en búsqueda solidaria es sanitizada',
    tier: 2,
    run: async (client) => {
      const xss = '<script>alert(1)</script>';
      const res = await client.get(`/api/v1/search/items?onlySolidarity=true&q=${encodeURIComponent(xss)}`);
      assert([200, 400, 422].includes(res.status));
      assert(!res.rawText.includes('<script>'));
    },
  },
  {
    id: 'T2-F13-05',
    feature: 'F-13',
    name: 'Filtro contradictorio onlySolidarity=true con minTL=50 responde array vacío o 422',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/search/items?onlySolidarity=true&minTL=50');
      assert([200, 400, 422].includes(res.status));
      if (res.status === 200) {
        assert.deepEqual(res.data?.data, []);
      }
    },
  },

  // BVA F-14: Objetos Guardados / Favoritos Persistentes
  {
    id: 'T2-F14-01',
    feature: 'F-14',
    name: 'Consulta de artículo inexistente responde 404 NOT_FOUND en formato RFC 7807',
    tier: 2,
    run: async (client) => {
      const res = await client.get(`/api/v1/items/${randomUUID()}`);
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F14-02',
    feature: 'F-14',
    name: 'Consulta con método no permitido en ruta de items responde 405 METHOD_NOT_ALLOWED',
    tier: 2,
    run: async (client) => {
      const res = await client.request('/api/v1/items', { method: 'DELETE' });
      assertProblem(res, undefined, 405);
    },
  },
  {
    id: 'T2-F14-03',
    feature: 'F-14',
    name: 'UUID de artículo con formato malformado en URL no causa excepción 500',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/items/not-a-valid-uuid');
      assert([400, 404, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F14-04',
    feature: 'F-14',
    name: 'Acceso a ruta de imágenes con UUID inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const res = await client.get(`/api/v1/items/images/${randomUUID()}`);
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F14-05',
    feature: 'F-14',
    name: 'Respuestas de error en catálogo preservan ausencia de trazas y nombres de tablas',
    tier: 2,
    run: async (client) => {
      const res = await client.get(`/api/v1/items/${randomUUID()}`);
      assertProblem(res, undefined, 404);
      assert(!res.rawText.includes('node_modules'));
      assert(!res.rawText.includes('pg_'));
    },
  },

  // BVA F-15: Ledger Inmutable y Balances de Trokilines
  {
    id: 'T2-F15-01',
    feature: 'F-15',
    name: 'Intento de comprometer más Trokilines de los disponibles responde 402/409 INSUFFICIENT_FUNDS',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const expensiveItem = await seller.client.post('/api/v1/items', {
        title: 'Articulo Muy Costoso',
        description: 'Articulo.',
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 145, // Exceeds standard 50 TL balance
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: false });
      const escRes = await buyer.client.post('/api/v1/escrow/request', {
        itemId: expensiveItem.data.id,
        requestedQuantity: 1,
        unitPriceTL: 145,
      });
      assert([400, 402, 409, 422].includes(escRes.status), `Expected fund error, got ${escRes.status}`);
    },
  },
  {
    id: 'T2-F15-02',
    feature: 'F-15',
    name: 'Intento de doble cobro de Bono Semilla responde 409 SEED_ALREADY_CLAIMED o es idempotente',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      // First claim or already claimed
      await user.client.post('/api/v1/wallet/seed');
      // Second claim attempt
      const secondRes = await user.client.post('/api/v1/wallet/seed');
      assert([200, 400, 409].includes(secondRes.status));

      // Balance must NOT be doubled (e.g. 100 TL instead of 50 TL)
      const bal = await user.client.get('/api/v1/wallet/me');
      assert.equal(bal.data.totalBalance, 50, 'El bono semilla no debe duplicar saldo');
    },
  },
  {
    id: 'T2-F15-03',
    feature: 'F-15',
    name: 'Consulta de balance de billetera sin token de autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.get('/api/v1/wallet/me');
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F15-04',
    feature: 'F-15',
    name: 'Intento de cobrar bono semilla sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/wallet/seed');
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F15-05',
    feature: 'F-15',
    name: 'Respuesta de billetera no contiene la palabra técnica Billetera ni fugas SQL',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.get('/api/v1/wallet/me');
      assertSuccess(res, 200);
      assert(!res.rawText.includes('Billetera'));
      assert(!res.rawText.includes('Postgres'));
    },
  },
];
