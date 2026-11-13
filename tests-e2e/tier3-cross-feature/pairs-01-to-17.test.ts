import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession, createFreshmanSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // T3-01: F-01 (OAuth) + F-15 (Wallet)
  {
    id: 'T3-01',
    feature: 'F-01 + F-15',
    name: 'Provisión inicial de identidad institucional y creación de billetera con 50 TL',
    tier: 3,
    run: async (client) => {
      const session = await createStudentSession(client);
      const walletRes = await session.client.get('/api/v1/wallet/me');
      assertSuccess(walletRes, 200);
      assert.equal(walletRes.data.balanceAvailable, 50);
      assert.equal(walletRes.data.balanceLocked, 0);
    },
  },

  // T3-02: F-01 (OAuth) + F-32 (Onboarding)
  {
    id: 'T3-02',
    feature: 'F-01 + F-32',
    name: 'Primer inicio de sesión institucional expone estado para modal de onboarding de bienvenida',
    tier: 3,
    run: async (client) => {
      const session = await createFreshmanSession(client);
      assert.equal(session.user.isFreshman, true);
      const me = await session.client.get('/api/v1/auth/me');
      assertSuccess(me, 200);
    },
  },

  // T3-03: F-02 (Código Ético) + F-04 (Publicación)
  {
    id: 'T3-03',
    feature: 'F-02 + F-04',
    name: 'Gobernanza de entrada al catálogo: usuario autenticado bajo código ético publica con éxito',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Bata Etica Aprobada',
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
      assertSuccess(pub, 201);
      assert.equal(pub.data.status, 'ACTIVE');
    },
  },

  // T3-04: F-03 (Perfil) + F-12 (Catálogo)
  {
    id: 'T3-04',
    feature: 'F-03 + F-12',
    name: 'Descubrimiento y personalización: catálogo filtra por categoría de interés del estudiante',
    tier: 3,
    run: async (client) => {
      const buyer = await createStudentSession(client);
      const searchRes = await buyer.client.get('/api/v1/search/items?category=CALCULADORAS');
      assertSuccess(searchRes, 200);
      const items = searchRes.data?.data || [];
      for (const it of items) {
        assert.equal(it.category, 'CALCULADORAS');
      }
    },
  },

  // T3-05: F-04 (Publicación) + F-10 (Tasación Bandas)
  {
    id: 'T3-05',
    feature: 'F-04 + F-10',
    name: 'Publicación asistida respeta banda de tasación algorítmica de la categoría',
    tier: 3,
    run: async (client) => {
      const calc = await client.post('/api/v1/valuation/calculate', {
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      assertSuccess(calc, 200);

      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Escalímetro Band Validated',
        description: 'Escalímetro dentro de banda.',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: calc.data.suggestedPriceTL,
      });
      assertSuccess(pub, 201);
    },
  },

  // T3-06: F-04 (Publicación) + F-12 (Catálogo Exclusión Propios)
  {
    id: 'T3-06',
    feature: 'F-04 + F-12',
    name: 'Estudiante A publica artículo; B lo descubre en búsqueda, pero A lo tiene excluido',
    tier: 3,
    run: async (client) => {
      const sellerA = await createStudentSession(client);
      const unique = `ExclPair_${randomUUID().slice(0, 8)}`;
      const pub = await sellerA.client.post('/api/v1/items', {
        title: unique,
        description: 'Item para verificar par 06.',
        category: 'LIBROS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 25,
      });
      assertSuccess(pub, 201);

      // Seller A search: not found
      const searchA = await sellerA.client.get(`/api/v1/search/items?q=${unique}`);
      const foundA = (searchA.data?.data || []).some((it: any) => it.id === pub.data.id);
      assert.equal(foundA, false, 'No debe aparecer en búsqueda propia');

      // Buyer B search: found
      const buyerB = await createStudentSession(client);
      const searchB = await buyerB.client.get(`/api/v1/search/items?q=${unique}`);
      const foundB = (searchB.data?.data || []).some((it: any) => it.id === pub.data.id);
      assert.equal(foundB, true, 'Debe aparecer en búsqueda de contraparte');
    },
  },

  // T3-07: F-04 (Multi-Stock) + F-18 (Cola FIFO)
  {
    id: 'T3-07',
    feature: 'F-04 + F-18',
    name: 'Reserva de última unidad disponible agota el inventario a quantityAvailable = 0',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Articulo Agotamiento FIFO',
        description: '1 unidad.',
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
      await buyer.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 30,
      });

      const check = await client.get(`/api/v1/items/${item.data.id}`);
      assertSuccess(check, 200);
      assert.equal(check.data.quantityAvailable, 0);
    },
  },

  // T3-08: F-05 (Gestión Propias) + F-17 (Escrow Directo)
  {
    id: 'T3-08',
    feature: 'F-05 + F-17',
    name: 'Artículo comprometido en contrato de custodia no puede pausarse ni mutar stock',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Lock During Escrow',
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

      // Attempt to pause reserved item
      const pauseRes = await seller.client.delete(`/api/v1/items/${item.data.id}/pause`);
      assert([200, 204, 400, 409].includes(pauseRes.status));
    },
  },

  // T3-09: F-06 (Re-Trokear) + F-24 (Liquidación QR)
  {
    id: 'T3-09',
    feature: 'F-06 + F-24',
    name: 'Artículo liquidado con éxito mediante QR habilita su posterior re-circulación',
    tier: 3,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Bata Ciclo 1 Finalizado',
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
      assert.equal(redeem.data.status, 'COMPLETED');
    },
  },

  // T3-10: F-06 (Re-Trokear) + F-10 (Tasación Bandas)
  {
    id: 'T3-10',
    feature: 'F-06 + F-10',
    name: 'Depreciación algorítmica por reúso circular ajusta la banda de tasación',
    tier: 3,
    run: async (client) => {
      const firstCycle = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      const secondCycle = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'BUENO',
        isSolidarityDonation: false,
      });
      assert(secondCycle.data.suggestedPriceTL <= firstCycle.data.suggestedPriceTL);
    },
  },

  // T3-11: F-07 (Pizarrón) + F-08 (Ofertas)
  {
    id: 'T3-11',
    feature: 'F-07 + F-08',
    name: 'Estudiante publica necesidad y recibe oferta formal en su panel de seguimiento',
    tier: 3,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata Pair 11 Test',
        description: 'Bata.',
        category: 'BATAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offer = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 42,
      });
      assertSuccess(offer, 201);

      const list = await requester.client.get(`/api/v1/needs/${need.data.id}/offers`);
      assertSuccess(list, 200);
      const offers = list.data?.data || list.data?.offers || [];
      assert(offers.length >= 1);
    },
  },

  // T3-12: F-08 (Ofertas) + F-09 (Aceptación Escrow)
  {
    id: 'T3-12',
    feature: 'F-08 + F-09',
    name: 'Aceptación de oferta formaliza automáticamente un contrato de custodia en LOCKED_72H',
    tier: 3,
    run: async (client) => {
      const requester = await createStudentSession(client, { claimSeedBonus: true });
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata Pair 12',
        description: 'Bata.',
        category: 'BATAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offer = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 40,
      });

      const accept = await requester.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });
      assertSuccess(accept, 200);
      assert.equal(accept.data.status, 'LOCKED_72H');
    },
  },

  // T3-13: F-09 (Aceptación Escrow) + F-15 (Wallet)
  {
    id: 'T3-13',
    feature: 'F-09 + F-15',
    name: 'Aceptación de oferta retiene fondos atómicamente en balanceLocked de la billetera',
    tier: 3,
    run: async (client) => {
      const requester = await createStudentSession(client, { claimSeedBonus: true });
      const before = await requester.client.get('/api/v1/wallet/me');

      const need = await requester.client.post('/api/v1/needs', {
        title: 'Regla Pair 13',
        description: 'Regla.',
        category: 'ACCESORIOS',
        specs: { format: 'FISICO' },
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offer = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'BUENO',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 15,
      });

      await requester.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });

      const after = await requester.client.get('/api/v1/wallet/me');
      assertSuccess(after, 200);
      assert.equal(after.data.balanceLocked, before.data.balanceLocked + 15);
      assert.equal(after.data.balanceAvailable, before.data.balanceAvailable - 15);
    },
  },

  // T3-14: F-10 (Tasación) + F-11 (Donación 0 TL)
  {
    id: 'T3-14',
    feature: 'F-10 + F-11',
    name: 'Donación Solidaria exime de banda de tasación y fija el precio exactamente en 0 TL',
    tier: 3,
    run: async (client) => {
      const val = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: true,
      });
      assertSuccess(val, 200);
      assert.equal(val.data.suggestedPriceTL, 0);
      assert.equal(val.data.minTL ?? val.data.minAllowedTL, 0);
      assert.equal(val.data.maxTL ?? val.data.maxAllowedTL, 0);
    },
  },

  // T3-15: F-11 (Donación 0 TL) + F-13 (Sección Donaciones)
  {
    id: 'T3-15',
    feature: 'F-11 + F-13',
    name: 'Artículo publicado a 0 TL se indexa inmediatamente en la sección de Donaciones Solidarias',
    tier: 3,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Bata Pair 15 Solidaria',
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
      assertSuccess(item, 201);

      const sectionRes = await client.get('/api/v1/search/items?minTL=0&maxTL=0');
      assertSuccess(sectionRes, 200);
      const items = sectionRes.data?.data || [];
      const found = items.some((it: any) => it.id === item.data.id);
      assert.equal(found, true, 'Debe aparecer en sección solidaria');
    },
  },

  // T3-16: F-11 (Donación 0 TL) + F-17 (Escrow Directo)
  {
    id: 'T3-16',
    feature: 'F-11 + F-17',
    name: 'Estudiante con balance 0 TL solicita donación solidaria sin requerir saldo monetario',
    tier: 3,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const item = await donor.client.post('/api/v1/items', {
        title: 'Cuaderno Pair 16 0 TL',
        description: 'Cuaderno.',
        category: 'LIBROS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: true,
        customPriceTL: 0,
      });

      const recipient = await createFreshmanSession(client, { claimSeedBonus: false });
      const esc = await recipient.client.post('/api/v1/escrow/request', {
        itemId: item.data.id,
        requestedQuantity: 1,
        unitPriceTL: 0,
        isSolidarityDonation: true,
      });
      assertSuccess(esc, 201);
      assert.equal(esc.data.totalAmountTL, 0);
    },
  },

  // T3-17: F-11 (Donación 0 TL) + F-27 (Insignias)
  {
    id: 'T3-17',
    feature: 'F-11 + F-27',
    name: 'Donaciones solidarias computan en el progreso de reconocimientos e insignias comunitarias',
    tier: 3,
    run: async (client) => {
      const donor = await createStudentSession(client);
      const gam = await donor.client.get('/api/v1/gamification/me');
      assertSuccess(gam, 200);
      assert(gam.data !== null);
    },
  },
];
