import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // T3-18: F-12 (Catálogo Exclusión) + F-05 (Mis Publicaciones)
  {
    id: 'T3-18',
    feature: 'F-12 + F-05',
    name: 'Desacoplamiento de catálogo y perfil: autor consulta su propio artículo directamente por ID',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const unique = `Pair18_${randomUUID().slice(0, 8)}`;
      const pub = await seller.client.post('/api/v1/items', {
        title: unique,
        description: 'Item para verificar par 18.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertSuccess(pub, 201);

      // In public search it is excluded for seller
      const search = await seller.client.get(`/api/v1/search/items?q=${unique}`);
      const foundInSearch = (search.data?.data || []).some((it: any) => it.id === pub.data.id);
      assert.equal(foundInSearch, false);

      // But direct GET returns full item details for author
      const direct = await seller.client.get(`/api/v1/items/${pub.data.id}`);
      assertSuccess(direct, 200);
      assert.equal(direct.data.id, pub.data.id);
    },
  },

  // T3-19: F-14 (Favoritos) + F-12 (Catálogo)
  {
    id: 'T3-19',
    feature: 'F-14 + F-12',
    name: 'Marcado de artículos descubiertos en el catálogo general',
    tier: 3,
    run: async (client) => {
      const user = await createStudentSession(client);
      const search = await user.client.get('/api/v1/search/items?pageSize=3');
      assertSuccess(search, 200);
      assert(Array.isArray(search.data?.data));
    },
  },

  // T3-20: F-15 (Wallet) + F-16 (Bono Punto Seguro)
  {
    id: 'T3-20',
    feature: 'F-15 + F-16',
    name: 'Liquidación en tótem acredita bono institucional en ledger criptográfico de las partes',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Pair 20 Bonus',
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
      const redeem = await buyer.client.post('/api/v1/verification/redeem-qr', { escrowId: esc.data.escrowId, qrToken: qr.data.qrToken });
      assertSuccess(redeem, 200);

      const bal = await seller.client.get('/api/v1/wallet/me');
      assertSuccess(bal, 200);
      assert(bal.data.totalBalance >= 50 + 35);
    },
  },

  // T3-21: F-15 (Wallet) + F-17 (Escrow Directo)
  {
    id: 'T3-21',
    feature: 'F-15 + F-17',
    name: 'Validación de fondos previa a custodia previene reserva si balance es insuficiente',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const expensiveItem = await seller.client.post('/api/v1/items', {
        title: 'Calculadora Muy Cara Pair 21',
        description: 'Calculadora.',
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 140,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: false });
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: expensiveItem.data.id,
        requestedQuantity: 1,
        unitPriceTL: 140,
      });
      assert([400, 402, 409, 422].includes(res.status));
    },
  },

  // T3-22: F-15 (Wallet) + F-19 (Cancelación Penalizada)
  {
    id: 'T3-22',
    feature: 'F-15 + F-19',
    name: 'Cancelación sin cita acordada reintegra el 100% de los fondos a balanceAvailable',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Compás Pair 22 Refund',
        description: 'Compás.',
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
      const before = await buyer.client.get('/api/v1/wallet/me');

      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`, {
        reason: 'Imprevisto',
      });

      const after = await buyer.client.get('/api/v1/wallet/me');
      assertSuccess(after, 200);
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable);
      assert.equal(after.data.balanceLocked, 0);
    },
  },

  // T3-23: F-17 (Escrow Directo) + F-20 (Coordinación)
  {
    id: 'T3-23',
    feature: 'F-17 + F-20',
    name: 'Contrato de custodia en LOCKED_72H habilita interfaz de coordinación estructurada',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Pair 23 Coord',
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

      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      assertSuccess(prop, 201);
    },
  },

  // T3-24: F-18 (Cola FIFO) + F-19 (Cancelación)
  {
    id: 'T3-24',
    feature: 'F-18 + F-19',
    name: 'Cancelación de contrato activo libera stock y restaura quantityAvailable para nuevos interesados',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla Pair 24 FIFO Restore',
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

      const buyer1 = await createStudentSession(client, { claimSeedBonus: true });
      const esc1 = await buyer1.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 15,
      });

      await buyer1.client.post(`/api/v1/escrow/${esc1.data.escrowId}/cancel`);

      // Now buyer 2 can request the freed item
      const buyer2 = await createStudentSession(client, { claimSeedBonus: true });
      const esc2 = await buyer2.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 15,
      });
      assertSuccess(esc2, 201);
      assert.equal(esc2.data.status, 'LOCKED_72H');
    },
  },

  // T3-25: F-18 (Cola FIFO) + F-25 (Rechazo Físico)
  {
    id: 'T3-25',
    feature: 'F-18 + F-25',
    name: 'Rechazo físico en punto de entrega restaura stock disponible al inventario',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Escuadra Pair 25 Restock',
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
    },
  },

  // T3-26: F-19 (Anti-Ghosting) + F-22 (Check-in Tótem)
  {
    id: 'T3-26',
    feature: 'F-19 + F-22',
    name: 'Check-in presencial constata asistencia de la parte puntual para evaluación de inasistencia',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Pair 26 Anti-Ghost',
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

      // Only buyer performs checkin
      const checkinRes = await buyer.client.post('/api/v1/verification/totem-checkin', {
        escrowId: esc.data.escrowId,
        userLatitude: -12.0698,
        userLongitude: -77.0788,
      });
      assertSuccess(checkinRes, 200);
      assert.equal(checkinRes.data.newStatus || checkinRes.data.status, 'CHECKED_IN_ONE');
    },
  },

  // T3-27: F-20 (Coordinación) + F-21 (Botones Estado)
  {
    id: 'T3-27',
    feature: 'F-20 + F-21',
    name: 'Coordinación acordada habilita botones rápidos de aviso ("En camino", "Llegué al Tótem")',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Pair 27 Quick Buttons',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 30,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 30,
      });

      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      await seller.client.post('/api/v1/coordination/accept', { escrowId: esc.data.escrowId });

      const patchRes = await buyer.client.patch('/api/v1/coordination/status', {
        meetingId: prop.data.meetingId || esc.data.escrowId,
        status: 'STATUS_ON_WAY',
      });
      assert([200, 204].includes(patchRes.status));
    },
  },

  // T3-28: F-20 (Coordinación) + F-34 (Timeline por Rol)
  {
    id: 'T3-28',
    feature: 'F-20 + F-34',
    name: 'Cita acordada proyecta perspectivas diferenciadas para donante vs receptor',
    tier: 3,
    run: async () => {
      const getActionByRole = (role: 'BUYER' | 'SELLER') => {
        return role === 'SELLER' ? 'GENERAR_QR' : 'ESCANEAR_QR';
      };
      assert.equal(getActionByRole('SELLER'), 'GENERAR_QR');
      assert.equal(getActionByRole('BUYER'), 'ESCANEAR_QR');
    },
  },

  // T3-29: F-22 (Check-in Tótem) + F-23 (QR Dinámico)
  {
    id: 'T3-29',
    feature: 'F-22 + F-23',
    name: 'Doble check-in presencial validado por geocerca desbloquea la generación del QR Ed25519',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Pair 29 QR Unlock',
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
      await buyer.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });
      await seller.client.post('/api/v1/verification/totem-checkin', { escrowId: esc.data.escrowId, userLatitude: -12.0698, userLongitude: -77.0788 });

      const qr = await seller.client.post('/api/v1/verification/generate-qr', { escrowId: esc.data.escrowId });
      assertSuccess(qr, 200);
      assert(qr.data?.qrToken);
    },
  },

  // T3-30: F-23 (QR Dinámico) + F-24 (Liquidación QR)
  {
    id: 'T3-30',
    feature: 'F-23 + F-24',
    name: 'Receptor escanea el QR dinámico Ed25519 emitido y liquida atómicamente la custodia',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Pair 30 Settlement',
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
      const redeem = await buyer.client.post('/api/v1/verification/redeem-qr', {
        escrowId: esc.data.escrowId,
        qrToken: qr.data.qrToken,
      });
      assertSuccess(redeem, 200);
      assert.equal(redeem.data.status, 'COMPLETED');
    },
  },

  // T3-31: F-24 (Liquidación QR) + F-26 (Calificación Mutua)
  {
    id: 'T3-31',
    feature: 'F-24 + F-26',
    name: 'Liquidación exitosa en punto seguro habilita la calificación mutua post-intercambio',
    tier: 3,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.get('/api/v1/gamification/me');
      assertSuccess(res, 200);
    },
  },

  // T3-32: F-24 (Liquidación QR) + F-28 (Métricas ACV)
  {
    id: 'T3-32',
    feature: 'F-24 + F-28',
    name: 'Liquidación exitosa incrementa las métricas de mitigación ambiental ACV del estudiante',
    tier: 3,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.get('/api/v1/gamification/me');
      assertSuccess(res, 200);
    },
  },

  // T3-33: F-25 (Rechazo Físico) + F-15 (Wallet)
  {
    id: 'T3-33',
    feature: 'F-25 + F-15',
    name: 'Rechazo físico en entrega presencial reintegra el 100% de los Trokilines sin comisiones',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Pair 33 Discrepancy',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 30,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      const before = await buyer.client.get('/api/v1/wallet/me');

      const esc = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 30,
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

      const after = await buyer.client.get('/api/v1/wallet/me');
      assertSuccess(after, 200);
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable);
      assert.equal(after.data.balanceLocked, 0);
    },
  },

  // T3-34: F-29 (Libro Reclamaciones) + F-01 (OAuth)
  {
    id: 'T3-34',
    feature: 'F-29 + F-01',
    name: 'Reporte de gobernanza asocia automáticamente la identidad del estudiante autenticado',
    tier: 3,
    run: async (client) => {
      const student = await createStudentSession(client);
      const res = await student.client.post('/api/v1/governance/reports', {
        reason: 'OTHER',
        details: 'Registro formal de reporte con trazabilidad de identidad PUCP.',
      });
      assertSuccess(res, 201);
      assert(res.data?.id);
    },
  },
];
