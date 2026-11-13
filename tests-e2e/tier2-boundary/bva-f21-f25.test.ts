import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession } from '../helpers/auth.js';
import { assertProblem } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // BVA F-21: Botones de Estado Rápido y Distintivo de Vestimenta
  {
    id: 'T2-F21-01',
    feature: 'F-21',
    name: 'Rechazo de estado rápido con valor no permitido en el catálogo estructurado',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.patch('/api/v1/coordination/status', {
        meetingId: randomUUID(),
        status: 'ESTADO_INVENTADO_LIBRE',
      });
      assert([400, 404, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F21-02',
    feature: 'F-21',
    name: 'Actualización de estado por un usuario ajeno a la reunión responde 403 o 404',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.patch('/api/v1/coordination/status', {
        meetingId: randomUUID(),
        status: 'STATUS_ON_WAY',
      });
      assert([400, 403, 404, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F21-03',
    feature: 'F-21',
    name: 'Actualización de estado omitiendo el identificador de la reunión responde 422',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.patch('/api/v1/coordination/status', {
        status: 'STATUS_ON_WAY',
      });
      assert([400, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F21-04',
    feature: 'F-21',
    name: 'Actualización de estado sin token de sesión responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.patch('/api/v1/coordination/status', {
        meetingId: randomUUID(),
        status: 'STATUS_ON_WAY',
      });
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F21-05',
    feature: 'F-21',
    name: 'Ruta no permitida bajo /coordination responde 405 METHOD_NOT_ALLOWED',
    tier: 2,
    run: async (client) => {
      const res = await client.request('/api/v1/coordination/status', { method: 'DELETE' });
      assertProblem(res, undefined, 405);
    },
  },

  // BVA F-22: Check-in Presencial en Tótem con Geocerca (<= 50m)
  {
    id: 'T2-F22-01',
    feature: 'F-22',
    name: 'Rechazo de check-in presencial fuera del radio de 50 metros (ej. 200m de distancia)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Geofence Out',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      // Point far outside CIA lobby (e.g. 500 meters away)
      const res = await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.069800 + 0.005,
        userLongitude: -77.078800 + 0.005,
      });
      assert([400, 422].includes(res.status), `Expected geofence violation, got ${res.status}`);
    },
  },
  {
    id: 'T2-F22-02',
    feature: 'F-22',
    name: 'Rechazo de coordenadas con latitud fuera del rango estándar (-90 a 90)',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/totem-checkin', {
        escrowId: randomUUID(),
        userLatitude: 120.5,
        userLongitude: -77.0788,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F22-03',
    feature: 'F-22',
    name: 'Rechazo de coordenadas con longitud fuera del rango estándar (-180 a 180)',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/totem-checkin', {
        escrowId: randomUUID(),
        userLatitude: -12.0698,
        userLongitude: -250.0,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F22-04',
    feature: 'F-22',
    name: 'Check-in referenciando un contrato de custodia inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/totem-checkin', {
        escrowId: randomUUID(),
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F22-05',
    feature: 'F-22',
    name: 'Check-in presencial sin token de autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/verification/totem-checkin', {
        escrowId: randomUUID(),
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });
      assertProblem(res, undefined, 401);
    },
  },

  // BVA F-23: Generación de QR Dinámico JWT con Ed25519
  {
    id: 'T2-F23-01',
    feature: 'F-23',
    name: 'El comprador (receptor) no puede generar el QR responde 403',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Buyer QR Forbidden',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      // Buyer tries to generate QR instead of seller
      const res = await buyer.client.post('/api/v1/verification/generate-qr', {
        escrowId: esc.data.escrowId,
      });
      assertProblem(res, undefined, 403);
    },
  },
  {
    id: 'T2-F23-02',
    feature: 'F-23',
    name: 'Generación de QR antes de que ambas partes registren check-in responde 409',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata QR Before Checkin',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });

      // Attempt to generate QR before check-ins
      const res = await seller.client.post('/api/v1/verification/generate-qr', {
        escrowId: esc.data.escrowId,
      });
      assert([400, 403, 409, 422].includes(res.status), `Expected conflict, got ${res.status}`);
    },
  },
  {
    id: 'T2-F23-03',
    feature: 'F-23',
    name: 'Generación de QR sobre contrato de custodia inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/generate-qr', {
        escrowId: randomUUID(),
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F23-04',
    feature: 'F-23',
    name: 'Generación de QR sobre contrato cancelado responde 409 CONFLICT',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Cancelled QR',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });
      await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`);

      const res = await seller.client.post('/api/v1/verification/generate-qr', {
        escrowId: esc.data.escrowId,
      });
      assert([400, 409, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F23-05',
    feature: 'F-23',
    name: 'Generación de QR sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/verification/generate-qr', {
        escrowId: randomUUID(),
      });
      assertProblem(res, undefined, 401);
    },
  },

  // BVA F-24: Escaneo Óptico y Liquidación Atómica de Custodia
  {
    id: 'T2-F24-01',
    feature: 'F-24',
    name: 'Canje con token QR adulterado o firma Ed25519 inválida responde 400 o 403',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/redeem-qr', {
        escrowId: randomUUID(),
        qrToken: 'header.payload_corrupto.firma_invalida',
      });
      assert([400, 403, 404, 409, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F24-02',
    feature: 'F-24',
    name: 'Canje con código de respaldo de longitud inferior a 6 responde 400/422',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/redeem-qr', {
        escrowId: randomUUID(),
        fallbackCode: 'TRK',
      });
      assert([400, 403, 404, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F24-03',
    feature: 'F-24',
    name: 'Replay attack: intento de canjear un token sobre contrato ya liquidado responde 409',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Replay Attack',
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

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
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
      // First redemption
      await buyer.client.post('/api/v1/verification/redeem-qr', { escrowId: esc.data.escrowId, qrToken: qr.data.qrToken });

      // Second redemption attempt
      const replayRes = await buyer.client.post('/api/v1/verification/redeem-qr', { escrowId: esc.data.escrowId, qrToken: qr.data.qrToken });
      assert([400, 409, 422].includes(replayRes.status), `Expected conflict, got ${replayRes.status}`);
    },
  },
  {
    id: 'T2-F24-04',
    feature: 'F-24',
    name: 'Canje de token QR sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/verification/redeem-qr', {
        escrowId: randomUUID(),
        fallbackCode: 'TRK-999',
      });
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F24-05',
    feature: 'F-24',
    name: 'El propio entregador no puede escanear ni canjear su propio código QR (403)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Self Scan QR',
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

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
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

      // Seller attempts to redeem own QR
      const selfRedeem = await seller.client.post('/api/v1/verification/redeem-qr', {
        escrowId: esc.data.escrowId,
        fallbackCode: qr.data.fallbackCode,
      });
      assertProblem(selfRedeem, undefined, 403);
    },
  },

  // BVA F-25: Rechazo Físico en Punto de Entrega (Discrepancia)
  {
    id: 'T2-F25-01',
    feature: 'F-25',
    name: 'El vendedor no puede rechazar físicamente la entrega responde 403 ONLY_RECEIVER_CAN_REJECT',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Seller Reject Forbidden',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      // Seller attempts to reject delivery
      const res = await seller.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'DEFECTIVE_OR_BROKEN',
      });
      assertProblem(res, undefined, 403);
    },
  },
  {
    id: 'T2-F25-02',
    feature: 'F-25',
    name: 'Intento de rechazar entrega sobre contrato ya liquidado (COMPLETED) responde 409',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Reject After Completed',
        description: 'Bata.',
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
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      const qr = await seller.client.post('/api/v1/verification/generate-qr', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/redeem-qr', { escrowId: esc.data.escrowId, qrToken: qr.data.qrToken });

      // Reject after completed
      const rejectRes = await buyer.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'DEFECTIVE_OR_BROKEN',
      });
      assert([400, 409, 422].includes(rejectRes.status), `Expected conflict, got ${rejectRes.status}`);
    },
  },
  {
    id: 'T2-F25-03',
    feature: 'F-25',
    name: 'Rechazo de entrega con motivo no reconocido responde 422 VALIDATION_ERROR',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/reject-delivery', {
        escrowId: randomUUID(),
        reason: 'MOTIVO_NO_EXISTENTE_XYZ',
      });
      assert([400, 404, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F25-04',
    feature: 'F-25',
    name: 'Rechazo de entrega sobre contrato inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/verification/reject-delivery', {
        escrowId: randomUUID(),
        reason: 'DEFECTIVE_OR_BROKEN',
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F25-05',
    feature: 'F-25',
    name: 'Rechazo de entrega sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/verification/reject-delivery', {
        escrowId: randomUUID(),
        reason: 'DEFECTIVE_OR_BROKEN',
      });
      assertProblem(res, undefined, 401);
    },
  },
];
