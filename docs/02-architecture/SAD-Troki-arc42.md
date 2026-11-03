# Software Architecture Document (SAD) — Proyecto Troki
## Estándar Internacional arc42 (v8.2) y Modelo C4

**Sistema:** Troki — Plataforma Universitaria Independiente de Economía Circular, Tokenomics en Trokilines (TL), Doble Recorrido de Intercambio (Ofertas y Necesidades) y Gamificación Comunitaria  
**Versión del Documento:** 1.0.0 (Línea Base de Arquitectura de Producción)  
**Fecha de Emisión:** Noviembre 2026  
**Autores:** Equipo de Arquitectura de Software & Ingeniería de Sistemas Troki  
**Estado:** Aprobado / Línea Base de Ingeniería  
**Documento de Requerimientos Vinculado:** [SRS-Troki-ISO29148-v3.0.md](../01-requirements/SRS-Troki-ISO29148-v3.0.md)

---

## 1. Introducción y Metas del Sistema

### 1.1 Visión del Sistema
**Troki** es una plataforma móvil PWA (*Progressive Web App*) de arquitectura *Serverless Cloud-Native* y de autogestión estudiantil independiente, diseñada para erradicar el descarte prematuro de materiales académicos universitarios (~30,000 estudiantes) mediante una economía circular cerrada regida por **Trokilines (TL)**.

El sistema articula dos recorridos simétricos de intercambio:
1. **Recorrido por Oferta:** Publicación de bienes universitarios con gestión de stock de unidades múltiples, tasación sugerida algorítmica (banda ±15%) y modalidad de Donación Solidaria (0 TL) para ingresantes (*cachimbos*).
2. **Recorrido por Necesidad:** Publicación comunitaria de bienes demandados con soporte de atención parcial acumulativa a través de múltiples acuerdos independientes.

La solución sustituye el uso de dinero fiduciario y la informalidad riesgosa mediante un **contrato de garantía temporal (*Escrow* de 72h)**, coordinación presencial 100% estructurada (**cero texto libre / sin chat**, costo de servidor S/ 0), validación física doble en Puntos Seguros (Check-in en tótem + QR dinámico firmado con Ed25519) y cuantificación científica de mitigación ecológica según Análisis de Ciclo de Vida (ACV).

### 1.2 Metas de Calidad Primarias (Top-3)

```mermaid
graph TD
    GOAL["Metas Primarias de Arquitectura (Troki)"] --> G1["1. Integridad Transaccional y Anti-Doble Gasto<br/>(Consistencia ACID estricta en Escrow y Ledger)"]
    GOAL["Metas Primarias de Arquitectura (Troki)"] --> G2["2. Costo Operativo Cero y Autosostenibilidad<br/>(Infraestructura S/ 0.00 en servidores / Serverless)"]
    GOAL["Metas Primarias de Arquitectura (Troki)"] --> G3["3. Latencia Ultrabaja e Interactividad Móvil<br/>(P95 <= 250ms en búsqueda, P95 <= 400ms en QR)"]
```

| Prioridad | Meta de Calidad | Justificación Arquitectónica |
| :---: | :--- | :--- |
| **1** | **Consistencia Transaccional ACID y Cero Doble Gasto** | El sistema custodia unidades físicas y la moneda social Trokilines (TL). Un error de concurrencia provocaría sobre-asignación de stock o saldos negativos, destruyendo la confianza comunitaria. |
| **2** | **Costo de Infraestructura S/ 0 (Zero-Cost Operation)** | Al tratarse de un proyecto estudiantil con subvención orientada a difusión física y tótems, la arquitectura debe operar holgadamente dentro de las capas gratuitas (*Free Tier*) de Vercel y Supabase, lograda erradicando el almacenamiento de chats multimedia. |
| **3** | **Rendimiento y Baja Latencia en Red Móvil (P95 <= 250 ms)** | El intercambio ocurre cara a cara en los pasillos y tótems del campus sobre redes celulares 4G o Wi-Fi con intermitencia; la respuesta del escáner y la liquidación deben ser casi instantáneas (<400 ms). |

### 1.3 Stakeholders y Expectativas
| Stakeholder | Rol en el Ecosistema | Expectativas Clave de Arquitectura |
| :--- | :--- | :--- |
| **Estudiante Oferente** | Publica objetos con stock o atiende necesidades. | Rapidez de publicación (<60s), tasación algorítmica justa, seguridad física en el encuentro y acumulación de Insignias Troki. |
| **Estudiante Solicitante** | Busca objetos o publica necesidades académicas. | Búsqueda tolerante a faltas léxicas, disponibilidad en tiempo real, reserva atómica en Escrow y acceso prioritario a donaciones 0 TL si es cachimbo. |
| **Moderador Comunitario (`ROLE_MODERATOR`)** | Estudiante árbitro de incidencias y quejas. | Bandeja de disputas con telemetría objetiva (marcas de tiempo, logs de Check-in GPS y fotos de rechazo) para resolver controversias en <24h. |
| **Administrador del Proyecto (`ROLE_ADMIN`)** | Administra parámetros y métricas. | Parametrización en vivo de Puntos Seguros, factores ACV y exportación automática del Informe de 90 Días sin tocar la base de código. |

---

## 2. Restricciones de la Arquitectura

```mermaid
graph LR
    subgraph "Restricciones de Arquitectura"
        T["Técnicas:<br/>- TypeScript Estricto<br/>- Clean Architecture<br/>- PWA Móvil WebRTC"]
        I["Infraestructura:<br/>- Vercel Edge Serverless<br/>- Supabase PostgreSQL 16<br/>- Costo S/ 0.00"]
        O["Organizacionales:<br/>- Sistema Independiente<br/>- Ley N.° 29733 (Datos)<br/>- Google OAuth PUCP"]
    end
```

### 2.1 Restricciones Técnicas
1. **Lenguaje y Tipado:** El 100% de la base de código debe compilarse en **TypeScript** con modo estricto activado (`strict: true`), prohibiendo el uso del tipo `any` y forzando validación en tiempo de ejecución con esquemas **Zod**.
2. **Estilo Arquitectónico:** Monolito Modular desacoplado bajo principios de **Clean Architecture / Arquitectura Hexagonal**, organizando el dominio en bounded contexts con fronteras estrictas.
3. **Plataforma Cliente:** Aplicación Web Progresiva (**PWA**) compatible con navegadores móviles modernos utilizando APIs estándar W3C (`getUserMedia` para cámara y `Geolocation API` para geocercas) sin dependencias nativas.

### 2.2 Restricciones de Infraestructura y Costos
1. **Costo de Servidores S/ 0:** El diseño debe residir dentro de las capas gratuitas de computación de borde (Vercel Edge Functions) y base de datos relacional administrada (Supabase Cloud).
2. **Eliminación de Servicios de Chat Abierto:** No se desplegarán brokers de mensajería (WebSockets persistentes), servidores XMPP ni almacenamiento de multimedia en chat, resolviendo la coordinación mediante una máquina de estados finitos en base de datos relacional.
3. **Persistencia Relacional ACID:** La base de datos debe soportar transacciones atómicas con aislamiento `SERIALIZABLE` o bloqueo pesimista `SELECT ... FOR UPDATE`, políticas Row Level Security (RLS) y disparadores (*triggers*) de solo adición.

### 2.3 Restricciones Organizacionales y Normativas
1. **Autonomía e Independencia Institucional:** El sistema es operado de forma autónoma por la comunidad de estudiantes de Troki, sin dependencias funcionales de oficinas universitarias para su operación transaccional.
2. **Protección de Datos Personales (Ley N.° 29733):** Anonimización de datos privados, eliminación de metadatos EXIF de fotografías y no exposición de números telefónicos o correos en vistas públicas.
3. **Autenticación Exclusiva PUCP:** Autenticación delegada mediante Google OAuth 2.0 / OpenID Connect restringida al dominio institucional `@pucp.edu.pe`.

---

## 3. Contexto y Alcance del Sistema

### 3.1 Contexto de Negocio (Modelo C4 — Nivel 1)

El siguiente diagrama modela el sistema Troki en su entorno operacional, identificando los actores humanos y los sistemas externos que delimitan sus fronteras:

```mermaid
flowchart TD
    subgraph Actores["Comunidad Universitaria PUCP"]
        EST["Estudiante Universitario<br/>[Actor: Oferente / Solicitante / Cachimbo]"]
        MOD["Moderador Comunitario<br/>[Actor: Arbitraje de Disputas]"]
        ADM["Administrador Troki<br/>[Actor: Parámetros y Reportes]"]
    end

    subgraph FronteraTroki["Frontera del Sistema Troki"]
        SYS["Plataforma de Economía Circular Troki<br/>[Sistema de Software PWA & Cloud Backend]<br/>Gestiona catálogo, necesidades, tokenomics TL,<br/>Escrow 72h, coordinación estructurada y verificación QR."]
    end

    subgraph SistemasExternos["Sistemas y Proveedores Externos"]
        GOOGLE["Google Identity Platform<br/>[Servicio SaaS: OAuth 2.0 / OIDC]<br/>Valida credenciales y reclamo @pucp.edu.pe."]
        KIOSK_SCR["Pantalla Pública Tinkuy / CIA<br/>[Hardware Kiosco del Campus]<br/>Proyecta en vivo las métricas de mitigación de CO2e."]
    end

    EST -->|"Inicia sesión, publica ofertas/necesidades,<br/>reserva en Escrow, agenda cita y valida QR"| SYS
    MOD -->|"Resuelve disputas de rechazo presencial<br/>y modera artículos reportados"| SYS
    ADM -->|"Actualiza parámetros de tasación,<br/>Puntos Seguros y exporta reportes"| SYS

    SYS -->|"Autentica identidad y valida dominio institucional"| GOOGLE
    SYS -->|"Envía agregados ambientales para modo quiosco"| KIOSK_SCR
```

### 3.2 Contexto Técnico e Interfaces
| Canal de Comunicación | Protocolo / Transporte | Formato de Carga | Mecanismo de Seguridad | Propósito Técnico |
| :--- | :--- | :--- | :--- | :--- |
| **PWA ↔ Backend Edge** | HTTPS / HTTP/2 (REST) | JSON (Validado con Zod) | Bearer Token (JWT OIDC RS256) | Invocación de casos de uso y mutaciones de dominio. |
| **Backend ↔ PostgreSQL** | TCP / Socket TLS | PostgreSQL Wire Protocol | Autenticación SCRAM-SHA-256 + RLS | Persistencia transaccional ACID y lectura de vistas. |
| **PWA ↔ Cámara Móvil** | WebRTC MediaStream | Frames de video RAW | Permisos explícitos W3C | Decodificación óptica de QR de tótem y entrega. |
| **PWA ↔ Antena GPS** | W3C Geolocation API | Coordenadas WGS84 | Permisos de ubicación precisa | Verificación de geocerca (radio <= 50m en tótem). |
| **PWA ↔ Storage Bucket** | HTTPS / REST | WebP comprimido (<300 KB) | URL firmada con expiración corta | Carga y entrega de fotografías sanitizadas sin EXIF. |

---

## 4. Estrategia de Solución

Para conciliar las metas de calidad (consistencia ACID estricta, costo S/ 0 y latencia ultrabaja) con las restricciones del proyecto, se seleccionó el estilo de **Monolito Modular con Clean Architecture desplegado en Edge Serverless**:

```mermaid
flowchart TD
    subgraph "Capas de Clean Architecture en Troki"
        DOMAIN["1. Capa de Dominio (Domain Core)<br/>- Entidades Puras (Item, Need, Escrow, Wallet)<br/>- Value Objects (Trokilines, Quantity, GeoPoint)<br/>- Interfaces de Repositorios y Políticas"]
        USE_CASES["2. Capa de Aplicación (Application Layer)<br/>- Casos de Uso / Comandos (CreateItem, RequestEscrow)<br/>- DTOs de Entrada y Salida<br/>- Orquestadores y Máquinas de Estado"]
        INFRA["3. Capa de Infraestructura (Infrastructure Layer)<br/>- Implementaciones de Repositorios (Supabase/PostgreSQL)<br/>- Clientes Criptográficos (Ed25519, JWT, Hasher)<br/>- Adaptador OIDC Google y Storage WebP"]
        PRESENTATION["4. Capa de Presentación (Presentation / Edge PWA)<br/>- Next.js Edge Handlers / API Routes<br/>- Esquemas Zod y Filtros de Excepción RFC 7807<br/>- Vistas PWA React con Tailwind CSS"]
    end

    PRESENTATION --> USE_CASES
    USE_CASES --> DOMAIN
    INFRA --> DOMAIN
    INFRA -.->|Implementa interfaces| USE_CASES
```

### 4.1 Justificación del Estilo y Trade-offs
1. **¿Por qué NO Microservicios?**
   - Una arquitectura de microservicios exigiría transacciones distribuidas (patrón Saga / 2PC) para coordinar el congelamiento de unidades en catálogo y la retención de Trokilines en billetera. Esto añadiría complejidad de red, riesgo de estados inconsistentes y requeriría instancias de contenedores permanentes que violarían la restricción de costo S/ 0.
2. **¿Por qué Monolito Modular?**
   - Agrupa los 11 módulos de negocio en paquetes cohesivos con fronteras lógicas infranqueables dentro de un único repositorio (*Monorepo*).
   - Permite ejecutar operaciones compuestas (ej. *"Formalizar Acuerdo"* = Descontar unidades de catálogo + Congelar Trokilines en Escrow + Crear agendamiento estructurado) dentro de una **única transacción atómica de base de datos (`BEGIN ... COMMIT`)** con latencia de ejecución en milisegundos.
3. **¿Por qué Edge Serverless + PostgreSQL Supabase?**
   - Vercel Edge compila las rutas API en código nativo V8 distribuido en puntos de presencia globales, logrando arranques en frío (*cold starts*) inferiores a 50 ms.
   - Supabase provee un PostgreSQL 16 con extensiones nativas (`pg_trgm`, `unaccent`, `crypto`) y motor de políticas Row Level Security (RLS) ejecutadas a nivel de kernel de base de datos.

---

## 5. Vista de Bloques de Construcción (Building Block View)

### 5.1 Nivel 1: Descomposición en Contenedores (C4 Modelo — Nivel 2)

El sistema se compone de 4 contenedores principales que operan de manera desacoplada:

```mermaid
flowchart TD
    subgraph Usuario["Dispositivo Móvil del Estudiante"]
        PWA["Contenedor 1: PWA Móvil Cliente<br/>[Next.js 14 / React / Tailwind]<br/>Ejecuta en navegador móvil; provee UI estructurada,<br/>escáner WebRTC y geolocalización GPS."]
    end

    subgraph EdgeCloud["Vercel Global Edge Network"]
        EDGE_API["Contenedor 2: API Gateway y Edge Handlers<br/>[Node.js / Edge Runtime / TypeScript]<br/>Enruta peticiones, valida esquemas Zod,<br/>ejecuta casos de uso y gestiona tokens de sesión."]
    end

    subgraph SupabasePlatform["Supabase Managed Cloud Platform"]
        DB["Contenedor 3: Base de Datos Transaccional<br/>[PostgreSQL 16 Relacional ACID]<br/>Almacena tablas de dominio, libro mayor inmutable (Ledger),<br/>contratos Escrow y ejecuta políticas RLS."]
        STORAGE["Contenedor 4: Almacenamiento de Objetos<br/>[Supabase Storage S3-Compatible]<br/>Aloja fotografías de publicaciones optimizadas en WebP."]
    end

    PWA -->|"HTTPS / JSON REST<br/>Bearer Token"| EDGE_API
    PWA -->|"Carga directa con URL firmada"| STORAGE
    EDGE_API -->|"TCP / Wire Protocol TLS<br/>Pool de conexiones"| DB
    EDGE_API -->|"Genera URLs presignadas"| STORAGE
```

---

### 5.2 Nivel 2: Descomposición en Componentes Internos del Backend (C4 Modelo — Nivel 3)

Desglose detallado de los componentes de la capa de aplicación y dominio dentro del contenedor `EDGE_API` y su mapeo transaccional con la base de datos:

```mermaid
flowchart TD
    subgraph EdgeAPI["API Backend & Capa de Servicios de Dominio"]
        AUTH_COMP["1. IdentityAuthService<br/>- OIDC Handler<br/>- FreshmanRegexDetector"]
        CAT_COMP["2. CatalogManagementService<br/>- StockManager<br/>- ItemLifecycleWorker"]
        NEED_COMP["3. NeedsManagementService<br/>- PartialFulfillmentCoordinator<br/>- NeedOfferMatcher"]
        VAL_COMP["4. TokenValuationEngine<br/>- CategoryBaseLookup<br/>- ConditionWeighter (±15%)"]
        ESC_COMP["5. EscrowQueueEngine<br/>- AtomicLockManager<br/>- FIFOWaitlistDispatcher"]
        MEET_COMP["6. StructuredCoordinationService<br/>- MeetingStateMachine<br/>- ZeroFreeTextValidator"]
        QR_COMP["7. PresencialVerificationService<br/>- Ed25519TokenSigner<br/>- TotemGeofenceValidator (Haversine)"]
        WAL_COMP["8. TrokilinesLedgerService<br/>- AppendOnlyLedgerWriter<br/>- AntiDoubleSpendingGuard"]
        GAM_COMP["9. ImpactGamificationService<br/>- ACVCalculator (PELCAN factors)<br/>- BadgeProgressionEvaluator"]
        GOV_COMP["10. GovernanceDisputeService<br/>- CommunityDisputeArbiter<br/>- MetricExportEngine"]
    end

    subgraph PostgresSchema["Esquema PostgreSQL (Supabase)"]
        T_USERS[("users")]
        T_ITEMS[("items / item_inventory")]
        T_NEEDS[("needs / need_offers")]
        T_ESCROW[("escrow_contracts / fifo_queue")]
        T_MEETINGS[("meeting_schedules")]
        T_LEDGER[("wallets / ledger_entries")]
        T_IMPACT[("impact_records / badges")]
    end

    AUTH_COMP --> T_USERS
    CAT_COMP --> T_ITEMS
    NEED_COMP --> T_NEEDS
    VAL_COMP -.-> CAT_COMP
    VAL_COMP -.-> NEED_COMP
    ESC_COMP --> T_ESCROW
    ESC_COMP --> T_ITEMS
    ESC_COMP --> WAL_COMP
    MEET_COMP --> T_MEETINGS
    QR_COMP --> MEET_COMP
    QR_COMP --> ESC_COMP
    WAL_COMP --> T_LEDGER
    GAM_COMP --> T_IMPACT
    GOV_COMP --> T_ITEMS
    GOV_COMP --> T_MEETINGS
```

---

## 6. Vista de Tiempo de Ejecución (Runtime View)

A continuación se modelan los cuatro escenarios transaccionales más críticos del sistema mediante diagramas de secuencia formales:

### 6.1 Escenario A: Publicación de Necesidad y Aceptación de Oferta Parcial con Escrow Atómico

Muestra cómo una necesidad de 3 batas es atendida parcialmente con una oferta de 1 bata, constituyendo un Escrow independiente sin cerrar la necesidad original:

```mermaid
sequenceDiagram
    autonumber
    actor Solicitante as Estudiante Solicitante
    actor Oferente as Estudiante Oferente
    participant PWA as Cliente PWA Móvil
    participant NeedSrv as NeedsManagementService
    participant EscrowEng as EscrowQueueEngine
    participant LedgerSrv as TrokilinesLedgerService
    participant DB as PostgreSQL (Supabase)

    Solicitante->>PWA: Publica Necesidad ("3 Batas Talla M")
    PWA->>NeedSrv: POST /api/v1/needs (qty=3, cat=BATAS)
    NeedSrv->>DB: INSERT INTO needs (needed=3, pending=3, committed=0, received=0)
    DB-->>NeedSrv: OK (need_id)
    NeedSrv-->>PWA: 201 Created (Vigencia 60 días)

    Oferente->>PWA: Visualiza necesidad y emite oferta (qty=1, price=45 TL)
    PWA->>NeedSrv: POST /api/v1/needs/{id}/offer (qty=1, unit_price=45)
    NeedSrv->>DB: INSERT INTO need_offers (status=PENDING)
    DB-->>NeedSrv: OK (offer_id)

    Solicitante->>PWA: Presiona "Aceptar Oferta" por 1 unidad
    PWA->>NeedSrv: POST /api/v1/needs/accept-offer (offer_id)
    activate NeedSrv
    NeedSrv->>EscrowEng: createEscrowFromNeed(buyer, seller, qty=1, total_tl=45)
    activate EscrowEng
    
    Note over EscrowEng,DB: Transacción ACID (SERIALIZABLE / SELECT FOR UPDATE)
    EscrowEng->>LedgerSrv: lockTrokilinesInEscrow(buyer_id, 45 TL)
    activate LedgerSrv
    LedgerSrv->>DB: UPDATE wallets SET available = available - 45, locked = locked + 45 WHERE user_id = buyer_id AND available >= 45
    DB-->>LedgerSrv: 1 row updated (Éxito anti-doble gasto)
    deactivate LedgerSrv

    EscrowEng->>DB: INSERT INTO escrow_contracts (buyer, seller, qty=1, tl=45, status=LOCKED_72H)
    EscrowEng->>DB: UPDATE needs SET pending = 2, committed = 1 WHERE id = need_id
    DB-->>EscrowEng: Commit exitoso
    deactivate EscrowEng

    NeedSrv-->>PWA: 200 OK (Contrato Escrow creado, Necesidad abierta por 2 restantes)
    deactivate NeedSrv
```

---

### 6.2 Escenario B: Oferta con Stock Múltiple, Reservas Paralelas y Activación de Cola FIFO

Ilustra la atención concurrente de existencias sin cola, y la activación de la Cola FIFO únicamente cuando el stock disponible llega a 0:

```mermaid
sequenceDiagram
    autonumber
    actor AlumnoA as Solicitante A (Pide 2)
    actor AlumnoB as Solicitante B (Pide 1)
    actor AlumnoC as Solicitante C (Pide 1)
    participant EdgeAPI as Catalog & Escrow Engine
    participant DB as PostgreSQL Relacional

    Note over EdgeAPI,DB: Donante publicó 3 Calculadoras (quantity_available = 3)
    
    AlumnoA->>EdgeAPI: POST /api/v1/escrow/request (item_id, qty=2)
    activate EdgeAPI
    EdgeAPI->>DB: SELECT quantity_available FROM items WHERE id = item_id FOR UPDATE
    DB-->>EdgeAPI: quantity_available = 3 (3 >= 2: Stock suficiente)
    EdgeAPI->>DB: UPDATE items SET quantity_available = 1 WHERE id = item_id
    EdgeAPI->>DB: INSERT INTO escrow_contracts (buyer_id=AlumnoA, qty=2, status=LOCKED)
    EdgeAPI-->>AlumnoA: 200 OK (Escrow #1 activo por 2 unidades, Cita habilitada)
    deactivate EdgeAPI

    AlumnoB->>EdgeAPI: POST /api/v1/escrow/request (item_id, qty=1)
    activate EdgeAPI
    EdgeAPI->>DB: SELECT quantity_available FROM items WHERE id = item_id FOR UPDATE
    DB-->>EdgeAPI: quantity_available = 1 (1 >= 1: Stock suficiente)
    EdgeAPI->>DB: UPDATE items SET quantity_available = 0 WHERE id = item_id
    EdgeAPI->>DB: INSERT INTO escrow_contracts (buyer_id=AlumnoB, qty=1, status=LOCKED)
    EdgeAPI-->>AlumnoB: 200 OK (Escrow #2 activo por 1 unidad en paralelo sin cola)
    deactivate EdgeAPI

    Note over EdgeAPI,DB: Stock disponible ahora es 0 (quantity_available == 0)
    
    AlumnoC->>EdgeAPI: POST /api/v1/escrow/request (item_id, qty=1)
    activate EdgeAPI
    EdgeAPI->>DB: SELECT quantity_available FROM items WHERE id = item_id FOR UPDATE
    DB-->>EdgeAPI: quantity_available = 0 (Stock agotado)
    EdgeAPI->>DB: INSERT INTO fifo_queue (item_id, user_id=AlumnoC, position=1, status=WAITING)
    EdgeAPI-->>AlumnoC: 200 OK (Anotado en Posición #1 de la Lista de Espera sin retener TL)
    deactivate EdgeAPI
```

---

### 6.3 Escenario C: Validación Presencial Doble (Tótem + QR Dinámico) y Liquidación Atómica

Detalla el encuentro físico en el Punto Seguro, la verificación de geocerca (<= 50m) y la transferencia criptográfica de Trokilines:

```mermaid
sequenceDiagram
    autonumber
    actor Oferente as Oferente en Campus
    actor Receptor as Receptor en Campus
    participant PWA_Of as PWA Oferente
    participant PWA_Rec as PWA Receptor
    participant QR_Srv as PresencialVerificationService
    participant Ledger as TrokilinesLedgerService
    participant DB as PostgreSQL (Supabase)

    Note over Oferente,Receptor: Ambos se encuentran junto al Tótem físico en Tinkuy
    
    Oferente->>PWA_Of: Escanea QR físico del Tótem (GPS lat/lng)
    PWA_Of->>QR_Srv: POST /api/v1/checkin (meeting_id, totem_code, gps_coords)
    QR_Srv->>QR_Srv: Valida Haversine(gps_coords, totem_official) <= 50m
    QR_Srv->>DB: UPDATE meeting_schedules SET checked_in_seller = now()
    
    Receptor->>PWA_Rec: Escanea QR físico del Tótem (GPS lat/lng)
    PWA_Rec->>QR_Srv: POST /api/v1/checkin (meeting_id, totem_code, gps_coords)
    QR_Srv->>QR_Srv: Valida Haversine <= 50m
    QR_Srv->>DB: UPDATE meeting_schedules SET checked_in_buyer = now()

    Oferente->>PWA_Of: Presiona "Mostrar QR de Entrega"
    PWA_Of->>QR_Srv: POST /api/v1/qr/generate (escrow_id)
    QR_Srv->>QR_Srv: Genera JWT firmado con Ed25519 (TTL=300s, nonce criptográfico)
    QR_Srv-->>PWA_Of: Retorna QR Dinámico efímero

    Receptor->>PWA_Rec: Revisa bien físico y escanea pantalla de Oferente con cámara PWA
    PWA_Rec->>QR_Srv: POST /api/v1/qr/redeem (jwt_token, buyer_id)
    activate QR_Srv
    QR_Srv->>QR_Srv: Verifica firma Ed25519, exp > now y nonce no consumido

    Note over QR_Srv,DB: Liquidación Atómica en PostgreSQL (Transacción Única)
    QR_Srv->>Ledger: executeAtomicSettlement(escrow_id)
    activate Ledger
    Ledger->>DB: UPDATE wallets SET locked = locked - 40 WHERE id = buyer (Libera Escrow)
    Ledger->>DB: UPDATE wallets SET available = available + 40 WHERE id = seller (Transfiere TL)
    Ledger->>DB: UPDATE wallets SET available = available + 5 WHERE id IN (buyer, seller) (Bono Tótem)
    Ledger->>DB: INSERT INTO ledger_entries (debit, credit, hash_prev, hash_curr) (Doble partida inmutable)
    Ledger->>DB: UPDATE escrow_contracts SET status = 'COMPLETED'
    Ledger->>DB: INSERT INTO impact_records (kg_co2e, grams_material, water_liters)
    deactivate Ledger

    QR_Srv-->>PWA_Rec: 200 OK (Recibo digital ambiental descargable)
    QR_Srv-->>PWA_Of: 200 OK (Trokilines acreditados + Insignia progresada)
    deactivate QR_Srv
```

---

### 6.4 Escenario D: Detección Automática de Inasistencia (Ghosting) y Penalización

Ejecuta el protocolo de protección del tiempo del estudiante puntual cuando transcurren 20 minutos de tolerancia:

```mermaid
sequenceDiagram
    autonumber
    participant Worker as Scheduled Verification Worker
    participant QR_Srv as PresencialVerificationService
    participant Ledger as TrokilinesLedgerService
    participant DB as PostgreSQL Relacional

    Note over Worker: Ejecución periódica cada 60s evaluando citas pactadas
    Worker->>DB: SELECT * FROM meeting_schedules WHERE status = 'CONFIRMED' AND scheduled_time + 20min < now()
    DB-->>Worker: Retorna cita #402 (Receptor asistió, Oferente no asistió)
    
    Worker->>QR_Srv: handleNoShowTimeout(meeting_id = 402)
    activate QR_Srv
    QR_Srv->>QR_Srv: Constata: checked_in_buyer != NULL Y checked_in_seller == NULL
    
    Note over QR_Srv,DB: Ejecución de Sanción y Compensación en Ledger
    QR_Srv->>Ledger: applyGhostingPenalty(infractor=seller, afectado=buyer, escrow_id)
    activate Ledger
    Ledger->>DB: UPDATE wallets SET available = available - 15 WHERE user_id = seller (Penalidad -15 TL)
    Ledger->>DB: UPDATE wallets SET available = available + 5 WHERE user_id = buyer (Compensación +5 TL)
    Ledger->>DB: UPDATE wallets SET available = available + locked, locked = 0 WHERE user_id = buyer (Devuelve 100% Escrow)
    Ledger->>DB: INSERT INTO ledger_entries (Concepto: PENALIDAD_GHOSTING / COMPENSACION)
    Ledger->>DB: UPDATE users SET punctuality_score = punctuality_score - 10 WHERE user_id = seller
    Ledger->>DB: UPDATE escrow_contracts SET status = 'CANCELLED_NO_SHOW'
    deactivate Ledger

    QR_Srv-->>Worker: Procedimiento completado
    deactivate QR_Srv
```

---

## 7. Vista de Despliegue (Deployment View)

La infraestructura de Troki adopta una arquitectura desacoplada de nivel empresarial pero completamente adaptada a la capa gratuita (S/ 0 de costo mensual en cómputo):

```mermaid
flowchart TD
    subgraph InternetClients["Clientes en el Campus PUCP"]
        MOBILE_USER["Smartphone del Alumno<br/>(Chrome / Safari / Firefox Móvil)<br/>PWA Cacheada con Service Worker"]
        KIOSK_DEV["Monitor Kiosco Tinkuy/CIA<br/>(Pantalla pública / Kiosk Web Browser)"]
    end

    subgraph VercelEdgeCloud["Vercel Edge Platform (Capa Gratuita)"]
        EDGE_ROUTER["Edge Network Anycast DNS / CDN"]
        EDGE_SSR["Next.js SSR & Static Asset Server"]
        EDGE_FN["Vercel Serverless Functions<br/>(Node.js 20 LTS Runtime / Memoria 1024 MB)<br/>- /api/v1/items<br/>- /api/v1/needs<br/>- /api/v1/escrow<br/>- /api/v1/qr-validation"]
    end

    subgraph SupabaseCloud["Supabase Managed Platform (Capa Gratuita)"]
        KONG_GW["Kong API Gateway & Auth Guard"]
        POSTGRES["PostgreSQL 16 Engine<br/>- Extensiones: pgcrypto, pg_trgm, unaccent<br/>- RLS Habilitado en 100% de tablas<br/>- Triggers de auditoría y Hash-Chain"]
        SUPA_STORAGE["Storage Bucket (S3 API)<br/>Directorio: /item-images (Imágenes WebP <= 300KB)"]
    end

    MOBILE_USER -->|"HTTPS / TLS 1.3"| EDGE_ROUTER
    KIOSK_DEV -->|"HTTPS / Read-only"| EDGE_ROUTER
    EDGE_ROUTER --> EDGE_SSR
    EDGE_ROUTER --> EDGE_FN
    EDGE_FN -->|"REST HTTPS / Pooler TCP (Port 6543)"| KONG_GW
    KONG_GW --> POSTGRES
    KONG_GW --> SUPA_STORAGE
```

### 7.1 Configuración de Infraestructura y Resiliencia
- **Región de Despliegue:** `us-east-1` (N. Virginia), optimizada para latencias de enlace internacional con Perú (<95 ms RTT).
- **Estrategia de Conexiones (Connection Pooling):** Supabase PgBouncer configurado en modo transacción para manejar hasta 200 conexiones de clientes serverless sin agotar los descriptores de sockets de PostgreSQL.
- **Respaldos y Tolerancia a Fallos:** Copias de seguridad automáticas diarias a nivel de motor de base de datos con recuperación point-in-time (PITR) y RPO <= 15 min.

---

## 8. Conceptos Transversales (Cross-Cutting Concepts)

### 8.1 Seguridad, Aislamiento RLS y Privacidad de Datos
1. **Políticas de Row Level Security (RLS) en PostgreSQL:**
   Ningún cliente web interactúa directamente con los datos de otros estudiantes. Cada tabla posee políticas RLS evaluadas a nivel de base de datos:
   ```sql
   -- Ejemplo de política RLS para visualización y mutación de billeteras
   CREATE POLICY wallet_owner_access ON wallets
     FOR ALL
     USING (auth.uid() = user_id)
     WITH CHECK (auth.uid() = user_id);
   ```
2. **Criptografía de Tokens QR Efímeros:**
   El oferente genera un payload firmado mediante curvas elípticas **Ed25519 (EdDSA)** que contiene: `escrow_id`, `seller_id`, `nonce` criptográfico aleatorio y timestamp `exp = now() + 300`. Esto anula el fraude por captura de pantalla estática.
3. **Erradicación de Vectores de Inyección y Acoso:**
   Al implementar una coordinación **100% estructurada sin cajas de texto abierto**, se eliminan por diseño los vectores de vulnerabilidad OWASP Top 10 asociados a Cross-Site Scripting (XSS), SQLi en chat y fuga de números de teléfono personales.

### 8.2 Inmutabilidad Criptográfica del Libro Mayor (Ledger de Trokilines)
Para asegurar que los Trokilines no puedan ser alterados manualmente por un administrador de base de datos ni existan discrepancias contables, la tabla `ledger_entries` implementa encadenamiento hash criptográfico tipo *Hash-Chain*:

$$\text{hash\_curr} = \text{SHA256}(\text{id} \parallel \text{wallet\_id} \parallel \text{debit} \parallel \text{credit} \parallel \text{timestamp} \parallel \text{hash\_prev})$$

Un trigger en PostgreSQL impide operaciones `UPDATE` o `DELETE` sobre la tabla, garantizando que el historial de transacciones sea de **solo adición (*Append-Only*)** y 100% auditable.

### 8.3 Concurrencia y Control de Carreras en Escrow
Para garantizar la meta de cero doble gasto y consistencia en existencias múltiples:
- Toda reserva en `EscrowQueueEngine` se ejecuta bajo transacciones con bloqueo pesimista de fila:
  ```sql
  SELECT quantity_available FROM items WHERE id = :item_id FOR UPDATE;
  ```
- Si `quantity_available >= requested_qty`, se actualiza el stock y se constituye el contrato Escrow. Si el stock es 0, se inserta al usuario en la tabla `fifo_queue`.

### 8.4 Manejo Global de Errores e Interoperabilidad (RFC 7807)
Todos los endpoints exponen respuestas de error estandarizadas conforme a la especificación **RFC 7807 (Problem Details for HTTP APIs)**:
```json
{
  "type": "https://troki.app/errors/insufficient-balance",
  "title": "Saldo de Trokilines Insuficiente",
  "status": 422,
  "detail": "La operación requiere 45 TL, pero tu saldo disponible actual es de 20 TL.",
  "instance": "/api/v1/escrow/request",
  "code": "ERR_INSUFFICIENT_FUNDS",
  "balance_available": 20,
  "required": 45
}
```

---

## 9. Registro de Decisiones de Arquitectura (ADRs)

Las decisiones estructurales de alto impacto han sido formalizadas bajo el estándar ADR en el directorio [`adrs/`](adrs/):

| Código ADR | Título de la Decisión Arquitectónica | Estado | Impacto Principal |
| :---: | :--- | :---: | :--- |
| **[ADR-001](adrs/ADR-001-architectural-style-modular-monolith-clean-architecture.md)** | Adopción de Monolito Modular con Clean Architecture y Edge Deployment | `Aceptado` | Asegura costo S/ 0, elimina fallos de transacciones distribuidas y maximiza la velocidad de desarrollo. |
| **[ADR-002](adrs/ADR-002-persistence-postgresql-rls-append-only-ledger.md)** | Persistencia en PostgreSQL Supabase con RLS y Libro Mayor Inmutable | `Aceptado` | Garantiza consistencia matemática en saldos de Trokilines y cumplimiento estricto de privacidad. |
| **[ADR-003](adrs/ADR-003-concurrency-escrow-atomic-locking-anti-double-spending.md)** | Control de Concurrencia en Escrow mediante Bloqueo Pesimista (FOR UPDATE) | `Aceptado` | Neutraliza el 100% de las condiciones de carrera en reservas simultáneas de stock. |
| **[ADR-004](adrs/ADR-004-structured-coordination-zero-free-text-infra-cost-zero.md)** | Coordinación de Encuentros 100% Estructurada sin Mensajería de Texto Libre | `Aceptado` | Erradica costos de servidores de chat, bloquea intentos de cobro en soles (Yape/Plin) y previene acoso. |
| **[ADR-005](adrs/ADR-005-presencial-verification-totem-checkin-dynamic-qr-ed25519.md)** | Validación Presencial Dual (Tótem GPS Haversine + QR Dinámico JWT Ed25519) | `Aceptado` | Elimina fraudes por captura de pantalla y automatiza la detección de inasistencias (*ghosting*). |

---

## 10. Requerimientos de Calidad Formalizados (Escenarios SEI/Bass)

Siguiendo el modelo formal de 6 partes del **Software Engineering Institute (SEI)**:

### 10.1 Escenario de Rendimiento (Performance)
* **Fuente:** 500 estudiantes concurrentes al inicio del semestre académico.
* **Estímulo:** Ejecutan búsquedas y filtrados de batas y calculadoras sobre el catálogo.
* **Artefacto:** Endpoint `/api/v1/search` e índices trigrama `pg_trgm` en PostgreSQL.
* **Entorno:** Operación nominal con carga pico en conexiones celulares 4G.
* **Respuesta:** El motor consulta índices compuestos sin realizar escaneo secuencial de tablas.
* **Medida de Respuesta:** Latencia en el percentil 95 ($P_{95}$) $\le 250$ ms y tasa de error HTTP $\le 0.05\%$.

### 10.2 Escenario de Consistencia y Tolerancia a Fallos (Availability & ACID)
* **Fuente:** Dos estudiantes intentan solicitar de forma simultánea la última unidad de un libro.
* **Estímulo:** Peticiones HTTP concurrentes recibidas con una diferencia de 5 milisegundos.
* **Artefacto:** Módulo `EscrowQueueEngine` y transacción PostgreSQL con `SELECT FOR UPDATE`.
* **Entorno:** Operación nominal con concurrencia competitiva de stock.
* **Respuesta:** La base de datos bloquea la fila del artículo; la primera transacción reserva la unidad y la segunda detecta `quantity_available == 0`, inscribiendo al segundo alumno en la Cola FIFO sin descontar sus Trokilines.
* **Medida de Respuesta:** 0% de sobre-asignación de stock y cero estados de saldo negativo.

### 10.3 Escenario de Seguridad y Anti-Fraude (Security)
* **Fuente:** Usuario malicioso que toma una captura de pantalla del código QR de entrega y la envía a un tercero fuera del campus.
* **Estímulo:** Intento de liquidación del código QR capturado fuera del Punto Seguro o después de 5 minutos.
* **Artefacto:** `PresencialVerificationService` y decodificador WebRTC.
* **Entorno:** Intento de ataque de repetición (*Replay Attack*).
* **Respuesta:** El servidor verifica que el JWT efímero expiró (`exp < now()`) o que el receptor no cuenta con Check-in verificado en el tótem del Punto Seguro (GPS > 50m).
* **Medida de Respuesta:** Rechazo inmediato con código HTTP 403 / 410 y registro del incidente en `admin_audit_logs`.

---

## 11. Riesgos de Arquitectura y Plan de Mitigación

| ID | Riesgo Técnico Identificado | Impacto (1-5) | Probabilidad (1-5) | Severidad | Estrategia de Mitigación Arquitectónica |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **R-01** | Señal GPS débil o nula en sótanos o interiores de pabellones (ej. CIA Piso 1). | 4 | 3 | **Alta** | Modo de contingencia (`RF-QR-002`): si el radio de incertidumbre GPS > 50m, la presencia se valida mediante lectura óptica en vivo del QR firmado del tótem físico vía WebRTC. |
| **R-02** | Saturación de conexiones concurrentes en capa gratuita de base de datos. | 4 | 2 | **Media** | Activación obligatoria de **PgBouncer** de Supabase en modo transacción y caché de borde con cabeceras HTTP `stale-while-revalidate` en vistas públicas. |
| **R-03** | Falla de cámara móvil en celulares de gama de entrada durante el encuentro. | 3 | 2 | **Media** | Generación de código alfanumérico alternativo efímero de 6 caracteres (`RF-QR-008`), permitiendo digitación manual con idéntica seguridad. |
| **R-04** | Intento de intercambio simulado para inflar artificialmente insignias comunitarias. | 3 | 2 | **Media** | Límite máximo de 3 transacciones mensuales entre el mismo par de estudiantes y exclusión de bonos de Trokilines en Donaciones Solidarias a 0 TL. |

---

## 12. Glosario Técnico y de Dominio

- **Acuerdo (Agreement):** Contrato digital formalizado entre un donante y un solicitante por una cantidad específica de unidades y un valor determinado en Trokilines.
- **Banda de Tasación:** Margen permitido de ±15% respecto al valor sugerido por el algoritmo sobre el cual el autor puede fijar el precio de su oferta.
- **Cachimbo:** Estudiante de primer ciclo académico identificado unívocamente si la parte local de su correo PUCP contiene 8 dígitos numéricos y el año en curso.
- **Escrow:** Estado de custodia transaccional de 72 horas donde unidades y Trokilines se encuentran bloqueados sin poder ser transferidos ni gastados hasta la confirmación física.
- **Geocerca (Geofence):** Perímetro virtual circular de 50 metros de radio alrededor de las coordenadas GPS oficiales de un Punto Seguro.
- **Hash-Chain:** Estructura de datos criptográfica donde cada registro incorpora el hash SHA-256 del registro anterior, impidiendo mutaciones retroactivas.
- **Punto Seguro:** Espacio físico dentro del campus provisto de un tótem de acrílico con código QR validado para la entrega de bienes.
- **Trokilín (TL):** Unidad monetaria social interna y complementaria del campus PUCP.
