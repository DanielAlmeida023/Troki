# Contrato de Endpoints de API REST para el Equipo Frontend (API Contract v1.0)
## Especificación Exhaustiva de Cabeceras, Payloads, Códigos de Estado y Manejo de Errores RFC 7807

**Proyecto:** Troki — Plataforma Universitaria Independiente de Economía Circular  
**Dirigido a:** Equipo de Desarrollo Frontend (Web PWA, Mobile First)  
**Versión de la API:** `v1.0.0`  
**Base URL Producción:** `https://api.troki.app/api/v1`  
**Base URL Desarrollo Local:** `http://localhost:3000/api/v1`  
**Formato de Intercambio:** `application/json` (UTF-8 estricto)  
**Documentos de Referencia:** [SRS-Troki-ISO29148-v3.0.md](../01-requirements/SRS-Troki-ISO29148-v3.0.md) y [SAD-Troki-arc42.md](../02-architecture/SAD-Troki-arc42.md).

---

## 1. Convenciones Globales de Comunicación y Cabeceras

Para erradicar errores de red, bloqueos por CORS o rechazos de autenticación, el equipo Frontend debe configurar el cliente HTTP (Axios / Fetch / TanStack Query) con las siguientes reglas obligatorias:

```mermaid
flowchart TD
    subgraph FrontendRequest["Petición HTTP del Cliente (Frontend)"]
        H1["Content-Type: application/json"]
        H2["Accept: application/json"]
        H3["Authorization: Bearer &lt;JWT&gt; (Si requiere Auth)"]
        H4["Idempotency-Key: &lt;UUIDv4&gt; (En mutaciones críticas)"]
    end

    subgraph BackendGateway["API Gateway / Backend Edge"]
        V1["Validación de CORS y Origen PUCP"]
        V2["Validación de Cabeceras y Token OIDC"]
        V3["Validación de Payload con Esquemas Zod"]
    end

    subgraph ResponseHandling["Respuestas Estandarizadas"]
        R_OK["200 / 201 / 204: Payload JSON de Éxito"]
        R_ERR["4xx / 5xx: Formato Estándar RFC 7807 (Problem Details)"]
    end

    FrontendRequest --> BackendGateway
    BackendGateway --> ResponseHandling
```

### 1.1 Cabeceras HTTP Globales de Solicitud (Request Headers)

| Cabecera | Tipo | Obligatoria en | Valor Esperado / Ejemplo | Descripción y Causa de Error si Falta |
| :--- | :---: | :--- | :--- | :--- |
| `Content-Type` | String | Todos los `POST`, `PUT`, `PATCH` | `application/json; charset=utf-8` | **Crítica:** Si se omite o es `text/plain`, el backend responde `415 Unsupported Media Type`. |
| `Accept` | String | Todas las peticiones | `application/json` | Exige al servidor responder en JSON. Si falta, puede haber problemas de serialización. |
| `Authorization` | String | Endpoints protegidos | `Bearer eyJhbGciOiJSUzI1NiIs...` | Token JWT de sesión obtenido en el login. Si expira o falta, responde `401 Unauthorized`. |
| `Idempotency-Key`| UUIDv4 | Mutaciones de saldo o stock | `Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d` | **Evita doble cobro:** Requerido en creación de Escrow, cancelación y liquidación de QR. Si el usuario presiona dos veces el botón, el backend procesa solo una vez. |
| `X-Client-Version`| String | Todas las peticiones | `1.0.0` | Telemetría para control de actualizaciones de la PWA. |

### 1.2 Configuración de CORS y Credenciales
- **Orígenes Permitidos:** `https://troki.app`, `https://staging.troki.app` y `http://localhost:3000` (desarrollo).
- **Métodos HTTP Permitidos:** `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`.
- **Headers Expuestos en Respuesta:** `Content-Type`, `Idempotency-Key`, `Retry-After`, `X-Total-Count`, `X-RateLimit-Remaining`.

---

## 2. Estándar de Respuesta de Errores: RFC 7807 (Problem Details)

El backend **NUNCA retornará errores en texto plano ni HTML**. Toda respuesta de error (códigos 4xx y 5xx) sigue estrictamente el formato **RFC 7807**:

### 2.1 Estructura JSON del Error
```json
{
  "type": "https://troki.app/errors/insufficient-balance",
  "title": "Saldo de Trokilines Insuficiente",
  "status": 422,
  "code": "ERR_INSUFFICIENT_FUNDS",
  "detail": "La operación requiere 45 TL, pero tu saldo disponible actual es de 20 TL.",
  "instance": "/api/v1/escrow/request",
  "invalidParams": [
    {
      "name": "requestedQuantity",
      "reason": "El costo total supera tu saldo disponible en 25 TL"
    }
  ],
  "timestamp": "2026-11-02T22:50:00Z"
}
```

### 2.2 Guía de Mapeo de Códigos HTTP para el Frontend
| Código HTTP | Significado en Troki | Acción que debe realizar el Frontend |
| :---: | :--- | :--- |
| `400 Bad Request` | Payload mal formado o JSON inválido sintácticamente. | Mostrar alerta de error genérico en consola. |
| `401 Unauthorized` | Token JWT ausente, expirado o firma inválida. | Limpiar almacenamiento local y redirigir inmediatamente a `/login`. |
| `403 Forbidden` | Usuario autenticado pero sin permisos (ej. no es Cachimbo en modo 0 TL). | Mostrar modal explicativo indicando falta de privilegios. |
| `404 Not Found` | El ítem, necesidad, contrato Escrow o usuario no existe. | Renderizar componente visual de "Recurso no encontrado". |
| `409 Conflict` | Conflicto de estado (ej. el artículo ya fue reservado por otro alumno). | Refrescar la vista para actualizar el stock en pantalla. |
| `422 Unprocessable` | Error de reglas de negocio o validación Zod de campos. | Mapear `invalidParams` a los inputs correspondientes del formulario. |
| `429 Too Many Req` | Rate-limiting excedido (ej. más de 10 logins por minuto). | Leer cabecera `Retry-After: 60` y bloquear el botón con cuenta regresiva. |
| `500 Server Error` | Excepción inesperada en base de datos o servidor. | Mostrar pantalla de error amigable: *"Ocurrió un problema, reintenta en breve"*. |

---

## 3. Catálogo Detallado de Endpoints por Módulo

---

### MÓDULO 1: AUTENTICACIÓN E IDENTIDAD (`AUTH`)

#### 3.1 `POST /api/v1/auth/google`
* **Descripción:** Intercambia el ID Token OIDC retornado por el SDK de Google por una sesión en Troki. Si es su primer ingreso, aprovisiona automáticamente la cuenta, detecta si es Cachimbo (`^[0-9]{8}@pucp.edu.pe`) y abona el bono semilla de +50 TL.
* **Seguridad:** Público (sin Bearer Token previo).
* **Request Headers:**
  - `Content-Type: application/json`
* **Request Body:**
```json
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6IjFkMmUz...",
  "termsAccepted": true
}
```
* **Success Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "d8f4e2a1-7c9b-4e3a-8f1d-2b3c4d5e6f7a",
  "user": {
    "id": "7f8b9a0c-1d2e-3f4a-5b6c-7d8e9f0a1b2c",
    "email": "20261458@pucp.edu.pe",
    "fullName": "Alejandro Torres",
    "avatarUrl": "https://lh3.googleusercontent.com/a/...",
    "isFreshman": true,
    "role": "ROLE_STUDENT",
    "availableBalanceTL": 50,
    "punctualityScore": 100
  }
}
```
* **Error Responses:**
  - `400 Bad Request`: `{"code": "ERR_INVALID_PAYLOAD", "detail": "idToken es obligatorio"}`
  - `403 Forbidden`: `{"code": "ERR_DOMAIN_NOT_ALLOWED", "detail": "Acceso restringido a cuentas institucionales @pucp.edu.pe"}`

---

#### 3.2 `GET /api/v1/auth/me`
* **Descripción:** Retorna el perfil autenticado del estudiante en sesión, su saldo actual y su condición de Cachimbo.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Headers:**
  - `Authorization: Bearer <JWT>`
* **Success Response (200 OK):**
```json
{
  "id": "7f8b9a0c-1d2e-3f4a-5b6c-7d8e9f0a1b2c",
  "email": "20261458@pucp.edu.pe",
  "fullName": "Alejandro Torres",
  "avatarUrl": "https://lh3.googleusercontent.com/a/...",
  "isFreshman": true,
  "role": "ROLE_STUDENT",
  "wallet": {
    "availableTL": 50,
    "lockedTL": 0,
    "totalTL": 50
  },
  "badgeLevel": 1,
  "badgeTitle": "Novato Circular"
}
```

---

### MÓDULO 2: CATÁLOGO Y GESTIÓN DE OBJETOS (`CAT`)

#### 3.3 `POST /api/v1/items/upload-url`
* **Descripción:** Solicita una URL presignada para que el Frontend suba la fotografía directamente al bucket S3/Supabase en formato WebP (<300 KB), sin recargar el servidor de backend.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Body:**
```json
{
  "fileName": "bata-frontal.webp",
  "fileSizeBytes": 245000,
  "contentType": "image/webp"
}
```
* **Success Response (200 OK):**
```json
{
  "uploadUrl": "https://storage.troki.app/item-images/upload?signature=3a8f...",
  "publicUrl": "https://storage.troki.app/item-images/7f8b9a0c-bata-frontal.webp"
}
```

---

#### 3.4 `POST /api/v1/items`
* **Descripción:** Crea una nueva publicación en el catálogo con stock de unidades disponibles. Su vigencia se fija automáticamente a 60 días calendario.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Headers:**
  - `Authorization: Bearer <JWT>`
  - `Content-Type: application/json`
* **Request Body:**
```json
{
  "title": "Bata de Laboratorio Blanca Algodón",
  "description": "Bata para Química y Biología, impecable, sin manchas.",
  "category": "BATAS",
  "condition": "EXCELENTE",
  "priceTL": 45,
  "isSolidarityDonation": false,
  "quantityAvailable": 2,
  "preferredSafePoint": "Tinkuy Plaza Central",
  "specs": {
    "size": "M",
    "material": "100% Algodón"
  },
  "photoUrls": [
    "https://storage.troki.app/item-images/bata-1.webp",
    "https://storage.troki.app/item-images/bata-2.webp",
    "https://storage.troki.app/item-images/bata-3.webp"
  ]
}
```
* **Success Response (201 Created):**
```json
{
  "id": "3b2a1c0d-4e5f-6a7b-8c9d-0e1f2a3b4c5d",
  "title": "Bata de Laboratorio Blanca Algodón",
  "quantityAvailable": 2,
  "priceTL": 45,
  "status": "AVAILABLE",
  "expiresAt": "2027-01-01T22:50:00Z",
  "createdAt": "2026-11-02T22:50:00Z"
}
```
* **Error Responses:**
  - `422 Unprocessable Entity`: `{"code": "ERR_PHOTO_COUNT_INVALID", "detail": "Se requiere un mínimo de 3 fotografías reales"}`
  - `422 Unprocessable Entity`: `{"code": "ERR_PRICE_OUT_OF_BAND", "detail": "El precio 60 TL excede el límite del 15% (máx 52 TL)"}`

---

#### 3.5 `GET /api/v1/items/:id`
* **Descripción:** Retorna el detalle completo de una publicación, incluyendo su stock disponible, el estado de reserva y sus indicadores de Análisis de Ciclo de Vida (ACV).
* **Seguridad:** Público / Opcional `Bearer <JWT>`.
* **Success Response (200 OK):**
```json
{
  "id": "3b2a1c0d-4e5f-6a7b-8c9d-0e1f2a3b4c5d",
  "title": "Bata de Laboratorio Blanca Algodón",
  "description": "Bata para Química y Biología, impecable, sin manchas.",
  "category": "BATAS",
  "condition": "EXCELENTE",
  "priceTL": 45,
  "isSolidarityDonation": false,
  "quantityAvailable": 2,
  "status": "AVAILABLE",
  "preferredSafePoint": "Tinkuy Plaza Central",
  "specs": { "size": "M" },
  "photoUrls": ["https://storage.troki.app/..."],
  "seller": {
    "id": "seller-uuid",
    "fullName": "María Gómez",
    "punctualityScore": 95,
    "badgeTitle": "Guardián del Campus"
  },
  "environmentalImpactUnit": {
    "kgCO2e": 6.8,
    "gramsMaterial": 450,
    "litersWater": 2700
  },
  "expiresAt": "2027-01-01T22:50:00Z"
}
```

---

### MÓDULO 3: TABLERO DE NECESIDADES Y OFERTAS (`NEED`)

#### 3.6 `POST /api/v1/needs`
* **Descripción:** Publica una necesidad comunitaria con la cantidad requerida. No exige saldo de Trokilines al publicar. Vigencia automática de 60 días.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Body:**
```json
{
  "title": "Batas de Laboratorio para grupo de prácticas",
  "category": "BATAS",
  "description": "Buscamos 3 batas talla M para laboratorio de química general.",
  "quantityNeeded": 3,
  "specs": { "size": "M" }
}
```
* **Success Response (201 Created):**
```json
{
  "id": "need-uuid-1234",
  "title": "Batas de Laboratorio para grupo de prácticas",
  "quantityNeeded": 3,
  "quantityPending": 3,
  "quantityCommitted": 0,
  "quantityReceived": 0,
  "status": "OPEN",
  "expiresAt": "2027-01-01T22:50:00Z"
}
```

---

#### 3.7 `POST /api/v1/needs/:id/offers`
* **Descripción:** Un estudiante oferta cubrir parcial o totalmente la cantidad pendiente de una necesidad.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Body:**
```json
{
  "quantityOffered": 1,
  "unitPriceTL": 45,
  "isSolidarityDonation": false,
  "condition": "EXCELENTE",
  "description": "Tengo 1 bata que usé el ciclo pasado, en perfecto estado.",
  "photoUrls": ["https://storage.troki.app/oferta-bata.webp"]
}
```
* **Success Response (201 Created):**
```json
{
  "offerId": "offer-uuid-5678",
  "needId": "need-uuid-1234",
  "quantityOffered": 1,
  "unitPriceTL": 45,
  "status": "PENDING"
}
```
* **Error Responses:**
  - `422 Unprocessable Entity`: `{"code": "ERR_QTY_EXCEEDS_PENDING", "detail": "La cantidad ofertada (2) supera las unidades pendientes (1)"}`

---

#### 3.8 `POST /api/v1/needs/accept-offer`
* **Descripción:** El solicitante acepta una oferta recibida. **Dispara el bloqueo atómico en Escrow de los Trokilines equivalentes** y actualiza el contador de pendientes de la necesidad.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Headers:**
  - `Idempotency-Key: <UUIDv4>`
* **Request Body:**
```json
{
  "needId": "need-uuid-1234",
  "offerId": "offer-uuid-5678"
}
```
* **Success Response (200 OK):**
```json
{
  "success": true,
  "escrowId": "escrow-uuid-9999",
  "status": "LOCKED_72H",
  "acceptedQuantity": 1,
  "totalTL": 45,
  "needRemainingPending": 2,
  "expiresAt": "2026-11-05T22:50:00Z"
}
```
* **Error Responses:**
  - `422 Unprocessable Entity`: `{"code": "ERR_INSUFFICIENT_FUNDS", "detail": "No dispones de 45 TL en tu billetera para aceptar esta oferta"}`

---

### MÓDULO 4: MOTOR DE TASACIÓN ALGORÍTMICA (`VAL`)

#### 3.9 `POST /api/v1/valuation/calculate`
* **Descripción:** Calcula en tiempo real el valor sugerido en Trokilines, los límites de la banda del $\pm 15\%$ y los indicadores ambientales para la categoría y condición seleccionada.
* **Seguridad:** Público / Opcional `Bearer <JWT>`.
* **Request Body:**
```json
{
  "category": "CALCULADORAS",
  "condition": "BUENO",
  "isSolidarityDonation": false
}
```
* **Success Response (200 OK):**
```json
{
  "basePriceTL": 125,
  "conditionMultiplier": 0.8,
  "suggestedPriceTL": 100,
  "minPriceAllowedTL": 85,
  "maxPriceAllowedTL": 115,
  "environmentalImpactUnit": {
    "kgCO2e": 11.5,
    "gramsMaterial": 180,
    "litersWater": 1200
  }
}
```

---

### MÓDULO 5: BÚSQUEDA Y FILTRADO (`SRCH`)

#### 3.10 `GET /api/v1/search/items`
* **Descripción:** Búsqueda difusa y filtrado multicriterio sobre el inventario activo. Soporta paginación por cursor.
* **Seguridad:** Público / Opcional `Bearer <JWT>`.
* **Query Parameters:**
  - `q`: Texto libre de búsqueda (ej. `bata lab`, `casio`).
  - `category`: `BATAS` | `LIBROS` | `CALCULADORAS` | `DIBUJO` | `MAQUETAS` | `ACCESORIOS`.
  - `condition`: `EXCELENTE` | `BUENO` | `FUNCIONAL`.
  - `maxTL`: Número entero (ej. `50`).
  - `onlyAffordable`: `true` (Filtra ítems con precio $\le$ saldo del usuario en sesión).
  - `onlySolidarity`: `true` (Filtra solo publicaciones a 0 TL).
  - `cursor`: UUID del último ítem recibido.
  - `limit`: Entero (por defecto `12`, máx `24`).
* **Success Response (200 OK):**
```json
{
  "items": [
    {
      "id": "item-uuid-1",
      "title": "Bata de Laboratorio Talla M",
      "priceTL": 45,
      "isSolidarityDonation": false,
      "quantityAvailable": 2,
      "category": "BATAS",
      "condition": "EXCELENTE",
      "thumbnailUrl": "https://storage.troki.app/thumb1.webp",
      "preferredSafePoint": "Tinkuy Plaza Central"
    }
  ],
  "nextCursor": "item-uuid-12",
  "hasMore": true
}
```

---

### MÓDULO 6: BILLETERA DIGITAL Y LIBRO MAYOR (`WAL`)

#### 3.11 `GET /api/v1/wallet/balance`
* **Descripción:** Retorna el saldo disponible para gastar, el saldo congelado en Escrows activos y el balance total inmutable.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Success Response (200 OK):**
```json
{
  "availableBalanceTL": 50,
  "escrowLockedTL": 45,
  "totalBalanceTL": 95,
  "currency": "TL",
  "symbol": "TL"
}
```

---

#### 3.12 `GET /api/v1/wallet/transactions`
* **Descripción:** Historial de movimientos contables de doble partida (*Ledger*).
* **Seguridad:** `Bearer <JWT>` requerido.
* **Success Response (200 OK):**
```json
{
  "transactions": [
    {
      "id": "tx-uuid-1",
      "concept": "BONO_SEMILLA_BIENVENIDA",
      "debit": 0,
      "credit": 50,
      "resultingBalance": 50,
      "createdAt": "2026-11-02T10:00:00Z"
    },
    {
      "id": "tx-uuid-2",
      "concept": "RETENCION_ESCROW_RESERVA",
      "debit": 45,
      "credit": 0,
      "resultingBalance": 5,
      "referenceId": "escrow-uuid-9999",
      "createdAt": "2026-11-02T14:30:00Z"
    }
  ]
}
```

---

### MÓDULO 7: MOTOR DE ESCROW Y COLA FIFO (`ESC`)

#### 3.13 `POST /api/v1/escrow/request`
* **Descripción:** Solicita unidades disponibles de un objeto de catálogo.
  - Si `quantityAvailable >= requestedQuantity`: Congela los TL, descuenta el stock y retorna `status = "LOCKED_72H"`.
  - Si `quantityAvailable == 0`: Inscribe al alumno en la Cola FIFO y retorna `status = "WAITLIST_QUEUED"`.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Headers:**
  - `Idempotency-Key: <UUIDv4>`
* **Request Body:**
```json
{
  "itemId": "3b2a1c0d-4e5f-6a7b-8c9d-0e1f2a3b4c5d",
  "requestedQuantity": 1
}
```
* **Success Response (200 OK) — Caso Reserva Inmediata en Stock:**
```json
{
  "success": true,
  "escrowId": "escrow-uuid-8888",
  "status": "LOCKED_72H",
  "quantityCommitted": 1,
  "totalTL": 45,
  "expiresAt": "2026-11-05T22:50:00Z"
}
```
* **Success Response (200 OK) — Caso Stock Agotado (Cola FIFO):**
```json
{
  "success": true,
  "status": "WAITLIST_QUEUED",
  "queuePosition": 1,
  "message": "Artículo reservado por otro estudiante. Te anotaste en la posición #1 de la lista de espera."
}
```

---

#### 3.14 `POST /api/v1/escrow/:id/cancel`
* **Descripción:** Cancela un acuerdo antes del encuentro presencial.
  - Si se cancela con $>6$ horas de anticipación a la cita pactada: **0 penalidad**.
  - Si se cancela con $<6$ horas de anticipación: **Penalidad de -5 TL** al que cancela y compensación de +5 TL a la contraparte.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Headers:**
  - `Idempotency-Key: <UUIDv4>`
* **Request Body:**
```json
{
  "reason": "Cruce imprevisto con examen de laboratorio"
}
```
* **Success Response (200 OK):**
```json
{
  "success": true,
  "escrowId": "escrow-uuid-8888",
  "status": "CANCELLED_FREE",
  "penaltyApplied": false,
  "refundedTL": 45
}
```

---

### MÓDULO 8: COORDINACIÓN ESTRUCTURADA CERO TEXTO LIBRE (`MEET`)

#### 3.15 `GET /api/v1/meetings/safe-points`
* **Descripción:** Retorna el catálogo de Puntos Seguros autorizados en el campus con sus coordenadas geográficas y horarios.
* **Seguridad:** Público / Opcional `Bearer <JWT>`.
* **Success Response (200 OK):**
```json
{
  "safePoints": [
    {
      "id": "SP-TINKUY",
      "name": "Tinkuy Plaza Central",
      "latitude": -12.069412,
      "longitude": -77.079234,
      "operatingHours": "08:00 - 21:00"
    },
    {
      "id": "SP-CIA",
      "name": "Complejo de Innovación Académica (CIA) - Piso 1",
      "latitude": -12.071250,
      "longitude": -77.080510,
      "operatingHours": "08:00 - 21:00"
    }
  ]
}
```

---

#### 3.16 `POST /api/v1/meetings/:escrowId/propose`
* **Descripción:** Envía una tarjeta estructurada de propuesta de cita (Lugar, Fecha y Horario en bloques de 15 min). **Cero texto libre**.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Body:**
```json
{
  "safePointId": "SP-TINKUY",
  "date": "2026-11-04",
  "timeSlot": "14:15"
}
```
* **Success Response (200 OK):**
```json
{
  "meetingId": "meeting-uuid-3333",
  "status": "MEETING_PROPOSED",
  "proposedBy": "BUYER",
  "safePointName": "Tinkuy Plaza Central",
  "scheduledTime": "2026-11-04T14:15:00Z"
}
```

---

#### 3.17 `POST /api/v1/meetings/:escrowId/accept`
* **Descripción:** La contraparte acepta la tarjeta de propuesta. La cita pasa formalmente a estado `MEETING_CONFIRMED`.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Success Response (200 OK):**
```json
{
  "meetingId": "meeting-uuid-3333",
  "status": "MEETING_CONFIRMED",
  "scheduledTime": "2026-11-04T14:15:00Z"
}
```

---

#### 3.18 `POST /api/v1/meetings/:escrowId/status`
* **Descripción:** Envía un botón de estado predefinido en tiempo real durante los 30 min previos al encuentro o actualiza el color de vestimenta.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Body:**
```json
{
  "predefinedStatus": "STATUS_ON_WAY",
  "attireUpper": "CASACA",
  "attireColor": "AZUL"
}
```
* **Success Response (200 OK):**
```json
{
  "success": true,
  "updatedStatus": "STATUS_ON_WAY",
  "tag": "Casaca Azul"
}
```

---

### MÓDULO 9: VALIDACIÓN PRESENCIAL Y QR DINÁMICO (`QR`)

#### 3.19 `POST /api/v1/presencial/checkin`
* **Descripción:** Registra la asistencia física del alumno en el tótem del Punto Seguro. Valida que las coordenadas GPS estén a $\le 50$ metros mediante fórmula de Haversine.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Request Body:**
```json
{
  "meetingId": "meeting-uuid-3333",
  "totemCode": "TOTEM-TINKUY-01",
  "latitude": -12.069410,
  "longitude": -77.079230,
  "accuracyMeters": 8.5
}
```
* **Success Response (200 OK):**
```json
{
  "checkedIn": true,
  "distanceMeters": 0.5,
  "safePoint": "Tinkuy Plaza Central",
  "checkedInAt": "2026-11-04T14:10:00Z",
  "bothCheckedIn": true
}
```
* **Error Responses:**
  - `422 Unprocessable Entity`: `{"code": "ERR_GEOFENCE_EXCEEDED", "detail": "Te encuentras a 120m del tótem. Debes estar a menos de 50m."}`

---

#### 3.20 `POST /api/v1/presencial/qr/generate`
* **Descripción:** El oferente solicita el Código QR Dinámico efímero. Retorna un JWT firmado con Ed25519 con tiempo de vida estricto de 300 segundos y código alfanumérico alternativo de 6 caracteres.
* **Seguridad:** `Bearer <JWT>` requerido (solo oferente).
* **Success Response (200 OK):**
```json
{
  "qrJwt": "eyJhbGciOiJFZERTQSI...eyJub25jZSI6IjdkM2Y...}",
  "fallbackCode": "TRK-89F",
  "expiresInSeconds": 300,
  "expiresAt": "2026-11-04T14:15:00Z"
}
```

---

#### 3.21 `POST /api/v1/presencial/qr/redeem`
* **Descripción:** El receptor escanea el QR con su cámara PWA. **Dispara la liquidación atómica en el libro mayor de PostgreSQL**, libera el Escrow, transfiere los TL y acredita el bono tótem (+5 TL).
* **Seguridad:** `Bearer <JWT>` requerido (solo receptor).
* **Request Headers:**
  - `Idempotency-Key: <UUIDv4>`
* **Request Body:**
```json
{
  "escrowId": "escrow-uuid-8888",
  "qrJwt": "eyJhbGciOiJFZERTQSI...eyJub25jZSI6IjdkM2Y...}",
  "fallbackCode": null
}
```
* **Success Response (200 OK):**
```json
{
  "success": true,
  "status": "COMPLETED",
  "transferredTL": 40,
  "safePointBonusEarnedTL": 5,
  "environmentalReceipt": {
    "kgCO2e": 6.8,
    "gramsMaterial": 450,
    "litersWater": 2700
  },
  "reviewPending": true
}
```
* **Error Responses:**
  - `410 Gone`: `{"code": "ERR_QR_EXPIRED", "detail": "El código QR ha expirado (más de 5 minutos). Solicita a tu compañero regenerarlo."}`
  - `422 Unprocessable Entity`: `{"code": "ERR_BUYER_CHECKIN_MISSING", "detail": "Debes marcar Check-in en el tótem antes de escanear el QR."}`

---

#### 3.22 `POST /api/v1/presencial/reject`
* **Descripción:** El receptor inspecciona el bien físico en el Punto Seguro y detecta desperfectos no informados en las fotos. Cancela de inmediato sin penalidad ni cobro de puntos.
* **Seguridad:** `Bearer <JWT>` requerido (solo receptor).
* **Request Body:**
```json
{
  "escrowId": "escrow-uuid-8888",
  "reason": "DEFECTIVE_PHYSICAL_STATE",
  "evidencePhotoUrl": "https://storage.troki.app/evidencia-rotura.webp",
  "comment": "La pantalla de la calculadora tiene píxeles muertos no visibles en la foto."
}
```
* **Success Response (200 OK):**
```json
{
  "success": true,
  "status": "REJECTED_PHYSICAL",
  "refundedTL": 45,
  "penaltyApplied": false
}
```

---

### MÓDULO 10: GAMIFICACIÓN E IMPACTO AMBIENTAL (`GAM`)

#### 3.23 `GET /api/v1/impact/summary`
* **Descripción:** Retorna el impacto acumulado del estudiante autenticado según Análisis de Ciclo de Vida (ACV) y su nivel de Insignia Troki.
* **Seguridad:** `Bearer <JWT>` requerido.
* **Success Response (200 OK):**
```json
{
  "totalExchangesCompleted": 6,
  "totalKgCO2eAvoided": 42.5,
  "totalGramsMaterialSaved": 2800,
  "totalLitersWaterPreserved": 16500,
  "badge": {
    "level": 2,
    "title": "Guardián del Campus",
    "multiplier": 1.1,
    "nextLevelTargetExchanges": 12
  }
}
```

---

#### 3.24 `GET /api/v1/impact/kiosk`
* **Descripción:** Endpoint público optimizado para el monitor de quiosco en Tinkuy y CIA. Datos agregados globales del campus con caché de 60 segundos.
* **Seguridad:** Público (sin autenticación requerida).
* **Success Response (200 OK):**
```json
{
  "campusMetrics": {
    "totalItemsRecirculated": 312,
    "totalKgCO2eMitigated": 2150.8,
    "totalKgWasteDiverted": 1420.5,
    "participatingStudents": 485
  },
  "topFaculty": "Facultad de Ciencias e Ingeniería (FCI)",
  "updatedAt": "2026-11-02T22:50:00Z"
}
```

---

## 4. Helper de Integración para el Frontend (TypeScript / Fetch SDK)

Para evitar duplicar código y estandarizar cabeceras en todas las vistas de la PWA, el equipo Frontend debe incorporar el siguiente cliente base:

```typescript
// src/shared/api/api-client.ts (Lado Frontend)

interface RequestOptions extends RequestInit {
  idempotencyKey?: string;
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("troki_jwt") : null;
  
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-Client-Version": "1.0.0",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Manejo centralizado de 401 Unauthorized
  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("troki_jwt");
      window.location.href = "/login?session_expired=true";
    }
    throw new Error("Sesión expirada");
  }

  // Manejo de Respuestas sin contenido (204 No Content)
  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json();

  // Si no es 2xx, lanza el objeto RFC 7807 como excepción
  if (!response.ok) {
    throw data; // data contiene { type, title, status, code, detail, invalidParams }
  }

  return data as T;
}
```

---

## 5. Checklist de Verificación de Integración Frontend

- [ ] **Configuración de Variables de Entorno:** `NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1` en local y `https://api.troki.app/api/v1` en producción.
- [ ] **Persistencia Segura de JWT:** Almacenar el token en memoria o `localStorage` e inyectarlo automáticamente en la cabecera `Authorization: Bearer <token>`.
- [ ] **Generación de Idempotency-Key:** Para botones de acción transaccional (*"Trokear"*, *"Confirmar Recepción QR"*, *"Cancelar"*), generar un `crypto.randomUUID()` en el cliente para evitar peticiones duplicadas ante doble clic o desconexión.
- [ ] **Validación de Cachimbo en Navegación:** El objeto `user` retornado por `/auth/google` o `/auth/me` incluye `isFreshman: boolean`. Utilizarlo para habilitar condicionalmente la pestaña *"Donación Solidaria (0 TL)"*.
- [ ] **Captura de Errores RFC 7807:** Si el backend responde HTTP 422, iterar el array `error.invalidParams` para pintar mensajes de error en rojo debajo de cada input del formulario correspondiente.
