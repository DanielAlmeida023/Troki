# Software Requirements Specification (SRS) — Proyecto Troki
## Estándar Internacional ISO/IEC/IEEE 29148:2018 y SWEBOK v4 — Versión Integrada 3.0

**Proyecto:** Troki — Plataforma Universitaria Independiente de Economía Circular, Doble Recorrido de Intercambio (Ofertas y Necesidades), Tokenomics en Trokilines (TL) y Gamificación Comunitaria  
**Marco de Referencia:** Proyecto Estudiantil Autónomo / Quinto Reto de Innovación Ambiental PUCP  
**Moneda Social del Sistema:** Trokilines (Símbolo: **TL**)  
**Versión del Documento:** 3.0 (Especificación Integral Consolidada — Merge de SRS v2.1, Product Backlog v1.2, Decisiones D-01 a D-13 y Observaciones de Arquitectura)  
**Fecha de Emisión:** Noviembre 2026  
**Total de Requerimientos Especificados:** **122 Requerimientos Funcionales (RF)** distribuidos en 11 Módulos y **28 Requerimientos No Funcionales (RNF)** cuantitativos.

---

## Control de Cambios e Integración (Merge Record)

| Versión | Fecha | Autor / Equipo | Descripción de Cambios Integrados |
| :---: | :---: | :--- | :--- |
| `1.0` | Oct 2026 | Equipo Troki | Backlog inicial de capacidades y canvas de reto. |
| `1.2` | 02/11/2026 | Equipo de Producto | Consolidación ágil en `PRODUCT_BACKLOG.md` (RF-01 a RF-28) y registro de `DECISIONES_PENDIENTES.md` (D-01 a D-13). Introducción del flujo simétrico por Necesidades y gestión de cantidades. |
| `2.1` | Nov 2026 | Ingeniería de Software | Especificación técnica formal bajo norma ISO/IEC/IEEE 29148:2018 (110 RFs, Escrow 72h, Coordinación Estructurada Cero Texto Libre, Check-in en Tótem y ACV). |
| `3.0` | Nov 2026 | Antigravity & Equipo Troki | **Versión Integrada Definitiva y Refinada:**<br/>- Integración del Módulo de Publicación de Necesidades con atención parcial (`RF-NEED-001..012`).<br/>- Soporte de cantidades múltiples con reservas paralelas en Escrow sin cola mientras exista stock disponible.<br/>- Vigencia y caducidad automática ajustada a **60 días calendario** para ofertas y necesidades inactivas.<br/>- Registro institucional *Zero-Friction*: eliminación del campo manual de código de 8 dígitos y detección automática de condición de cachimbo mediante regex en el correo nativo (`^[0-9]{8}@pucp.edu.pe`). Correo modificado asigna categoría de estudiante regular.<br/>- Gobernanza e insignias 100% autónomas de la plataforma Troki (Insignias Troki, Certificados de Impacto Troki, Moderación Comunitaria y Administración de Troki), sin dependencias operativas institucionales.<br/>- Matriz RTM bidireccional completa (RF-01 a RF-28 vs 122 RFs ISO 29148). |

---

## 1. Introducción y Fundamentos de Ingeniería

### 1.1 Propósito
El presente documento de Especificación de Requerimientos de Software (*Software Requirements Specification* — **SRS**) establece los requerimientos formales, verificables, trazables y libres de ambigüedad para el diseño, implementación, despliegue y validación de la plataforma **Troki**.

Su formulación sigue estrictamente los lineamientos internacionales de la norma **ISO/IEC/IEEE 29148:2018** (*Systems and software engineering — Life cycle processes — Requirements engineering*) y las directrices del **SWEBOK v4** (*Software Engineering Body of Knowledge*). El documento constituye la línea base técnica (*baseline*) contractual y de ingeniería para el equipo de desarrollo, los usuarios de la comunidad universitaria y los evaluadores del proyecto.

### 1.2 Alcance del Sistema
**Troki** es una Aplicación Web Progresiva (*Progressive Web App* — **PWA**) independiente y comunitaria, diseñada para erradicar el descarte prematuro, la acumulación inerte y la obsolescencia semestral de bienes universitarios (batas de laboratorio, calculadoras científicas, libros, instrumentos de dibujo técnico, materiales de maquetas y accesorios académicos) en el campus de la Pontificia Universidad Católica del Perú (~30,000 estudiantes).

El sistema sustituye el dinero fiduciario y la informalidad riesgosa de grupos de mensajería por un **ecosistema transaccional cerrado basado en Trokilines (TL)** que articula:

1. **Doble Recorrido Simétrico de Intercambio:**
   - **Entrada A (Desde Oferta de Objetos):** Estudiantes publican artículos con stock de unidades disponibles, tasación sugerida algorítmica (banda ±15%) o modo solidario a 0 TL.
   - **Entrada B (Desde Publicación de Necesidades):** Estudiantes publican los materiales que requieren y la cantidad exacta necesaria, permitiendo que la comunidad responda con ofertas de cobertura total o parcial mediante acuerdos independientes.
2. **Custodia en Garantía (*Escrow* de 72h) con Reservas Paralelas y Cola FIFO Automática:**
   - Si una publicación posee existencias (ej. 5 unidades), distintos estudiantes pueden formalizar acuerdos directos en paralelo sin pasar por cola de espera mientras exista stock disponible.
   - La Cola FIFO (*First-In, First-Out*) se activa única y exclusivamente cuando el stock disponible llega a 0 (`quantity_available == 0`).
   - Al formalizarse un acuerdo, las unidades solicitadas y los Trokilines equivalentes quedan congelados de forma atómica en Escrow por un plazo máximo de 72 horas para concretar la entrega física.
3. **Registro Ultra-Fluido (*Zero-Friction*) y Detección Automática de Cachimbo por Correo Nativo:**
   - No se exige ingresar manualmente el código de 8 dígitos en el formulario de registro. El usuario ingresa directamente mediante Google OAuth con su cuenta `@pucp.edu.pe`.
   - La condición de ingresante (*Cachimbo*) se detecta automáticamente analizando la parte local del correo: si corresponde al formato numérico nativo de 8 dígitos (`^[0-9]{8}$`), se extraen los 4 primeros dígitos para cotejar el año lectivo en curso. Si el alumno utiliza un correo modificado o con alias (ej. `nombre.apellido@pucp.edu.pe`), el sistema le asigna automáticamente la categoría clásica de estudiante regular.
4. **Coordinación 100% Estructurada sin Texto Libre y Puntos Seguros Oficiales:**
   - Erradica los chats abiertos y el envío de imágenes durante la coordinación para garantizar **costo de servidores S/ 0**, eliminar el acoso interpersonal y bloquear cualquier intento de negociación en dinero fiduciario (Yape/Plin/Efectivo). Toda coordinación se ejecuta mediante tarjetas de cita cerradas (Lugar, Fecha y Bloque Horario) y botones de estado predefinidos (*"En camino"*, *"En el tótem"*, *"Demora 5 min"*).
5. **Validación Presencial Doble (Check-in en Tótem + QR Dinámico JWT Ed25519) y Protección Anti-Ghosting:**
   - El encuentro físico se valida en Puntos Seguros autorizados del campus (Tinkuy, CIA, Comedor Central) combinando Check-in presencial (QR de tótem + Geocerca GPS <= 50m) con un código QR efímero de entrega (JWT de 5 minutos firmado criptográficamente).
   - Incorpora una política equilibrada de asistencia: cancelación 100% libre sin costo con >6h de anticipación; penalidad leve (-5 TL) por cancelación tardía (<6h); y sanción anti-ghosting (-15 TL al infractor y +5 TL de compensación al afectado) ante inasistencias comprobadas unilateralmente.
6. **Modalidad Especial de Donación Solidaria (0 TL) para Cachimbos:**
   - Permite donar bienes esenciales a costo 0 TL para ingresantes verificados. El donante no recibe emisión de moneda (0 TL transferidos, protegiendo al sistema de inflación), pero obtiene reconocimiento en la plataforma, cómputo ambiental de mitigación y la insignia especial *"Mentor Cachimbo"*.
7. **Gobernanza Autónoma, Insignias Troki y Métricas de Impacto Ambiental:**
   - El sistema opera de manera autónoma e independiente de dependencias institucionales universitarias.
   - Otorga Insignias Troki de 4 niveles y Certificados Digitales de Impacto Troki con verificación QR.
   - Cuantifica el impacto ambiental físico real ($	ext{kg CO}_2	ext{e}$ mitigados, gramos de materia prima secundaria preservada y litros de agua virtual ahorrados bajo factores ACV abiertos), sin realizar estimaciones financieras ficticias en moneda nacional.

### 1.3 Límites del Sistema (Fuera de Alcance)
- No se permiten transferencias monetarias en soles, dólares ni pasarelas fiduciarias externas.
- No se admiten transferencias directas de Trokilines entre usuarios sin un bien físico entregado y validado mediante QR (*Anti-Mercado Negro*).
- No se contempla el arbitraje de disputas presenciales mediante dinero en efectivo.
- No se incluye mensajería de texto abierto ni almacenamiento de conversaciones multimedia entre estudiantes.
- La plataforma no depende institucionalmente de la aprobación de áreas universitarias para su funcionamiento transaccional diario.

### 1.4 Definiciones, Acrónimos y Abreviaturas
- **Trokilines (TL):** Unidad monetaria social y complementaria del campus, no convertible a dinero fiduciario.
- **Escrow (Depósito en Garantía):** Estado transaccional en el que los Trokilines del solicitante y el stock del oferente quedan bloqueados atómicamente por 72 horas hasta la verificación física por QR o cancelación.
- **Punto Seguro:** Ubicación física oficial georreferenciada en el campus provista de un tótem de acrílico con código QR para Check-in presencial.
- **Cola FIFO (*First-In, First-Out*):** Registro secuencial que preserva el turno de interesados en un bien cuando las existencias disponibles llegan a 0, reasignándolo automáticamente si una reserva caduca o se cancela.
- **Atención Parcial:** Capacidad del sistema de recibir múltiples ofertas independientes de distintos donantes para satisfacer gradualmente la cantidad demandada en una Necesidad.
- **Cachimbo (Ingresante):** Estudiante de primer ciclo académico identificado mediante el formato numérico original de su correo electrónico institucional.
- **ACV:** Análisis de Ciclo de Vida para estimación de huella de carbono y preservación de materiales.

---

## 2. Marco de Decisiones de Negocio y Arquitectura (Resolución D-01 a D-13)

La siguiente matriz documenta la resolución consensuada de los 13 temas abiertos identificados en `DECISIONES_PENDIENTES.md` y articulados con el `PRODUCT_BACKLOG.md` v1.2 y las observaciones de arquitectura:

| ID Decisión | Tema Analizado | Solución Acordada e Integrada en SRS v3.0 | Justificación Técnica y Normativa |
| :--- | :--- | :--- | :--- |
| **D-01** | Valores de referencia, mínimos y máximos en TL. | **Tabulador base por categoría con ajustes por estado físico.** Mínimo 10 TL, máximo 150 TL. Batas: base 45 TL; Calculadoras: base 125 TL; Libros: base 45 TL; Dibujo: base 35 TL; Maquetas: base 20 TL. Coeficientes: 1.0 (Excelente), 0.8 (Bueno), 0.6 (Funcional). | Establece un valor objetivo que reconoce la complejidad del bien y previene dispersión desmedida de precios. |
| **D-02** | Asignación de precio final de la oferta. | **El autor elige libremente dentro de una banda algorítmica acotada (±15% del valor sugerido) o fija 0 TL (Donación Solidaria).** | Cumple con la propuesta S-01 (libertad del estudiante) blindando la economía contra especulación e hiperinflación. |
| **D-03** | Participación de usuarios sin saldo suficiente. | **Bono Semilla de Bienvenida (+50 TL) + Publicación de Necesidades sin requerir saldo previo + Donación Solidaria a 0 TL para cachimbos.** | Garantiza equidad de acceso: quien no tiene puntos puede publicar qué necesita y buscar oferentes solidarios o entregar objetos para capitalizarse. |
| **D-04** | Suficiencia de los 50 TL y circulación de saldo. | **Se conservan los 50 TL iniciales por cuenta única (@pucp.edu.pe) auditados mediante Ledger inmutable y bono de +5 TL en Punto Seguro.** | 50 TL permite adquirir inmediatamente una bata de laboratorio o un libro esencial desde el primer día de clases sin desbalancear la liquidez global. |
| **D-05** | Momento de reserva de unidades y retención de TL. | **Reserva y retención atómica simultánea al pactar el Acuerdo** (al solicitar unidades disponibles de un objeto o al aceptar una oferta de necesidad). | Elimina carreras críticas (*race conditions*) y garantiza que el solicitante mantenga saldo disponible durante las 72h de Escrow. |
| **D-06** | Inasistencias, cancelaciones y ausencias prolongadas. | **Política equilibrada de tres niveles:** Cancelación libre sin penalidad (>6h antes de la cita); penalidad leve (-5 TL) por cancelación tardía (<6h); sanción anti-ghosting (-15 TL infractor, +5 TL compensación) por inasistencia comprobada por Check-in. | Desalienta el incumplimiento de citas entre clases protegiendo el tiempo del estudiante puntual. |
| **D-07** | Problemas con el objeto o en el encuentro. | **Rechazo presencial inmediato sin costo al escanear + Calificación mutua obligatoria (1 a 5 estrellas) + Bandeja de arbitraje de disputas moderada por la comunidad Troki.** | Si el bien está roto, el receptor cancela en el tótem sin perder puntos. La reputación y la moderación comunitaria resuelven incidentes. |
| **D-08** | Unidades divisibles vs Lotes/Packs y Cola FIFO. | **Se admite la publicación de múltiples unidades con stock disponible.** Mientras exista stock, distintos alumnos reservan en paralelo sin ir a cola. La Cola FIFO solo se activa al agotarse el stock (`quantity_available == 0`). | Resuelve de manera natural la oferta de materiales múltiples sin generar colas artificiales cuando hay existencias. |
| **D-09** | Requisitos de saldo y vigencia de Necesidades y Ofertas. | **Publicación libre sin exigir saldo previo con vigencia de 60 días calendario tanto para necesidades como para ofertas.** La validación y bloqueo de Trokilines se exige únicamente cuando el solicitante pulsa *"Aceptar Oferta"*. | Evita que publicaciones o necesidades útiles caduquen prematuramente a mitad del semestre académico. |
| **D-10** | Mecanismo de interacción y coordinación. | **Ratificación de Coordinación 100% Estructurada (Tarjetas de Cita + Puntos Seguros + Botones de Estado + Distintivo Visual, cero texto libre / sin chat).** | Mantiene costos de servidor en S/ 0, protege datos personales (Ley 29733) y erradica cobros informales en Soles (Yape/Plin). |
| **D-11** | Acciones que generan niveles e insignias. | **Entregas presenciales verificadas por QR, donaciones solidarias a 0 TL y puntualidad.** Insignias Troki 100% nativas de la plataforma (Novato, Guardián, Embajador, Héroe Circular). Se excluyen bonificaciones inflacionarias de TL por nivel. | Separa nítidamente el reconocimiento de Responsabilidad Social de la masa monetaria de Trokilines. |
| **D-12** | Premios físicos e incentivos de cafetería. | **Fondo de incentivos gestionado por la administración de Troki según nivel alcanzado (Nivel 3 y 4), sin consumir Trokilines de intercambio.** | Evita drenar la liquidez de los estudiantes para el intercambio de materiales de estudio. |
| **D-13** | Parámetros administrativos configurables y gobernanza. | **Gobernanza autónoma con roles ROLE_STUDENT, ROLE_MODERATOR comunitario y ROLE_ADMIN de Troki.** Consola para editar tabulador de categorías, coordenadas de Puntos Seguros y factores ACV sin alterar acuerdos en curso. | Garantiza soberanía operativa completa de la plataforma sin trámites burocráticos universitarios. |

---

## 3. Reglas de Negocio Consolidadas y Armonizadas

| ID Regla | Enunciado Canónico de la Regla de Negocio | Módulos Vinculados |
| :--- | :--- | :--- |
| **RN-01** | **Identidad Universitaria Restringida sin Carga Manual de Código:** El acceso a la plataforma está restringido a estudiantes mediante Google OAuth 2.0 validando dominio `@pucp.edu.pe`. No se exige digitar el código en el formulario de registro. | `AUTH` |
| **RN-02** | **Detección Determinista de Condición Cachimbo:** Se asigna `is_freshman = true` únicamente si la parte local del correo institucional cumple con 8 dígitos numéricos (`^[0-9]{8}$`) y sus primeros 4 dígitos coinciden con el año lectivo en curso. De poseer correo con alias o modificado, se le asigna la categoría de estudiante regular (`is_freshman = false`). | `AUTH` |
| **RN-03** | **Bono Semilla Único:** Todo nuevo registro completado y validado acredita por única vez 50 TL de bienvenida al saldo disponible del estudiante. | `WAL` |
| **RN-04** | **Banda de Tasación Anti-Especulación:** El precio unitario de un artículo se calcula a partir del valor base de categoría y factor de estado físico, admitiendo ajuste del usuario únicamente dentro del margen de ±15% o marcando Donación Solidaria a 0 TL. | `VAL` |
| **RN-05** | **Gratuidad Solidaria Protegida:** Cuando una oferta se marca como Donación Solidaria (0 TL), el receptor paga 0 TL y el donante recibe 0 TL. Se prohíbe toda emisión de moneda por esta vía, acreditando únicamente impacto ecológico e insignia Troki. | `VAL`, `WAL`, `GAM` |
| **RN-06** | **Doble Entrada Simétrica:** El sistema procesa intercambios originados desde ofertas de catálogo o desde necesidades públicas con idénticas garantías de Escrow y validación presencial. | `CAT`, `NEED`, `ESC` |
| **RN-07** | **Atención Parcial Acumulativa de Necesidades:** Una necesidad pública admite ser cubierta parcialmente mediante una o varias ofertas independientes. Las cantidades recibidas se descuentan de lo pendiente, manteniéndose abierta la necesidad para el saldo restante con vigencia de 60 días. | `NEED`, `ESC` |
| **RN-08** | **Custodia Temporal en Garantía (Escrow de 72h) y Disponibilidad Múltiple:** Al formalizarse un acuerdo, las unidades solicitadas y los TL requeridos quedan bloqueados atómicamente por 72 horas. Si la publicación conserva unidades libres (`quantity_available > 0`), otros alumnos pueden formalizar reservas simultáneas sin ir a cola. La Cola FIFO solo se activa cuando `quantity_available == 0`. | `ESC`, `WAL` |
| **RN-09** | **Cero Texto Libre en Coordinación:** Se prohíbe el uso de campos de entrada de texto libre o envío de archivos en la coordinación de citas, limitando la interacción a tarjetas de propuesta cerrada y botones de estado predefinidos. | `MEET` |
| **RN-10** | **Validación Presencial Doble:** La entrega formal se ejecuta exclusivamente de manera física en un Punto Seguro habilitado mediante Check-in (QR de tótem + Geocerca <= 50m) y escaneo de QR Dinámico efímero (JWT de 5 min) generado por el oferente. | `QR` |
| **RN-11** | **Cancelación y Reversión Equilibrada:** Ambas partes pueden cancelar libremente con >6h de anticipación. Se penaliza con -5 TL la cancelación tardía (<6h) y con -15 TL la inasistencia unilateral comprobada en Punto Seguro. | `ESC`, `QR`, `WAL` |
| **RN-12** | **Protección Anti-Mercado Negro:** Queda terminantemente bloqueada toda transferencia directa de Trokilines entre billeteras que no esté asociada a una entrega presencial de bien físico liquidada por QR. | `WAL` |
| **RN-13** | **Cálculo Ambiental Físico Puro:** La plataforma reporta métricas de impacto basadas exclusivamente en balances de Análisis de Ciclo de Vida ($kg\, CO_2e$, gramos de residuo evitado, litros de agua), prohibiendo estimaciones financieras en soles. | `GAM`, `GOV` |
| **RN-14** | **Inmutabilidad Contable del Libro Mayor:** Toda operación sobre Trokilines se registra como un asiento de doble partida en un libro mayor de solo adición (*Append-Only Ledger*) con encadenamiento criptográfico SHA-256. | `WAL` |

---

## 4. Arquitectura del Sistema y Diagrama de Contexto

Troki implementa una arquitectura serverless desacoplada e independiente, desplegada sobre **Vercel Edge Network** (PWA móvil en Next.js / Tailwind CSS) y backend transaccional en **Supabase** (PostgreSQL 16 con políticas Row Level Security, Triggers de base de datos y Supabase Auth OIDC).

```mermaid
flowchart TD
    subgraph Comunidad["Comunidad Universitaria"]
        OFE["Estudiante Oferente<br/>(Publica Objetos con Stock o Atiende Necesidades)"]
        SOL["Estudiante Solicitante<br/>(Busca Catálogo o Publica Necesidades)"]
        MOD["Moderador Comunitario Troki<br/>(ROLE_MODERATOR)"]
        ADM["Administrador General Troki<br/>(ROLE_ADMIN)"]
    end

    subgraph ClientePWA["Cliente PWA Móvil y Tótem (Vercel Edge)"]
        UI_OFE["Módulo Ofertas y Objetos con Stock"]
        UI_NEED["Módulo Necesidades Comunitarias"]
        UI_MEET["Panel Coordinación Cero Texto Libre"]
        CAM["Lector QR WebRTC + Geocerca GPS"]
        KIOSK["Pantalla Pública de Impacto Tinkuy/CIA"]
    end

    subgraph BackendTransaccional["Núcleo Transaccional Supabase (PostgreSQL ACID)"]
        AUTH_SRV["Auth OIDC (@pucp.edu.pe)<br/>+ Auto-Detección Cachimbo"]
        CAT_SRV["Servicio de Catálogo<br/>y Unidades Disponibles (60d)"]
        NEED_SRV["Servicio de Necesidades<br/>y Atención Parcial (60d)"]
        VAL_ENG["Motor de Tasación TL (±15%)<br/>y Modo Solidario 0 TL"]
        ESC_ENG["Motor Escrow 72h<br/>+ Reservas Paralelas y Cola FIFO"]
        QR_SRV["Servicio QR Dinámico JWT<br/>+ Check-in Tótem 50m"]
        LEDGER["Libro Mayor Inmutable<br/>(Append-Only Hash-Chain)"]
        ACV_ENG["Calculadora de Impacto Troki<br/>(kg CO2e, gramos, agua)"]
    end

    OFE --> UI_OFE
    SOL --> UI_NEED
    UI_OFE --> AUTH_SRV
    UI_NEED --> AUTH_SRV
    UI_OFE --> CAT_SRV
    UI_NEED --> NEED_SRV
    CAT_SRV --> VAL_ENG
    NEED_SRV --> VAL_ENG
    UI_MEET --> ESC_ENG
    ESC_ENG --> LEDGER
    CAM --> QR_SRV
    QR_SRV --> LEDGER
    LEDGER --> ACV_ENG
    ACV_ENG --> KIOSK
    MOD --> UI_MEET
    ADM --> BackendTransaccional
```

---

## 5. Especificación de Requerimientos Funcionales (122 RF)

La especificación formal se organiza en 11 módulos de ingeniería conforme a la sintaxis canónica ISO/IEC/IEEE 29148:2018:
> `El sistema DEBERÁ <acción en infinitivo> <objeto del requerimiento> cuando <condición de activación>.`

---

### 5.1 Módulo 1: Autenticación, Identidad Institucional y Gestión de Perfiles (AUTH)

#### `RF-AUTH-001`: Autenticación OAuth 2.0 restringida al dominio institucional PUCP
- **Declaración Formal:** El sistema DEBERÁ autenticar al usuario mediante OpenID Connect (Google OAuth 2.0) restringiendo el acceso exclusivamente a cuentas cuyo reclamo 'hd' sea exactamente 'pucp.edu.pe' cuando se inicie sesión desde la PWA.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-002`: Aprovisionamiento automático sin campo manual de código de alumno
- **Declaración Formal:** El sistema DEBERÁ aprovisionar el perfil del usuario de forma 100% automática a partir de los reclamos OIDC de Google (nombre, correo institucional y avatar) sin solicitar el ingreso manual del código de alumno de 8 dígitos en el formulario de registro.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-003`: Asignación de rol inicial en la plataforma
- **Declaración Formal:** El sistema DEBERÁ asignar por defecto el rol 'ROLE_STUDENT' y elevar permisos a 'ROLE_MODERATOR' o 'ROLE_ADMIN' únicamente cuando el correo figure en la tabla de control de la plataforma Troki.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-004`: Detección determinista de condición de Cachimbo por formato de correo nativo
- **Declaración Formal:** El sistema DEBERÁ asignar el atributo 'is_freshman = true' si y solo si la parte local del correo electrónico antes del dominio coincide con un patrón numérico estricto de 8 dígitos (`^[0-9]{8}$`) y los primeros 4 dígitos corresponden al año lectivo en curso; de lo contrario, si el correo fue modificado o posee formato de texto (ej. `nombre.apellido@pucp.edu.pe`), el sistema DEBERÁ asignar 'is_freshman = false' (categoría clásica de estudiante regular).
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-005`: Aceptación criptográfica del Código de Ética y No Comercialización
- **Declaración Formal:** El sistema DEBERÁ registrar el consentimiento firmado con hash SHA-256 de los términos de no comercialización antes de habilitar operaciones en la plataforma.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-006`: Configuración de Facultad y Categorías de Interés
- **Declaración Formal:** El sistema DEBERÁ permitir al estudiante registrar su facultad de pertenencia y seleccionar sus categorías de materiales académicas de interés para personalizar su pantalla inicial.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-007`: Revocación inmediata de sesión por sanción comunitaria
- **Declaración Formal:** El sistema DEBERÁ revocar todos los tokens de sesión y congelar la billetera de Trokilines de un estudiante cuando un moderador aplique una sanción por falta grave.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-008`: Tarjeta pública de reputación e impacto ecológico
- **Declaración Formal:** El sistema DEBERÁ exponer en el perfil público del estudiante su promedio de estrellas, índice de puntualidad, nivel de Insignia Troki y kg de CO2e mitigados.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-009`: Anonimización de cuenta según Ley N.° 29733
- **Declaración Formal:** El sistema DEBERÁ anonimizar los datos personales del alumno manteniendo íntegro el historial contable de transacciones cuando este solicite su baja sin deudas ni Escrows pendientes.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-010`: Vinculación de disponibilidad horaria semanal en el campus
- **Declaración Formal:** El sistema DEBERÁ permitir al estudiante guardar su grilla horaria semanal disponible en el campus para agilizar cruces de agenda en coordinación.
- **Prioridad MoSCoW:** `Could Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

#### `RF-AUTH-011`: Control de frecuencia de accesos (Rate Limiting)
- **Declaración Formal:** El sistema DEBERÁ bloquear temporalmente las solicitudes de autenticación que excedan 10 intentos fallidos por minuto desde una misma dirección IP.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-AUTH-01` | **Módulo:** `IdentityAuthService`

---

### 5.2 Módulo 2: Publicación Asistida y Gestión de Catálogo de Objetos (CAT)

#### `RF-CAT-001`: Creación de publicación con unidades disponibles y ficha técnica
- **Declaración Formal:** El sistema DEBERÁ permitir al estudiante publicar artículos especificando título, descripción, categoría, estado físico y cantidad de unidades disponibles ('quantity_available >= 1').
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-002`: Validación de evidencia fotográfica multi-ángulo
- **Declaración Formal:** El sistema DEBERÁ exigir entre 3 y 5 fotografías reales del bien (frontal, posterior y detalle de uso) antes de admitir la publicación en el catálogo.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-003`: Optimización WebP y sanitización EXIF
- **Declaración Formal:** El sistema DEBERÁ comprimir en el cliente las fotografías a formato WebP (<300 KB) y purgar todas las coordenadas GPS y metadatos EXIF privados.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-004`: Clasificación en las 6 categorías oficiales de materiales
- **Declaración Formal:** El sistema DEBERÁ vincular cada publicación a una categoría oficial (Batas, Libros, Calculadoras, Dibujo, Maquetas, Accesorios) para heredar el factor de impacto y tabulador TL.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-005`: Declaración jurada de estado operativo
- **Declaración Formal:** El sistema DEBERÁ exigir la validación de un checklist técnico de funcionalidad según categoría antes de confirmar el registro.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-006`: Actualización de stock de unidades en tiempo real
- **Declaración Formal:** El sistema DEBERÁ descontar las unidades comprometidas en acuerdos activos y ocultar del catálogo de disponibilidad inmediata aquellas publicaciones cuyo 'quantity_available == 0'.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-007`: Edición acotada sin compromisos activos
- **Declaración Formal:** El sistema DEBERÁ permitir editar descripción, fotos o precio unitario únicamente cuando el artículo no tenga acuerdos en Escrow pendientes.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-008`: Pausa y retiro voluntario de publicación
- **Declaración Formal:** El sistema DEBERÁ permitir pausar o retirar publicaciones propias que conserven stock libre de reservas.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-009`: Detección de duplicados por coincidencia léxica y hash de imagen
- **Declaración Formal:** El sistema DEBERÁ prevenir la publicación reiterada del mismo bien en un intervalo menor a 7 días.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-010`: Atributos de compatibilidad física estandarizados (Talla/Formato)
- **Declaración Formal:** El sistema DEBERÁ solicitar atributos técnicos cerrados (Talla S/M/L/XL para indumentaria, formato A4/A3/A2 para tableros) según la subcategoría seleccionada.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-011`: Caducidad automática tras 60 días de inactividad
- **Declaración Formal:** El sistema DEBERÁ archivar automáticamente las ofertas que alcancen 60 días calendario sin interacción ni confirmación de disponibilidad del autor.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

#### `RF-CAT-012`: Re-circulación rápida genealógica ('Re-Trokear')
- **Declaración Formal:** El sistema DEBERÁ permitir al estudiante que recibió un artículo volver a publicarlo al finalizar su ciclo conservando su historial de linaje circular en el campus.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-CAT-02` | **Módulo:** `CatalogManagementService`

---

### 5.3 Módulo 3: Publicación de Necesidades, Ofertas Parciales y Cobertura Comunitaria (NEED)

#### `RF-NEED-001`: Publicación comunitaria de Necesidad de artículos y cantidades
- **Declaración Formal:** El sistema DEBERÁ permitir a cualquier estudiante activo publicar una Necesidad de materiales indicando título, categoría requerida, descripción, atributos técnicos (talla, formato) y cantidad demandada ('quantity_needed >= 1') sin exigir saldo de Trokilines al momento del registro.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-002`: Tablero público de Necesidades Estudiantiles abiertas
- **Declaración Formal:** El sistema DEBERÁ mostrar en una sección dedicada del catálogo todas las necesidades vigentes, indicando la cantidad pendiente, la cantidad comprometida en acuerdos y la cantidad recibida.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-003`: Emisión de Ofertas de respuesta con cobertura parcial o total
- **Declaración Formal:** El sistema DEBERÁ permitir a otros estudiantes enviar ofertas directas a una necesidad, especificando el bien ofrecido, fotografías, estado físico, cantidad ofertada (menor o igual a la cantidad pendiente) y valor unitario en TL dentro del rango oficial.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-004`: Validación y retención de Trokilines al Aceptar Oferta
- **Declaración Formal:** El sistema DEBERÁ validar que el solicitante disponga de Trokilines suficientes en 'available_balance_tl' y retenerlos atómicamente en Escrow en el instante en que presione 'Aceptar Oferta', generando un contrato formal de intercambio por la cantidad aceptada.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-005`: Registro y desacoplamiento de acuerdos parciales múltiples
- **Declaración Formal:** El sistema DEBERÁ permitir que una misma necesidad genere múltiples contratos de intercambio independientes con distintos oferentes hasta cubrir la cantidad total solicitada.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-006`: Restitución automática de cantidad pendiente ante cancelación
- **Declaración Formal:** El sistema DEBERÁ reintegrar automáticamente las unidades canceladas al saldo de cantidad pendiente de la necesidad cuando un acuerdo asociado sea cancelado antes de la entrega presencial.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-007`: Cierre y archivado automático por cobertura completa
- **Declaración Formal:** El sistema DEBERÁ cambiar el estado de la necesidad a 'COMPLETED' y archivarla cuando la suma de unidades recibidas mediante QR sea igual a la cantidad requerida original.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-008`: Cierre voluntario anticipado de necesidad
- **Declaración Formal:** El sistema DEBERÁ permitir al solicitante cerrar anticipadamente su necesidad cuando haya obtenido las unidades por otra vía, cancelando ofertas pendientes sin afectar acuerdos ya formalizados en Escrow.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-009`: Notificaciones de ofertas recibidas
- **Declaración Formal:** El sistema DEBERÁ notificar al solicitante cada vez que un compañero registre una oferta para atender su necesidad.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-010`: Coincidencia inteligente entre Necesidades y Catálogo de Oferta
- **Declaración Formal:** El sistema DEBERÁ sugerir automáticamente al estudiante que publica una necesidad aquellos artículos con stock disponible en el catálogo que coincidan en categoría y términos clave.
- **Prioridad MoSCoW:** `Could Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-011`: Caducidad temporal de 60 días para Necesidades inactivas
- **Declaración Formal:** El sistema DEBERÁ marcar como 'EXPIRED' toda necesidad que alcance 60 días calendario sin registrar nuevas ofertas ni actividad de su autor.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

#### `RF-NEED-012`: Ofertas Solidarias a 0 TL en respuesta a Necesidades
- **Declaración Formal:** El sistema DEBERÁ permitir que una oferta de respuesta a una necesidad sea emitida en modalidad 'Donación Solidaria (0 TL)' cuando el solicitante posea condición verificada de cachimbo ('is_freshman = true').
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-NEED-03` | **Módulo:** `NeedsManagementService`

---

### 5.4 Módulo 4: Motor de Tasación Algorítmica en Trokilines y Modo Solidario (VAL)

#### `RF-VAL-001`: Cálculo automático del Valor Base en Trokilines (TL) por Categoría
- **Declaración Formal:** El sistema DEBERÁ recuperar el valor base oficial en TL (Batas: 45 TL; Calculadoras: 125 TL; Libros: 45 TL; Dibujo: 35 TL; Maquetas: 20 TL) según la categoría elegida.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-002`: Ponderación objetiva por estado físico de conservación
- **Declaración Formal:** El sistema DEBERÁ multiplicar el valor base por el coeficiente del estado declarado (1.00 Excelente, 0.80 Bueno, 0.60 Funcional).
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-003`: Banda anti-inflación con ajuste del autor acotado a ±15%
- **Declaración Formal:** El sistema DEBERÁ permitir al autor fijar el precio unitario final exclusivamente dentro de la banda de ±15% sobre el valor sugerido.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-004`: Activación de Donación Solidaria (0 TL) para Ingresantes
- **Declaración Formal:** El sistema DEBERÁ permitir fijar el precio unitario en 0 TL bajo la modalidad 'Donación Solidaria para Cachimbos', otorgando prioridad de 48h a ingresantes con 'is_freshman = true'.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-005`: Cero emisión monetaria en Donación Solidaria
- **Declaración Formal:** El sistema DEBERÁ asegurar que en toda entrega solidaria a 0 TL el donante reciba 0 TL (sin emisión ni transferencias de puntos), acreditándole exclusivamente el cómputo ambiental y puntos para la Insignia Troki 'Mentor Cachimbo'.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-006`: Tasación y cómputo estrictamente unitario
- **Declaración Formal:** El sistema DEBERÁ calcular el precio en TL y las equivalencias ambientales por cada unidad física individual, calculando el total de la operación como 'precio_unitario * cantidad_acordada'.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-007`: Restricción de base de datos en límites de tabulador (10 TL a 150 TL)
- **Declaración Formal:** El sistema DEBERÁ asegurar mediante un constraint CHECK en PostgreSQL que todo precio regular se sitúe entre 10 TL y 150 TL unitarios.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-008`: Despliegue de métricas ambientales en ficha de tasación
- **Declaración Formal:** El sistema DEBERÁ mostrar junto al valor en TL los indicadores de $kg\, CO_2e$, gramos de material y litros de agua preservados por unidad según factores ACV.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-009`: Actualización semestral de parámetros por administradores de Troki
- **Declaración Formal:** El sistema DEBERÁ permitir a los usuarios con rol 'ROLE_ADMIN' actualizar los valores base de tasación al inicio de cada ciclo académico.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-010`: Descuento de estímulo circular (-10%) por ciclo de reúso ('Re-Trokear')
- **Declaración Formal:** El sistema DEBERÁ aplicar un descuento sugerido del 10% por cada generación consecutiva de reúso de un mismo bien en el campus.
- **Prioridad MoSCoW:** `Could Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

#### `RF-VAL-011`: Simulador interactivo en formulario de oferta
- **Declaración Formal:** El sistema DEBERÁ presentar un cálculo instantáneo del rango de TL o impacto ecológico a medida que el estudiante selecciona categoría y estado.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-VAL-04` | **Módulo:** `TokenValuationEngine`

---

### 5.5 Módulo 5: Búsqueda, Filtros y Descubrimiento en Vivo (SRCH)

#### `RF-SRCH-001`: Búsqueda de texto completo con tolerancia a faltas y tildes
- **Declaración Formal:** El sistema DEBERÁ ejecutar consultas Full-Text Search (con trigramas y unaccent) sobre títulos, descripciones y especificaciones de objetos y necesidades.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

#### `RF-SRCH-002`: Filtrado multicriterio combinado
- **Declaración Formal:** El sistema DEBERÁ permitir filtrar simultáneamente por Categoría, Subcategoría/Talla, Estado Físico, Punto Seguro preferido y Rango de TL.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

#### `RF-SRCH-003`: Filtro inteligente 'Me alcanza con mi saldo actual'
- **Declaración Formal:** El sistema DEBERÁ ofrecer un filtro rápido que muestre exclusivamente aquellos artículos cuyo precio sea menor o igual al 'available_balance_tl' del alumno.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

#### `RF-SRCH-004`: Carrusel adaptativo según preferencias del estudiante
- **Declaración Formal:** El sistema DEBERÁ priorizar en la pantalla inicial los artículos disponibles pertenecientes a las facultades o categorías guardadas por el estudiante.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

#### `RF-SRCH-005`: Distintivo de disponibilidad y estado de reserva
- **Declaración Formal:** El sistema DEBERÁ mostrar con claridad en cada tarjeta del catálogo las existencias libres ('Disponible (N unidades)') o si está agotado en reserva ('Agotado - Unirme a lista de espera').
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

#### `RF-SRCH-006`: Pestaña dedicada a 'Donaciones Solidarias (0 TL)'
- **Declaración Formal:** El sistema DEBERÁ exhibir una vista exclusiva de ofertas solidarias a 0 TL, habilitando la solicitud prioritaria para alumnos con 'is_freshman = true'.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

#### `RF-SRCH-007`: Paginación por desplazamiento infinito (12 artículos por lote)
- **Declaración Formal:** El sistema DEBERÁ servir los resultados en bloques de 12 elementos mediante infinite scroll para minimizar el consumo de datos móviles.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

#### `RF-SRCH-008`: Lista personal de favoritos
- **Declaración Formal:** El sistema DEBERÁ permitir marcar artículos y necesidades de interés en una lista personal de seguimiento rápido.
- **Prioridad MoSCoW:** `Could Have` | **Caso de Uso:** `UC-SRCH-05` | **Módulo:** `CatalogDiscoveryService`

---

### 5.6 Módulo 6: Billetera Digital en Trokilines, Ledger Contable y Política Monetaria (WAL)

#### `RF-WAL-001`: Provisión automática de billetera digital en Trokilines
- **Declaración Formal:** El sistema DEBERÁ crear una billetera digital única vinculada a la cuenta del estudiante con saldo disponible, retenido y total al verificar la cuenta institucional.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-002`: Acreditación estricta de Bono Semilla (+50 TL)
- **Declaración Formal:** El sistema DEBERÁ abonar 50 Trokilines por única vez en la vida académica del estudiante al completar su registro inicial.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-003`: Registro contable de doble partida en libro mayor de solo adición
- **Declaración Formal:** El sistema DEBERÁ asentar todo movimiento de puntos como un registro inmutable en 'ledger_entries' verificando que la suma de débitos y créditos sea cero.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-004`: Invariante matemática contra doble gasto (Disponibles vs Retenidos)
- **Declaración Formal:** El sistema DEBERÁ aplicar la restricción de base de datos 'CHECK (available_balance_tl >= 0 AND escrow_locked_tl >= 0)' en toda mutación de saldo.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-005`: Consulta de extracto de movimientos en tiempo real
- **Declaración Formal:** El sistema DEBERÁ presentar el historial cronológico de transferencias, retenciones, devoluciones y bonificaciones del estudiante con saldo resultante.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-006`: Bono de Punto Seguro (+5 TL) exclusivo para transacciones regulares
- **Declaración Formal:** El sistema DEBERÁ emitir +5 TL tanto al oferente como al receptor al verificar con Check-in una entrega regular en Punto Seguro; en donaciones a 0 TL, el oferente no recibe bono de puntos.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-007`: Multiplicador por Nivel de Insignia Troki
- **Declaración Formal:** El sistema DEBERÁ bonificar con x1.1 (Nivel 2 'Guardián'), x1.2 (Nivel 3 'Embajador') o x1.3 (Nivel 4 'Héroe Circular') los Trokilines obtenidos por el oferente en transacciones regulares completadas.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-008`: Ejecución de penalidad anti-ghosting (-15 TL) y compensación (+5 TL)
- **Declaración Formal:** El sistema DEBERÁ debitar automáticamente 15 TL al usuario que incumpla su cita presencial confirmada y transferir 5 TL al compañero que asistió puntualmente.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-009`: Prohibición de transferencias P2P libres (Anti-Mercado Negro)
- **Declaración Formal:** El sistema DEBERÁ rechazar cualquier transferencia de Trokilines que no cuente con una referencia a un acuerdo liquidado por escaneo QR.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

#### `RF-WAL-010`: Auditoría diaria de solvencia del circulante global
- **Declaración Formal:** El sistema DEBERÁ verificar cada 24 horas que el balance acumulado de todas las billeteras coincida exactamente con la emisión histórica neta del ledger.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-WAL-06` | **Módulo:** `TrokilinesLedgerService`

---

### 5.7 Módulo 7: Motor de Reserva, Custodia en Garantía (Escrow 72h), Stock Múltiple y Cola FIFO (ESC)

#### `RF-ESC-001`: Restricción de solicitud según unidades disponibles y selector acotado
- **Declaración Formal:** El sistema DEBERÁ restringir el selector de cantidad en la ficha de un objeto disponible a un rango entre 1 y 'quantity_available' unidades; si 'quantity_available > 0', el sistema DEBERÁ permitir al estudiante solicitar directamente dichas unidades sin enviarlo a cola de espera.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-002`: Reservas paralelas simultáneas en publicaciones con stock múltiple
- **Declaración Formal:** El sistema DEBERÁ permitir que una misma publicación con stock múltiple atienda acuerdos en paralelo con distintos solicitantes, generando un contrato Escrow independiente para cada estudiante y decrementando 'quantity_available' de manera atómica por cada acuerdo.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-003`: Activación de Cola FIFO exclusivamente ante stock agotado ('quantity_available == 0')
- **Declaración Formal:** El sistema DEBERÁ cambiar el botón de acción a 'Unirme a la lista de espera (Cola FIFO)' y admitir hasta 5 solicitudes en espera única y exclusivamente cuando 'quantity_available == 0', registrando a los interesados en orden cronológico sin congelar sus Trokilines.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-004`: Temporizador de custodia estricto de 72 horas por contrato Escrow
- **Declaración Formal:** El sistema DEBERÁ fijar una expiración automática de 72 horas improrrogables a cada contrato Escrow individual para que las partes concreten el encuentro presencial.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-005`: Reasignación automática de unidades liberadas al siguiente en Cola FIFO
- **Declaración Formal:** El sistema DEBERÁ reintegrar las unidades liberadas a 'quantity_available' ante una cancelación o vencimiento de Escrow y reasignar de inmediato las unidades al primer estudiante de la Cola FIFO que posea saldo suficiente, abriéndole su propio Escrow de 72 horas.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-006`: Cancelación libre sin penalidad con más de 6 horas de anticipación
- **Declaración Formal:** El sistema DEBERÁ permitir cancelar el acuerdo sin costo en puntos ni daño a la reputación cuando la acción se ejecute con más de 6h de anticipación a la cita pactada.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-007`: Penalización moderada (-5 TL) por cancelación tardía (<6h)
- **Declaración Formal:** El sistema DEBERÁ debitar 5 TL al usuario que cancele unilateralmente la entrega dentro de las 6 horas previas a la cita y abonarlos a la contraparte perjudicada.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-008`: Límite de 3 reservas en Escrow simultáneas por estudiante
- **Declaración Formal:** El sistema DEBERÁ impedir que un mismo alumno mantenga más de 3 contratos activos en Escrow como receptor simultáneamente para evitar acaparamiento.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

#### `RF-ESC-009`: Prohibición de auto-acuerdos
- **Declaración Formal:** El sistema DEBERÁ bloquear cualquier intento en el que el solicitante y el oferente correspondan a la misma cuenta de usuario.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-ESC-07` | **Módulo:** `EscrowQueueEngine`

---

### 5.8 Módulo 8: Coordinación Estructurada Cero Texto Libre y Puntos Seguros (MEET)

#### `RF-MEET-001`: Panel de Coordinación Estructurada (Cero Texto Libre)
- **Declaración Formal:** El sistema DEBERÁ desplegar un panel cerrado de agendamiento sin cajas de texto abierto ni opciones de mensajería libre al formalizarse el Escrow.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-002`: Selector georreferenciado de Puntos Seguros Oficiales
- **Declaración Formal:** El sistema DEBERÁ permitir agendar únicamente en Puntos Seguros autorizados del campus (Tinkuy, CIA, Comedor Central, Jardines EEGGCC, Módulo DARS).
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-003`: Tarjetas de Cita cerradas (Lugar, Fecha y Bloque Horario)
- **Declaración Formal:** El sistema DEBERÁ permitir enviar y aceptar propuestas de cita seleccionando de menús cerrados el Punto Seguro y bloques horarios entre 08:00 y 21:00 horas.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-004`: Resaltado automático de compatibilidad de horarios en campus
- **Declaración Formal:** El sistema DEBERÁ destacar en verde las franjas horarias en las que coincida la disponibilidad declarada por ambos estudiantes.
- **Prioridad MoSCoW:** `Could Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-005`: Bloqueo arquitectónico de cadenas de texto libre
- **Declaración Formal:** El sistema DEBERÁ rechazar a nivel de API cualquier carga que contenga texto abierto arbitrario, procesando únicamente códigos de evento tipificados.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-006`: Botones de estado predefinidos en tiempo real
- **Declaración Formal:** El sistema DEBERÁ habilitar los botones de estado *"Estoy en camino"*, *"Ya estoy junto al tótem"*, *"Me demoro 5 minutos"* y *"Esperando revisión"* 30 minutos antes de la cita.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-007`: Selector cerrado de distintivo visual de vestimenta
- **Declaración Formal:** El sistema DEBERÁ permitir elegir prenda superior y color de listas cerradas (ej. *"Casaca Azul"*) para identificarse visualmente en el tótem sin fotos.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-008`: Recordatorio automático 30 minutos antes del encuentro
- **Declaración Formal:** El sistema DEBERÁ enviar una notificación Web Push y correo institucional 30 minutos antes de la cita recordando el Punto Seguro pactado.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-009`: Reprogramación estructurada de cita por única vez
- **Declaración Formal:** El sistema DEBERÁ permitir reagendar la cita por una sola vez si ambas partes confirman el cambio al menos 1 hora antes del encuentro original.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

#### `RF-MEET-010`: Botón de reporte de incidentes en el encuentro
- **Declaración Formal:** El sistema DEBERÁ incluir un botón de reporte de incidente presencial con motivos cerrados que pause el Escrow y derive el caso a moderadores de Troki.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-MEET-08` | **Módulo:** `StructuredCoordinationService`

---

### 5.9 Módulo 9: Validación Presencial por QR Dinámico, Check-in en Tótem y Anti-Ghosting (QR)

#### `RF-QR-001`: Check-in presencial en Tótem con Geocerca GPS (<= 50m)
- **Declaración Formal:** El sistema DEBERÁ registrar la asistencia del estudiante al escanear el QR físico del tótem del Punto Seguro verificando coordenadas GPS a menos de 50 metros del punto.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-002`: Generación de QR Dinámico efímero (JWT EdDSA de 5 minutos)
- **Declaración Formal:** El sistema DEBERÁ generar en el dispositivo del oferente un código QR dinámico firmado con Ed25519 con tiempo de vida estricto de 300 segundos.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-003`: Regeneración automática de QR Dinámico por expiración
- **Declaración Formal:** El sistema DEBERÁ invalidar el token anterior y emitir un nuevo QR dinámico automáticamente cada 5 minutos mientras el oferente mantenga abierta la vista.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-004`: Escaneo óptico integrado WebRTC desde el navegador móvil
- **Declaración Formal:** El sistema DEBERÁ activar la cámara trasera del receptor desde la PWA para decodificar el QR del oferente en menos de 1.5 segundos sin instalar aplicaciones externas.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-005`: Liquidación atómica y transferencia de Trokilines
- **Declaración Formal:** El sistema DEBERÁ liberar el Escrow, transferir los Trokilines al oferente (o 0 TL si es donación solidaria), acreditar bonos y cerrar el acuerdo en una sola transacción ACID.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-006`: Rechazo presencial sin penalidad por discrepancia física
- **Declaración Formal:** El sistema DEBERÁ permitir al receptor cancelar la entrega en el Punto Seguro sin pérdida de puntos adjuntando 1 foto del desperfecto si el bien no coincide con lo publicado.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-007`: Detección automática de inasistencia (No-Show) tras 20 minutos
- **Declaración Formal:** El sistema DEBERÁ declarar incumplimiento por inasistencia cuando transcurran 20 minutos desde la hora pactada y solo un estudiante haya registrado Check-in en el tótem.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-008`: Código alfanumérico alternativo de 6 caracteres
- **Declaración Formal:** El sistema DEBERÁ desplegar un código efímero de 6 caracteres (ej. 'TRK-98B') para validación manual si el receptor presenta fallas de hardware en su cámara.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

#### `RF-QR-009`: Comprobante digital de intercambio y mitigación ambiental
- **Declaración Formal:** El sistema DEBERÁ generar una tarjeta resumen descargable al concluir la entrega indicando el bien, los Trokilines transferidos y el ahorro ecológico verificado.
- **Prioridad MoSCoW:** `Could Have` | **Caso de Uso:** `UC-QR-09` | **Módulo:** `PresencialVerificationService`

---

### 5.10 Módulo 10: Gamificación Comunitaria, Insignias Troki y Calculadora Ambiental (GAM)

#### `RF-GAM-001`: Calificación mutua obligatoria de 1 a 5 estrellas
- **Declaración Formal:** El sistema DEBERÁ exigir a ambos estudiantes evaluar su experiencia mutua seleccionando de 1 a 5 estrellas y etiquetas rápidas de trato al liquidarse la entrega.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-002`: Progresión automática en 4 Niveles de Insignias Troki
- **Declaración Formal:** El sistema DEBERÁ promover de nivel al alumno al alcanzar los hitos: Nivel 1 'Novato Circular' (1 entrega), Nivel 2 'Guardián' (5 entregas, >=4.5 estrellas), Nivel 3 'Embajador' (12 entregas + 1 donación solidaria), Nivel 4 'Héroe Circular' (25 entregas).
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-003`: Cómputo científico de huella evitada según Análisis de Ciclo de Vida
- **Declaración Formal:** El sistema DEBERÁ calcular y acumular en cada entrega los $kg\, CO_2e$ prevenidos, masa en gramos recuperada y litros de agua preservados multiplicando la cantidad de unidades por los factores de emisión estándar.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-004`: Emisión de Certificado Digital de Impacto Troki con código QR de verificación
- **Declaración Formal:** El sistema DEBERÁ generar un certificado PDF de reconocimiento de economía circular con hash y código QR de validación pública cuando un alumno alcance Nivel 3 o 4.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-005`: Ranking Circular inter-facultades en tiempo real
- **Declaración Formal:** El sistema DEBERÁ exhibir una tabla de posiciones en vivo comparando el impacto ecológico ($kg\, CO_2e$ y masa recuperada) acumulado por cada facultad en el semestre.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-006`: Pasaporte Circular genealógico de objetos
- **Declaración Formal:** El sistema DEBERÁ exhibir en la ficha de un bien cuántos semestres y estudiantes ha servido en el campus a lo largo de su vida útil.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-007`: Reserva de incentivos físicos del Fondo Comunitario para Niveles 3 y 4
- **Declaración Formal:** El sistema DEBERÁ permitir a estudiantes de Nivel 3 y 4 reservar tomatodos o vales de cafetería del pool de incentivos de Troki sin descontar Trokilines de su billetera.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-008`: Insignia especial 'Mentor Cachimbo' por donaciones a 0 TL
- **Declaración Formal:** El sistema DEBERÁ otorgar la distinción especial 'Mentor Cachimbo' a quien concrete al menos 3 donaciones solidarias a 0 TL en favor de ingresantes.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

#### `RF-GAM-009`: Widget de impacto global del campus para pantallas informativas (Kiosk Mode)
- **Declaración Formal:** El sistema DEBERÁ exponer una vista pública optimizada para pantallas informativas del campus con los agregados ecológicos acumulados en tiempo real.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GAM-10` | **Módulo:** `ImpactGamificationService`

---

### 5.11 Módulo 11: Gobernanza Autónoma, Moderación Comunitaria y Gestión de la Plataforma (GOV)

#### `RF-GOV-001`: Ocultamiento preventivo por 3 reportes comunitarios
- **Declaración Formal:** El sistema DEBERÁ ocultar automáticamente del catálogo cualquier oferta o necesidad que acumule 3 reportes independientes de estudiantes y derivarla a la bandeja de moderadores comunitarios ('ROLE_MODERATOR').
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-002`: Bandeja de arbitraje de disputas presenciales
- **Declaración Formal:** El sistema DEBERÁ proveer a los moderadores de Troki una interfaz con fotos de evidencia y registros GPS para resolver controversias presenciales en menos de 24 horas.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-003`: Panel analítico y exportación de reportes de sostenibilidad
- **Declaración Formal:** El sistema DEBERÁ permitir a los administradores ('ROLE_ADMIN') descargar balances de masa de materiales (MFA) y emisiones evitadas en formato CSV y PDF.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-004`: Aprobación y despacho de Certificados de Impacto Troki
- **Declaración Formal:** El sistema DEBERÁ presentar a los administradores el padrón de alumnos de Nivel 3 y 4 para autorizar el despacho automatizado de sus certificados a su correo institucional.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-005`: Monitoreo del equilibrio monetario de Trokilines
- **Declaración Formal:** El sistema DEBERÁ presentar a los administradores la masa monetaria activa, velocidad de circulación y ratio de donaciones solidarias frente a transacciones en TL.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-006`: Gestión de Puntos Seguros y generación de QR para Tótems
- **Declaración Formal:** El sistema DEBERÁ permitir a los administradores dar de alta nuevos Puntos Seguros en el campus, configurar sus coordenadas GPS y descargar el vector para los tótems físicos.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-007`: Administración del catálogo de Factores de Conversión Ambiental
- **Declaración Formal:** El sistema DEBERÁ permitir a los administradores actualizar los factores de emisión y peso medio por categoría manteniendo trazabilidad de versiones.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-008`: Bitácora inmutable de auditoría administrativa (Admin Audit Log)
- **Declaración Formal:** El sistema DEBERÁ registrar con marca de tiempo UTC y actor toda intervención de moderadores o administradores sobre sanciones, disputas o parámetros.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-009`: Mecanismo de apelación de sanciones disciplinarias
- **Declaración Formal:** El sistema DEBERÁ permitir al estudiante sancionado interponer un recurso de reconsideración con sustento probatorio dentro de las 48 horas siguientes.
- **Prioridad MoSCoW:** `Should Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

#### `RF-GOV-010`: Generación del Informe Ejecutivo del Piloto de 90 Días
- **Declaración Formal:** El sistema DEBERÁ compilar automáticamente el informe de cumplimiento de metas (50 intercambios validados, 300 artículos en catálogo, kg CO2e prevenidos) para difusión pública.
- **Prioridad MoSCoW:** `Must Have` | **Caso de Uso:** `UC-GOV-11` | **Módulo:** `InstitutionalGovernanceService`

---

## 6. Especificación de Requerimientos No Funcionales (28 RNF Cuantitativos)

De conformidad con el estándar **ISO/IEC 25010** y **SWEBOK v4**, cada RNF se define mediante umbrales técnicos medibles y verificables en pruebas de carga, ciberseguridad y auditoría.

### 6.1 Rendimiento y Latencia (Performance)
- `RNF-PERF-001`: El percentil 95 ($P_{95}$) del tiempo de respuesta en búsquedas y filtros del catálogo NO DEBERÁ superar los 250 ms bajo 100 RPS concurrentes.
- `RNF-PERF-002`: El procesamiento y liquidación del escaneo QR en Escrow ($P_{95}$) NO DEBERÁ superar los 400 ms en el Punto Seguro.
- `RNF-PERF-003`: La PWA DEBERÁ registrar un Largest Contentful Paint (LCP) <= 1.8 segundos y un Time to Interactive (TTI) <= 2.2 segundos sobre redes móviles 4G.
- `RNF-PERF-004`: La sincronización de estados del panel estructurado DEBERÁ tener una latencia de extremo a extremo inferior a 150 ms ($P_{99}$).

### 6.2 Capacidad y Concurrencia (Throughput & Scalability)
- `RNF-CAP-001`: La arquitectura DEBERÁ soportar picos de 1,500 usuarios concurrentes y hasta 150 transacciones por segundo (TPS) durante el inicio de ciclo.
- `RNF-CAP-002`: La base de datos relacional DEBERÁ soportar 100,000 publicaciones y 1,000,000 de asientos contables con consultas en menos de 50 ms.
- `RNF-CAP-003`: Las imágenes WebP de artículos DEBERÁN pesar menos de 300 KB, manteniendo el consumo bajo la cuota gratuita de almacenamiento.
- `RNF-CAP-004`: Los servicios serverless en Vercel Edge y Supabase DEBERÁN escalar automáticamente desde 0 instancias hasta su pico con arranque en frío <= 1,500 ms.

### 6.3 Seguridad y Criptografía (Security & Privacy)
- `RNF-SEC-001`: Comunicaciones obligatorias sobre TLS 1.3 con HSTS activo y datos en reposo cifrados bajo AES-256-GCM.
- `RNF-SEC-002`: El 100% de las tablas DEBERÁ tener habilitadas políticas de Row Level Security (RLS) en PostgreSQL, garantizando aislamiento estricto de datos.
- `RNF-SEC-003`: Los códigos QR de entrega presencial DEBERÁN firmarse mediante curvas elípticas Ed25519 con expiración de 300 segundos y nonce de un solo uso.
- `RNF-SEC-004`: En estricto cumplimiento de la Ley N.° 29733, el sistema DEBERÁ suprimir metadatos EXIF de imágenes y proteger teléfonos y correos en vistas públicas.
- `RNF-SEC-005`: La arquitectura DEBERÁ erradicar la entrada de texto libre en encuentros, previniendo inyecciones XSS, phishing y acoso.
- `RNF-SEC-006`: Los asientos de 'ledger_entries' DEBERÁN encadenarse mediante hash criptográfico SHA-256 formando un libro contable inmutable.

### 6.4 Confiabilidad y Disponibilidad (Reliability)
- `RNF-REL-001`: Uptime mínimo del 99.9% durante la jornada del campus (07:00 a 22:00 horas de lunes a sábado).
- `RNF-REL-002`: Transacciones de Escrow y liquidación bajo aislamiento 'SERIALIZABLE' o bloqueo 'SELECT FOR UPDATE' con 0% condiciones de carrera.
- `RNF-REL-003`: Copias de seguridad automáticas con Recovery Point Objective (RPO) <= 15 minutos y Recovery Time Objective (RTO) <= 30 minutos.
- `RNF-REL-004`: Soporte offline parcial vía Service Workers e IndexedDB para visualizar el código QR y datos de cita ante caídas de la red Wi-Fi universitaria.

### 6.5 Usabilidad y Accesibilidad (Usability)
- `RNF-USA-001`: El flujo de registro institucional OIDC DEBERÁ completarse en menos de 10 segundos (1 toque) y la selección de cita estructurada en menos de 20 segundos.
- `RNF-USA-002`: Conformidad plena con las pautas de accesibilidad web WCAG 2.1 Nivel AA (contraste mínimo 4.5:1 y áreas táctiles de 44x44 px).
- `RNF-USA-003`: Operabilidad con una sola mano en pantallas táctiles desde 360 px de ancho sin requerir descarga de tiendas de aplicaciones (acceso directo PWA).
- `RNF-USA-004`: Modales de confirmación explícita con impacto previo antes de formalizar Escrows, fijar 0 TL o aplicar sanciones.

### 6.6 Mantenibilidad y Costo Operativo (Maintainability)
- `RNF-MAIN-001`: Cobertura de pruebas unitarias y de integración superior al 90% en motores monetarios, Escrow y gestión de necesidades.
- `RNF-MAIN-002`: Código fuente 100% en TypeScript con modo estricto ('strict: true') y contratos de API tipados mediante Zod y OpenAPI 3.1.
- `RNF-MAIN-003`: La arquitectura técnica DEBERÁ sostenerse holgadamente dentro de las capas gratuitas de Vercel y Supabase, garantizando **costo S/ 0.00 en servidores**.

### 6.7 Portabilidad y Compatibilidad (Portability)
- `RNF-PORT-001`: Compatibilidad total con Google Chrome, Apple Safari (iOS 15+), Mozilla Firefox y Microsoft Edge.
- `RNF-PORT-002`: Acceso a cámara y geolocalización utilizando exclusivamente APIs estándar del W3C ('getUserMedia' y 'Geolocation API').
- `RNF-PORT-003`: Parametrización externa de dominios institucionales y catálogos de facultades para permitir replicar Troki en otras universidades en <48 horas.

---

## 7. Modelado de Comportamiento: Historias de Usuario con Criterios Gherkin

### US-01: Registro con Correo PUCP y Detección Automática de Cachimbo (+50 TL)
- **Como** Estudiante de la PUCP (Ingresante o Regular)
- **Quiero** autenticarme mediante mi cuenta Google `@pucp.edu.pe` sin tener que llenar formularios manuales con mi código
- **Para** obtener una billetera digital activa, recibir 50 TL de bienvenida y, si uso mi correo original de ingresante, acceder con prioridad al modo solidario.

#### Escenario 1: Registro exitoso con correo numérico original de Cachimbo
- **Dado** que un alumno ingresa por primera vez con su correo nativo `20261458@pucp.edu.pe` (parte local de 8 dígitos y primeros 4 coinciden con el año 2026),
- **Cuando** completa el flujo OIDC de Google en un solo paso y acepta el Código de Ética,
- **Entonces** el sistema aprovisiona su cuenta sin pedirle digitar su código, asigna `is_freshman = true` y abona 50 TL en 'available_balance_tl',
- **Y** habilita su acceso prioritario al catálogo de Donación Solidaria a 0 TL.

#### Escenario 2: Registro con correo modificado o con alias
- **Dado** que un alumno ingresa con su correo personalizado `juan.perez@pucp.edu.pe` (parte local no cumple el patrón numérico de 8 dígitos),
- **Cuando** completa el flujo OIDC de Google,
- **Entonces** el sistema crea su cuenta asignándole la categoría estándar de estudiante regular (`is_freshman = false`) y abona 50 TL de bienvenida,
- **Y** le permite interactuar con normalidad en todas las publicaciones regulares en TL.

---

### US-02: Publicación con Stock Múltiple y Reservas Paralelas sin Cola
- **Como** Estudiante Donante con varios materiales iguales
- **Quiero** publicar una oferta indicando que tengo 3 calculadoras científicas disponibles
- **Para** que distintos compañeros puedan solicitarlas al mismo tiempo sin que el segundo o tercer interesado tengan que esperar en una cola.

#### Escenario 1: Solicitudes simultáneas que agotan el stock disponible
- **Dado** que el Donante A publicó 3 calculadoras científicas (`quantity_available = 3`) por 110 TL cada una,
- **Cuando** el Estudiante B solicita 2 calculadoras y el Estudiante C solicita 1 calculadora,
- **Entonces** el sistema genera dos contratos Escrow independientes en paralelo (bloqueando 220 TL a B y 110 TL a C) y actualiza `quantity_available` a 0,
- **Y** ambos solicitantes coordinan sus citas presenciales de manera desacoplada sin haber pasado por lista de espera.

#### Escenario 2: Activación de Cola FIFO ante stock agotado
- **Dado** que la publicación tiene `quantity_available = 0` con 3 unidades comprometidas en Escrow activo,
- **Cuando** el Estudiante D ingresa a la ficha de la calculadora,
- **Entonces** el sistema deshabilita el selector de cantidad y muestra el botón *"Unirme a la lista de espera (Cola FIFO)"*,
- **Y** registra al Estudiante D en la posición #1 de espera sin congelar sus Trokilines.

---

### US-03: Donación Solidaria a 0 TL para Cachimbos
- **Como** Estudiante de ciclos avanzados
- **Quiero** donar una bata de laboratorio en modalidad 'Donación Solidaria (0 TL)'
- **Para** apoyar a ingresantes de primer ciclo y obtener reconocimiento de la comunidad Troki.

#### Escenario 1: Entrega solidaria sin cobro ni emisión monetaria
- **Dado** que el donante marca su oferta como 'Donación Solidaria (0 TL)' y un estudiante con condición verificada de cachimbo ('is_freshman = true') solicita el bien,
- **Cuando** ambos se encuentran en el Punto Seguro Tinkuy y el cachimbo escanea el QR dinámico tras revisar la bata,
- **Entonces** el sistema transfiere la propiedad del bien liquidando el Escrow sin realizar ningún cobro en Trokilines (0 TL) al receptor,
- **Y** el donante recibe 0 TL en su billetera, acreditándosele +6.8 kg de CO2e evitados, +450g de material preservado y +1 entrega hacia su Insignia Troki 'Mentor Cachimbo'.

---

### US-04: Encuentro Presencial en Punto Seguro con Check-in y QR Dinámico
- **Como** Estudiantes con acuerdo pactado
- **Quiero** encontrarnos junto al tótem oficial del CIA y liquidar la entrega mediante escaneo QR
- **Para** transferir los Trokilines al instante y estar protegidos frente a inasistencias.

#### Escenario 1: Liquidación presencial exitosa con bono de Punto Seguro (+5 TL)
- **Dado** que se trata de un intercambio regular por 40 TL y ambos estudiantes realizaron Check-in en el tótem del CIA (GPS <= 50m) a la hora acordada,
- **Cuando** el oferente muestra su QR Dinámico de 5 minutos y el receptor lo escanea desde su navegador móvil tras validar el bien,
- **Entonces** el sistema transfiere los 40 TL del Escrow a la billetera del oferente y abona +5 TL adicionales a ambos desde el fondo de Troki por utilizar el Punto Seguro,
- **Y** cierra el artículo como completado, sumando los indicadores de impacto ambiental y desplegando el formulario de calificación por estrellas.

#### Escenario 2: Inasistencia unilateral (Ghosting) tras 20 minutos de espera
- **Dado** que el estudiante receptor realizó Check-in en el tótem a las 14:00 horas pero el oferente no asiste al encuentro,
- **Cuando** el reloj del servidor alcanza las 14:20 horas (20 minutos de tolerancia cumplidos) sin registro de Check-in del oferente,
- **Entonces** el sistema declara 'Incumplimiento por No-Show', desbloquea el 100% de los Trokilines del receptor y le transfiere +5 TL de compensación por su tiempo,
- **Y** aplica una penalidad automática de -15 TL en la billetera del oferente ausente y reduce su tasa pública de puntualidad.

---

## 8. Matriz de Trazabilidad Bidireccional de Requerimientos (RTM)

La siguiente matriz vincula la visión ejecutiva del **Product Backlog v1.2** (RF-01 a RF-28) con los **122 Requerimientos Funcionales ISO 29148**, sus endpoints de arquitectura y casos de prueba automatizados:

| ID Backlog | Título Ejecutivo del Backlog | Requerimientos Formales ISO 29148 | Caso de Uso | Módulo / Servicio Técnico | Contrato / Endpoint API | Caso de Prueba CI/CD |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- |
| **RF-01** | Acceso institucional sin formulario de código | `RF-AUTH-001` a `005` | `UC-AUTH-01` | `IdentityAuthService` | `/api/v1/auth/*` | `TEST-AUTH-001..005` |
| **RF-02** | TL de bienvenida (+50 TL) | `RF-WAL-002` | `UC-WAL-06` | `TrokilinesLedgerService` | `/api/v1/wallet/seed-bonus` | `TEST-WAL-002` |
| **RF-03** | Consulta de saldo disponible y retenido | `RF-WAL-001`, `RF-WAL-004`, `RF-WAL-005` | `UC-WAL-06` | `TrokilinesLedgerService` | `/api/v1/wallet/balance` | `TEST-WAL-004` |
| **RF-04** | Publicación de objetos con unidades (60d) | `RF-CAT-001` a `005`, `RF-CAT-010..011` | `UC-CAT-02` | `CatalogManagementService` | `/api/v1/items/create` | `TEST-CAT-001` |
| **RF-05** | Valores y límites en TL (±15% y 0 TL) | `RF-VAL-001` a `007` | `UC-VAL-04` | `TokenValuationEngine` | `/api/v1/valuation/calculate` | `TEST-VAL-001..007` |
| **RF-06** | Catálogo de publicaciones disponibles | `RF-CAT-006`, `RF-SRCH-005` | `UC-CAT-02` | `CatalogManagementService` | `/api/v1/items/available` | `TEST-CAT-006` |
| **RF-07** | Detalle de publicación y ficha ambiental | `RF-CAT-001`, `RF-VAL-008`, `RF-GAM-006` | `UC-CAT-02` | `CatalogManagementService` | `/api/v1/items/{id}` | `TEST-CAT-007` |
| **RF-08** | Búsqueda y filtros multicriterio | `RF-SRCH-001` a `004` | `UC-SRCH-05` | `CatalogDiscoveryService` | `/api/v1/search` | `TEST-SRCH-001..004` |
| **RF-09** | Solicitud de cantidades disponibles | `RF-ESC-001..002`, `RF-CAT-006` | `UC-ESC-07` | `EscrowQueueEngine` | `/api/v1/escrow/request` | `TEST-ESC-001` |
| **RF-10** | Publicación de necesidades y cantidades (60d) | `RF-NEED-001`, `002`, `011` | `UC-NEED-03` | `NeedsManagementService` | `/api/v1/needs/create` | `TEST-NEED-001..002` |
| **RF-11** | Ofertas en respuesta a necesidades | `RF-NEED-003`, `012` | `UC-NEED-03` | `NeedsManagementService` | `/api/v1/needs/{id}/offer` | `TEST-NEED-003` |
| **RF-12** | Aceptación parcial y retención en Escrow | `RF-NEED-004`, `005`, `006`, `007` | `UC-NEED-03` | `NeedsManagementService` | `/api/v1/needs/accept-offer` | `TEST-NEED-004..007` |
| **RF-13** | Registro unificado del acuerdo | `RF-ESC-001`, `RF-ESC-008`, `RF-ESC-009` | `UC-ESC-07` | `EscrowQueueEngine` | `/api/v1/escrow/agreements` | `TEST-ESC-001..009` |
| **RF-14** | Bloqueo en Escrow de unidades y TL | `RF-ESC-001`, `RF-WAL-004` | `UC-ESC-07` | `EscrowQueueEngine` | `/api/v1/escrow/lock` | `TEST-ESC-001` |
| **RF-15** | Validación e información de saldo insuficiente | `RF-ESC-001`, `RF-NEED-004` | `UC-ESC-07` | `EscrowQueueEngine` | `/api/v1/escrow/check-balance` | `TEST-ESC-002` |
| **RF-16** | Coordinación en Puntos Seguros | `RF-MEET-001` a `005`, `RF-MEET-009` | `UC-MEET-08` | `StructuredCoordinationService` | `/api/v1/meetings/schedule` | `TEST-MEET-001..005` |
| **RF-17** | Generación de QR Dinámico (5 min) | `RF-QR-002`, `RF-QR-003`, `RF-QR-008` | `UC-QR-09` | `PresencialVerificationService` | `/api/v1/qr/generate` | `TEST-QR-002` |
| **RF-18** | Recepción, validación QR y Check-in | `RF-QR-001`, `RF-QR-004`, `RF-QR-005` | `UC-QR-09` | `PresencialVerificationService` | `/api/v1/qr/redeem` | `TEST-QR-001..005` |
| **RF-19** | Cancelación, devolución y anti-ghosting | `RF-ESC-006`, `007`, `RF-QR-007`, `WAL-008` | `UC-ESC-07` | `EscrowQueueEngine` | `/api/v1/escrow/cancel` | `TEST-ESC-006..007` |
| **RF-20** | Gestión de ofertas y necesidades propias | `RF-CAT-007`, `008`, `RF-NEED-008` | `UC-CAT-02` | `CatalogManagementService` | `/api/v1/items/manage` | `TEST-CAT-007..008` |
| **RF-21** | Notificaciones estructuradas de actividad | `RF-MEET-008`, `RF-NEED-009` | `UC-MEET-08` | `StructuredCoordinationService` | `/api/v1/notifications` | `TEST-MEET-008` |
| **RF-22** | Historial de entregas y extracto contable | `RF-WAL-005`, `RF-AUTH-008` | `UC-WAL-06` | `TrokilinesLedgerService` | `/api/v1/wallet/history` | `TEST-WAL-005` |
| **RF-23** | Incidencias y arbitraje comunitario | `RF-MEET-010`, `RF-QR-006`, `RF-GOV-001..002`| `UC-GOV-11` | `InstitutionalGovernanceService` | `/api/v1/governance/disputes` | `TEST-GOV-001..002` |
| **RF-24** | Métricas de actividad y recirculación | `RF-GOV-003`, `RF-GOV-010` | `UC-GOV-11` | `InstitutionalGovernanceService` | `/api/v1/governance/kpis` | `TEST-GOV-003` |
| **RF-25** | Trazabilidad ambiental y registro ACV | `RF-GAM-003`, `RF-GOV-007` | `UC-GAM-10` | `ImpactGamificationService` | `/api/v1/impact/mfa` | `TEST-GAM-003` |
| **RF-26** | Insignias Troki y reconocimientos | `RF-GAM-002`, `004`, `008` | `UC-GAM-10` | `ImpactGamificationService` | `/api/v1/gamification/badges` | `TEST-GAM-002..008` |
| **RF-27** | Premios físicos e incentivos de cafetería | `RF-GAM-007` | `UC-GAM-10` | `ImpactGamificationService` | `/api/v1/gamification/rewards` | `TEST-GAM-007` |
| **RF-28** | Configuración administrativa y parámetros | `RF-VAL-009`, `RF-GOV-006`, `007`, `008` | `UC-GOV-11` | `InstitutionalGovernanceService` | `/api/v1/governance/params` | `TEST-GOV-006..008` |

---

## 9. Verificación de Cumplimiento de Criterios ISO 29148 y Conclusión

La presente especificación técnica **SRS v3.0 Refinada** satisface rigurosamente los **9 criterios de calidad de ingeniería de requerimientos** de la norma ISO/IEC/IEEE 29148:2018:
1. **Necesario:** Cada requerimiento sustenta directamente las metas de economía circular del campus bajo una operación estudiantil autónoma.
2. **Sin ambigüedades:** La redacción elimina términos interpretativos y acota los flujos a contratos de estado explícitos.
3. **Consistente:** Se resolvieron y armonizaron las tensiones entre los recorridos de oferta y necesidad, la gratuidad solidaria, el stock múltiple y la contabilidad en Trokilines.
4. **Completo:** Incluye precondiciones, postcondiciones, manejo de errores, cancelaciones y degradación ante contingencias en el campus.
5. **Singular:** Cada declaración formal contiene una única acción normativa atómica.
6. **Factible:** Toda la solución opera sobre arquitectura serverless en capa gratuita (S/ 0 en servidores), garantizando independencia financiera.
7. **Verificable:** Todos los RNF poseen métricas cuantitativas comprobables y cada RF cuenta con caso de prueba trazable.
8. **Trazable:** La matriz RTM vincula bidireccionalmente el backlog de producto, los casos de uso, servicios y pruebas.
9. **Conforme:** Adopta la estructura formal canónica de la norma internacional y el cuerpo de conocimiento SWEBOK v4.

---
*Documento de Especificación de Requerimientos de Software (SRS v3.0) consolidado, refinado e integrado formalmente para el Proyecto Troki.*
