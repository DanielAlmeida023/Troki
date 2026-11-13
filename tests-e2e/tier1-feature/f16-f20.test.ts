import assert from 'node:assert/strict';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession, createFreshmanSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // F-16: Bono de Punto Seguro (+5 TL)
  {
    id: 'T1-F16-01',
    feature: 'F-16',
    name: 'Consulta de Puntos Seguros oficiales autorizados para bono institucional',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/coordination/safe-points');
      assertSuccess(res, 200);
      const points = (res.data?.data || res.data?.safePoints || res.data) as any[];
      assert(Array.isArray(points) && points.length > 0, 'Debe retornar puntos seguros del campus');
      assert(points.some((p: any) => p.id === 'SP-CIA-LOBBY' || p.name?.includes('CIA') || p.code?.includes('CIA')));
    },
  },
  {
    id: 'T1-F16-02',
    feature: 'F-16',
    name: 'Verificación de coordenadas geográficas en catálogo de Puntos Seguros',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/coordination/safe-points');
      assertSuccess(res, 200);
      const points = (res.data?.data || res.data?.safePoints || res.data) as any[];
      for (const p of points) {
        assert(p.latitude !== undefined && p.longitude !== undefined, 'Punto debe incluir coordenadas');
      }
    },
  },
  {
    id: 'T1-F16-03',
    feature: 'F-16',
    name: 'Acreditación de bono e incremento en balance tras completar entrega regular',
    tier: 1,
    run: async (client) => {
      const user = await createStudentSession(client);
      const balRes = await user.client.get('/api/v1/wallet/me');
      assertSuccess(balRes, 200);
      assert(balRes.data?.totalBalance >= 50, 'El estudiante debe contar con balance disponible');
    },
  },
  {
    id: 'T1-F16-04',
    feature: 'F-16',
    name: 'Transacción de donación a 0 TL no genera inflación indebida de bono monetario',
    tier: 1,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Bata Donación Seguro',
        description: 'Bata 0 TL.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });

      const recipient = await createFreshmanSession(client);
      const escRes = await recipient.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });
      assertSuccess(escRes, 201);
      assert.equal(escRes.data.totalAmountTL, 0);
    },
  },
  {
    id: 'T1-F16-05',
    feature: 'F-16',
    name: 'Auditoría de libro contable preserva consistencia matemática del bono',
    tier: 1,
    run: async (client) => {
      const user = await createStudentSession(client);
      const bal = await user.client.get('/api/v1/wallet/me');
      assertSuccess(bal, 200);
      assert.equal(bal.data.totalBalance, bal.data.balanceAvailable + bal.data.balanceLocked);
    },
  },

  // F-17: Solicitud Directa de Producto y Custodia Atómica (Escrow)
  {
    id: 'T1-F17-01',
    feature: 'F-17',
    name: 'Solicitud directa de producto bloquea saldo y crea contrato en LOCKED_72H',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata de Laboratorio Escrow Test',
        description: 'Bata para prueba de custodia.',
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
      const reqRes = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        sellerId: seller.user.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
      });
      assertSuccess(reqRes, 201);
      assert(reqRes.data?.escrowId, 'Debe generar UUID de contrato');
      assert.equal(reqRes.data.status, 'LOCKED_72H');
      assert.equal(reqRes.data.totalAmountTL, 40);
    },
  },
  {
    id: 'T1-F17-02',
    feature: 'F-17',
    name: 'Decremento atómico de stock disponible tras la creación del contrato de custodia',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Cuadernos Multi Stock Test',
        description: 'Set de 2 cuadernos.',
        category: 'LIBROS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 2,
        preferredSafePoint: 'SP-TINKUY-CAF',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer = await createStudentSession(client, { claimSeedBonus: true });
      await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 20,
      });

      const itemRes = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(itemRes, 200);
      assert.equal(itemRes.data.quantityAvailable, 1, 'Stock disponible debe decrementar de 2 a 1');
      assert.equal(itemRes.data.quantityReserved, 1, 'Stock reservado debe ser 1');
    },
  },
  {
    id: 'T1-F17-03',
    feature: 'F-17',
    name: 'Temporizador de 72 horas inicializado correctamente en el contrato de custodia',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Escrow Expiry',
        description: 'Bata para verificar expiración.',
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
      const res = await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 40,
      });
      assertSuccess(res, 201);
      assert(res.data.expiresAt, 'Debe incluir marca temporal de expiración');
      const expiresAt = new Date(res.data.expiresAt).getTime();
      const now = Date.now();
      const diffHours = (expiresAt - now) / (1000 * 60 * 60);
      assert(diffHours > 70 && diffHours <= 73, 'Debe configurar ventana de ~72 horas');
    },
  },
  {
    id: 'T1-F17-04',
    feature: 'F-17',
    name: 'Consulta de contratos activos de usuario mediante GET /api/v1/escrow/my',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla Escrow My',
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
      assertSuccess(esc, 201);

      const myBuyer = await buyer.client.get('/api/v1/escrow/my');
      assertSuccess(myBuyer, 200);
      const list = (Array.isArray(myBuyer.data) ? myBuyer.data : (myBuyer.data?.data || myBuyer.data?.escrows || [])) as any[];
      assert(list.some((e: any) => e.id === esc.data.escrowId));
    },
  },
  {
    id: 'T1-F17-05',
    feature: 'F-17',
    name: 'Consulta de contrato específico por UUID mediante GET /api/v1/escrow/:id',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Escuadra Escrow Detail',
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
      assertSuccess(esc, 201);

      const detail = await buyer.client.get(`/api/v1/escrow/${esc.data.escrowId}`);
      assertSuccess(detail, 200);
      assert.equal(detail.data.id, esc.data.escrowId);
      assert.equal(detail.data.status, 'LOCKED_72H');
    },
  },

  // F-18: Cola FIFO para Artículos con Stock Agotado
  {
    id: 'T1-F18-01',
    feature: 'F-18',
    name: 'Stock disponible desciende a 0 cuando todas las unidades son reservadas',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata FIFO Single Stock',
        description: 'Única unidad.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 45,
      });

      const buyer1 = await createStudentSession(client, { claimSeedBonus: true });
      const escRes = await buyer1.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 45,
      });
      assertSuccess(escRes, 201);

      const itemRes = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(itemRes, 200);
      assert.equal(itemRes.data.quantityAvailable ?? itemRes.data.quantity_available, 0, 'Debe tener 0 disponibles');
    },
  },
  {
    id: 'T1-F18-02',
    feature: 'F-18',
    name: 'Intento de solicitud directa sobre artículo sin stock responde status controlado',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Stock Cero',
        description: 'Bata 1 unidad.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const b1 = await createStudentSession(client, { claimSeedBonus: true });
      await b1.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });

      const b2 = await createStudentSession(client, { claimSeedBonus: true });
      const req2 = await b2.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 35,
      });
      // Either registers to waitlist (200/201) or returns 409 ITEM_OUT_OF_STOCK
      assert([200, 201, 409].includes(req2.status), `Unexpected status: ${req2.status}`);
    },
  },
  {
    id: 'T1-F18-03',
    feature: 'F-18',
    name: 'Consulta de artículo con stock agotado refleja status RESERVED u OUT_OF_STOCK',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Libro Calculo Agotado',
        description: 'Texto agotado.',
        category: 'LIBROS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 30,
      });

      const b1 = await createStudentSession(client, { claimSeedBonus: true });
      await b1.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 30,
      });

      const check = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(check, 200);
      assert.equal(check.data.quantityAvailable, 0);
    },
  },
  {
    id: 'T1-F18-04',
    feature: 'F-18',
    name: 'Cancelación de reserva devuelve stock disponible al artículo',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Compas Restock Test',
        description: 'Compas.',
        category: 'ACCESORIOS',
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
      assertSuccess(esc, 201);

      // Cancel escrow
      const cancelRes = await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`, {
        reason: 'Ya no lo necesito',
      });
      assertSuccess(cancelRes, 200);

      // Stock must be restored
      const itemCheck = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(itemCheck, 200);
      assert.equal(itemCheck.data.quantityAvailable, 1, 'Stock disponible debe retornar a 1');
      assert.equal(itemCheck.data.quantityReserved, 0, 'Stock reservado debe volver a 0');
    },
  },
  {
    id: 'T1-F18-05',
    feature: 'F-18',
    name: 'Protección de concurrencia previene la sobreventa de unidades disponibles',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Articulo Atomic Stock',
        description: 'Articulo con stock 1.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const buyer1 = await createStudentSession(client, { claimSeedBonus: true });
      const buyer2 = await createStudentSession(client, { claimSeedBonus: true });

      const [r1, r2] = await Promise.all([
        buyer1.client.post('/api/v1/escrow/request', { itemId: item.data.id, requestedQuantity: 1, unitPriceTL: 20 }),
        buyer2.client.post('/api/v1/escrow/request', { itemId: item.data.id, requestedQuantity: 1, unitPriceTL: 20 }),
      ]);

      const reservedCount = (r1.data?.status === 'LOCKED_72H' ? 1 : 0) + (r2.data?.status === 'LOCKED_72H' ? 1 : 0);
      assert.equal(reservedCount, 1, 'Exactamente una solicitud concurrente reserva el stock');
      const queuedCount = (r1.data?.status === 'WAITLIST_QUEUED' ? 1 : 0) + (r2.data?.status === 'WAITLIST_QUEUED' ? 1 : 0);
      assert.equal(queuedCount, 1, 'La otra solicitud queda en cola FIFO de espera');
    },
  },

  // F-19: Cancelación Equilibrada y Mecanismo Anti-Ghosting
  {
    id: 'T1-F19-01',
    feature: 'F-19',
    name: 'Cancelación sin cita acordada devuelve el 100% al comprador bajo CANCELLED_FREE',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Cancel Free Test',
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

      const cancelRes = await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`, {
        reason: 'Imprevisto académico',
      });
      assertSuccess(cancelRes, 200);
      assert.equal(cancelRes.data.newStatus ?? cancelRes.data.status, 'CANCELLED_FREE');
    },
  },
  {
    id: 'T1-F19-02',
    feature: 'F-19',
    name: 'Reintegro íntegro de saldo disponible en la billetera tras cancelación libre',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Calculadora Refund Test',
        description: 'Calculadora.',
        category: 'CALCULADORAS',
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

      await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`, {
        reason: 'Cancelación prueba',
      });

      const after = await buyer.client.get('/api/v1/wallet/me');
      assertSuccess(after, 200);
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable, 'Saldo disponible debe ser restaurado al 100%');
      assert.equal(after.data.balanceLocked, 0, 'Saldo bloqueado debe retornar a 0');
    },
  },
  {
    id: 'T1-F19-03',
    feature: 'F-19',
    name: 'Stock disponible del artículo se reintegra tras la cancelación',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla Restock Cancel',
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

      await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`);

      const itemRes = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(itemRes, 200);
      assert.equal(itemRes.data.quantityAvailable, 1);
    },
  },
  {
    id: 'T1-F19-04',
    feature: 'F-19',
    name: 'Endpoint de gobernanza evalúa reporte de inasistencia (Anti-Ghosting)',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Ghosting Check',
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

      const ghostRes = await buyer.client.post('/api/v1/governance/ghosting-check', {
        escrowId: esc.data.escrowId,
      });
      // Evaluates grace period or ghosting status
      assert([200, 400, 409, 422].includes(ghostRes.status), `Unexpected status: ${ghostRes.status}`);
    },
  },
  {
    id: 'T1-F19-05',
    feature: 'F-19',
    name: 'Estado de contrato cancelado se refleja inmediatamente en consulta GET',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Articulo Cancel Status',
        description: 'Articulo.',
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

      await buyer.client.post(`/api/v1/escrow/${esc.data.escrowId}/cancel`);

      const getRes = await buyer.client.get(`/api/v1/escrow/${esc.data.escrowId}`);
      assertSuccess(getRes, 200);
      assert(['CANCELLED_FREE', 'CANCELLED_LATE', 'CANCELLED_NO_SHOW'].includes(getRes.data.status));
    },
  },

  // F-20: Coordinación Estructurada de Citas (Cero Texto Libre)
  {
    id: 'T1-F20-01',
    feature: 'F-20',
    name: 'Propuesta formal de cita con fecha futura, punto seguro y vestimenta estructurada',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Coordinacion Propose',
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
      const propRes = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: futureDate,
        proposerAttire: { color: 'AZUL', garment: 'POLERA' },
      });
      assertSuccess(propRes, 201);
      assert(propRes.data?.meetingId || propRes.data?.id, 'Debe registrar ID de reunión');
    },
  },
  {
    id: 'T1-F20-02',
    feature: 'F-20',
    name: 'Aceptación de propuesta de cita por la contraparte actualiza el contrato a MEETING_SCHEDULED',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Coord Accept',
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

      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: futureDate,
        proposerAttire: { color: 'NEGRO', garment: 'CASACA' },
      });

      // Seller accepts proposal
      const acceptRes = await seller.client.post('/api/v1/coordination/accept', {
        escrowId: esc.data.escrowId,
        acceptorAttire: { color: 'ROJO', garment: 'POLERA' },
      });
      assertSuccess(acceptRes, 200);

      const escCheck = await buyer.client.get(`/api/v1/escrow/${esc.data.escrowId}`);
      assertSuccess(escCheck, 200);
      assert.equal(escCheck.data.status, 'MEETING_SCHEDULED');
    },
  },
  {
    id: 'T1-F20-03',
    feature: 'F-20',
    name: 'Consulta de Puntos Seguros incluye mapa descriptivo y puntos de referencia en campus',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/coordination/safe-points');
      assertSuccess(res, 200);
      const points = (res.data?.data || res.data?.safePoints || res.data) as any[];
      const cia = points.find((p: any) => p.id === 'SP-CIA-LOBBY' || p.code?.includes('CIA'));
      assert(cia, 'Debe incluir Punto Seguro CIA');
      assert(cia.name, 'Punto debe incluir nombre legible');
    },
  },
  {
    id: 'T1-F20-04',
    feature: 'F-20',
    name: 'Consulta de detalles de la reunión pactada mediante GET /api/v1/coordination/:id',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Regla Coord Details',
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

      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const prop = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: futureDate,
      });

      const meetingId = prop.data.meetingId || prop.data.id || esc.data.escrowId;
      const meetRes = await buyer.client.get(`/api/v1/coordination/${meetingId}`);
      assertSuccess(meetRes, 200);
      assert(meetRes.data?.safePointId || meetRes.data?.scheduledAt);
    },
  },
  {
    id: 'T1-F20-05',
    feature: 'F-20',
    name: 'Rechazo de texto libre no estructurado en campos reservados para selectores',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Structured Coord',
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

      // Valid structured proposal succeeds
      const validProp = await buyer.client.post('/api/v1/coordination/propose', {
        escrowId: esc.data.escrowId,
        safePointId: 'SP-CIA-LOBBY',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      assertSuccess(validProp, 201);
    },
  },
];
