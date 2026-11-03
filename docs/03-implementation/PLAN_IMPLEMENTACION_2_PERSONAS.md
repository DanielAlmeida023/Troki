# Plan de Implementación Backend Desacoplada para 2 Desarrolladores
## Arquitectura de Servicios, Contratos de API y Protocolo de Integración sin Fricción

**Proyecto:** Troki — Plataforma Universitaria Independiente de Economía Circular  
**Alcance Exclusivo:** **Arquitectura y Desarrollo Backend** (Capa de Dominio, Aplicación, Infraestructura, Endpoints REST, Persistencia en Base de Datos y Pruebas Automatizadas)  
**Versión del Plan:** 2.0.0 (Backend Focused)  
**Fecha de Emisión:** Noviembre 2026  
**Objetivo Estratégico:** Distribuir los 11 módulos backend del sistema entre **2 desarrolladores de backend (Dev 1 y Dev 2)**, garantizando que cada uno trabaje en su propio bounded context con Mocks en memoria y contratos de API estrictos, para integrar ambos tracks en una sola suite backend con **cero inconsistencias y cero colisiones de código**.

---

## 1. Principio Rector: Backend Contract-First & Inversión de Dependencias

Para construir el backend entre 2 personas sin bloqueos ni llamadas acopladas:

1. **Contratos Inmutables Compartidos:** Antes de codificar la lógica de negocio, ambos desarrolladores definen y congelan los **DTOs con esquemas Zod**, las **interfaces de repositorio/servicio** y el **script DDL de PostgreSQL**.
2. **Desarrollo Aislado con Mocks:** Cada dev implementa sus casos de uso y endpoints inyectando una implementación simulada (*Mock*) de los servicios del compañero.
3. **Inyección de Dependencias Real:** Al fusionar las ramas de Git, se reemplazan los Mocks por las clases concretas en el contenedor de dependencias (`src/core/container.ts`), logrando un ensamble inmediato en menos de 10 minutos.

```mermaid
flowchart TD
    subgraph SharedContracts["src/shared/ (Contratos Compartidos Inmutables)"]
        TYPES["contracts/exchange-contracts.ts<br/>(DTOs Zod, Enums e Interfaces de Servicio)"]
        DDL["db/schema.sql<br/>(DDL Maestro PostgreSQL 16 / Tablas y Constraints)"]
    end

    subgraph Dev1["Dev 1: Backend de Mercado y Necesidades"]
        D1_M1["M1: IdentityAuthService (/api/v1/auth/*)"]
        D1_M2["M2: CatalogManagementService (/api/v1/items/*)"]
        D1_M3["M3: NeedsManagementService (/api/v1/needs/*)"]
        D1_M4["M4: TokenValuationEngine (/api/v1/valuation/*)"]
        D1_M5["M5: CatalogDiscoveryService (/api/v1/search/*)"]
        D1_MOCK["MockEscrowService (In-Memory)"]
    end

    subgraph Dev2["Dev 2: Backend Transaccional y Liquidación"]
        D2_M6["M6: TrokilinesLedgerService (/api/v1/wallet/*)"]
        D2_M7["M7: EscrowQueueEngine (/api/v1/escrow/*)"]
        D2_M8["M8: StructuredCoordinationService (/api/v1/meetings/*)"]
        D2_M9["M9: PresencialVerificationService (/api/v1/qr/*)"]
        D2_M10["M10: ImpactGamificationService (/api/v1/impact/*)"]
        D2_M11["M11: GovernanceDisputeService (/api/v1/governance/*)"]
        D2_MOCK["MockItemRepository (Fixtures)"]
    end

    subgraph Assembly["Ensamble Backend (Cero Conflictos Git)"]
        WIRING["src/core/container.ts:<br/>Inyección de dependencias real.<br/>Verificación de endpoints y transacciones ACID."]
    end

    SharedContracts --> Dev1
    SharedContracts --> Dev2
    Dev1 --> Assembly
    Dev2 --> Assembly
```

---

## 2. Asignación Exhaustiva de Módulos Backend

La arquitectura backend de 11 módulos se divide de forma ortogonal en 2 dominios cohesivos:

```mermaid
graph LR
    subgraph "Desarrollador 1: Backend de Mercado & Contenido"
        M1["M1: AUTH (Auth OIDC & Regex Cachimbo)"]
        M2["M2: CAT (Gestión de Catálogo y Stock)"]
        M3["M3: NEED (Gestión de Necesidades a 60d)"]
        M4["M4: VAL (Tasación Algorítmica ±15% y 0 TL)"]
        M5["M5: SRCH (Búsqueda Full-Text pg_trgm)"]
    end

    subgraph "Desarrollador 2: Backend Transaccional & Confianza"
        M6["M6: WAL (Ledger Inmutable Hash-Chain)"]
        M7["M7: ESC (Escrow 72h, Lock FOR UPDATE y FIFO)"]
        M8["M8: MEET (Máquina de Estados de Citas)"]
        M9["M9: QR (Criptografía Ed25519 y Geocerca)"]
        M10["M10: GAM (Motor ACV de Mitigación CO2e)"]
        M11["M11: GOV (Sanciones Anti-Ghosting y Admin)"]
    end
```

---

### 2.1 Desarrollador 1: Track "Backend de Mercado, Contenido, Necesidades y Tasación"

* **Enfoque:** Maneja la identidad inicial, la catalogación de bienes disponibles con existencias múltiples, la publicación de necesidades con atención parcial, la tasación algorítmica y los motores de búsqueda difusa.
* **Componentes y Servicios a implementar:**
  1. **`IdentityAuthService` (Módulo 1):**
     - Adaptador OIDC de Google para validar tokens OIDC y reclamo `hd = "pucp.edu.pe"`.
     - Algoritmo de detección determinista de Cachimbo mediante expresión regular: si la parte local del correo coincide con `^[0-9]{8}$` y los 4 primeros dígitos son el año en curso $\rightarrow$ `is_freshman = true`; caso contrario $\rightarrow$ `is_freshman = false`.
     - Endpoints: `POST /api/v1/auth/callback`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`.
  2. **`CatalogManagementService` (Módulo 2):**
     - Validación de especificaciones técnicas por subcategoría (Talla, Formato) y checklist jurado de operatividad.
     - Pipeline de recepción y sanitización de fotos (compresión WebP < 300KB y purga total de EXIF).
     - Worker de caducidad automática de publicaciones tras 60 días de inactividad (`RF-CAT-011`).
     - Endpoints: `POST /api/v1/items`, `GET /api/v1/items/:id`, `PATCH /api/v1/items/:id`, `DELETE /api/v1/items/:id/pause`.
  3. **`NeedsManagementService` (Módulo 3):**
     - Publicación comunitaria de necesidades sin requerir saldo previo (vigencia de 60 días).
     - Registro de ofertas de respuesta de compañeros con cobertura parcial o total.
     - Gestión del balance de cantidades: `quantity_needed = quantity_pending + quantity_committed + quantity_received`.
     - Restitución automática de unidades pendientes ante cancelaciones.
     - Endpoints: `POST /api/v1/needs`, `GET /api/v1/needs`, `POST /api/v1/needs/:id/offers`, `POST /api/v1/needs/accept-offer`.
  4. **`TokenValuationEngine` (Módulo 4):**
     - Estrategias de tasación GoF (`IValuationStrategy`): Batas (base 45 TL), Calculadoras (base 125 TL), Libros (base 45 TL), etc.
     - Multiplicador por estado físico: 1.0 (Excelente), 0.8 (Bueno), 0.6 (Funcional).
     - Validador estricto de banda anti-inflación (ajuste manual acotado a $\pm 15\%$) y Donación Solidaria (0 TL).
     - Endpoints: `POST /api/v1/valuation/calculate`, `POST /api/v1/valuation/simulate`.
  5. **`CatalogDiscoveryService` (Módulo 5):**
     - Consultas Full-Text Search en PostgreSQL aprovechando índices `pg_trgm` y `unaccent` tolerantes a tildes y errores léxicos.
     - Filtrado multicriterio combinado (categoría, estado, talla, Punto Seguro preferido y rango de TL).
     - Filtro inteligente *"Me alcanza con mi saldo actual"* (invocando la interfaz `IWalletServiceContract`).
     - Endpoints: `GET /api/v1/search/items`, `GET /api/v1/search/needs`, `GET /api/v1/search/categories`.

---

### 2.2 Desarrollador 2: Track "Backend Transaccional, Billetera, Escrow, Coordinación y Validación Presencial"

* **Enfoque:** Maneja la integridad financiera en Trokilines, el bloqueo pesimista en base de datos, la orquestación del Escrow de 72h, la Cola FIFO condicional, la máquina de estados de citas sin chat, la criptografía Ed25519 y las sanciones automáticas anti-ghosting.
* **Componentes y Servicios a implementar:**
  1. **`TrokilinesLedgerService` (Módulo 6):**
     - Aprovisionamiento de billetera con bono semilla de bienvenida (+50 TL por única vez en la vida académica).
     - Libro mayor inmutable de doble partida (*Append-Only Ledger*) con encadenamiento criptográfico Hash-Chain SHA-256 (`RF-WAL-003`).
     - Invariante matemática de consistencia: `total_tl = available_balance_tl + escrow_locked_tl` con `CHECK` de no negatividad.
     - Bonificación de +5 TL por entrega verificada en Punto Seguro (excluyendo donaciones a 0 TL).
     - Endpoints: `GET /api/v1/wallet/balance`, `GET /api/v1/wallet/transactions`.
  2. **`EscrowQueueEngine` (Módulo 7):**
     - Bloqueo atómico pesimista (`SELECT quantity_available FROM items WHERE id = :id FOR UPDATE`) dentro de una transacción `SERIALIZABLE`.
     - Soporte de reservas paralelas: si `quantity_available >= requested_qty`, crea el contrato Escrow inmediatamente sin encolar.
     - Activación de Cola FIFO (*Waitlist* de hasta 5 personas) únicamente cuando `quantity_available == 0`.
     - Temporizador estricto de 72 horas para concretar la entrega. Reasignación automática al primer alumno de la cola ante cancelación.
     - Endpoints: `POST /api/v1/escrow/request`, `POST /api/v1/escrow/:id/cancel`, `GET /api/v1/escrow/:id`.
  3. **`StructuredCoordinationService` (Módulo 8):**
     - Máquina de estados de agendamiento estructurado (`MEETING_PROPOSED`, `MEETING_CONFIRMED`, `CHECKED_IN`, `COMPLETED`).
     - Validación arquitectónica de **cero texto libre**: rechaza cualquier cadena arbitraria en los payloads.
     - Catálogo de Puntos Seguros autorizados del campus (Tinkuy, CIA, Comedor Central) con coordenadas oficiales.
     - Endpoints: `POST /api/v1/meetings/propose`, `POST /api/v1/meetings/accept`, `POST /api/v1/meetings/status-update`.
  4. **`PresencialVerificationService` (Módulo 9):**
     - Validación de Check-in en Tótem con geocerca GPS Haversine (distancia $\le 50$ metros).
     - Generación y firma digital de QR Dinámico efímero mediante curvas elípticas **Ed25519** (JWT de 300 segundos con nonce único).
     - Liquidación atómica en PostgreSQL tras escaneo válido: transfiere Trokilines, acredita bono tótem, computa ACV y cierra el Escrow.
     - Endpoints: `POST /api/v1/presencial/checkin`, `POST /api/v1/presencial/qr/generate`, `POST /api/v1/presencial/qr/redeem`.
  5. **`ImpactGamificationService` (Módulo 10):**
     - Calculadora de impacto ambiental ACV ($kg\, CO_2e$, masa en gramos y litros de agua preservados según factores técnicos oficiales).
     - Evaluador de progresión de las 4 Insignias Troki (*Novato*, *Guardián*, *Embajador*, *Héroe Circular*) e insignia especial *Mentor Cachimbo*.
     - Generación del payload y hash de verificación para el Certificado Digital de Impacto Troki.
     - Endpoints: `GET /api/v1/impact/summary`, `GET /api/v1/gamification/badges`, `GET /api/v1/impact/certificate/:id`.
  6. **`GovernanceDisputeService` (Módulo 11):**
     - Protocolo automático de inasistencia (*Ghosting*): si transcurren 20 minutos de tolerancia con Check-in unilateral, debita automáticamente -15 TL al infractor, abona +5 TL de compensación al afectado y devuelve el 100% del Escrow.
     - Aplicación de penalidad leve (-5 TL) por cancelación tardía (<6 horas previas a la cita).
     - Bandeja de arbitraje de disputas por rechazo presencial de bien defectuoso.
     - Endpoints: `POST /api/v1/governance/disputes`, `GET /api/v1/governance/kpis`.

---

## 3. Contratos de Código Compartidos (Frontera de Inyección de Dependencias)

Para que el backend compile y se comunique con total precisión, se define el archivo `src/shared/contracts/exchange-contracts.ts`:

```typescript
// ARCHIVO INMUTABLE COMPARTIDO: src/shared/contracts/exchange-contracts.ts
import { z } from "zod";

// --- ENUMS DE DOMINIO ---
export enum CategoryEnum {
  BATAS = "BATAS",
  LIBROS = "LIBROS",
  CALCULADORAS = "CALCULADORAS",
  DIBUJO = "DIBUJO",
  MAQUETAS = "MAQUETAS",
  ACCESORIOS = "ACCESORIOS",
}

export enum ItemCondition {
  EXCELENTE = "EXCELENTE",
  BUENO = "BUENO",
  FUNCIONAL = "FUNCIONAL",
}

export enum EscrowStatus {
  LOCKED_72H = "LOCKED_72H",
  MEETING_SCHEDULED = "MEETING_SCHEDULED",
  CHECKED_IN_BOTH = "CHECKED_IN_BOTH",
  COMPLETED = "COMPLETED",
  CANCELLED_FREE = "CANCELLED_FREE",
  CANCELLED_LATE = "CANCELLED_LATE",
  CANCELLED_NO_SHOW = "CANCELLED_NO_SHOW",
  EXPIRED = "EXPIRED",
  DISPUTED = "DISPUTED",
}

// --- ESQUEMAS ZOD Y DTOS DE ENTRADA/SALIDA ---
export const RequestItemEscrowSchema = z.object({
  itemId: z.string().uuid(),
  buyerId: z.string().uuid(),
  requestedQuantity: z.number().int().positive(),
  unitPriceTL: z.number().int().min(0).max(150),
  isSolidarityDonation: z.boolean(),
});
export type RequestItemEscrowDTO = z.infer<typeof RequestItemEscrowSchema>;

export const AcceptNeedOfferEscrowSchema = z.object({
  needId: z.string().uuid(),
  offerId: z.string().uuid(),
  buyerId: z.string().uuid(),
  sellerId: z.string().uuid(),
  acceptedQuantity: z.number().int().positive(),
  unitPriceTL: z.number().int().min(0).max(150),
  isSolidarityDonation: z.boolean(),
});
export type AcceptNeedOfferEscrowDTO = z.infer<typeof AcceptNeedOfferEscrowSchema>;

export interface EscrowCreationResult {
  success: boolean;
  escrowId?: string;
  status: EscrowStatus | "WAITLIST_QUEUED";
  queuePosition?: number;
  expiresAt?: string;
  errorMessage?: string;
}

// --- CONTRATOS EXPUESTOS POR DEV 2 PARA QUE DEV 1 LOS INVOQUE ---
export interface IEscrowServiceContract {
  createFromItemRequest(dto: RequestItemEscrowDTO): Promise<EscrowCreationResult>;
  createFromNeedOffer(dto: AcceptNeedOfferEscrowDTO): Promise<EscrowCreationResult>;
  getEscrowState(escrowId: string): Promise<{ status: EscrowStatus; meetingScheduled: boolean }>;
}

export interface IWalletServiceContract {
  getAvailableBalance(userId: string): Promise<{ availableTL: number; lockedTL: number }>;
}

// --- CONTRATOS EXPUESTOS POR DEV 1 PARA QUE DEV 2 LOS INVOQUE ---
export interface IItemStockReaderContract {
  checkStockAvailability(itemId: string, requestedQty: number): Promise<{ isAvailable: boolean; currentStock: number }>;
  restoreStockOnCancellation(itemId: string, releasedQty: number): Promise<void>;
}
```

---

## 4. Estructura de Directorios Backend Exclusiva (`src/`)

La estructura de carpetas aísla los archivos por desarrollador para garantizar **cero colisiones en Git**:

```
src/
├── shared/                               <-- ZONA NEUTRAL COMPARTIDA
│   ├── contracts/
│   │   ├── exchange-contracts.ts         <-- DTOs Zod e interfaces comunes
│   │   └── error-contracts.ts            <-- Problem Details RFC 7807
│   ├── db/
│   │   ├── schema.sql                    <-- Script SQL DDL de PostgreSQL
│   │   ├── supabase-admin.ts             <-- Cliente PostgreSQL tipado
│   │   └── unit-of-work.ts               <-- Abstracción transaccional ACID
│   └── crypto/
│       └── ed25519-utils.ts              <-- Utilidades criptográficas
│
├── core/
│   └── container.ts                      <-- Contenedor de Inyección de Dependencias
│
├── modules/
│   # ==============================================================
│   # TERRITORIO EXCLUSIVO BACKEND: DESARROLLADOR 1
│   # ==============================================================
│   ├── auth/
│   │   ├── domain/services/FreshmanDetector.ts
│   │   ├── adapters/GoogleOIDCAdapter.ts
│   │   ├── controllers/AuthController.ts
│   │   └── auth.routes.ts
│   ├── catalog/
│   │   ├── domain/entities/Item.ts
│   │   ├── domain/repositories/IItemRepository.ts
│   │   ├── infrastructure/PostgresItemRepository.ts
│   │   ├── use-cases/CreateItemUseCase.ts
│   │   ├── use-cases/UpdateStockUseCase.ts
│   │   ├── controllers/ItemController.ts
│   │   └── catalog.routes.ts
│   ├── needs/
│   │   ├── domain/entities/Need.ts
│   │   ├── domain/entities/NeedOffer.ts
│   │   ├── infrastructure/PostgresNeedRepository.ts
│   │   ├── use-cases/PublishNeedUseCase.ts
│   │   ├── use-cases/SubmitNeedOfferUseCase.ts
│   │   ├── controllers/NeedController.ts
│   │   └── needs.routes.ts
│   ├── valuation/
│   │   ├── domain/strategies/IValuationStrategy.ts
│   │   ├── domain/strategies/CategoryStrategies.ts
│   │   ├── domain/factories/ValuationStrategyFactory.ts
│   │   ├── use-cases/CalculatePriceUseCase.ts
│   │   └── valuation.routes.ts
│   ├── search/
│   │   ├── domain/services/CatalogSearchEngine.ts
│   │   ├── controllers/SearchController.ts
│   │   └── search.routes.ts
│   │
│   # ==============================================================
│   # TERRITORIO EXCLUSIVO BACKEND: DESARROLLADOR 2
│   # ==============================================================
│   ├── wallet/
│   │   ├── domain/entities/Wallet.ts
│   │   ├── domain/value-objects/Trokilines.ts
│   │   ├── infrastructure/PostgresLedgerRepository.ts
│   │   ├── use-cases/AcreditSeedBonusUseCase.ts
│   │   ├── controllers/WalletController.ts
│   │   └── wallet.routes.ts
│   ├── escrow/
│   │   ├── domain/entities/EscrowContract.ts
│   │   ├── domain/services/EscrowQueueEngine.ts
│   │   ├── infrastructure/PostgresEscrowRepository.ts
│   │   ├── use-cases/RequestItemEscrowUseCase.ts
│   │   ├── use-cases/AcceptNeedOfferEscrowUseCase.ts
│   │   ├── controllers/EscrowController.ts
│   │   └── escrow.routes.ts
│   ├── coordination/
│   │   ├── domain/statemachine/MeetingStateMachine.ts
│   │   ├── controllers/MeetingController.ts
│   │   └── coordination.routes.ts
│   ├── verification/
│   │   ├── domain/crypto/Ed25519TokenSigner.ts
│   │   ├── domain/services/PresencialValidator.ts
│   │   ├── use-cases/CheckinTotemUseCase.ts
│   │   ├── use-cases/RedeemQRCodeUseCase.ts
│   │   ├── controllers/VerificationController.ts
│   │   └── verification.routes.ts
│   ├── gamification/
│   │   ├── domain/services/ACVCalculator.ts
│   │   ├── domain/services/BadgeProgressionEvaluator.ts
│   │   ├── controllers/GamificationController.ts
│   │   └── gamification.routes.ts
│   └── governance/
│       ├── domain/services/GhostingPenaltyWorker.ts
│       ├── controllers/GovernanceController.ts
│       └── governance.routes.ts
│
└── tests/
    ├── dev1/                             <-- Tests unitarios/integración de Dev 1
    │   ├── auth.test.ts
    │   ├── catalog-stock.test.ts
    │   ├── needs-partial.test.ts
    │   └── valuation.test.ts
    ├── dev2/                             <-- Tests unitarios/integración de Dev 2
    │   ├── ledger-hashchain.test.ts
    │   ├── escrow-concurrency.test.ts
    │   ├── qr-ed25519.test.ts
    │   └── ghosting-penalty.test.ts
    └── integration/                      <-- Tests conjuntos de ensamble final
        └── full-exchange-flow.test.ts
```

---

## 5. Estrategia de Mocks para Pruebas Aisladas en Backend

### 5.1 Cómo programa Dev 1 sin que Dev 2 haya terminado el Escrow
En el controlador `ItemController` de Dev 1, cuando un alumno solicita unidades disponibles, Dev 1 inyecta un mock en memoria de `IEscrowServiceContract`:

```typescript
// tests/fakes/MockEscrowService.ts (Creado por Dev 1 para sus tests)
import { IEscrowServiceContract, RequestItemEscrowDTO, EscrowCreationResult, EscrowStatus } from "@/shared/contracts/exchange-contracts";

export class MockEscrowService implements IEscrowServiceContract {
  async createFromItemRequest(dto: RequestItemEscrowDTO): Promise<EscrowCreationResult> {
    return {
      success: true,
      escrowId: "mocked-escrow-uuid-1111",
      status: EscrowStatus.LOCKED_72H,
      expiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
    };
  }

  async createFromNeedOffer(): Promise<EscrowCreationResult> {
    return { success: true, escrowId: "mocked-need-escrow-2222", status: EscrowStatus.LOCKED_72H };
  }

  async getEscrowState() {
    return { status: EscrowStatus.LOCKED_72H, meetingScheduled: false };
  }
}
```

### 5.2 Cómo programa Dev 2 sin que Dev 1 haya terminado el Catálogo
Dev 2 implementa y prueba `EscrowQueueEngine` contra la base de datos PostgreSQL real inyectando datos de prueba (*fixtures*) o un stub del lector de stock:

```typescript
// tests/fakes/StubStockReader.ts (Creado por Dev 2 para sus tests)
import { IItemStockReaderContract } from "@/shared/contracts/exchange-contracts";

export class StubStockReader implements IItemStockReaderContract {
  private stockMap = new Map<string, number>([["item-casio-fx991", 3]]);

  async checkStockAvailability(itemId: string, requestedQty: number) {
    const current = this.stockMap.get(itemId) || 0;
    return { isAvailable: current >= requestedQty, currentStock: current };
  }

  async restoreStockOnCancellation(itemId: string, releasedQty: number) {
    const current = this.stockMap.get(itemId) || 0;
    this.stockMap.set(itemId, current + releasedQty);
  }
}
```

---

## 6. Procedimiento de Fusión e Integración Backend (Merge Protocol)

El merge se completa en **4 pasos estructurados**:

### Paso 1: Validación de Tests Unitarios por Separado
```bash
# Terminal Dev 1:
npm run test:dev1

# Terminal Dev 2:
npm run test:dev2
```

### Paso 2: Fusión Limpia de Ramas Git
Debido a que cada dev trabajó únicamente en sus carpetas dentro de `src/modules/` y `tests/`, la fusión a `develop` no genera conflictos:
```bash
git checkout develop
git merge feat/backend-dev1-marketplace
git merge feat/backend-dev2-transactional
```

### Paso 3: Ensamble en el Contenedor de Dependencias (`src/core/container.ts`)
Se reemplazan los mocks por las clases concretas:
```typescript
// src/core/container.ts
import { supabaseAdmin } from "@/shared/db/supabase-admin";
import { SupabaseUnitOfWork } from "@/shared/db/unit-of-work";
import { PostgresItemRepository } from "@/modules/catalog/infrastructure/PostgresItemRepository";
import { PostgresEscrowRepository } from "@/modules/escrow/infrastructure/PostgresEscrowRepository";
import { PostgresWalletRepository } from "@/modules/wallet/infrastructure/PostgresWalletRepository";
import { EscrowQueueEngine } from "@/modules/escrow/domain/services/EscrowQueueEngine";

// Instancias reales
const uow = new SupabaseUnitOfWork(supabaseAdmin);
const itemRepo = new PostgresItemRepository(supabaseAdmin);
const escrowRepo = new PostgresEscrowRepository(supabaseAdmin);
const walletRepo = new PostgresWalletRepository(supabaseAdmin);

// Inyección real entre Dev 1 y Dev 2
export const escrowService = new EscrowQueueEngine(escrowRepo, walletRepo, uow);
```

### Paso 4: Ejecución del Test de Integración Backend de Punta a Punta
Se ejecuta la prueba de contrato transaccional en `tests/integration/full-exchange-flow.test.ts`:
```bash
npm run test:integration
```
*Esta prueba verifica: Creación de ítem con stock 2 $\rightarrow$ Reserva de 1 unidad con bloqueo atómico de 45 TL $\rightarrow$ Propuesta y confirmación de cita en Punto Seguro $\rightarrow$ Check-in en tótem con GPS $\le 50$m $\rightarrow$ Generación de QR Ed25519 $\rightarrow$ Validación y liquidación en ledger con bono de +5 TL.*

---

## 7. Matriz de Prevención de Inconsistencias en Backend

| Riesgo Técnico Típico en Backend | Impacto | Mecanismo Preventivo Adoptado |
| :--- | :---: | :--- |
| **Divergencia en nombres de tablas o columnas SQL** | Alto | El archivo `src/shared/db/schema.sql` es inmutable y define los nombres exactos antes de iniciar el código. |
| **Colisión de rutas de API** | Medio | Dev 1 es dueño de `/api/v1/auth/*`, `/items/*`, `/needs/*`, `/valuation/*`, `/search/*`. Dev 2 es dueño de `/api/v1/wallet/*`, `/escrow/*`, `/meetings/*`, `/qr/*`, `/impact/*`, `/governance/*`. |
| **Respuestas de error con esquemas incompatibles** | Medio | Ambos desarrolladores retornan exclusivamente el formato estándar **RFC 7807 (Problem Details)** tipado en `src/shared/contracts/error-contracts.ts`. |
| **Condiciones de carrera no detectadas** | Crítico | Dev 2 prueba transacciones concurrentes con `Testcontainers` y `SELECT FOR UPDATE` antes de la integración. |
| **Desajuste en el algoritmo de Cachimbo** | Alto | Centralizado en el Value Object / Adapter de Dev 1 con la expresión regular `^[0-9]{8}@pucp.edu.pe`. |
