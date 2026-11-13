import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession } from '../helpers/auth.js';
import { assertProblem } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // BVA F-06: Re-Trokear Circular
  {
    id: 'T2-F06-01',
    feature: 'F-06',
    name: 'Rechazo de precio customizado superior al límite máximo de la banda en tasación',
    tier: 2,
    run: async (client) => {
      const calc = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      const maxAllowed = calc.data.maxAllowedTL;
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
        customPriceTL: maxAllowed + 25,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F06-02',
    feature: 'F-06',
    name: 'Rechazo de precio customizado inferior al límite mínimo de la banda',
    tier: 2,
    run: async (client) => {
      const calc = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      const minAllowed = calc.data.minAllowedTL;
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
        customPriceTL: Math.max(0, minAllowed - 25),
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F06-03',
    feature: 'F-06',
    name: 'Intento de consulta sobre artículo inexistente en histórico de reúso responde 404',
    tier: 2,
    run: async (client) => {
      const res = await client.get(`/api/v1/items/${randomUUID()}`);
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F06-04',
    feature: 'F-06',
    name: 'Intento de publicar bien recirculado sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/items', {
        title: 'Bata Recirculada Sin Auth',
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
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F06-05',
    feature: 'F-06',
    name: 'Rechazo de publicación con stock negativo (quantityTotal: -1)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Bata Stock Negativo',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: -1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 422);
    },
  },

  // BVA F-07: Pizarrón de Necesidades Estudiantiles
  {
    id: 'T2-F07-01',
    feature: 'F-07',
    name: 'Rechazo de necesidad con cantidad requerida igual a cero (quantityNeeded: 0)',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const res = await requester.client.post('/api/v1/needs', {
        title: 'Necesidad Invalida Cero',
        description: 'Requiero cero unidades.',
        category: 'CALCULADORAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 0,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F07-02',
    feature: 'F-07',
    name: 'Rechazo de necesidad con título vacío o de menos de 3 caracteres',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const res = await requester.client.post('/api/v1/needs', {
        title: 'Ok',
        description: 'Descripción de necesidad válida.',
        category: 'CALCULADORAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F07-03',
    feature: 'F-07',
    name: 'Rechazo de necesidad con categoría inexistente en el catálogo',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const res = await requester.client.post('/api/v1/needs', {
        title: 'Necesidad Categoria Falsa',
        description: 'Descripción válida.',
        category: 'CATEGORIA_INVENTADA_99',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F07-04',
    feature: 'F-07',
    name: 'Publicación de necesidad sin sesión activa responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/needs', {
        title: 'Necesidad Sin Auth',
        description: 'Descripción válida.',
        category: 'CALCULADORAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F07-05',
    feature: 'F-07',
    name: 'Consulta de necesidad con UUID inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const res = await client.get(`/api/v1/needs/${randomUUID()}`);
      assertProblem(res, undefined, 404);
    },
  },

  // BVA F-08: Ofertas a Necesidades del Pizarrón
  {
    id: 'T2-F08-01',
    feature: 'F-08',
    name: 'El propio creador de la necesidad no puede enviar ofertas a su propia necesidad',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata Auto Oferta Test',
        description: 'Bata.',
        category: 'BATAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });

      const selfOffer = await requester.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assert([400, 403, 409, 422].includes(selfOffer.status), `Unexpected status: ${selfOffer.status}`);
    },
  },
  {
    id: 'T2-F08-02',
    feature: 'F-08',
    name: 'Envío de oferta a un UUID de necesidad inexistente responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const provider = await createStudentSession(client);
      const res = await provider.client.post(`/api/v1/needs/${randomUUID()}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F08-03',
    feature: 'F-08',
    name: 'Rechazo de oferta con cantidad ofertada igual a cero (quantityOffered: 0)',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata Oferta Cero',
        description: 'Bata.',
        category: 'BATAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const res = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 0,
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F08-04',
    feature: 'F-08',
    name: 'Rechazo de oferta con lista de chequeo incompleta (clean: false)',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Calculadora Check Oferta',
        description: 'Calculadora.',
        category: 'CALCULADORAS',
        specs: {},
        preferredSafePoint: 'SP-CIA-LOBBY',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const res = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: false },
        isSolidarityDonation: false,
        customPriceTL: 40,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F08-05',
    feature: 'F-08',
    name: 'Envío de oferta sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post(`/api/v1/needs/${randomUUID()}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 401);
    },
  },

  // BVA F-09: Aceptación de Oferta y Custodia Atómica (Escrow)
  {
    id: 'T2-F09-01',
    feature: 'F-09',
    name: 'Usuario ajeno al solicitante intenta aceptar una oferta ajena responde 403 FORBIDDEN',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client, { claimSeedBonus: true });
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata Forbidden Accept',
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

      const thirdParty = await createStudentSession(client);
      const res = await thirdParty.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });
      assertProblem(res, undefined, 403);
    },
  },
  {
    id: 'T2-F09-02',
    feature: 'F-09',
    name: 'Comprador con saldo insuficiente no puede aceptar oferta por monto mayor a su balance',
    tier: 2,
    run: async (client) => {
      // Create user without seed bonus (balance 0 or 50, but offer is 150)
      const poorBuyer = await createStudentSession(client, { claimSeedBonus: false });
      const need = await poorBuyer.client.post('/api/v1/needs', {
        title: 'Instrumento Costoso Insuficiente',
        description: 'Instrumento.',
        category: 'ACCESORIOS',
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
        customPriceTL: 140, // Exceeds initial 50 TL
      });

      const res = await poorBuyer.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });
      assert([400, 402, 409, 422].includes(res.status), `Expected error, got ${res.status}`);
    },
  },
  {
    id: 'T2-F09-03',
    feature: 'F-09',
    name: 'Aceptación de oferta referenciando UUID de necesidad inexistente responde 404',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.post('/api/v1/needs/accept-offer', {
        needId: randomUUID(),
        offerId: randomUUID(),
        acceptedQuantity: 1,
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F09-04',
    feature: 'F-09',
    name: 'Rechazo de aceptación con cantidad aceptada igual a cero (acceptedQuantity: 0)',
    tier: 2,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const res = await requester.client.post('/api/v1/needs/accept-offer', {
        needId: randomUUID(),
        offerId: randomUUID(),
        acceptedQuantity: 0,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F09-05',
    feature: 'F-09',
    name: 'Intento de aceptar oferta sin autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/needs/accept-offer', {
        needId: randomUUID(),
        offerId: randomUUID(),
        acceptedQuantity: 1,
      });
      assertProblem(res, undefined, 401);
    },
  },

  // BVA F-10: Tasación Algorítmica con Bandas Anti-Inflación (±15%)
  {
    id: 'T2-F10-01',
    feature: 'F-10',
    name: 'Precio customizado superior al 15% del valor sugerido es rechazado por el tabulador',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
        customPriceTL: 155, // Max global is 150
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F10-02',
    feature: 'F-10',
    name: 'Precio customizado inferior al 15% del valor sugerido es rechazado',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
        customPriceTL: 5,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F10-03',
    feature: 'F-10',
    name: 'Precio customizado negativo (customPriceTL: -10) responde 422 VALIDATION_ERROR',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
        customPriceTL: -10,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F10-04',
    feature: 'F-10',
    name: 'Categoría no reconocida en tabulador responde 422 VALIDATION_ERROR',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'CATEGORIA_INVALIDA',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F10-05',
    feature: 'F-10',
    name: 'Simulación de tasación omitiendo categoría obligatoria responde 422',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/simulate', {});
      assertProblem(res, undefined, 422);
    },
  },
];
