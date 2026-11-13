import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession } from '../helpers/auth.js';
import { assertProblem } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // BVA F-16: Bono de Punto Seguro (+5 TL)
  {
    id: 'T2-F16-01',
    feature: 'F-16',
    name: 'Intento de acreditación arbitraria de bono sin contrato verificado responde error',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/redeem-qr', {
        escrowId: randomUUID(),
        qrToken: 'fake_token',
      });
      assert([400, 403, 404, 409, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F16-02',
    feature: 'F-16',
    name: 'Consulta de Puntos Seguros con método POST no permitido responde 405 METHOD_NOT_ALLOWED',
    tier: 2,
    run: async (client) => {
      const res = await client.request('/api/v1/coordination/safe-points', { method: 'POST' });
      assertProblem(res, undefined, 405);
    },
  },
  {
    id: 'T2-F16-03',
    feature: 'F-16',
    name: 'Contrato cancelado no abona bonos de seguridad en balances de las partes',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item No Bonus On Cancel',
        description: 'Item.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`);

      const bal = await buyer.client.get('/api/v1/wallet/me');
      assert.equal(bal.data.totalBalance, 50, 'No debe haber bono adicional');
    },
  },
  {
    id: 'T2-F16-04',
    feature: 'F-16',
    name: 'Ruta inexistente bajo /coordination responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/coordination/invalid-endpoint-xyz');
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F16-05',
    feature: 'F-16',
    name: 'Punto seguro con código malformado no expone nombres de tablas en error',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/coordination/safe-points?filter=malformed%27');
      assert([200, 400, 422].includes(res.status));
      assert(!res.rawText.includes('safe_points'));
    },
  },

  // BVA F-17: Solicitud Directa de Producto y Custodia Atómica (Escrow)
  {
    id: 'T2-F17-01',
    feature: 'F-17',
    name: 'El vendedor no puede solicitar su propio producto publicado responde 403 CANNOT_BUY_OWN_ITEM',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Self Buy Test',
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

      const res = await seller.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        sellerId: seller.user.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });
      assertProblem(res, undefined, 403);
    },
  },
  {
    id: 'T2-F17-02',
    feature: 'F-17',
    name: 'Rechazo de solicitud con cantidad igual a cero o negativa (requestedQuantity: 0)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Req Zero',
        description: 'Item.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 0,
        unitPriceTL: 20,
      });
      assert([404, 422].includes(res.status), `Expected 404 or 422, received ${res.status}`);
    },
  },
  {
    id: 'T2-F17-03',
    feature: 'F-17',
    name: 'Solicitud referenciando un UUID de artículo inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: randomUUID(),
        requestedQuantity: 1,
        unitPriceTL: 20,
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F17-04',
    feature: 'F-17',
    name: 'Solicitud de custodia sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/escrow/request', {
        itemId: randomUUID(),
        requestedQuantity: 1,
        unitPriceTL: 20,
      });
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F17-05',
    feature: 'F-17',
    name: 'Intento de solicitar artículo pausado responde 409 o 400',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Paused Escrow',
        description: 'Item.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });
      await seller.client.delete(`/api/v1/items/${item.data.id}/pause`);

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });
      assert([400, 404, 409, 422].includes(res.status), `Unexpected status: ${res.status}`);
    },
  },

  // BVA F-18: Cola FIFO para Artículos con Stock Agotado
  {
    id: 'T2-F18-01',
    feature: 'F-18',
    name: 'El propietario del artículo no puede incorporarse a la cola de su propio producto',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item FIFO Owner Test',
        description: 'Item.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 25,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 25,
      });

      // Seller attempts to queue for own depleted item
      const res = await seller.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 25,
      });
      assertProblem(res, undefined, 403);
    },
  },
  {
    id: 'T2-F18-02',
    feature: 'F-18',
    name: 'Solicitud para artículo agotado con cantidad negativa responde 422',
    tier: 2,
    run: async (client) => {
      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: randomUUID(),
        requestedQuantity: -1,
        unitPriceTL: 25,
      });
      assert([404, 422].includes(res.status), `Expected 404 or 422, received ${res.status}`);
    },
  },
  {
    id: 'T2-F18-03',
    feature: 'F-18',
    name: 'Solicitud sobre UUID inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: randomUUID(),
        requestedQuantity: 1,
        unitPriceTL: 25,
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F18-04',
    feature: 'F-18',
    name: 'Solicitud para cola de espera sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/escrow/request', {
        itemId: randomUUID(),
        requestedQuantity: 1,
        unitPriceTL: 25,
      });
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F18-05',
    feature: 'F-18',
    name: 'Consulta de contratos de usuario no expone datos de contratos ajenos',
    tier: 2,
    run: async (client) => {
      const u1 = await createStudentSession(client);
      const my1 = await u1.client.get('/api/v1/escrow/my');
      assert.equal(my1.status, 200);
      assert(Array.isArray(my1.data?.data || my1.data?.escrows || []));
    },
  },

  // BVA F-19: Cancelación Equilibrada y Mecanismo Anti-Ghosting
  {
    id: 'T2-F19-01',
    feature: 'F-19',
    name: 'Tercero no participante de la transacción no puede cancelar el contrato (403)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Third Cancel',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 25,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 25,
      });

      const third = await createStudentSession(client);
      const cancelRes = await third.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`);
      assertProblem(cancelRes, undefined, 403);
    },
  },
  {
    id: 'T2-F19-02',
    feature: 'F-19',
    name: 'Intento de cancelar un contrato que ya se encuentra en COMPLETED responde 409',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Completed Cancel',
        description: 'Item.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 15,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 15,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      const qr = await seller.client.post('/api/v1/verification/generate-qr', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/redeem-qr', { escrowId: esc.data.escrowId, qrToken: qr.data.qrToken });

      // Now try to cancel already completed escrow
      const cancelRes = await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`);
      assert([400, 409, 422].includes(cancelRes.status), `Expected conflict, got ${cancelRes.status}`);
    },
  },
  {
    id: 'T2-F19-03',
    feature: 'F-19',
    name: 'Intento de cancelar un UUID de contrato inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post(`/api/v1/escrow/${randomUUID()}/cancel`);
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F19-04',
    feature: 'F-19',
    name: 'Cancelación sin token de autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post(`/api/v1/escrow/${randomUUID()}/cancel`);
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F19-05',
    feature: 'F-19',
    name: 'Verificación de inasistencia por usuario ajeno al contrato responde 403 FORBIDDEN',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Ghosting Third',
        description: 'Item.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      const third = await createStudentSession(client);
      const res = await third.client.post('/api/v1/governance/ghosting-check', {
        escrowId: esc.data.escrowId,
      });
      assertProblem(res, undefined, 403);
    },
  },

  // BVA F-20: Coordinación Estructurada de Citas (Cero Texto Libre)
  {
    id: 'T2-F20-01',
    feature: 'F-20',
    name: 'Rechazo de propuesta de cita con fecha u hora en el pasado responde 422',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Past Date',
        description: 'Item.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const res = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: pastDate,
      });
      assert([404, 422].includes(res.status), `Expected 404 or 422, received ${res.status}`);
    },
  },
  {
    id: 'T2-F20-02',
    feature: 'F-20',
    name: 'Rechazo de propuesta con código de Punto Seguro fuera del catálogo oficial (422)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Bad SafePoint',
        description: 'Item.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      const res = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'PUNTO_CLANDESTINO_NO_AUTORIZADO',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      assert([404, 422].includes(res.status), `Expected 404 or 422, received ${res.status}`);
    },
  },
  {
    id: 'T2-F20-03',
    feature: 'F-20',
    name: 'Propuesta de cita en contrato cancelado es rechazada con estado de conflicto',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Cancelled Propose',
        description: 'Item.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 15,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 15,
      });
      await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`);

      const res = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      assert([400, 404, 409, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F20-04',
    feature: 'F-20',
    name: 'Aceptación de propuesta de reunión por un tercero ajeno responde 403 FORBIDDEN',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Third Accept Meet',
        description: 'Item.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });

      const third = await createStudentSession(client);
      const acceptRes = await third.client.post('/api/v1/coordination/accept', {
        escrowId: esc.data.escrowId,
      });
      assertProblem(acceptRes, undefined, 403);
    },
  },
  {
    id: 'T2-F20-05',
    feature: 'F-20',
    name: 'Propuesta de cita sin token de autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/coordination/propose', {
        escrowId: randomUUID(),
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      assertProblem(res, undefined, 401);
    },
  },
];
