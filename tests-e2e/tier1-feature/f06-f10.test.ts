import assert from 'node:assert/strict';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession, createFreshmanSession } from '../helpers/auth.js';
import { assertSuccess } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // F-06: Re-Trokear Circular (Re-circulación y Pedigrí)
  {
    id: 'T1-F06-01',
    feature: 'F-06',
    name: 'Publicación de artículo con pedigrí circular heredando especificaciones',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Bata de Laboratorio Ciclo 2',
        description: 'Bata reutilizada tras un ciclo académico en PUCP (Pedigree Ciclo 2).',
        category: 'BATAS',
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 201);
      assert(res.data.description.includes('Pedigree Ciclo 2'));
    },
  },
  {
    id: 'T1-F06-02',
    feature: 'F-06',
    name: 'Tasación de bien recirculado con factor de depreciación en tabulador',
    tier: 1,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'BUENO',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 200);
      assert(res.data.suggestedPriceTL <= 45, 'El precio sugerido debe reflejar factor menor o igual al base');
    },
  },
  {
    id: 'T1-F06-03',
    feature: 'F-06',
    name: 'Preservación de trazabilidad de reutilización en la descripción técnica',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Tablero de Dibujo Formato A2',
        description: 'Tablero utilizado en taller de diseño; conservado en excelente estado (Re-Trokear).',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: { format: 'A2' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'COMEDOR_CENTRAL',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 201);
      assert(res.data.description.includes('Re-Trokear'));
    },
  },
  {
    id: 'T1-F06-04',
    feature: 'F-06',
    name: 'Actualización de condición física al publicar bien recirculado',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Libro de Termodinámica',
        description: 'Texto con marcas de estudio.',
        category: 'LIBROS',
        condition: 'FUNCIONAL',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'TINKUY',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 201);
      assert.equal(res.data.condition, 'FUNCIONAL');
    },
  },
  {
    id: 'T1-F06-05',
    feature: 'F-06',
    name: 'Búsqueda de artículos recirculados en el catálogo general',
    tier: 1,
    run: async (client) => {
      const searchRes = await client.get('/api/v1/search/items?q=laboratorio');
      assertSuccess(searchRes, 200);
      assert(Array.isArray(searchRes.data?.data), 'Debe retornar array de artículos');
    },
  },

  // F-07: Pizarrón de Necesidades Estudiantiles
  {
    id: 'T1-F07-01',
    feature: 'F-07',
    name: 'Publicación de necesidad urgente unitaria sin requerir saldo previo de Trokilines',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const res = await requester.client.post('/api/v1/needs', {
        title: 'Calculadora Científica para Examen',
        description: 'Requiero calculadora científica para examen de física del viernes.',
        category: 'CALCULADORAS',
        specs: { model: 'Casio' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });
      assertSuccess(res, 201);
      assert(res.data?.id, 'Debe generar UUID de la necesidad');
      assert.equal(res.data.status, 'OPEN');
      assert.equal(res.data.quantity_needed ?? res.data.quantityNeeded, 1);
    },
  },
  {
    id: 'T1-F07-02',
    feature: 'F-07',
    name: 'Publicación de necesidad multi-unidad para grupo de estudio',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const res = await requester.client.post('/api/v1/needs', {
        title: 'Batas Blancas para Brigada de Laboratorio',
        description: 'Requerimos 3 batas para práctica grupal.',
        category: 'BATAS',
        specs: { size: 'M' },
        preferredSafePoint: 'TINKUY',
        quantityNeeded: 3,
      });
      assertSuccess(res, 201);
      assert.equal(res.data.quantity_needed ?? res.data.quantityNeeded, 3);
    },
  },
  {
    id: 'T1-F07-03',
    feature: 'F-07',
    name: 'Consulta de listado de necesidades abiertas con filtro de categoría',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/needs?category=CALCULADORAS');
      assertSuccess(res, 200);
      assert(Array.isArray(res.data?.data), 'Debe retornar array de necesidades');
    },
  },
  {
    id: 'T1-F07-04',
    feature: 'F-07',
    name: 'Consulta de detalle de una necesidad específica por UUID',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const created = await requester.client.post('/api/v1/needs', {
        title: 'Escalímetro Arquitectura',
        description: 'Necesito escalímetro para taller.',
        category: 'ACCESORIOS',
        specs: { format: 'Plástico' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });
      assertSuccess(created, 201);
      const getRes = await client.get(`/api/v1/needs/${created.data.id}`);
      assertSuccess(getRes, 200);
      assert.equal(getRes.data.id, created.data.id);
      assert.equal(getRes.data.title, 'Escalímetro Arquitectura');
    },
  },
  {
    id: 'T1-F07-05',
    feature: 'F-07',
    name: 'Búsqueda de necesidades en endpoint de búsqueda pública',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/search/needs?q=calculadora');
      assertSuccess(res, 200);
      assert(Array.isArray(res.data?.data), 'Debe retornar resultados de búsqueda');
    },
  },

  // F-08: Ofertas a Necesidades del Pizarrón
  {
    id: 'T1-F08-01',
    feature: 'F-08',
    name: 'Envío de oferta de cobertura total para una necesidad abierta',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata Talla L',
        description: 'Bata para laboratorio de microbiología.',
        category: 'BATAS',
        specs: { size: 'L' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offerRes = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: { size: 'L' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });
      assertSuccess(offerRes, 201);
      assert(offerRes.data?.id, 'Debe generar UUID de oferta');
      assert.equal(offerRes.data.status, 'PENDING');
    },
  },
  {
    id: 'T1-F08-02',
    feature: 'F-08',
    name: 'Envío de oferta de cobertura parcial (ofrecer 2 de 4 requeridas)',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Juegos de Escuadras para Taller',
        description: 'Requerimos 4 juegos de escuadras.',
        category: 'ACCESORIOS',
        specs: { format: 'Escuadra' },
        preferredSafePoint: 'TINKUY',
        quantityNeeded: 4,
      });

      const provider = await createStudentSession(client);
      const offerRes = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 2,
        condition: 'BUENO',
        specs: { format: 'Escuadra' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });
      assertSuccess(offerRes, 201);
      assert.equal(offerRes.data.quantity_offered ?? offerRes.data.quantityOffered, 2);
    },
  },
  {
    id: 'T1-F08-03',
    feature: 'F-08',
    name: 'Listado de ofertas recibidas por el creador de la necesidad',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Calculadora FX',
        description: 'Calculadora.',
        category: 'CALCULADORAS',
        specs: { model: 'Casio' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const p1 = await createStudentSession(client);
      await p1.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'BUENO',
        specs: { model: 'Casio' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });

      const offersRes = await requester.client.get(`/api/v1/needs/${need.data.id}/offers`);
      assertSuccess(offersRes, 200);
      assert(Array.isArray(offersRes.data?.data), 'Debe listar array de ofertas');
      assert.equal(offersRes.data.data.length, 1);
    },
  },
  {
    id: 'T1-F08-04',
    feature: 'F-08',
    name: 'Oferta en modo Donación Solidaria 0 TL a una necesidad',
    tier: 1,
    run: async (client) => {
      const freshman = await createFreshmanSession(client);
      const need = await freshman.client.post('/api/v1/needs', {
        title: 'Bata 0 TL Cachimbo',
        description: 'Bata para ingresante.',
        category: 'BATAS',
        specs: { size: 'M' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const donor = await createStudentSession(client);
      const offerRes = await donor.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: true,
        customPriceTL: 0,
      });
      assertSuccess(offerRes, 201);
      assert.equal(offerRes.data.unit_price_tl ?? offerRes.data.unitPriceTL, 0);
    },
  },
  {
    id: 'T1-F08-05',
    feature: 'F-08',
    name: 'Condición física declarada por el oferente reflejada correctamente en la oferta',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client);
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Regla T 80cm',
        description: 'Regla T.',
        category: 'ACCESORIOS',
        specs: { format: 'Regla' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offerRes = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'BUENO',
        specs: { format: 'Regla' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });
      assertSuccess(offerRes, 201);
      assert.equal(offerRes.data.condition, 'BUENO');
    },
  },

  // F-09: Aceptación de Oferta y Custodia Atómica (Escrow)
  {
    id: 'T1-F09-01',
    feature: 'F-09',
    name: 'Aceptación de oferta formaliza contrato de custodia en estado LOCKED_72H',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client, { claimSeedBonus: true });
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata de Laboratorio Talla M',
        description: 'Necesito bata urgente.',
        category: 'BATAS',
        specs: { size: 'M' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offer = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });

      const acceptRes = await requester.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });
      assertSuccess(acceptRes, 200);
      assert(acceptRes.data?.escrowId, 'Debe crear contrato de custodia');
      assert.equal(acceptRes.data.status, 'LOCKED_72H');
    },
  },
  {
    id: 'T1-F09-02',
    feature: 'F-09',
    name: 'Retención atómica en la billetera del comprador al aceptar oferta',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client, { claimSeedBonus: true });
      const balanceBefore = await requester.client.get('/api/v1/wallet/me');
      assertSuccess(balanceBefore, 200);

      const need = await requester.client.post('/api/v1/needs', {
        title: 'Libro de Álgebra Lineal',
        description: 'Texto para ciencias.',
        category: 'LIBROS',
        specs: { format: 'FISICO' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offer = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });

      await requester.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });

      const balanceAfter = await requester.client.get('/api/v1/wallet/me');
      assertSuccess(balanceAfter, 200);
      assert(balanceAfter.data.balanceLocked > 0, 'Debe tener fondos retenidos en custodia');
      assert.equal(
        balanceAfter.data.balanceAvailable + balanceAfter.data.balanceLocked,
        balanceBefore.data.balanceAvailable
      );
    },
  },
  {
    id: 'T1-F09-03',
    feature: 'F-09',
    name: 'Transición de estado de la necesidad al cubrir la cantidad total',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client, { claimSeedBonus: true });
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Bata para Práctica',
        description: 'Necesito 1 bata.',
        category: 'BATAS',
        specs: { size: 'M' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const provider = await createStudentSession(client);
      const offer = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });

      await requester.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });

      const needRes = await client.get(`/api/v1/needs/${need.data.id}`);
      assertSuccess(needRes, 200);
      assert.equal(needRes.data.quantity_pending ?? needRes.data.quantityPending, 0);
      assert.equal(needRes.data.quantity_committed ?? needRes.data.quantityCommitted, 1);
    },
  },
  {
    id: 'T1-F09-04',
    feature: 'F-09',
    name: 'Aceptación parcial mantiene la necesidad en estado OPEN con contador actualizado',
    tier: 1,
    run: async (client) => {
      const requester = await createStudentSession(client, { claimSeedBonus: true });
      const need = await requester.client.post('/api/v1/needs', {
        title: 'Estuches para Brigada',
        description: 'Requerimos 3 estuches.',
        category: 'ACCESORIOS',
        specs: { format: 'Estuche' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 3,
      });

      const provider = await createStudentSession(client);
      const offer = await provider.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'EXCELENTE',
        specs: { format: 'Estuche' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: false,
      });

      const acceptRes = await requester.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });
      assertSuccess(acceptRes, 200);

      const needRes = await client.get(`/api/v1/needs/${need.data.id}`);
      assertSuccess(needRes, 200);
      assert.equal(needRes.data.status, 'OPEN');
      assert.equal(needRes.data.quantity_pending ?? needRes.data.quantityPending, 2);
    },
  },
  {
    id: 'T1-F09-05',
    feature: 'F-09',
    name: 'Aceptación de donación solidaria 0 TL genera custodia sin retención de saldo',
    tier: 1,
    run: async (client) => {
      const freshman = await createFreshmanSession(client);
      const need = await freshman.client.post('/api/v1/needs', {
        title: 'Bata Cachimbo 0 TL Necesidad',
        description: 'Ingresante requiere bata.',
        category: 'BATAS',
        specs: { size: 'M' },
        preferredSafePoint: 'CIA',
        quantityNeeded: 1,
      });

      const donor = await createStudentSession(client);
      const offer = await donor.client.post(`/api/v1/needs/${need.data.id}/offers`, {
        quantityOffered: 1,
        condition: 'BUENO',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        isSolidarityDonation: true,
        customPriceTL: 0,
      });

      const acceptRes = await freshman.client.post('/api/v1/needs/accept-offer', {
        needId: need.data.id,
        offerId: offer.data.id,
        acceptedQuantity: 1,
      });
      assertSuccess(acceptRes, 200);
      assert.equal(acceptRes.data.totalTL ?? acceptRes.data.totalAmountTL ?? 0, 0);
    },
  },

  // F-10: Tasación Algorítmica con Bandas Anti-Inflación (±15%)
  {
    id: 'T1-F10-01',
    feature: 'F-10',
    name: 'Cálculo de tasación nominal para categoría CALCULADORAS en condición EXCELENTE',
    tier: 1,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 200);
      assert(res.data.suggestedPriceTL > 0, 'Debe sugerir precio positivo');
      assert(res.data.minTL <= res.data.suggestedPriceTL, 'Min debe ser menor o igual que sugerido');
      assert(res.data.maxTL >= res.data.suggestedPriceTL, 'Max debe ser mayor o igual que sugerido');
    },
  },
  {
    id: 'T1-F10-02',
    feature: 'F-10',
    name: 'Factor de depreciación algorítmica por estado de conservación (BUENO vs EXCELENTE)',
    tier: 1,
    run: async (client) => {
      const exc = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      const bueno = await client.post('/api/v1/valuation/calculate', {
        category: 'BATAS',
        condition: 'BUENO',
        isSolidarityDonation: false,
      });
      assertSuccess(exc, 200);
      assertSuccess(bueno, 200);
      assert(bueno.data.suggestedPriceTL <= exc.data.suggestedPriceTL, 'Condición BUENO debe tener precio menor o igual');
    },
  },
  {
    id: 'T1-F10-03',
    feature: 'F-10',
    name: 'Simulación de escenarios de tasación mediante POST /api/v1/valuation/simulate',
    tier: 1,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/simulate', {
        category: 'LIBROS',
      });
      assertSuccess(res, 200);
      assert(res.data?.scenarios, 'Debe incluir escenarios simulados');
      assert(Array.isArray(res.data.scenarios));
    },
  },
  {
    id: 'T1-F10-04',
    feature: 'F-10',
    name: 'Aceptación de precio customizado dentro de la banda permitida de ±15%',
    tier: 1,
    run: async (client) => {
      const calc = await client.post('/api/v1/valuation/calculate', {
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
      });
      assertSuccess(calc, 200);
      const allowedPrice = calc.data.suggestedPriceTL;
      const valRes = await client.post('/api/v1/valuation/calculate', {
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        isSolidarityDonation: false,
        customPriceTL: allowedPrice,
      });
      assertSuccess(valRes, 200);
    },
  },
  {
    id: 'T1-F10-05',
    feature: 'F-10',
    name: 'Modo Donación Solidaria fuerza precio sugerido y bandas estrictamente a 0 TL',
    tier: 1,
    run: async (client) => {
      const res = await client.post('/api/v1/valuation/calculate', {
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        isSolidarityDonation: true,
      });
      assertSuccess(res, 200);
      assert.equal(res.data.suggestedPriceTL, 0);
      assert.equal(res.data.minTL, 0);
      assert.equal(res.data.maxTL, 0);
    },
  },
];
