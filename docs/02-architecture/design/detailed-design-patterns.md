# Especificación de Diseño Detallado y Patrones de Software (Low-Level Design)
## Principios SOLID, Catálogo de Patrones GoF y Arquitectura de Dominio

**Sistema:** Troki — Plataforma Universitaria Independiente de Economía Circular  
**Módulo / Alcance:** Núcleo de Dominio, Tokenomics, Escrow y Validación Presencial  
**Fecha:** Noviembre 2026  
**Estándar de Referencia:** GoF (*Design Patterns*), Martin Fowler (*Patterns of Enterprise Application Architecture*) y Clean Architecture  
**Documento Vinculado:** [SAD-Troki-arc42.md](../SAD-Troki-arc42.md)

---

## 1. Operacionalización de Principios SOLID en Troki

Cada clase y componente del sistema valida formalmente los 5 principios de diseño orientado a objetos:

```mermaid
graph TD
    SOLID["Principios SOLID en Troki"] --> S["SRP: Separación estricta entre cálculo monetario, persistencia y estado"]
    SOLID --> O["OCP: Tasación y penalidades extensibles vía polimorfismo (Strategy)"]
    SOLID --> L["LSP: Estrategias de tasación sustituibles sin romper contratos"]
    SOLID --> I["ISP: Interfaces segregadas de lectura y mutación por rol"]
    SOLID --> D["DIP: Casos de uso dependen de abstracciones IRepository y IUnitOfWork"]
```

1. **Single Responsibility Principle (SRP):**
   - *Antipatrón evitado:* Una clase `ItemService` que tase precios, valide imágenes, maneje transacciones en base de datos y descuente saldo de billeteras (*God Class*).
   - *Solución:* Descomposición funcional en componentes singulares:
     - `TokenValuationEngine`: Responsable único de calcular el valor referencial en Trokilines y validar la banda del ±15%.
     - `EscrowQueueEngine`: Responsable único del ciclo de vida de los contratos de garantía y despacho de la Cola FIFO.
     - `TrokilinesLedgerService`: Responsable único de la contabilidad de doble partida y la inmutabilidad de saldos.
2. **Open/Closed Principle (OCP):**
   - *Antipatrón evitado:* Métodos con cadenas de `switch(category)` o `if(type == "BATA")` que obligan a modificar el código fuente cada vez que se agrega una categoría de materiales.
   - *Solución:* Patrón **Strategy** (`IValuationStrategy`). Incorporar una nueva categoría de materiales solo requiere crear una nueva clase concreta que implemente la interfaz, sin alterar el motor de tasación existente.
3. **Liskov Substitution Principle (LSP):**
   - *Regla:* Cualquier implementación de `IValuationStrategy` (incluyendo `Solidarity0TLValuationStrategy`) debe ser totalmente intercambiable sin lanzar excepciones inesperadas y respetando el contrato de retorno `ValuationResult`.
4. **Interface Segregation Principle (ISP):**
   - *Solución:* Las interfaces de acceso a datos se segregan por capacidad. En lugar de una interfaz monolítica `IItemStore`, se dividen en:
     - `IItemReader`: Consulta de catálogo, filtros y disponibilidad (utilizada por servicios de búsqueda).
     - `IItemInventoryWriter`: Mutaciones atómicas de stock y bloqueo (utilizada exclusivamente por Escrow).
5. **Dependency Inversion Principle (DIP):**
   - *Regla:* Los casos de uso de la capa de aplicación nunca instancian clientes de Supabase o SDKs directamente (`new SupabaseClient()`). Todas las dependencias de persistencia y criptografía se inyectan en el constructor a través de abstracciones (`IItemRepository`, `IWalletRepository`, `ITokenSigner`, `IUnitOfWork`).

---

## 2. Modelos de Dominio y Objetos de Valor (Value Objects)

Para erradicar la obsesión por tipos primitivos (*Primitive Obsession*) y garantizar invariantes de dominio:

### 2.1 Trokilines (Value Object Inmutable)
Encapsula la moneda social del sistema, asegurando que los saldos sean siempre valores enteros no negativos:

```typescript
export class Trokilines {
  private readonly amount: number;

  private constructor(amount: number) {
    if (!Number.isInteger(amount)) {
      throw new DomainException("Los Trokilines deben ser valores enteros estrictos.");
    }
    if (amount < 0) {
      throw new DomainException("El saldo de Trokilines no puede ser negativo.");
    }
    this.amount = amount;
  }

  public static of(amount: number): Trokilines {
    return new Trokilines(amount);
  }

  public static zero(): Trokilines {
    return new Trokilines(0);
  }

  public add(other: Trokilines): Trokilines {
    return new Trokilines(this.amount + other.amount);
  }

  public subtract(other: Trokilines): Trokilines {
    if (this.amount < other.amount) {
      throw new InsufficientBalanceException(this.amount, other.amount);
    }
    return new Trokilines(this.amount - other.amount);
  }

  public getValue(): number {
    return this.amount;
  }
}
```

### 2.2 Quantity (Value Object de Stock)
Garantiza que las cantidades de unidades en catálogo y necesidades sean siempre enteros positivos:

```typescript
export class Quantity {
  private readonly value: number;

  private constructor(value: number) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new DomainException("La cantidad debe ser un entero estrictamente positivo.");
    }
    this.value = value;
  }

  public static of(value: number): Quantity {
    return new Quantity(value);
  }

  public getValue(): number {
    return this.value;
  }

  public decrement(amount: number): Quantity {
    if (amount > this.value) {
      throw new DomainException("No se pueden descontar más unidades de las disponibles.");
    }
    return new Quantity(this.value - amount);
  }
}
```

---

## 3. Catálogo de Patrones de Diseño Aplicados (GoF & Enterprise)

```mermaid
graph TD
    subgraph "Patrones Creacionales"
        STRAT_FACT["Factory Method:<br/>ValuationStrategyFactory"]
        TOKEN_BUILD["Builder:<br/>AgreementBuilder"]
    end

    subgraph "Patrones Estructurales"
        REPO["Repository & Unit of Work:<br/>IItemRepository & ISupabaseUnitOfWork"]
        ADAPT["Adapter:<br/>GoogleOIDCAuthAdapter & WebRTCScannerAdapter"]
        FACADE["Facade:<br/>EscrowFulfillmentFacade"]
    end

    subgraph "Patrones de Comportamiento"
        STRAT["Strategy:<br/>IValuationStrategy & IPenaltyStrategy"]
        STATE["State:<br/>EscrowAgreementStateMachine"]
        OBS["Observer (Domain Events):<br/>DomainEventEmitter"]
        COMM["Command:<br/>RedeemQRCommand & CancelEscrowCommand"]
    end
```

---

### 3.1 Patrones Creacionales

#### 3.1.1 Factory Method Pattern: `ValuationStrategyFactory`
* **Problema:** Crear dinámicamente la estrategia de tasación correcta según la categoría seleccionada por el estudiante sin acoplar la capa de presentación a las clases concretas.
* **Participantes:**
  - `ValuationStrategyFactory`: Factoría que resuelve y retorna la estrategia adecuada.
  - `IValuationStrategy`: Interfaz base de cálculo.
  - Concretas: `LabCoatValuationStrategy`, `CalculatorValuationStrategy`, `BookValuationStrategy`, `Solidarity0TLValuationStrategy`.

```mermaid
classDiagram
    class ValuationStrategyFactory {
        +getStrategy(category: CategoryEnum, isSolidarity: boolean) IValuationStrategy
    }

    class IValuationStrategy {
        <<interface>>
        +calculateSuggestedPrice(condition: ItemCondition) Trokilines
        +validateCustomPrice(suggested: Trokilines, custom: Trokilines) boolean
        +getEnvironmentalImpact(qty: number) EnvironmentalMetrics
    }

    class LabCoatValuationStrategy {
        -BASE_PRICE: Trokilines = 45 TL
        +calculateSuggestedPrice(condition: ItemCondition) Trokilines
        +validateCustomPrice(suggested: Trokilines, custom: Trokilines) boolean
        +getEnvironmentalImpact(qty: number) EnvironmentalMetrics
    }

    class Solidarity0TLValuationStrategy {
        +calculateSuggestedPrice(condition: ItemCondition) Trokilines = 0 TL
        +validateCustomPrice(suggested: Trokilines, custom: Trokilines) boolean
        +getEnvironmentalImpact(qty: number) EnvironmentalMetrics
    }

    ValuationStrategyFactory ..> IValuationStrategy : produces
    IValuationStrategy <|.. LabCoatValuationStrategy : implements
    IValuationStrategy <|.. Solidarity0TLValuationStrategy : implements
```

#### 3.1.2 Builder Pattern: `AgreementBuilder`
* **Problema:** La creación de un acuerdo formal de intercambio puede originarse desde dos fuentes simétricas pero con estructuras de datos dispares:
  1. Solicitud directa de unidades desde una publicación de objeto en catálogo.
  2. Aceptación de una oferta parcial enviada en respuesta a una necesidad comunitaria.
* **Solución:** `AgreementBuilder` construye paso a paso la entidad `EscrowAgreement`, garantizando que todas las precondiciones (saldo del solicitante, stock disponible del oferente, Puntos Seguros autorizados) se validen antes de retornar la instancia lista para persistencia.

---

### 3.2 Patrones Estructurales

#### 3.2.1 Repository & Unit of Work Patterns
* **Problema:** Desacoplar la lógica de dominio de las tablas de Supabase/PostgreSQL y garantizar atomicidad transaccional ACID en operaciones compuestas.
* **Participantes:**
  - `IItemRepository`: Métodos de colección de dominio (`findById`, `save`, `acquirePessimisticLock`).
  - `IWalletRepository`: Métodos de consulta y mutación de saldos (`lockFunds`, `transferAtomic`).
  - `ISupabaseUnitOfWork`: Encapsula la transacción de base de datos (`startTransaction`, `commit`, `rollback`).

```mermaid
classDiagram
    class ISupabaseUnitOfWork {
        <<interface>>
        +startTransaction() Promise~void~
        +commit() Promise~void~
        +rollback() Promise~void~
        +getItemRepository() IItemRepository
        +getWalletRepository() IWalletRepository
        +getEscrowRepository() IEscrowRepository
    }

    class SupabaseUnitOfWorkImpl {
        -dbClient: SupabaseClient
        -transactionContext: PGTransaction
        +startTransaction() Promise~void~
        +commit() Promise~void~
        +rollback() Promise~void~
    }

    ISupabaseUnitOfWork <|.. SupabaseUnitOfWorkImpl : implements
```

#### 3.2.2 Adapter Pattern: `GoogleOIDCAuthAdapter`
* **Problema:** El proveedor de identidad Google retorna un token OIDC con reclamos estándar (`email`, `hd`, `sub`, `name`, `picture`). El dominio de Troki necesita identificar de forma transparente y determinista si el alumno es un ingresante (*Cachimbo*) sin forzar un formulario con campos manuales.
* **Solución:** `GoogleOIDCAuthAdapter` transforma el payload de Google y ejecuta la regla de negocio `RN-02` mediante una expresión regular compilada:

```typescript
export class GoogleOIDCAuthAdapter implements IAuthIdentityAdapter {
  private static readonly PUCP_FRESHMAN_REGEX = /^([0-9]{4})[0-9]{4}$/;

  public adapt(oidcToken: GoogleTokenPayload): UserIdentityProfile {
    if (oidcToken.hd !== "pucp.edu.pe") {
      throw new DomainSecurityException("Acceso restringido al dominio @pucp.edu.pe");
    }

    const localPart = oidcToken.email.split("@")[0];
    const match = localPart.match(GoogleOIDCAuthAdapter.PUCP_FRESHMAN_REGEX);
    
    const currentYear = new Date().getFullYear();
    const isFreshman = match !== null && parseInt(match[1], 10) === currentYear;

    return {
      email: oidcToken.email,
      fullName: oidcToken.name,
      avatarUrl: oidcToken.picture,
      isFreshman: isFreshman,
      role: UserRole.ROLE_STUDENT,
    };
  }
}
```

#### 3.2.3 Facade Pattern: `EscrowFulfillmentFacade`
* **Problema:** La liquidación exitosa de un intercambio tras el escaneo QR no es solo transferir puntos; involucra múltiples subsistemas:
  1. Liberar el contrato de Escrow.
  2. Asentar la transferencia de Trokilines en el libro mayor inmutable (doble partida).
  3. Acreditar los bonos de Punto Seguro (+5 TL a ambos si es regular).
  4. Computar las métricas de mitigación de $kg\, CO_2e$, gramos y agua según factores ACV.
  5. Evaluar la progresión de Insignias Troki del donante (ej. 'Mentor Cachimbo' si fue solidaria).
* **Solución:** `EscrowFulfillmentFacade` provee una interfaz unificada y de alto nivel `fulfillExchange(escrowId, jwtQRToken, buyerId)`, orquestando los 5 servicios bajo el `UnitOfWork`.

---

### 3.3 Patrones de Comportamiento

#### 3.3.1 Strategy Pattern: `IPenaltyStrategy`
* **Problema:** El sistema maneja distintas políticas de cancelación e inasistencia según el contexto temporal del encuentro:
  - Cancelación libre (>6h antes de la cita): penalidad 0 TL.
  - Cancelación tardía (<6h antes de la cita): penalidad -5 TL y compensación de +5 TL al afectado.
  - Inasistencia unilateral (*Ghosting*, 20 min tras la hora con Check-in unilateral): penalidad -15 TL y compensación de +5 TL al afectado.
* **Solución:** Cada política se implementa como una estrategia concreta bajo `IPenaltyStrategy`, permitiendo a `StructuredCoordinationService` aplicar la penalidad adecuada sin condicionales anidados.

```mermaid
classDiagram
    class IPenaltyStrategy {
        <<interface>>
        +calculatePenalty(meeting: MeetingSchedule): PenaltyAssessment
    }

    class FreeCancellationStrategy {
        +calculatePenalty(): PenaltyAssessment (0 TL debit, 0 TL credit)
    }

    class LateCancellationStrategy {
        +calculatePenalty(): PenaltyAssessment (-5 TL debit, +5 TL credit)
    }

    class GhostingNoShowPenaltyStrategy {
        +calculatePenalty(): PenaltyAssessment (-15 TL debit, +5 TL credit, -10 punctuality)
    }

    IPenaltyStrategy <|.. FreeCancellationStrategy : implements
    IPenaltyStrategy <|.. LateCancellationStrategy : implements
    IPenaltyStrategy <|.. GhostingNoShowPenaltyStrategy : implements
```

#### 3.3.2 State Pattern: Máquina de Estados de `EscrowAgreement`
* **Problema:** Un contrato de Escrow evoluciona a través de un ciclo de vida estricto y complejo. Las operaciones válidas en un estado (ej. cancelar, reagendar cita, mostrar QR) están terminantemente prohibidas en otros.
* **Solución:** Se implementa el patrón **State**, donde cada estado encapsula sus transiciones y reglas permitidas:

```mermaid
stateDiagram-v2
    [*] --> ESCROW_LOCKED: Formalización de Acuerdo (Reserva de stock y bloqueo de TL)
    
    ESCROW_LOCKED --> MEETING_SCHEDULED: Propuesta de Cita Aceptada (Punto Seguro + Horario)
    ESCROW_LOCKED --> CANCELLED_FREE: Cancelación libre (>6h de anticipación)
    ESCROW_LOCKED --> EXPIRED_72H: Expiración del temporizador de 72 horas
    
    MEETING_SCHEDULED --> CHECKED_IN_ONE: Check-in unilateral en Tótem (GPS <= 50m)
    MEETING_SCHEDULED --> CHECKED_IN_BOTH: Ambos usuarios registran Check-in en Tótem
    MEETING_SCHEDULED --> CANCELLED_LATE: Cancelación tardía (<6h, penalidad -5 TL)
    
    CHECKED_IN_ONE --> CANCELLED_NO_SHOW: Tolerancia 20 min cumplida (Ghosting: penalidad -15 TL)
    
    CHECKED_IN_BOTH --> QR_GENERATED: Oferente pulsa "Mostrar QR de Entrega" (JWT 5 min)
    QR_GENERATED --> REJECTED_PHYSICAL: Receptor rechaza por bien defectuoso (0 penalidad)
    QR_GENERATED --> COMPLETED: Escaneo QR exitoso y liquidación atómica en Ledger
    
    COMPLETED --> [*]
    CANCELLED_FREE --> [*]
    CANCELLED_LATE --> [*]
    CANCELLED_NO_SHOW --> [*]
    EXPIRED_72H --> [*]
    REJECTED_PHYSICAL --> [*]
```

#### 3.3.3 Observer Pattern / Domain Events: `DomainEventEmitter`
* **Problema:** Cuando se completa un intercambio presencial, múltiples componentes desacoplados necesitan reaccionar (actualizar rankings de facultades, registrar logs de auditoría, emitir métricas al dashboard Kiosk de Tinkuy/CIA).
* **Solución:** Tras el commit en base de datos, la capa de dominio emite eventos inmutables (`DeliveryCompletedEvent`, `EscrowExpiredEvent`, `NeedCoveredPartiallyEvent`). Suscriptores independientes procesan las tareas asincrónicas sin bloquear la respuesta HTTP al estudiante.

---

## 4. Diagrama de Interacción de Objetos (Secuencia de Caso de Uso Crítico)

El siguiente diagrama detalla la interacción orientada a objetos durante la invocación del caso de uso `FulfillExchangeUseCase` aplicando los patrones **Facade**, **Unit of Work**, **Strategy** y **Repository**:

```mermaid
sequenceDiagram
    autonumber
    participant Controller as RedeemQRController
    participant UseCase as FulfillExchangeUseCase
    participant Facade as EscrowFulfillmentFacade
    participant UoW as ISupabaseUnitOfWork
    participant EscrowRepo as IEscrowRepository
    participant WalletRepo as IWalletRepository
    participant LedgerRepo as ILedgerRepository
    participant ImpactCalc as ACVCalculator
    participant EventBus as DomainEventEmitter

    Controller->>UseCase: execute(dto: RedeemQRRequestDTO)
    activate UseCase
    UseCase->>Facade: completeExchange(dto.escrowId, dto.jwtToken, dto.buyerId)
    activate Facade

    Facade->>UoW: startTransaction()
    UoW-->>Facade: TransactionStarted

    Facade->>EscrowRepo: findByIdForUpdate(escrowId)
    EscrowRepo-->>Facade: agreementEntity (State: CHECKED_IN_BOTH)

    Facade->>agreementEntity: verifyAndTransitionToCompleted(jwtToken, buyerId)
    agreementEntity-->>Facade: stateTransitionedToCompleted

    Facade->>WalletRepo: releaseEscrowAndTransfer(sellerId, buyerId, amountTL, isSolidarity)
    WalletRepo-->>Facade: balancesUpdatedSuccessfully

    Facade->>LedgerRepo: appendDoubleEntry(debitWallet, creditWallet, amountTL)
    LedgerRepo-->>Facade: ledgerEntryCommitted(hashChainAppended)

    Facade->>ImpactCalc: computeMetrics(agreementEntity.category, agreementEntity.quantity)
    ImpactCalc-->>Facade: environmentalReceipt(kgCO2e, grams, water)

    Facade->>UoW: commit()
    UoW-->>Facade: TransactionCommittedSuccessfully

    Facade->>EventBus: publish(new ExchangeCompletedDomainEvent(escrowId, environmentalReceipt))
    EventBus-->>Facade: EventDispatchedAsync

    Facade-->>UseCase: ExchangeSummaryDTO(success=true, receipt)
    deactivate Facade
    UseCase-->>Controller: HTTP 200 OK + ProblemFreeJSON
    deactivate UseCase
```

---

## 5. Prevención y Refactorización de Antipatrones de Código

| Antipatrón Detectado en Análisis Previo | Riesgo de Rendimiento o Mantenibilidad | Refactorización de Diseño Implementada |
| :--- | :--- | :--- |
| **God Class (`TrokiService`)** | Concentración de autenticación, stock, transferencias y calificaciones en una sola clase de 3000 líneas. | Descomposición en 10 servicios de dominio cohesivos con responsabilidades exclusivas (SRP). |
| **Primitive Obsession (Puntos como `number`)** | Uso de números enteros crudos para representar Trokilines, permitiendo accidentalmente saldos negativos o decimales. | Encapsulación estricta en el Value Object `Trokilines` con validación de invariantes en su constructor. |
| **Hardcoded Dependencies (`new Client()`)** | Instanciación directa de clientes de base de datos en los controladores, impidiendo pruebas unitarias aisladas. | Inyección de dependencias por constructor mediante interfaces (`DIP`). |
| **Spaghetti State Management en Escrow** | Múltiples columnas booleanas (`is_scheduled`, `is_paid`, `is_cancelled`, `is_checked_in`) que producían estados imposibles o inconsistentes. | Implementación formal del patrón **State** con un único enum de estado y transiciones deterministas. |
| **N+1 Query Problem en Catálogo** | Consulta en bucle de las imágenes y el perfil del donante por cada artículo listado en la pantalla móvil. | Implementación de vistas materializadas en PostgreSQL (`v_catalog_active_items`) con agregación relacional JSONB en una sola consulta. |

---

## 6. Conclusión de Diseño
La arquitectura detallada y el catálogo de patrones garantizan que Troki sea un sistema **modular, altamente desacoplado, inmune a carreras críticas de concurrencia y 100% testeable en memoria**, cumpliendo con la meta de ofrecer una experiencia móvil óptima a costo de servidor S/ 0.
