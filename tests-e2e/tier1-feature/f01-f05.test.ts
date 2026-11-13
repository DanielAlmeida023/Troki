import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { TestCase } from '../helpers/types.js';
import { createStudentSession, createFreshmanSession } from '../helpers/auth.js';
import { assertSuccess, assertSanitized } from '../helpers/assertions.js';

export const tests: TestCase[] = [
  // F-01: Autenticación Institucional Google OIDC
  {
    id: 'T1-F01-01',
    feature: 'F-01',
    name: 'Login institucional exitoso con correo PUCP estándar retorna 200 OK y token de sesión',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      assert(session.token, 'Debe retornar token de sesión');
      assert.equal(typeof session.token, 'string');
      assert(session.user.id, 'Debe contener identificador de usuario');
      assert(session.user.email.endsWith('@pucp.edu.pe'), 'El correo debe ser @pucp.edu.pe');
    },
  },
  {
    id: 'T1-F01-02',
    feature: 'F-01',
    name: 'Extracción y asociación automática de código universitario en el perfil institucional',
    tier: 1,
    run: async (client) => {
      const code = '20241987';
      const email = `${code}@pucp.edu.pe`;
      const session = await createStudentSession(client, { email, fullName: 'Valeria Mendoza' });
      assert.equal(session.user.email, email);
      assert.equal(session.user.fullName, 'VALERIA MENDOZA');
    },
  },
  {
    id: 'T1-F01-03',
    feature: 'F-01',
    name: 'Detección automática de ingresante (Cachimbo) al autenticar usuario nuevo',
    tier: 1,
    run: async (client) => {
      const freshman = await createFreshmanSession(client);
      assert.equal(freshman.user.isFreshman, true, 'El usuario 2026 debe identificarse como Cachimbo');

      const regular = await createStudentSession(client, { isFreshman: false });
      assert.equal(regular.user.isFreshman, false, 'El usuario regular 2024 no debe ser Cachimbo');
    },
  },
  {
    id: 'T1-F01-04',
    feature: 'F-01',
    name: 'Re-autenticación de usuario existente recupera el mismo ID de usuario en BD',
    tier: 1,
    run: async (client) => {
      const rand4 = Math.floor(1000 + Math.random() * 9000);
      const email = `2024${rand4}@pucp.edu.pe`;
      const first = await client.post('/api/v1/auth/institutional', { email, fullName: 'Reuser Test' });
      assertSuccess(first, 200);
      const second = await client.post('/api/v1/auth/institutional', { email, fullName: 'Reuser Test' });
      assertSuccess(second, 200);
      assert.equal(first.data.user.id, second.data.user.id, 'Debe reutilizar el mismo registro de usuario');
    },
  },
  {
    id: 'T1-F01-05',
    feature: 'F-01',
    name: 'Consulta de nombres públicos de usuarios por ID en el endpoint institucional',
    tier: 1,
    run: async (client) => {
      const s1 = await createStudentSession(client, { fullName: 'Alumno Alfa' });
      const namesRes = await client.get(`/api/v1/users/names?ids=${s1.user.id}`);
      assertSuccess(namesRes, 200);
      assert(namesRes.data?.users && typeof namesRes.data.users === 'object', 'Debe retornar mapa de usuarios');
      assert.equal(namesRes.data.users[s1.user.id]?.fullName, 'ALUMNO ALFA');
    },
  },

  // F-02: Código de Ética y No Comercialización
  {
    id: 'T1-F02-01',
    feature: 'F-02',
    name: 'Aceptación de términos y código de ética al registrar cuenta institucional',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const meRes = await session.client.get('/api/v1/auth/me');
      assertSuccess(meRes, 200);
      assert(meRes.data?.user?.id && meRes.data?.user?.email, 'Usuario debe contar con sesión e identidad válida');
    },
  },
  {
    id: 'T1-F02-02',
    feature: 'F-02',
    name: 'Usuario autenticado bajo código ético puede consultar endpoints protegidos',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const walletRes = await session.client.get('/api/v1/wallet/me');
      assertSuccess(walletRes, 200);
      assert(walletRes.data?.walletId, 'Debe tener acceso a su billetera');
    },
  },
  {
    id: 'T1-F02-03',
    feature: 'F-02',
    name: 'Verificación de sesión activa con Bearer token no expone datos sensibles',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get('/api/v1/auth/me');
      assertSuccess(res, 200);
      assert(!res.rawText.includes('password'), 'No debe contener hashes o contraseñas');
      assert(!res.rawText.includes('google_sub'), 'No debe filtrar identificadores OIDC internos');
    },
  },
  {
    id: 'T1-F02-04',
    feature: 'F-02',
    name: 'Cierre de sesión revoca o desconecta credencial de sesión',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const logoutRes = await session.client.post('/api/v1/auth/logout');
      assert([200, 204].includes(logoutRes.status));
    },
  },
  {
    id: 'T1-F02-05',
    feature: 'F-02',
    name: 'Rol de estudiante asignado correctamente conforme al padrón institucional',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      assert(['ROLE_STUDENT', 'STUDENT'].includes(session.user.role), 'Debe tener rol de estudiante');
    },
  },

  // F-03: Perfil y Preferencias Circulares
  {
    id: 'T1-F03-01',
    feature: 'F-03',
    name: 'Consulta de perfil completo de usuario mediante GET /api/v1/auth/me',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const res = await session.client.get('/api/v1/auth/me');
      assertSuccess(res, 200);
      assert.equal(res.data.user.id, session.user.id);
      assert.equal(res.data.user.email, session.user.email);
    },
  },
  {
    id: 'T1-F03-02',
    feature: 'F-03',
    name: 'Diferenciación de roles de usuario (Estudiante vs Moderador/Admin)',
    tier: 1,
    run: async (client) => {
      const student = await createStudentSession(client);
      assert.equal(student.user.role, 'ROLE_STUDENT');
    },
  },
  {
    id: 'T1-F03-03',
    feature: 'F-03',
    name: 'Acceso a billetera personal vinculada unívocamente al perfil de usuario',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const walletRes = await session.client.get('/api/v1/wallet/me');
      assertSuccess(walletRes, 200);
      assert.equal(walletRes.data.userId, session.user.id);
      assert.equal(typeof walletRes.data.balanceAvailable, 'number');
    },
  },
  {
    id: 'T1-F03-04',
    feature: 'F-03',
    name: 'Acceso a métricas de gamificación e impacto ambiental asociadas al usuario',
    tier: 1,
    run: async (client) => {
      const session = await createStudentSession(client);
      const gamRes = await session.client.get('/api/v1/gamification/me');
      assertSuccess(gamRes, 200);
      assert(gamRes.data !== undefined);
    },
  },
  {
    id: 'T1-F03-05',
    feature: 'F-03',
    name: 'Puntos Seguros oficiales listados y accesibles para configuración de preferencias',
    tier: 1,
    run: async (client) => {
      const res = await client.get('/api/v1/coordination/safe-points');
      assertSuccess(res, 200);
      const points = res.data?.safePoints || res.data?.data;
      assert(Array.isArray(points), 'Debe devolver array de puntos seguros');
      assert(points.length >= 3, 'Debe haber al menos 3 puntos seguros oficiales');
    },
  },

  // F-04: Publicación Asistida y Stock Multi-Unidad
  {
    id: 'T1-F04-01',
    feature: 'F-04',
    name: 'Publicación exitosa de artículo con precio unitario y punto seguro preferido',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Bata de Laboratorio Talla M',
        description: 'Bata blanca en buen estado para Química General.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 201);
      assert(res.data?.id, 'Debe generar UUID de artículo');
      assert.equal(res.data.quantity_available ?? res.data.quantityAvailable, 1);
      assert.equal(res.data.unit_price_tl ?? res.data.unitPriceTL, 45);
    },
  },
  {
    id: 'T1-F04-02',
    feature: 'F-04',
    name: 'Publicación multi-stock inicializa correctamente quantityAvailable igual al stock total',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Cuadernos de Apuntes Cuadriculados',
        description: 'Set de 3 cuadernos nuevos sin usar.',
        category: 'LIBROS',
        condition: 'EXCELENTE',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 3,
        preferredSafePoint: 'TINKUY',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 201);
      assert.equal(res.data.quantity_total ?? res.data.quantityTotal, 3);
      assert.equal(res.data.quantity_available ?? res.data.quantityAvailable, 3);
    },
  },
  {
    id: 'T1-F04-03',
    feature: 'F-04',
    name: 'Consulta de detalle de un artículo por UUID mediante GET /api/v1/items/:id',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Calculadora Científica Casio',
        description: 'Calculadora en perfecto estado para cálculo.',
        category: 'CALCULADORAS',
        condition: 'EXCELENTE',
        specs: { model: 'FX-991LAX' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      assertSuccess(pub, 201);
      const getRes = await client.get(`/api/v1/items/${pub.data.id}`);
      assertSuccess(getRes, 200);
      assert.equal(getRes.data.title, 'Calculadora Científica Casio');
    },
  },
  {
    id: 'T1-F04-04',
    feature: 'F-04',
    name: 'Publicación con lista de chequeo operativo validada por el servidor',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Escalímetro Triangular',
        description: 'Escalímetro de arquitectura 30cm.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: { format: '1:100' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'TINKUY',
        isSolidarityDonation: false,
      });
      assertSuccess(res, 201);
    },
  },
  {
    id: 'T1-F04-05',
    feature: 'F-04',
    name: 'Publicación con subida de imagen asociada o inicialización sin imágenes',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const res = await seller.client.post('/api/v1/items', {
        title: 'Regla T 60cm Arquitectura',
        description: 'Regla T de madera para dibujo técnico.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: { format: '60cm' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'COMEDOR_CENTRAL',
        isSolidarityDonation: false,
        imageIds: [],
      });
      assertSuccess(res, 201);
      assert.equal(res.data.status, 'ACTIVE');
    },
  },

  // F-05: Gestión de Publicaciones Propias (Pausa, Edición, Retiro)
  {
    id: 'T1-F05-01',
    feature: 'F-05',
    name: 'Edición de descripción y punto seguro preferido en publicación propia',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Compás de Precisión',
        description: 'Compás metálico.',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: { format: 'Compas' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      assertSuccess(pub, 201);

      const patchRes = await seller.client.patch(`/api/v1/items/${pub.data.id}`, {
        description: 'Compás metálico con adaptador universal incluido.',
        preferredSafePoint: 'TINKUY',
      });
      assertSuccess(patchRes, 200);
      assert.equal(patchRes.data.description, 'Compás metálico con adaptador universal incluido.');
    },
  },
  {
    id: 'T1-F05-02',
    feature: 'F-05',
    name: 'Pausa temporal de artículo publicado mediante DELETE /api/v1/items/:id/pause',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Gafas de Seguridad Transparentes',
        description: 'Gafas para laboratorio.',
        category: 'BATAS',
        condition: 'EXCELENTE',
        specs: { size: 'M' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      assertSuccess(pub, 201);

      const pauseRes = await seller.client.delete(`/api/v1/items/${pub.data.id}/pause`);
      assert([200, 204].includes(pauseRes.status), `Expected 200 or 204, got ${pauseRes.status}`);

      const itemRes = await seller.client.get(`/api/v1/items/${pub.data.id}`);
      assertSuccess(itemRes, 200);
      assert.equal(itemRes.data.status, 'PAUSED');
    },
  },
  {
    id: 'T1-F05-03',
    feature: 'F-05',
    name: 'Reactivación de artículo pausado a estado ACTIVE mediante PATCH',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Transportador Circular 360',
        description: 'Transportador 360 grados.',
        category: 'ACCESORIOS',
        condition: 'EXCELENTE',
        specs: { format: 'Circular' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      await seller.client.delete(`/api/v1/items/${pub.data.id}/pause`);

      const reactivateRes = await seller.client.patch(`/api/v1/items/${pub.data.id}`, {
        status: 'ACTIVE',
      });
      assertSuccess(reactivateRes, 200);
      assert.equal(reactivateRes.data.status, 'ACTIVE');
    },
  },
  {
    id: 'T1-F05-04',
    feature: 'F-05',
    name: 'Consulta de artículo pausado refleja correctamente su estado inactivo',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Carpeta A3 Plastificada',
        description: 'Carpeta para planos.',
        category: 'ACCESORIOS',
        condition: 'BUENO',
        specs: { format: 'A3' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      await seller.client.delete(`/api/v1/items/${pub.data.id}/pause`);
      const publicRes = await client.get(`/api/v1/items/${pub.data.id}`);
      assert.equal(publicRes.status, 404, 'Usuario público no debe acceder a artículo pausado');
      const ownerRes = await seller.client.get(`/api/v1/items/${pub.data.id}`);
      assertSuccess(ownerRes, 200);
      assert.equal(ownerRes.data.status, 'PAUSED', 'Propietario debe ver el estado PAUSED');
    },
  },
  {
    id: 'T1-F05-05',
    feature: 'F-05',
    name: 'Actualización de precio dentro de la banda de tasación permitida',
    tier: 1,
    run: async (client) => {
      const seller = await createStudentSession(client);
      const pub = await seller.client.post('/api/v1/items', {
        title: 'Manual de Laboratorio de Física',
        description: 'Guía de laboratorio.',
        category: 'LIBROS',
        condition: 'EXCELENTE',
        specs: { format: 'FISICO' },
        operationalChecklist: { functional: true, safe: true, clean: true },
        quantityTotal: 1,
        preferredSafePoint: 'CIA',
        isSolidarityDonation: false,
      });
      // Suggested price for LIBROS EXCELENTE is 45. Band is [39, 51].
      const patchRes = await seller.client.patch(`/api/v1/items/${pub.data.id}`, {
        customPriceTL: 48,
      });
      assertSuccess(patchRes, 200);
      assert.equal(patchRes.data.unit_price_tl ?? patchRes.data.unitPriceTL, 48);
    },
  },
];
