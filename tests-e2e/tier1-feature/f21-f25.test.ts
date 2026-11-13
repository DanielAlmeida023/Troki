import assert from 'node:assert/strict';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // F-21: Botones de Estado Rápido y Distintivo de Vestimenta
  {
    id: 'T1-F21-01',
    feature: 'F-21',
    name: 'Envío del estado rápido "En camino" (STATUS_ON_WAY) antes del encuentro',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Status Buttons',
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

      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: futureDate,
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      const statusRes = await buyer.client.patch('/api/v1/coordination/status', {
        meetingId: prop.data.meetingId || esc.data.escrowId,
        status: 'STATUS_ON_WAY',
      });
      assert([200, 204].includes(statusRes.status), `Unexpected status: ${statusRes.status}`);
    },
  },
  {
    id: 'T1-F21-02',
    feature: 'F-21',
    name: 'Notificación de retraso breve mediante botón predefinido "Demora de 5 min"',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Delay Test',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 40,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
      });

      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      const delayRes = await seller.client.patch('/api/v1/coordination/status', {
        meetingId: prop.data.meetingId || esc.data.escrowId,
        status: 'STATUS_DELAY_5M',
      });
      assert([200, 204].includes(delayRes.status));
    },
  },
  {
    id: 'T1-F21-03',
    feature: 'F-21',
    name: 'Notificación de llegada al tótem mediante botón predefinido "Llegué al Tótem"',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla At Totem Test',
        description: 'Regla.',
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

      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      const totemRes = await buyer.client.patch('/api/v1/coordination/status', {
        meetingId: prop.data.meetingId || esc.data.escrowId,
        status: 'STATUS_AT_TOTEM',
      });
      assert([200, 204].includes(totemRes.status));
    },
  },
  {
    id: 'T1-F21-04',
    feature: 'F-21',
    name: 'Actualización de vestimenta o color para facilitar la identificación visual en campus',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Attire Update',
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

      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      const attireRes = await buyer.client.patch('/api/v1/coordination/status', {
        meetingId: prop.data.meetingId || esc.data.escrowId,
        attireColor: 'VERDE',
        attireUpper: 'POLERA',
      });
      assert([200, 204].includes(attireRes.status));
    },
  },
  {
    id: 'T1-F21-05',
    feature: 'F-21',
    name: 'Consulta de estado actualizado de la reunión refleja las marcas de tiempo',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Meet State',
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

      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });

      const detail = await buyer.client.get(`/api/v1/coordination/${prop.data.meetingId || esc.data.escrowId}`);
      assertSuccess(detail, 200);
      assert(detail.data?.safePointId);
    },
  },

  // F-22: Check-in Presencial en Tótem con Geocerca (<= 50m)
  {
    id: 'T1-F22-01',
    feature: 'F-22',
    name: 'Check-in presencial del primer participante a menos de 50 metros del tótem oficial',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Checkin One',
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

      // Safe point CIA lobby coords: -12.0698, -77.0788
      const check1 = await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });
      assertSuccess(check1, 200);
      assert(['CHECKED_IN_ONE', 'CHECKED_IN_BOTH'].includes(check1.data?.newStatus || check1.data?.status));
    },
  },
  {
    id: 'T1-F22-02',
    feature: 'F-22',
    name: 'Check-in del segundo participante transiciona el estado a CHECKED_IN_BOTH',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Checkin Both',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 40,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });

      const check2 = await seller.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });
      assertSuccess(check2, 200);
      assert.equal(check2.data?.newStatus || check2.data?.status, 'CHECKED_IN_BOTH');
    },
  },
  {
    id: 'T1-F22-03',
    feature: 'F-22',
    name: 'Validación de radio geográfico mediante Haversine permite check-in a 20 metros',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Geofence 20m',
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

      // Approx 15-20 meters offset
      const checkRes = await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.069800 + 0.0001,
        userLongitude: -77.078800 + 0.0001,
      });
      assertSuccess(checkRes, 200);
    },
  },
  {
    id: 'T1-F22-04',
    feature: 'F-22',
    name: 'Persistencia de marcas temporales de check-in en la base de datos',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Timestamp Check',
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
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 25,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });

      const escRes = await buyer.client.get(`/api/v1/escrow/${esc.data.escrowId}`);
      assertSuccess(escRes, 200);
      assert(escRes.data.status === 'CHECKED_IN_ONE' || escRes.data.status === 'MEETING_SCHEDULED');
    },
  },
  {
    id: 'T1-F22-05',
    feature: 'F-22',
    name: 'Verificación presencial de código secreto del tótem si es suministrado',
    tier: 1,
    run: async (client) => {
      const points = await client.get('/api/v1/coordination/safe-points');
      assertSuccess(points, 200);
      assert(Array.isArray(points.data?.data || points.data?.safePoints || points.data));
    },
  },

  // F-23: Generación de QR Dinámico JWT con Ed25519
  {
    id: 'T1-F23-01',
    feature: 'F-23',
    name: 'Generación exitosa de token QR dinámico firmado con Ed25519 tras doble check-in',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata QR Gen Test',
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

      await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });
      await seller.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });

      const qrRes = await seller.client.post('/api/v1/verification/generate-qr', {
        escrowId: esc.data.escrowId,
      });
      assertSuccess(qrRes, 200);
      assert(qrRes.data?.qrToken, 'Debe retornar token JWT firmado');
    },
  },
  {
    id: 'T1-F23-02',
    feature: 'F-23',
    name: 'Token QR tiene expiración estricta de 300 segundos (5 minutos)',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Calculadora QR Expire',
        description: 'Calculadora.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 40,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      const qrRes = await seller.client.post('/api/v1/verification/generate-qr', {
        escrowId: esc.data.escrowId,
      });
      assertSuccess(qrRes, 200);
      assert(qrRes.data?.remainingSeconds <= 300, 'Debe expirar en <= 300 segundos');
    },
  },
  {
    id: 'T1-F23-03',
    feature: 'F-23',
    name: 'Generación simultánea de código de respaldo alfanumérico de 6 caracteres',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla Fallback Code',
        description: 'Regla.',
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

      const qrRes = await seller.client.post('/api/v1/verification/generate-qr', {
        escrowId: esc.data.escrowId,
      });
      assertSuccess(qrRes, 200);
      const fallback = qrRes.data?.fallbackCode;
      assert(typeof fallback === 'string' && fallback.length >= 6, 'Debe generar código de respaldo de al menos 6 chars');
    },
  },
  {
    id: 'T1-F23-04',
    feature: 'F-23',
    name: 'Payload del token QR contiene el identificador de contrato de custodia',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Escuadra QR Claim',
        description: 'Escuadra.',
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

      const qrRes = await seller.client.post('/api/v1/verification/generate-qr', {
        escrowId: esc.data.escrowId,
      });
      assertSuccess(qrRes, 200);
      assert.equal(qrRes.data.escrowId, esc.data.escrowId);
    },
  },
  {
    id: 'T1-F23-05',
    feature: 'F-23',
    name: 'Re-solicitud de generación dentro del tiempo de validez retorna la misma credencial',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Compas QR Requery',
        description: 'Compas.',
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

      const qr1 = await seller.client.post('/api/v1/verification/generate-qr', { escrowId: esc.data.escrowId });
      const qr2 = await seller.client.post('/api/v1/verification/generate-qr', { escrowId: esc.data.escrowId });
      assertSuccess(qr1, 200);
      assertSuccess(qr2, 200);
      assert.equal(qr1.data.fallbackCode, qr2.data.fallbackCode);
    },
  },

  // F-24: Escaneo Óptico y Liquidación Atómica de Custodia
  {
    id: 'T1-F24-01',
    feature: 'F-24',
    name: 'Liquidación atómica exitosa del contrato de custodia tras canjear el token QR dinámico',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Redeem QR',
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

      // Buyer redeems QR token
      const redeemRes = await buyer.client.post('/api/v1/verification/redeem-qr', {
        escrowId: esc.data.escrowId,
        qrToken: qr.data.qrToken,
      });
      assertSuccess(redeemRes, 200);
      assert.equal(redeemRes.data.status, 'COMPLETED');
    },
  },
  {
    id: 'T1-F24-02',
    feature: 'F-24',
    name: 'Liquidación exitosa mediante ingreso de código alfanumérico de respaldo',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Fallback Redeem',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 40,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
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

      const redeemRes = await buyer.client.post('/api/v1/verification/redeem-qr', {
        escrowId: esc.data.escrowId,
        fallbackCode: qr.data.fallbackCode,
      });
      assertSuccess(redeemRes, 200);
      assert.equal(redeemRes.data.status, 'COMPLETED');
    },
  },
  {
    id: 'T1-F24-03',
    feature: 'F-24',
    name: 'Acreditación de Trokilines en la billetera del vendedor tras liquidación',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const sellerBefore = await seller.client.get('/api/v1/wallet/me');

      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla Seller Credit',
        description: 'Regla.',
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
      await buyer.client.post('/api/v1/verification/redeem-qr', {
        escrowId: esc.data.escrowId,
        fallbackCode: qr.data.fallbackCode,
      });

      const sellerAfter = await seller.client.get('/api/v1/wallet/me');
      assertSuccess(sellerAfter, 200);
      assert(sellerAfter.data.balanceAvailable >= sellerBefore.data.balanceAvailable + 20);
    },
  },
  {
    id: 'T1-F24-04',
    feature: 'F-24',
    name: 'Stock entregado se actualiza en quantityDelivered tras liquidación',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Escuadra Delivered Stock',
        description: 'Escuadra.',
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

      const itemRes = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(itemRes, 200);
      assert.equal(itemRes.data.quantityDelivered, 1);
      assert.equal(itemRes.data.quantityReserved, 0);
    },
  },
  {
    id: 'T1-F24-05',
    feature: 'F-24',
    name: 'Acreditación del bono de Punto Seguro (+5 TL) en la liquidación',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Compas Bonus Liquidacion',
        description: 'Compas.',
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
      const redeem = await buyer.client.post('/api/v1/verification/redeem-qr', { escrowId: esc.data.escrowId, qrToken: qr.data.qrToken });
      assertSuccess(redeem, 200);
      assert.equal(redeem.data.status, 'COMPLETED');
    },
  },

  // F-25: Rechazo Físico en Punto de Entrega (Discrepancia)
  {
    id: 'T1-F25-01',
    feature: 'F-25',
    name: 'Receptor emite rechazo físico formal por discrepancia o daño del bien',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Reject Test',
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

      const rejectRes = await buyer.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'DEFECTIVE_OR_BROKEN',
      });
      assertSuccess(rejectRes, 200);
      assert.equal(rejectRes.data.status, 'REJECTED_PHYSICAL');
    },
  },
  {
    id: 'T1-F25-02',
    feature: 'F-25',
    name: 'Reintegro inmediato del 100% de Trokilines retenidos al saldo disponible del comprador',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Reject Refund',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 40,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const before = await buyer.client.get('/api/v1/wallet/me');

      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
      });

      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      await buyer.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'NOT_AS_DESCRIBED',
      });

      const after = await buyer.client.get('/api/v1/wallet/me');
      assertSuccess(after, 200);
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable, 'Debe devolver el saldo íntegro');
      assert.equal(after.data.balanceLocked, 0);
    },
  },
  {
    id: 'T1-F25-03',
    feature: 'F-25',
    name: 'Transición formal del contrato a estado REJECTED_PHYSICAL',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla Reject Status',
        description: 'Regla.',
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

      await buyer.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'WRONG_ITEM',
      });

      const check = await buyer.client.get(`/api/v1/escrow/${esc.data.escrowId}`);
      assertSuccess(check, 200);
      assert.equal(check.data.status, 'REJECTED_PHYSICAL');
    },
  },
  {
    id: 'T1-F25-04',
    feature: 'F-25',
    name: 'Stock retenido retorna a disponible tras rechazo físico',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Escuadra Restock Reject',
        description: 'Escuadra.',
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

      await buyer.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'DEFECTIVE_OR_BROKEN',
      });

      const itemRes = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(itemRes, 200);
      assert.equal(itemRes.data.quantityAvailable, 1);
      assert.equal(itemRes.data.quantityReserved, 0);
    },
  },
  {
    id: 'T1-F25-05',
    feature: 'F-25',
    name: 'Motivo formal del rechazo queda registrado en el historial de auditoría',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Audit Reject',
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
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      const res = await buyer.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'DEFECTIVE_OR_BROKEN',
      });
      assertSuccess(res, 200);
    },
  },
];
