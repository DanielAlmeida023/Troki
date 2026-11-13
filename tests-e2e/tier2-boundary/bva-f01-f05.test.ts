import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession } from '../helpers/auth.js';
import { assertProblem } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // BVA F-01: Autenticación Institucional Google OAuth 2.0 PUCP
  {
    id: 'T2-F01-01',
    feature: 'F-01',
    name: 'Rechazo de correo no institucional (ej. dominio @gmail.com) con error 400/422',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/auth/institutional', {
        email: 'estudiante.externo@gmail.com',
        fullName: 'Estudiante Externo',
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F01-02',
    feature: 'F-01',
    name: 'Rechazo de payload sin campo obligatorio email con error 422 VALIDATION_ERROR',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/auth/institutional', {
        fullName: 'Solo Nombre',
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F01-03',
    feature: 'F-01',
    name: 'Rechazo de nombre de usuario con longitud inferior al mínimo (1 carácter)',
    tier: 2,
    run: async (client) => {
      const res = await client.post('/api/v1/auth/institutional', {
        email: `a2024${randomUUID().slice(0, 8)}@pucp.edu.pe`,
        fullName: 'A',
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F01-04',
    feature: 'F-01',
    name: 'Rechazo de nombre de usuario excediendo límite superior (más de 160 caracteres)',
    tier: 2,
    run: async (client) => {
      const longName = 'A'.repeat(161);
      const res = await client.post('/api/v1/auth/institutional', {
        email: `a2024${randomUUID().slice(0, 8)}@pucp.edu.pe`,
        fullName: longName,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F01-05',
    feature: 'F-01',
    name: 'Consulta de GET /api/v1/auth/me sin token de sesión responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.get('/api/v1/auth/me');
      assertProblem(res, undefined, 401);
    },
  },

  // BVA F-02: Código de Ética y No Comercialización
  {
    id: 'T2-F02-01',
    feature: 'F-02',
    name: 'Intento de consultar billetera sin sesión retorna 401 UNAUTHORIZED en formato RFC 7807',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.get('/api/v1/wallet/me');
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F02-02',
    feature: 'F-02',
    name: 'Envío de token Bearer adulterado responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const corruptClient = client.clone({ token: 'token_falso_adulterado_xyz' });
      const res = await corruptClient.get('/api/v1/auth/me');
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F02-03',
    feature: 'F-02',
    name: 'Token Bearer vacío o con espacios responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const emptyTokenClient = client.clone({ token: '   ' });
      const res = await emptyTokenClient.get('/api/v1/auth/me');
      assertProblem(res, undefined, 401);
    },
  },
  {
    id: 'T2-F02-04',
    feature: 'F-02',
    name: 'Payload JSON sintácticamente corrupto responde 400 BAD_REQUEST o 422',
    tier: 2,
    run: async (client) => {
      const res = await client.request('/api/v1/auth/institutional', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"email": "incompleto...',
      });
      assert([400, 422].includes(res.status), `Expected 400/422, got ${res.status}`);
    },
  },
  {
    id: 'T2-F02-05',
    feature: 'F-02',
    name: 'Origin de solicitud no autorizado en cabeceras de mutación responde 403 INVALID_ORIGIN',
    tier: 2,
    run: async (client) => {
      const res = await client.request('/api/v1/auth/institutional', {
        method: 'POST',
        headers: {
          'Origin': 'https://sitio-malicioso.com',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: 'test@pucp.edu.pe', fullName: 'Test' }),
      });
      assertProblem(res, 'INVALID_ORIGIN', 403);
    },
  },

  // BVA F-03: Perfil y Preferencias Circulares
  {
    id: 'T2-F03-01',
    feature: 'F-03',
    name: 'Consulta de nombres con UUIDs inexistentes devuelve mapa vacío sin error de servidor',
    tier: 2,
    run: async (client) => {
      const fakeId = randomUUID();
      const res = await client.get(`/api/v1/users/names?ids=${fakeId}`);
      assert.equal(res.status, 200);
      assert.deepEqual(res.data.users, {});
    },
  },
  {
    id: 'T2-F03-02',
    feature: 'F-03',
    name: 'Consulta de nombres con formato UUID malformado no produce caída del servidor',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/users/names?ids=malformed-id-1234');
      assert([200, 400, 422].includes(res.status));
    },
  },
  {
    id: 'T2-F03-03',
    feature: 'F-03',
    name: 'Inyección de caracteres SQL en parámetro ids es sanitizada por el motor',
    tier: 2,
    run: async (client) => {
      const sqlInjection = "' OR 1=1; DROP TABLE users; --";
      const res = await client.get(`/api/v1/users/names?ids=${encodeURIComponent(sqlInjection)}`);
      assert([200, 400, 422].includes(res.status));
      assert(!res.rawText.includes('syntax error'));
    },
  },
  {
    id: 'T2-F03-04',
    feature: 'F-03',
    name: 'Consulta con método HTTP no soportado (POST a /auth/me) responde 405 METHOD_NOT_ALLOWED',
    tier: 2,
    run: async (client) => {
      const res = await client.request('/api/v1/auth/me', { method: 'POST' });
      assertProblem(res, undefined, 405);
      assert(res.headers.has('allow'), 'Debe incluir cabecera Allow');
    },
  },
  {
    id: 'T2-F03-05',
    feature: 'F-03',
    name: 'Ruta inexistente bajo /auth/ responde 404 NOT_FOUND con estructura RFC 7807',
    tier: 2,
    run: async (client) => {
      const res = await client.get('/api/v1/auth/non-existent-subpath');
      assertProblem(res, 'NOT_FOUND', 404);
    },
  },

  // BVA F-04: Publicación Asistida y Stock Multi-Unidad
  {
    id: 'T2-F04-01',
    feature: 'F-04',
    name: 'Rechazo de publicación con lista de chequeo operativo incompleta (safe: false)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Bata Insegura',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: false, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F04-02',
    feature: 'F-04',
    name: 'Rechazo de publicación con cantidad de stock total igual a cero (quantityTotal: 0)',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Bata Sin Stock',
        description: 'Bata.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 0,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F04-03',
    feature: 'F-04',
    name: 'Rechazo de publicación con título vacío o menor a 3 caracteres',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Ab',
        description: 'Descripción válida de más de diez caracteres.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F04-04',
    feature: 'F-04',
    name: 'Rechazo de publicación con código de categoría inexistente en el tabulador',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Item Categoria Invalida',
        description: 'Descripción válida.',
        category: 'CATEGORIA_INVENTADA_XYZ',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });
      assertProblem(res, undefined, 422);
    },
  },
  {
    id: 'T2-F04-05',
    feature: 'F-04',
    name: 'Rechazo de publicación sin sesión de autenticación responde 401 UNAUTHORIZED',
    tier: 2,
    run: async (client) => {
      const unauthClient = client.clone();
      unauthClient.clearToken();
      const res = await unauthClient.post('/api/v1/items', {
        title: 'Bata Sin Auth',
        description: 'Bata sin autenticar.',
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

  // BVA F-05: Gestión de Publicaciones Propias (Pausa, Edición, Retiro)
  {
    id: 'T2-F05-01',
    feature: 'F-05',
    name: 'Intento de modificar un artículo ajeno responde 403 FORBIDDEN',
    tier: 2,
    run: async (client) => {
      const sellerA = await createStudentSession(client);
      const item = await sellerA.client.post('/api/v1/items', {
        title: 'Articulo de Seller A',
        description: 'Articulo original.',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 30,
      });

      const userB = await createStudentSession(client);
      const patchRes = await userB.client.patch(`/api/v1/items/${item.data.id}`, {
        description: 'Intento de hackeo por user B',
      });
      assertProblem(patchRes);
      assert([403, 404].includes(patchRes.status), `Expected 403 or 404, got ${patchRes.status}`);
    },
  },
  {
    id: 'T2-F05-02',
    feature: 'F-05',
    name: 'Intento de pausar un artículo perteneciente a otro usuario responde 403 o 404 por RLS',
    tier: 2,
    run: async (client) => {
      const sellerA = await createStudentSession(client);
      const item = await sellerA.client.post('/api/v1/items', {
        title: 'Articulo Pausa Ajena',
        description: 'Articulo de A.',
        category: 'BATAS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 35,
      });

      const userB = await createStudentSession(client);
      const pauseRes = await userB.client.delete(`/api/v1/items/${item.data.id}/pause`);
      assertProblem(pauseRes);
      assert([403, 404].includes(pauseRes.status), `Expected 403 or 404, got ${pauseRes.status}`);
    },
  },
  {
    id: 'T2-F05-03',
    feature: 'F-05',
    name: 'Intento de editar un UUID de artículo que no existe responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.patch(`/api/v1/items/${randomUUID()}`, {
        description: 'Edicion fantasma',
      });
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F05-04',
    feature: 'F-05',
    name: 'Intento de pausar un UUID de artículo que no existe responde 404 NOT_FOUND',
    tier: 2,
    run: async (client) => {
      const user = await createStudentSession(client);
      const res = await user.client.delete(`/api/v1/items/${randomUUID()}/pause`);
      assertProblem(res, undefined, 404);
    },
  },
  {
    id: 'T2-F05-05',
    feature: 'F-05',
    name: 'Envío de precio customizado negativo en actualización responde 422 VALIDATION_ERROR',
    tier: 2,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const item = await seller.client.post('/api/v1/items', {
        title: 'Item Precio Negativo Test',
        description: 'Item original.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: {},
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'SP-CIA-LOBBY',
        isSolidarityDonation: false,
        customPriceTL: 20,
      });

      const patchRes = await seller.client.patch(`/api/v1/items/${item.data.id}`, {
        customPriceTL: -10,
      });
      assertProblem(patchRes, undefined, 422);
    },
  },
];
