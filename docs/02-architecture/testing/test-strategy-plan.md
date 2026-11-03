# Plan y Estrategia Integral de Pruebas de Software (Test Strategy Plan)
## Pirámide de Testing, Análisis de Valores Límites y Automatización CI/CD

**Proyecto:** Troki — Plataforma Universitaria Independiente de Economía Circular  
**Versión del Plan:** 1.0.0 (Línea Base de Calidad y Verificación)  
**Fecha:** Noviembre 2026  
**Estándar de Referencia:** SWEBOK v4 (Testing Area), IEEE 829 y Martin Fowler (*Practical Test Pyramid*)  
**Documentos Vinculados:** [SRS-Troki-ISO29148-v3.0.md](../../01-requirements/SRS-Troki-ISO29148-v3.0.md) y [SAD-Troki-arc42.md](../SAD-Troki-arc42.md)

---

## 1. Objetivos y Criterios de Aceptación de Calidad

```mermaid
graph TD
    GOALS["Criterios de Aceptación de Calidad (Troki)"] --> C1["1. Cobertura de Código: >= 90% en Dominio y Casos de Uso Críticos"]
    GOALS --> C2["2. Transaccionalidad: 0% Condiciones de Carrera en Escrow y Ledger"]
    GOALS --> C3["3. Seguridad: 100% de Políticas RLS y Tokens Ed25519 Verificados"]
    GOALS --> C4["4. Rendimiento de Tests: Suite Unitaria < 5 segundos en CI/CD"]
```

| Métrica de Calidad | Umbral Mínimo Requerido | Mecanismo de Verificación en CI/CD |
| :--- | :---: | :--- |
| **Cobertura de Líneas (*Line Coverage*)** | **$\ge 90\%$** | Reporte automatizado en `Vitest` / `c8` sobre `/src/core` y `/src/domain`. |
| **Cobertura de Ramas (*Branch Coverage*)** | **$\ge 85\%$** | Validación de todos los caminos condicionales en validación de precios y reglas de Cachimbo. |
| **Pruebas de Concurrencia (*Race Conditions*)** | **$0\%$ fallos** | Pruebas de integración concurrentes con 50 hilos simultáneos sobre el motor de Escrow. |
| **Vulnerabilidades Estáticas (SAST)** | **0 Críticas / 0 Altas** | Escaneo automatizado de seguridad mediante `SonarQube` y `npm audit`. |
| **Pruebas Inestables (*Flaky Tests*)** | **$0\%$ tolerancia** | Ejecución repetida (10 iteraciones) de pruebas asincrónicas en el pipeline. |

---

## 2. La Pirámide de Pruebas Aplicada a Troki

La estrategia de pruebas distribuye el esfuerzo de verificación en tres capas estrictas para maximizar la velocidad de feedback y minimizar el costo de mantenimiento:

```
          / \
         / E2E \        10% — Pruebas End-to-End (Playwright)
        /-------\       Flujos completos en PWA móvil: Publicación, Encuentro y QR.
       /         \
      /  Integr.  \     20% — Pruebas de Integración (Vitest + Supabase Testcontainers)
     /-------------\    Políticas RLS, Transacciones ACID, Bloqueos pesimistas y Ledger.
    /               \
   /    Unitarias    \  70% — Pruebas Unitarias Aisladas (Vitest)
  /-------------------\ Lógica pura de dominio, Value Objects, Tasación, Regex Cachimbo.
```

### 2.1 Pruebas Unitarias (70% del total de pruebas)
- **Alcance:** Entidades puras de dominio (`Trokilines`, `Quantity`), estrategias de tasación (`IValuationStrategy`), adaptador de correo institucional para detección de cachimbos (`GoogleOIDCAuthAdapter`), máquina de estados de Escrow y cálculo de impacto ACV.
- **Entorno:** Ejecución 100% en memoria en milisegundos sin invocar bases de datos ni servicios de red, utilizando *fakes* y *mocks* livianos.
- **Herramienta:** `Vitest` (tiempo de ejecución de la suite completa < 3.5 segundos).

### 2.2 Pruebas de Integración (20% del total de pruebas)
- **Alcance:** Casos de uso interactuando contra una base de datos real PostgreSQL 16 ejecutándose en un contenedor Docker efímero (`Testcontainers`), evaluando:
  - Políticas de seguridad Row Level Security (RLS) para evitar acceso no autorizado a billeteras.
  - Bloqueo pesimista `SELECT ... FOR UPDATE` simulando reservas concurrentes que agotan el stock disponible.
  - Asignación atómica de turnos en la Cola FIFO y restitución de cantidades pendientes en necesidades canceladas.
  - Triggers de inmutabilidad criptográfica en `ledger_entries` (Hash-Chain SHA-256).

### 2.3 Pruebas de Contrato y End-to-End (10% del total de pruebas)
- **Alcance:** Validación de los 4 recorridos críticos de usuario (*Happy Paths*) y escenarios de borde simulados desde el navegador móvil con emulación táctil y permisos de cámara y geolocalización.
- **Herramienta:** `Playwright` contra un entorno local de staging.

---

## 3. Matriz de Casos de Prueba: Partición de Equivalencia y Valores Límites (BVA)

Para garantizar la máxima cobertura lógica sin redundancia, aplicamos la técnica de **Análisis de Valores Límites (Boundary Value Analysis — BVA)** sobre las reglas más críticas del sistema:

| ID Caso | Módulo / Función | Parámetro Evaluado | Técnica de Diseño | Valores de Entrada | Resultado Esperado | Nivel |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **`TC-BVA-01`** | `TokenValuation` | Piso mínimo del tabulador (10 TL) | Límite Inferior ($MIN - 1, MIN$) | `9 TL` (inválido), `10 TL` (válido) | `9 TL` lanza `DomainValidationException`; `10 TL` es aceptado. | Unitaria |
| **`TC-BVA-02`** | `TokenValuation` | Techo máximo del tabulador (150 TL) | Límite Superior ($MAX, MAX + 1$) | `150 TL` (válido), `151 TL` (inválido) | `150 TL` es aceptado; `151 TL` lanza `DomainValidationException`. | Unitaria |
| **`TC-BVA-03`** | `TokenValuation` | Banda de ajuste del autor (±15%) | Frontera de Porcentaje | Sugerido: `40 TL`. Pruebas en `33 TL` (-17.5%), `34 TL` (-15%), `46 TL` (+15%), `47 TL` (+17.5%) | `34 TL` y `46 TL` permitidos; `33 TL` y `47 TL` rechazados por violar banda anti-inflación. | Unitaria |
| **`TC-BVA-04`** | `AuthCachimbo` | Detección Cachimbo por Regex de Correo | Clases de Equivalencia y Longitud | `20261458@pucp.edu.pe` (8 dígitos, año 2026); `20251458@pucp.edu.pe` (año pasado); `juan.perez@pucp.edu.pe` (texto/alias) | `20261458`: `isFreshman = true`. `20251458`: `isFreshman = false`. `juan.perez`: `isFreshman = false` (regular). | Unitaria |
| **`TC-BVA-05`** | `EscrowStock` | Reserva con Stock Múltiple y Agotamiento | Partición de Existencias | Stock inicial: `2`. Solicitud 1: `2` unidades. Solicitud 2 concurrente: `1` unidad. | Solicitud 1 genera Escrow de 2 unidades (`stock = 0`). Solicitud 2 entra a Cola FIFO sin debitar TL. | Integración |
| **`TC-BVA-06`** | `EscrowTimer` | Temporizador de Escrow (72 Horas) | Límite de Tiempo de Custodia | Horas transcurridas: `71.9h`, `72.0h`, `72.1h` | A las `71.9h` la reserva sigue activa; a las `72.1h` se dispara expiración y reasignación a la Cola FIFO. | Integración |
| **`TC-BVA-07`** | `Coordination` | Política de Cancelación Libre vs Tardía (6h) | Ventana de Cita | Minutos antes de la cita: `361 min` (>6h), `360 min` (6h), `359 min` (<6h) | `361 min`: cancelación con 0 penalidad. `359 min`: penalidad de -5 TL al infractor y +5 TL al afectado. | Unitaria |
| **`TC-BVA-08`** | `Ghosting` | Tolerancia de Inasistencia (20 minutos) | Límite de Tolerancia | Minutos tras la hora pactada: `19 min`, `20 min`, `21 min` con Check-in unilateral | `19 min`: cita en espera. `21 min`: se ejecuta penalidad de -15 TL al ausente y +5 TL de compensación. | Integración |
| **`TC-BVA-09`** | `Needs` | Atención Parcial Acumulativa | Saldo de Demanda | Necesidad: `3` unidades. Oferta 1: `2` unidades aceptadas. Oferta 2: `2` unidades ofertadas. | Oferta 1 aceptada: necesidad queda en `1` pendiente. Oferta 2 rechazada por exceder el saldo restante. | Integración |
| **`TC-BVA-10`** | `Expiration` | Caducidad de Ofertas y Necesidades (60 días) | Límite de Inactividad | Días de inactividad: `59 días`, `60 días`, `61 días` | A los `59 días` permanece en catálogo; a los `61 días` se archiva automáticamente en estado `EXPIRED`. | Integración |

---

## 4. Estándar de Implementación de Pruebas: Patrón AAA (Arrange - Act - Assert)

A continuación se presentan las implementaciones canónicas de pruebas automatizadas en **TypeScript / Vitest**, estructuradas bajo el patrón **Arrange-Act-Assert (AAA)**:

### 4.1 Suite 1: Pruebas Unitarias de Dominio (Detección de Cachimbo y Tasación)

```typescript
import { describe, it, expect } from "vitest";
import { GoogleOIDCAuthAdapter } from "../../../src/core/adapters/GoogleOIDCAuthAdapter";
import { TokenValuationEngine } from "../../../src/core/domain/services/TokenValuationEngine";
import { ItemCondition, CategoryEnum } from "../../../src/core/domain/types";
import { Trokilines } from "../../../src/core/domain/value-objects/Trokilines";

describe("GoogleOIDCAuthAdapter — Detección Determinista de Cachimbo (RN-02)", () => {
  const adapter = new GoogleOIDCAuthAdapter();
  const currentYear = new Date().getFullYear();

  it("debe asignar is_freshman = true cuando el correo posee 8 dígitos nativos y los 4 primeros coinciden con el año en curso", () => {
    // 1. Arrange (Preparar)
    const oidcPayload = {
      email: `${currentYear}1234@pucp.edu.pe`,
      hd: "pucp.edu.pe",
      name: "Cachimbo Ingenieria",
      picture: "https://pucp.edu.pe/avatar.jpg",
    };

    // 2. Act (Actuar)
    const profile = adapter.adapt(oidcPayload);

    // 3. Assert (Verificar)
    expect(profile.isFreshman).toBe(true);
    expect(profile.role).toBe("ROLE_STUDENT");
  });

  it("debe asignar is_freshman = false cuando el alumno utiliza un correo modificado con formato nombre.apellido", () => {
    // 1. Arrange
    const oidcPayload = {
      email: "carlos.mendoza@pucp.edu.pe",
      hd: "pucp.edu.pe",
      name: "Carlos Mendoza",
      picture: "https://pucp.edu.pe/carlos.jpg",
    };

    // 2. Act
    const profile = adapter.adapt(oidcPayload);

    // 3. Assert
    expect(profile.isFreshman).toBe(false);
  });

  it("debe rechazar la autenticación si el dominio no es estrictamente @pucp.edu.pe", () => {
    // 1. Arrange
    const oidcPayload = {
      email: "usuario.externo@gmail.com",
      hd: "gmail.com",
      name: "Externo",
      picture: "https://gmail.com/pic.jpg",
    };

    // 2. Act & 3. Assert
    expect(() => adapter.adapt(oidcPayload)).toThrowError(
      "Acceso restringido al dominio @pucp.edu.pe"
    );
  });
});

describe("TokenValuationEngine — Validación de Banda Anti-Inflación (±15%)", () => {
  const engine = new TokenValuationEngine();

  it("debe permitir fijar un precio dentro del margen del ±15% sobre el valor sugerido", () => {
    // 1. Arrange: Bata en estado EXCELENTE -> Base: 45 TL
    const category = CategoryEnum.BATAS;
    const condition = ItemCondition.EXCELENTE;
    const suggestedPrice = engine.calculateSuggestedPrice(category, condition); // 45 TL

    // 2. Act: Donante propone 50 TL (+11.1%, dentro del rango 38 TL a 52 TL)
    const customPrice = Trokilines.of(50);
    const isValid = engine.validateCustomPrice(suggestedPrice, customPrice);

    // 3. Assert
    expect(isValid).toBe(true);
  });

  it("debe rechazar un precio que exceda el +15% del valor sugerido para evitar especulación", () => {
    // 1. Arrange: Base 45 TL -> Máximo permitido ceil(45 * 1.15) = 52 TL
    const suggestedPrice = Trokilines.of(45);
    const speculativePrice = Trokilines.of(55); // +22.2%

    // 2. Act & 3. Assert
    expect(() =>
      engine.assertPriceWithinBand(suggestedPrice, speculativePrice)
    ).toThrowError("El precio excede el límite superior del 15%");
  });
});
```

---

### 4.2 Suite 2: Prueba de Integración Concurrente contra Doble Gasto (Pessimistic Locking)

```typescript
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { SupabaseTestContainer } from "../../helpers/SupabaseTestContainer";
import { EscrowQueueEngine } from "../../../src/core/application/EscrowQueueEngine";

describe("EscrowQueueEngine — Integración Concurrente y Cero Doble Gasto (ACID)", () => {
  let container: SupabaseTestContainer;
  let escrowEngine: EscrowQueueEngine;

  beforeAll(async () => {
    container = await SupabaseTestContainer.start();
    escrowEngine = new EscrowQueueEngine(container.getUnitOfWork());
  });

  afterAll(async () => {
    await container.stop();
  });

  it("debe atender dos reservas en paralelo si el stock es suficiente y encolar al tercero cuando el stock se agote", async () => {
    // 1. Arrange: Donante publica 3 calculadoras científicas a 100 TL c/u
    const itemId = await container.seedItem({
      title: "Calculadora Casio fx-991LA",
      price_tl: 100,
      quantity_available: 3,
    });

    const buyerA = await container.seedUserWithWallet(200); // 200 TL disponibles
    const buyerB = await container.seedUserWithWallet(150); // 150 TL disponibles
    const buyerC = await container.seedUserWithWallet(100); // 100 TL disponibles

    // 2. Act: Solicitudes concurrentes disparadas casi simultáneamente
    const promiseA = escrowEngine.requestItem({ itemId, buyerId: buyerA, requestedQty: 2 });
    const promiseB = escrowEngine.requestItem({ itemId, buyerId: buyerB, requestedQty: 1 });
    const [resultA, resultB] = await Promise.all([promiseA, promiseB]);

    // Solicitud C lanzada inmediatamente cuando el stock disponible es 0
    const resultC = await escrowEngine.requestItem({ itemId, buyerId: buyerC, requestedQty: 1 });

    // 3. Assert:
    // A obtuvo 2 unidades directamente en Escrow
    expect(resultA.status).toBe("ESCROW_LOCKED");
    expect(resultA.quantityCommitted).toBe(2);

    // B obtuvo 1 unidad en paralelo directamente en Escrow sin cola
    expect(resultB.status).toBe("ESCROW_LOCKED");
    expect(resultB.quantityCommitted).toBe(1);

    // El stock en base de datos quedó exactamente en 0
    const updatedItem = await container.getItemById(itemId);
    expect(updatedItem.quantity_available).toBe(0);

    // C fue colocado limpiamente en la Cola FIFO en posición 1 sin descontarle saldo
    expect(resultC.status).toBe("WAITLIST_QUEUED");
    expect(resultC.queuePosition).toBe(1);

    const walletC = await container.getWallet(buyerC);
    expect(walletC.available_balance_tl).toBe(100); // Saldo intacto
    expect(walletC.escrow_locked_tl).toBe(0);
  });
});
```

---

### 4.3 Suite 3: Prueba de Protocolo Anti-Ghosting y Penalización Automática

```typescript
import { describe, it, expect } from "vitest";
import { GhostingPenaltyService } from "../../../src/core/domain/services/GhostingPenaltyService";
import { FakeLedgerRepository } from "../../fakes/FakeLedgerRepository";
import { Trokilines } from "../../../src/core/domain/value-objects/Trokilines";

describe("GhostingPenaltyService — Sanción por Inasistencia Unilateral Comprobada (D-06)", () => {
  it("debe debitar -15 TL al infractor ausente, acreditar +5 TL al afectado puntual y devolver el 100% del Escrow", async () => {
    // 1. Arrange
    const ledgerRepo = new FakeLedgerRepository();
    const service = new GhostingPenaltyService(ledgerRepo);

    const sellerId = "seller-uuid";
    const buyerId = "buyer-uuid";
    const escrowAmount = Trokilines.of(40);

    // Billeteras iniciales: Oferente tiene 50 TL; Receptor tiene 0 disp / 40 en Escrow
    ledgerRepo.seedWallet(sellerId, { available: 50, locked: 0 });
    ledgerRepo.seedWallet(buyerId, { available: 0, locked: 40 });

    const meetingContext = {
      meetingId: "meeting-101",
      scheduledTime: new Date("2026-11-02T14:00:00Z"),
      currentTime: new Date("2026-11-02T14:21:00Z"), // 21 minutos pasados (tolerancia vencida)
      checkedInBuyer: new Date("2026-11-02T13:58:00Z"), // Receptor asistió puntual al tótem
      checkedInSeller: null, // Oferente nunca marcó Check-in
    };

    // 2. Act
    const result = await service.resolveNoShow(meetingContext, sellerId, buyerId, escrowAmount);

    // 3. Assert
    expect(result.penaltyApplied).toBe(true);

    const sellerWallet = await ledgerRepo.getWallet(sellerId);
    expect(sellerWallet.available).toBe(35); // 50 TL - 15 TL de sanción

    const buyerWallet = await ledgerRepo.getWallet(buyerId);
    expect(buyerWallet.available).toBe(45); // 40 TL devueltos del Escrow + 5 TL de compensación
    expect(buyerWallet.locked).toBe(0); // Escrow liberado a cero

    // Comprobación de asientos de doble partida en el ledger inmutable
    const entries = ledgerRepo.getEntriesForMeeting("meeting-101");
    expect(entries).toHaveLength(2);
    expect(entries[0].concept).toBe("PENALIDAD_GHOSTING_DESCUENTO");
    expect(entries[1].concept).toBe("COMPENSACION_PUNTUALIDAD_ABONO");
  });
});
```

---

## 5. Pipeline de Integración Continua (CI/CD Quality Gates)

Todo Pull Request hacia la rama `main` debe superar obligatoriamente las siguientes 4 fases secuenciales en GitHub Actions:

```mermaid
flowchart LR
    STAGE1["1. Static Analysis<br/>- ESLint Strict<br/>- TypeScript Typecheck<br/>- Zod Schema Lint"]
    STAGE2["2. Unit Test Suite<br/>- Vitest (<4s)<br/>- Cobertura >= 90%<br/>- BVA Validation"]
    STAGE3["3. Integration Suite<br/>- Supabase Container<br/>- RLS Policies Test<br/>- Concurrent Locking"]
    STAGE4["4. Deploy Preview<br/>- Vercel Edge Staging<br/>- Smoke Tests E2E<br/>- Lighthouse Score >= 95"]

    STAGE1 --> STAGE2
    STAGE2 --> STAGE3
    STAGE3 --> STAGE4
```

### 5.1 Criterios de Suspensión y Aprobación
* **Criterio de Bloqueo Inmediato:** Si una sola prueba unitaria o de integración falla, o la cobertura en lógica de dominio cae por debajo del 90%, el pipeline aborta la compilación de inmediato y bloquea el despliegue a producción.
* **Criterio de Aprobación para Release:** 100% de las pruebas pasando en verde, cero advertencias de compilación y verificación exitosa de no regresión en la matriz de valores límites BVA.
