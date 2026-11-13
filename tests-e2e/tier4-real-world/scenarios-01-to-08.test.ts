import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession, createFreshmanSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // Scenario 1: Cachimbo solicita Donación 0 TL con prioridad y liquida en Tótem Tinkuy
  {
    id: 'S-01',
    feature: 'F-01, F-11, F-13, F-17, F-20, F-22, F-24, F-27, F-28',
    name: 'Escenario 1: Cachimbo solicita Donación 0 TL con prioridad y liquida en Tótem Tinkuy',
    tier: 4,
    run: async (client) => {
      // 1. Cachimbo joins
      const cachimbo = await createFreshmanSession(client);
      assert.equal(cachimbo.user.isFreshman, true);

      // 2. Senior publishes 0 TL solidarity donation
      const senior = await createStudentSession(client);
      const pub = await senior.client.post('/api/v1/items', {
        title: 'Bata Cachimbo S01',
        description: 'Bata 0 TL para ingresante.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });
      assertSuccess(pub, 201);

      // 3. Cachimbo searches in solidarity section and requests item
      const search = await cachimbo.client.get('/api/v1/search/items?minTL=0&maxTL=0');
      assertSuccess(search, 200);

      const esc = await cachimbo.client.post('/api/v1/escrow/request', {
        itemId: pub.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });
      assertSuccess(esc, 201);
      assert.equal(esc.data.totalAmountTL, 0);

      // 4. Meeting coordination
      await cachimbo.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await senior.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      // 5. Totem checkin
      await cachimbo.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });
      await senior.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });

      // 6. QR generation and settlement
      const qr = await senior.client.post('/api/v1/verification/generate-qr', { escrowId: esc.data.escrowId });
      const redeem = await cachimbo.client.post('/api/v1/verification/redeem-qr', {
        escrowId: esc.data.escrowId,
        qrToken: qr.data.qrToken,
      });
      assertSuccess(redeem, 200);
      assert.equal(redeem.data.status, 'COMPLETED');
    },
  },

  // Scenario 2: Publicación de libro con stock 3, compra concurrente y encolamiento FIFO
  {
    id: 'S-02',
    feature: 'F-04, F-12, F-17, F-18, F-15',
    name: 'Escenario 2: Publicación de libro con stock 3, compra concurrente y encolamiento FIFO',
    tier: 4,
    run: async (client) => {
      // 1. Seller publishes item with stock 3
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Kit Dibujo S02',
        description: 'Kit de dibujo stock 3.',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 3,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });
      assertSuccess(pub, 201);
      assert.equal(pub.data.quantityAvailable, 3);

      // 2. Buyer 1 and Buyer 2 request in parallel
      const b1 = await createStudentSession(client, { claimSeedBonus: true });
      const b2 = await createStudentSession(client, { claimSeedBonus: true });

      const [r1, r2] = await Promise.all([
        b1.client.post('/api/v1/escrow/request', { itemId: pub.data.id, requestedQuantity: 1, unitPriceTL: 20 }),
        b2.client.post('/api/v1/escrow/request', { itemId: pub.data.id, requestedQuantity: 1, unitPriceTL: 20 }),
      ]);
      assertSuccess(r1, 201);
      assertSuccess(r2, 201);

      // 3. Buyer 1 requests the remaining unit
      const r3 = await b1.client.post('/api/v1/escrow/request', { itemId: pub.data.id, requestedQuantity: 1, unitPriceTL: 20 });
      assertSuccess(r3, 201);

      // 4. Stock is now 0
      const check = await client.get(`/api/v1/items/${pub.data.id}`);
      assertSuccess(check, 200);
      assert.equal(check.data.quantityAvailable, 0);

      // 5. Buyer 3 tries to request and is queued or handled cleanly
      const b3 = await createStudentSession(client, { claimSeedBonus: true });
      const r4 = await b3.client.post('/api/v1/escrow/request', { itemId: pub.data.id, requestedQuantity: 1, unitPriceTL: 20 });
      assert([200, 201, 409].includes(r4.status));
    },
  },

  // Scenario 3: Solicitante cancela cita, devolución y gestión de balance
  {
    id: 'S-03',
    feature: 'F-17, F-19, F-15, F-20',
    name: 'Escenario 3: Cancelación de custodia y reintegro exacto en el ledger contable',
    tier: 4,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata S03 Cancel',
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

      const catalogPath = '/api/v1/search/items?q=Bata%20S03%20Cancel';
      const beforeCatalog = await buyer.client.get(catalogPath);
      assertSuccess(beforeCatalog, 200);
      assert(beforeCatalog.data.data.some((entry: { id: string }) => entry.id === item.data.id));

      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
      });
      assertSuccess(esc, 201);

      const reservedCatalog = await buyer.client.get(catalogPath);
      assertSuccess(reservedCatalog, 200);
      assert(!reservedCatalog.data.data.some((entry: { id: string }) => entry.id === item.data.id));

      // Cancel escrow
      const cancelRes = await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`, {
        reason: 'Imprevisto de horario',
      });
      assertSuccess(cancelRes, 200);

      const after = await buyer.client.get('/api/v1/wallet/me');
      assertSuccess(after, 200);
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable);
      assert.equal(after.data.balanceLocked, 0);
      const restoredCatalog = await buyer.client.get(catalogPath);
      assertSuccess(restoredCatalog, 200);
      assert(restoredCatalog.data.data.some((entry: { id: string }) => entry.id === item.data.id));
    },
  },

  // Scenario 4: Encuentro en Tótem CIA con consulta de cita y QR
  {
    id: 'S-04',
    feature: 'F-20, F-22, F-23, F-24, F-30',
    name: 'Escenario 4: Coordinación, check-in en Tótem CIA y liquidación de credencial QR',
    tier: 4,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata S04 Offline Flow',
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
      assert(qr.data?.fallbackCode);

      // Redeem via fallback code
      const redeem = await buyer.client.post('/api/v1/verification/redeem-qr', {
        escrowId: esc.data.escrowId,
        fallbackCode: qr.data.fallbackCode,
      });
      assertSuccess(redeem, 200);
      assert.equal(redeem.data.status, 'COMPLETED');
    },
  },

  // Scenario 5: Publicación de necesidad urgente, oferta con descuento y custodia atómica
  {
    id: 'S-05',
    feature: 'F-07, F-08, F-09, F-15, F-20',
    name: 'Escenario 5: Publicación de necesidad urgente, oferta con descuento y custodia atómica',
    tier: 4,
    run: async (client) => {
      // 1. Student Karen posts need
      const karen = await createStudentSession(client, { claimSeedBonus: true });
      const need = await karen.client.post('/api/v1/needs', {
        title: 'Escalímetro Arquitectura S05',
        description: 'Requiero escalímetro urgente para entrega de taller.',
        category: 'ACCESORIOS',
        specs: { format: 'FISICO' },
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });
      assertSuccess(need, 201);

      // 2. Student Leo sends offer within ACCESORIOS band (17-23 TL)
      const leo = await createStudentSession(client);
      const offer = await leo.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 20,
      });
      assertSuccess(offer, 201);

      // 3. Karen accepts offer
      const accept = await karen.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });
      assertSuccess(accept, 200);
      assert.equal(accept.data.status, 'LOCKED_72H');

      // 4. Balance locked
      const karenBal = await karen.client.get('/api/v1/wallet/me');
      assert.equal(karenBal.data.balanceLocked, 20);
    },
  },

  // Scenario 6: Discrepancia física en entrega presencial: receptor rechaza objeto y recupera TL
  {
    id: 'S-06',
    feature: 'F-20, F-22, F-25, F-15',
    name: 'Escenario 6: Discrepancia física en entrega presencial: receptor rechaza objeto y recupera TL',
    tier: 4,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Rasgada S06',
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
      const before = await buyer.client.get('/api/v1/wallet/me');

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

      // Physical rejection
      const rejectRes = await buyer.client.post('/api/v1/verification/reject-delivery', {
        escrowId: esc.data.escrowId,
        reason: 'DEFECTIVE_OR_BROKEN',
      });
      assertSuccess(rejectRes, 200);
      assert.equal(rejectRes.data.status, 'REJECTED_PHYSICAL');

      // 100% refund confirmed
      const after = await buyer.client.get('/api/v1/wallet/me');
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable);
      assert.equal(after.data.balanceLocked, 0);
    },
  },

  // Scenario 7: Registro formal y persistente en Libro de Reclamaciones
  {
    id: 'S-07',
    feature: 'F-29',
    name: 'Escenario 7: Registro formal y persistente en Libro de Reclamaciones con código institucional',
    tier: 4,
    run: async (client) => {
      const student = await createStudentSession(client);
      const res = await student.client.post('/api/v1/governance/reports', {
        reason: 'OTHER',
        details: 'Disconformidad formal respecto a la señalética del Punto Seguro Tinkuy.',
      });
      assertSuccess(res, 201);
      assert(res.data?.id, 'Debe retornar ID formal de reporte');
    },
  },

  // Scenario 8: Ciclo completo "Re-Trokear": recepción de bata, uso de un ciclo y recirculación
  {
    id: 'S-08',
    feature: 'F-06, F-10, F-17, F-24, F-28',
    name: 'Escenario 8: Ciclo completo "Re-Trokear": recepción de bata, uso de un ciclo y recirculación',
    tier: 4,
    run: async (client) => {
      // 1. Seller 1 sells bata to Raul
      const seller1 = await createStudentSession(client);
      const item1 = await seller1.client.post('/api/v1/items', {
        title: 'Bata Ciclo 1 Original',
        description: 'Bata primer uso.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: { talla: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const raul = await createStudentSession(client, { claimSeedBonus: true });
      const esc1 = await raul.client.post('/api/v1/escrow/request', {
        itemId: item1.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });

      await raul.client.post('/api/v1/coordination/propose', {
        escrowId: esc1.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller1.client.post('/api/v1/coordination/accept', { escrowId: esc1.data.escrowId });
      await raul.client.post('/api/v1/verification/totem-checkin', { escrowId: esc1.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller1.client.post('/api/v1/verification/totem-checkin', { escrowId: esc1.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      const qr = await seller1.client.post('/api/v1/verification/generate-qr', { escrowId: esc1.data.escrowId });
      await raul.client.post('/api/v1/verification/redeem-qr', { escrowId: esc1.data.escrowId, qrToken: qr.data.qrToken });

      // 2. Raul re-trokea: re-publishes with circular pedigree
      const item2 = await raul.client.post('/api/v1/items', {
        title: 'Bata Re-Trokear Ciclo 2',
        description: 'Bata recirculada tras culminar Química.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: { talla: 'M', pedigree: 'Ciclo 2' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-TINKUY-CAF',
        isSolidarityDonation: false,
        customPriceTL: 30,
      });
      assertSuccess(item2, 201);
      assert.equal(item2.data.specs.pedigree, 'Ciclo 2');
    },
  },
];
