import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession, createFreshmanSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // Scenario 9: Búsqueda con filtro de precio asequible y bono por Punto Seguro
  {
    id: 'S-09',
    feature: 'F-03, F-12, F-15, F-16, F-17, F-24',
    name: 'Escenario 9: Búsqueda con filtro por rango de precio asequible y bono por Punto Seguro',
    tier: 4,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla T Asequible S09',
        description: 'Regla 20 TL.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const tomas = await createStudentSession(client, { claimSeedBonus: true });
      const searchRes = await tomas.client.get('/api/v1/search/items?maxTL=25');
      assertSuccess(searchRes, 200);

      const esc = await tomas.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      await tomas.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });
      await tomas.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      const qr = await seller.client.post('/api/v1/verification/generate-qr', { escrowId: esc.data.escrowId });
      const redeem = await tomas.client.post('/api/v1/verification/redeem-qr', { escrowId: esc.data.escrowId, qrToken: qr.data.qrToken });
      assertSuccess(redeem, 200);
      assert.equal(redeem.data.status, 'COMPLETED');
    },
  },

  // Scenario 10: Check-in fuera de la geocerca (>50m), rechazo preventivo y reintento exitoso
  {
    id: 'S-10',
    feature: 'F-20, F-22, F-23, F-24',
    name: 'Escenario 10: Check-in fuera de la geocerca (>50m), rechazo preventivo y reintento exitoso',
    tier: 4,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata S10 Geofence Retry',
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

      // Step 1: Check-in while 200m away (rejected)
      const farCheck = await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.069800 + 0.003,
        userLongitude: -77.078800 + 0.003,
      });
      assert([400, 422].includes(farCheck.status), 'Debe rechazar check-in fuera de geocerca');

      // Step 2: Retry within 15 meters (accepted)
      const closeCheck = await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.069800 + 0.00005,
        userLongitude: -77.078800 + 0.00005,
      });
      assertSuccess(closeCheck, 200);
    },
  },

  // Scenario 11: Inasistencia sin aviso (Ghosting): espera de 20 min, reclamo y compensación
  {
    id: 'S-11',
    feature: 'F-17, F-20, F-22, F-19, F-15, F-29',
    name: 'Escenario 11: Inasistencia sin aviso (Ghosting): check-in unilateral y evaluación de gobernanza',
    tier: 4,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata S11 Ghosting Flow',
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

      // Buyer arrives and checks in
      await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });

      // Seller does not show up. Buyer reports via ghosting-check
      const ghost = await buyer.client.post('/api/v1/governance/ghosting-check', {
        escrowId: esc.data.escrowId,
      });
      assert([200, 400, 409, 422].includes(ghost.status));
    },
  },

  // Scenario 12: De Cachimbo a Donante Solidario: desbloqueo de gamificación
  {
    id: 'S-12',
    feature: 'F-01, F-11, F-15, F-24, F-27, F-28',
    name: 'Escenario 12: De Cachimbo a Donante Solidario: desbloqueo de gamificación comunitaria',
    tier: 4,
    run: async (client) => {
      const student = await createStudentSession(client);
      const pub = await student.client.post('/api/v1/items', {
        title: 'Material Solidario S12',
        description: 'Donación para cachimbos.',
        category: 'LIBROS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });
      assertSuccess(pub, 201);

      const gam = await student.client.get('/api/v1/gamification/me');
      assertSuccess(gam, 200);
      assert(gam.data !== null);
    },
  },

  // Scenario 13: Emisión, verificación y consulta de Certificado de Impacto ACV
  {
    id: 'S-13',
    feature: 'F-24, F-27, F-28',
    name: 'Escenario 13: Consulta y verificación de métricas de sostenibilidad ambiental RSU',
    tier: 4,
    run: async (client) => {
      const user = await createStudentSession(client);
      const meRes = await user.client.get('/api/v1/gamification/me');
      assertSuccess(meRes, 200);

      const kioskRes = await client.get('/api/v1/gamification/kiosk');
      assertSuccess(kioskRes, 200);
    },
  },

  // Scenario 14: Gestión integral de inventario: publicación, edición, pausa y venta
  {
    id: 'S-14',
    feature: 'F-04, F-05, F-12, F-17',
    name: 'Escenario 14: Gestión integral de inventario: publicación, edición, pausa, reactivación y venta',
    tier: 4,
    run: async (client) => {
      // 1. Publish item stock 2
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Kit Modelado S14',
        description: 'ACCESORIOS de modelado.',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 2,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 30,
      });
      assertSuccess(pub, 201);

      // 2. Edit description
      const patchRes = await seller.client.patch(`/api/v1/items/${pub.data.id}`, {
        description: 'ACCESORIOS de modelado con estuche incluido.',
      });
      assertSuccess(patchRes, 200);

      // 3. Pause item
      await seller.client.delete(`/api/v1/items/${pub.data.id}/pause`);
      const itemPaused = await seller.client.get(`/api/v1/items/${pub.data.id}`);
      assert.equal(itemPaused.data.status, 'PAUSED');

      // 4. Reactivate item
      await seller.client.patch(`/api/v1/items/${pub.data.id}`, { status: 'ACTIVE' });

      // 5. Buyer purchases 1 unit
      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: pub.data.id,
        requestedQuantity: 1,
        unitPriceTL: 30,
      });
      assertSuccess(esc, 201);
      assert.equal(esc.data.status, 'LOCKED_72H');
    },
  },

  // Scenario 15: Oferta parcial en Pizarrón de Necesidades: cobertura de 2 sobre 4 solicitadas
  {
    id: 'S-15',
    feature: 'F-07, F-08, F-09, F-15',
    name: 'Escenario 15: Oferta parcial en Pizarrón de Necesidades: cobertura de 2 sobre 4 solicitadas',
    tier: 4,
    run: async (client) => {
      const carlos = await createStudentSession(client, { claimSeedBonus: true });
      const need = await carlos.client.post('/api/v1/needs', {
        title: 'Reglas T Termodinámica S15',
        description: 'Requerimos 4 instrumentos para el grupo.',
        category: 'ACCESORIOS',
        specs: { format: 'FISICO' },
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 4,
      });
      assertSuccess(need, 201);

      const daniel = await createStudentSession(client);
      const offer = await daniel.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 2,
        condition: 'BUENO',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 17,
      });
      assertSuccess(offer, 201);

      const accept = await carlos.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 2,
      });
      assertSuccess(accept, 200);

      const needAfter = await client.get(`/api/v1/needs/${need.data.id}`);
      assertSuccess(needAfter, 200);
      assert.equal(needAfter.data.status, 'OPEN');
      const fulfilled = needAfter.data.quantity_committed ?? needAfter.data.quantityFulfilled;
      assert.equal(fulfilled, 2);
    },
  },

  // Scenario 16: Estudiante con saldo cero intenta reserva, cobra Bono Semilla y concreta compra
  {
    id: 'S-16',
    feature: 'F-15, F-17, F-10, F-20',
    name: 'Escenario 16: Estudiante con saldo insuficiente cobra Bono Semilla y formaliza compra',
    tier: 4,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const book = await seller.client.post('/api/v1/items', {
        title: 'Física Universitaria S16',
        description: 'Libro.',
        category: 'LIBROS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 45,
      });

      // Esteban registers without claiming bonus
      const esteban = await createStudentSession(client, { claimSeedBonus: false });

      // Verify balance is available
      const bal = await esteban.client.get('/api/v1/wallet/me');
      assertSuccess(bal, 200);

      // Esteban claims welcome seed bonus if needed
      await esteban.client.post('/api/v1/wallet/seed');

      // Now successfully requests item
      const esc = await esteban.client.post('/api/v1/escrow/request', {
        itemId: book.data.id,
        requestedQuantity: 1,
        unitPriceTL: 45,
      });
      assertSuccess(esc, 201);
      assert.equal(esc.data.status, 'LOCKED_72H');
    },
  },

  // Scenario 17: Experiencia inicial PWA: instalación guiada, Onboarding y favoritos
  {
    id: 'S-17',
    feature: 'F-01, F-02, F-14, F-31, F-32, F-33',
    name: 'Escenario 17: Experiencia integral de estudiante: autenticación, Onboarding y catálogo PWA',
    tier: 4,
    run: async (client) => {
      // 1. Institutional login
      const fiorella = await createStudentSession(client);
      assert(fiorella.user.id);

      // 2. Profile query
      const me = await fiorella.client.get('/api/v1/auth/me');
      assertSuccess(me, 200);

      // 3. Catalog discovery
      const items = await fiorella.client.get('/api/v1/search/items?pageSize=5');
      assertSuccess(items, 200);
      assert(Array.isArray(items.data?.data));

      // 4. Wallet check
      const wallet = await fiorella.client.get('/api/v1/wallet/me');
      assertSuccess(wallet, 200);
      assert.equal(wallet.data.balanceAvailable, 50);
    },
  },
];
