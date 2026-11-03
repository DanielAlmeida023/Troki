# Software Requirements Specification (SRS) — Proyecto Troki
## Estándar Internacional ISO/IEC/IEEE 29148:2018 y SWEBOK v4

**Proyecto:** Troki — Plataforma Comunitaria de Reúso Universitario, Tokenomics Circular en Trokilines (TL) y Gamificación RSU en el Campus PUCP  
**Marco Institucional:** Quinto Reto de Innovación Ambiental PUCP (CIDE PUCP | DARS | PELCAN | Especialidad de Ingeniería Ambiental y Sostenible)  
**Moneda Social del Sistema:** Trokilines (Símbolo: **TL**)  
**Total de Requerimientos Especificados:** **110 Requerimientos Funcionales (RF)** y **28 Requerimientos No Funcionales (RNF)**  
**Fecha de Emisión:** Noviembre 2026 | **Versión:** 2.1 (Especificación Refinada de Ingeniería)  

---

## 1. Introducción

### 1.1 Propósito
El presente documento de Especificación de Requerimientos de Software (*Software Requirements Specification* — **SRS**) define de manera formal, rigurosa, verificable y sin ambigüedades los requerimientos funcionales y no funcionales del sistema **Troki**. Su estructura y redacción se rigen estrictamente por el estándar internacional **ISO/IEC/IEEE 29148:2018** (*Systems and software engineering — Life cycle processes — Requirements engineering*) y las áreas de conocimiento del **SWEBOK v4**. Está dirigido al equipo multidisciplinario de ingeniería, diseño, ciencias sociales y gestión, así como al jurado evaluador y mentores de **CIDE PUCP, DARS, PELCAN y FEPUC**.

### 1.2 Alcance del Sistema
**Troki** es una Aplicación Web Progresiva (*Progressive Web App* — **PWA**) diseñada para erradicar el descarte prematuro y la obsolescencia semestral de bienes universitarios (batas de laboratorio, libros, calculadoras científicas, instrumentos de dibujo y diseño, materiales de maquetas y accesorios) dentro del campus de la Pontificia Universidad Católica del Perú (~30,000 estudiantes).

El sistema reemplaza el uso de dinero fiduciario y la informalidad de las redes sociales por una **economía circular cerrada basada en Trokilines (TL)** que incorpora:
1. **Publicación Unitaria con Tasación Algorítmica Acotada (±15%) y Modo Solidario (0 TL):** Cada registro corresponde a un único artículo individual con vigencia de 30 días. En la modalidad de *Donación Solidaria (0 TL)* para cachimbos, el donante no recibe Trokilines (0 TL) en ningún momento del proceso, obteniendo únicamente reconocimiento de impacto ambiental y progreso para su Constancia RSU-DARS.
2. **Custodia temporal en garantía (*Escrow* de 72h) con Lista de Espera en Cola FIFO:** Garantiza liquidez atómica, evita el doble gasto y reasigna automáticamente el turno si una entrega no se concreta.
3. **Coordinación 100% Estructurada sin Texto Libre y Validación Presencial en Puntos Seguros (Tinkuy, CIA, Comedores):** Elimina el chat abierto y el envío de fotos en coordinación, empleando tarjetas cerradas de cita y botones de estado predefinidos (costo de infraestructura S/ 0 y cero riesgo de acoso o cobros ocultos en Soles). En el encuentro, combina *Check-in* en tótem físico (QR de estación + geocerca GPS a 50m) con un **Código QR Dinámico de entrega** (JWT efímero Ed25519 de 5 minutos), ejecutando penalizaciones automáticas (**-15 TL**) contra la inasistencia (*ghosting*).
4. **Gamificación RSU-DARS y Calculadora Científica PELCAN:** Cuantifica exclusivamente métricas ambientales y físicas verificables ($	ext{kg CO}_2	ext{e}$ evitados, masa en gramos de materia prima secundaria preservada y litros de agua virtual ahorrados, sin realizar estimaciones financieras en Soles), otorgando insignias escalonadas conducentes a **Constancias Oficiales de Voluntariado RSU** emitidas por la DARS.

**Fuera de alcance:** El sistema no maneja precios ni estimaciones de ahorro en moneda nacional (Soles/Dólares), no clasifica productos por cursos específicos, no envía alertas de búsqueda fuera de sesión y no incluye mensajería de texto libre entre usuarios.

### 1.3 Definiciones, Acrónimos y Abreviaturas
- **Troki / Trokear:** Nombre de la plataforma y verbo de acción comunitaria que designa el intercambio circular de bienes universitarios.
- **Trokilines (TL):** Unidad monetaria social interna, no convertible en dinero fiduciario, que mide el aporte circular dentro del campus.
- **Escrow (Depósito en Garantía):** Contrato digital que congela temporalmente los Trokilines del solicitante hasta que se verifica la entrega física mediante escaneo QR.
- **Cola FIFO (*First-In, First-Out*):** Lista de espera ordenada cronológicamente que asigna automáticamente la reserva al siguiente interesado si el turno actual caduca.
- **Punto Seguro:** Zona física oficial dentro del campus PUCP (ej. Tinkuy, CIA, Comedor Central) equipada con un tótem de verificación QR.
- **DARS:** Dirección Académica de Responsabilidad Social de la PUCP.
- **PELCAN:** Red Peruana de Ciclo de Vida y Ecología Industrial.
- **CIDE PUCP:** Centro de Innovación y Desarrollo Emprendedor de la PUCP.
- **FEPUC:** Federación de Estudiantes de la PUCP.

### 1.4 Referencias Normativas y Estándares
- **ISO/IEC/IEEE 29148:2018:** *Systems and software engineering — Life cycle processes — Requirements engineering*.
- **IEEE Computer Society:** *Guide to the Software Engineering Body of Knowledge (SWEBOK Guide V4.0)*.
- **Ley N.° 29733:** *Ley de Protección de Datos Personales del Perú y su Reglamento*.
- **Bases Oficiales:** *Quinto Reto de Innovación Ambiental PUCP (2026) — ODS 12 y ODS 13*.

---

## 2. Descripción General y Arquitectura del Sistema

### 2.1 Perspectiva del Producto y Diagrama de Contexto
Troki opera bajo una arquitectura *Serverless Cloud-Native* desacoplada, compuesta por un cliente **PWA en Next.js / React + Tailwind CSS** desplegado en **Vercel Edge Network** y un backend transaccional en **Supabase (PostgreSQL 16 con Row Level Security y Supabase Auth OIDC)**.

```mermaid
flowchart LR
    subgraph Actores["Actores de la Comunidad PUCP"]
        EST["Estudiante PUCP<br/>(Donante / Receptor / Cola FIFO)"]
        MOD["Moderador Estudiantil<br/>(FEPUC / Centros Federados)"]
        AUD["Auditor Institucional<br/>(DARS / PELCAN / CIDE)"]
    end

    subgraph PWA["Cliente Móvil y Kiosco (Vercel Edge)"]
        UI["PWA Next.js + Tailwind<br/>(Coordinación Estructurada Cero Texto Libre)"]
        CAM["Escáner WebRTC QR<br/>+ Geocerca GPS W3C"]
        KIOSK["Pantalla Pública Tinkuy/CIA<br/>(Kiosk Impact Dashboard)"]
    end

    subgraph Backend["Núcleo Transaccional (Supabase / PostgreSQL ACID)"]
        AUTH["Auth OIDC (@pucp.edu.pe)<br/>+ Políticas RLS"]
        VAL["Motor de Tasación Unitaria TL (±15%)<br/>y Modo Solidario 0 TL"]
        LEDGER["Libro Mayor Inmutable<br/>(Append-Only Hash-Chain TL)"]
        ESCROW["Motor Escrow 72h<br/>+ Cola FIFO Automática"]
        IMPACT["Motor ACV PELCAN (kg CO2e)<br/>+ Certificador RSU DARS"]
    end

    EST --> UI
    EST --> CAM
    MOD --> UI
    AUD --> UI
    UI --> AUTH
    UI --> VAL
    UI --> ESCROW
    CAM --> LEDGER
    LEDGER --> IMPACT
    IMPACT --> KIOSK
```

### 2.2 Clases de Usuarios y Características de Actores
| Código de Rol | Actor | Descripción Operativa y Privilegios en el Sistema |
| :--- | :--- | :--- |
| `ROLE_STUDENT` | **Estudiante PUCP (Regular / Cachimbo)** | Miembro activo autenticado con correo `@pucp.edu.pe`. Puede publicar artículos unitarios, recibir tasación en TL, reservar en Escrow, anotarse en Colas FIFO, agendar entregas mediante tarjetas estructuradas en Puntos Seguros, realizar Check-in en tótems, liquidar códigos QR y acumular insignias RSU. Si es ingresante (`is_freshman = true`), tiene prioridad de 48h en artículos de *Donación Solidaria (0 TL)*. |
| `ROLE_MODERATOR` | **Moderador Estudiantil (FEPUC / Centros Federados)** | Representante estudiantil acreditado. Gestiona la bandeja de moderación de artículos reportados, resuelve disputas de rechazo presencial o apelaciones de *Check-in* con base en evidencias fotográficas y GPS, y activa banners de campañas estacionales (*Semana del Desprendimiento Circular*). |
| `ROLE_AUDITOR` | **Auditor Institucional (DARS / PELCAN / CIDE)** | Autoridad académica o especialista ambiental. Supervisa la salud de circulación de los Trokilines (TL), actualiza los factores científicos de conversión de huella de carbono (PELCAN), exporta balances de flujo de materiales (MFA) y aprueba la emisión en lote de Constancias Oficiales de Voluntariado RSU (DARS). |

---

## 3. Especificación de Requerimientos Funcionales (110 RF)

Cada requerimiento funcional ha sido especificado cumpliendo los **9 criterios de calidad de la norma ISO/IEC/IEEE 29148:2018** (*Necesario, Sin ambigüedades, Consistente, Completo, Singular, Factible, Verificable, Trazable y Conforme*) bajo la sintaxis canónica:
> `El sistema DEBERÁ <acción en infinitivo> <objeto del requerimiento> cuando <condición de activación>.`

### 3.1.1 Módulo 1: Autenticación, Identidad Institucional y Gestión de Perfiles (AUTH)

#### `RF-AUTH-001`: Autenticación OAuth 2.0 restringida al dominio institucional PUCP
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ autenticar al usuario mediante el flujo OpenID Connect (Google OAuth 2.0) restringiendo el acceso exclusivamente a cuentas cuyo reclamo 'hd' (hosted domain) sea exactamente 'pucp.edu.pe' cuando se inicie sesión desde la PWA.
- **Entradas:** Token de identidad OIDC firmado por Google, parámetro 'hd=pucp.edu.pe', correo electrónico institucional.
- **Procesamiento y Reglas de Negocio:** Verifica la firma criptográfica RS256 del ID Token contra los certificados públicos de Google y comprueba que el dominio pertenezca a la PUCP.
- **Salidas y Efectos de Estado:** Sesión autenticada con JWT de acceso (vigencia 15 min) y Refresh Token en cookie HttpOnly; rechazo HTTP 403 si el dominio es externo.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-002`: Extracción y vinculación de código de matrícula universitario
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ extraer y vincular el código único de alumno de 8 dígitos asociado al perfil institucional cuando el usuario complete su primer registro en la plataforma.
- **Entradas:** Correo institucional '@pucp.edu.pe', código PUCP de 8 dígitos numéricos (ej. '20231458'), facultad seleccionada.
- **Procesamiento y Reglas de Negocio:** Valida el formato numérico de 8 dígitos, verifica unicidad en el índice único de la tabla 'users' y asocia la unidad académica correspondiente.
- **Salidas y Efectos de Estado:** Registro persistido en la tabla 'users' con identificador único e inmutable vinculado al código PUCP.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-003`: Asignación de rol inicial según padrón institucional
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ asignar por defecto el rol 'ROLE_STUDENT' a todo nuevo usuario registrado y elevar los permisos a 'ROLE_MODERATOR' o 'ROLE_AUDITOR' únicamente cuando el correo figure en la lista blanca firmada por FEPUC o DARS.
- **Entradas:** UUID de usuario, correo electrónico verificado, tabla de control de roles institucionales 'institutional_whitelist'.
- **Procesamiento y Reglas de Negocio:** Consulta la tabla 'institutional_whitelist' durante el aprovisionamiento del perfil y codifica los claims de rol dentro del JWT de sesión.
- **Salidas y Efectos de Estado:** Asignación de permisos RBAC (Role-Based Access Control) activa en políticas Row Level Security (RLS) de PostgreSQL.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-004`: Identificación de condición de ingresante (Cachimbo) para acceso solidario
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ etiquetar automáticamente el perfil del estudiante con el atributo 'is_freshman = true' cuando los primeros cuatro dígitos de su código PUCP correspondan al año lectivo en curso.
- **Entradas:** Código universitario de 8 dígitos, año calendario del servidor en zona horaria 'America/Lima'.
- **Procesamiento y Reglas de Negocio:** Extrae la subcadena de los dígitos 1 al 4 del código de alumno y la compara contra el año académico activo parametrizado por la DARS.
- **Salidas y Efectos de Estado:** Flag booleano 'is_freshman' activado en el perfil para habilitar el acceso prioritario al catálogo de 'Donación Solidaria a 0 TL'.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-005`: Aceptación criptográfica del Código de Ética y No Comercialización
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ exigir la aceptación expresa de la Declaración Jurada de No Lucro y Convivencia en Campus antes de habilitar cualquier operación de publicación o solicitud de artículos.
- **Entradas:** UUID del estudiante, hash SHA-256 de la versión vigente de los términos de uso, dirección IP y marca de tiempo UTC.
- **Procesamiento y Reglas de Negocio:** Registra el consentimiento informado junto con el hash del documento normativo en la tabla de auditoría 'consent_logs'.
- **Salidas y Efectos de Estado:** Habilitación del estado 'account_status = ACTIVE' y registro auditable de aceptación normativa.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-006`: Configuración de Unidad Académica (Facultad) y Categorías de Interés Circular
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al estudiante seleccionar su facultad actual (ej. EEGGCC, EEGGLL, FCI, Arquitectura, Arte, Gestión) y sus categorías de materiales de interés cuando edite sus preferencias de perfil.
- **Entradas:** Identificador de facultad, arreglo de identificadores de las 6 categorías oficiales del catálogo.
- **Procesamiento y Reglas de Negocio:** Valida que la facultad y categorías existan en los catálogos maestros del sistema y actualiza la tabla de preferencias 'user_category_interests'.
- **Salidas y Efectos de Estado:** Perfil de preferencias actualizado para personalizar el orden de presentación de artículos cuando el usuario ingrese a la plataforma.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-007`: Revocación inmediata de sesión y bloqueo por sanción disciplinaria
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ invalidar todos los tokens activos de un usuario y bloquear el acceso a su cuenta cuando un moderador o auditor registre una sanción por intento de cobro en dinero o fraude.
- **Entradas:** UUID del usuario infractor, identificador del auditor sancionador, motivo tipificado y evidencia adjunta.
- **Procesamiento y Reglas de Negocio:** Cambia el estado a 'SUSPENDED', revoca los refresh tokens en Supabase Auth y congela preventivamente su billetera de Trokilines.
- **Salidas y Efectos de Estado:** Cierre inmediato de sesiones abiertas y bloqueo de operaciones en la capa de base de datos vía RLS.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-008`: Visualización de tarjeta pública de reputación e impacto ecológico estudiantil
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar en el perfil público de cada estudiante su calificación promedio en estrellas, tasa de asistencia puntual a Puntos Seguros, nivel de insignia DARS y total de kg de CO2e evitados.
- **Entradas:** UUID del estudiante consultado.
- **Procesamiento y Reglas de Negocio:** Agrega desde vista materializada las métricas de intercambios completados, reseñas recibidas y huella ecológica acumulada.
- **Salidas y Efectos de Estado:** Objeto JSON de perfil público sin exponer datos sensibles (oculta número telefónico y correo completo).
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-009`: Gestión de privacidad y derecho de supresión de cuenta (Ley N.° 29733)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ anonimizar los datos personales identificables del estudiante manteniendo íntegro el historial contable de transacciones en Trokilines cuando el usuario solicite la baja definitiva de su cuenta y no posea reservas en Escrow activas.
- **Entradas:** Solicitud de baja autenticada, confirmación de segundo paso.
- **Procesamiento y Reglas de Negocio:** Verifica ausencia de compromisos en estado 'ESCROW_LOCKED', reemplaza nombre y correo por un hash irreversible y conserva los registros del ledger.
- **Salidas y Efectos de Estado:** Cuenta anonimizada conforme a la Ley de Protección de Datos Personales del Perú sin alterar la contabilidad circular.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-010`: Vinculación opcional de disponibilidad horaria en el campus
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al estudiante configurar su grilla semanal de bloques horarios disponibles dentro del campus San Miguel cuando actualice su perfil operativo.
- **Entradas:** Matriz de días (Lunes a Sábado) y franjas horarias de 1 hora entre las 08:00 y las 21:00 horas.
- **Procesamiento y Reglas de Negocio:** Valida la coherencia de los intervalos temporales y almacena la estructura en formato JSONB indexado en el perfil del usuario.
- **Salidas y Efectos de Estado:** Disponibilidad horaria guardada para resaltar cruces automáticos de agenda durante la coordinación de entregas.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

#### `RF-AUTH-011`: Protección contra ataques de fuerza bruta y abuso de sesiones
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ limitar las solicitudes de inicio de sesión y renovación de tokens a un máximo de 10 intentos por minuto por dirección IP cuando detecte peticiones fallidas consecutivas.
- **Entradas:** Dirección IP del cliente, huella de navegador (User-Agent), contador de intentos en ventana deslizante de 60 segundos.
- **Procesamiento y Reglas de Negocio:** Evalúa el contador en caché de borde (Rate Limiter); si supera el umbral, rechaza la petición antes de invocar la base de datos.
- **Salidas y Efectos de Estado:** Respuesta HTTP 429 (Too Many Requests) con cabecera 'Retry-After: 60' y alerta en el registro de seguridad.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `IdentityAuthService` | **Caso de Uso:** `UC-01`

### 3.1.2 Módulo 2: Publicación Asistida y Gestión de Catálogo de Artículos (CAT)

#### `RF-CAT-001`: Creación de publicación unitaria con ficha técnica estandarizada
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a cualquier estudiante activo publicar un artículo individual de uso académico o universitario especificando título, descripción detallada, categoría oficial, subcategoría y estado físico.
- **Entradas:** Título (10-100 caracteres), descripción (20-1000 caracteres), ID de categoría, ID de subcategoría, enum de estado ('EXCELENTE', 'BUENO', 'FUNCIONAL').
- **Procesamiento y Reglas de Negocio:** Valida la longitud de campos, filtra palabras prohibidas mediante diccionario de moderación y crea el registro con estado 'AVAILABLE'.
- **Salidas y Efectos de Estado:** Artículo publicado en el catálogo general e indexado para consulta inmediata.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-002`: Exigencia y validación de evidencia fotográfica multi-ángulo
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ exigir la carga de un mínimo de 3 y un máximo de 5 fotografías reales del artículo (vista frontal, vista posterior y detalle de estado) antes de permitir su publicación en el catálogo.
- **Entradas:** Archivos de imagen en formato JPEG, PNG o WebP con peso máximo de 5 MB por archivo.
- **Procesamiento y Reglas de Negocio:** Verifica el tipo MIME real mediante inspección de cabeceras binarias (magic numbers) y rechaza publicaciones con menos de 3 imágenes válidas.
- **Salidas y Efectos de Estado:** Imágenes validadas y asociadas al registro del artículo en el almacenamiento de objetos.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-003`: Compresión automática en cliente y eliminación de metadatos EXIF
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ comprimir las fotografías cargadas al formato WebP con resolución máxima de 1280x1280 píxeles y eliminar todos los metadatos EXIF de geolocalización privada cuando el usuario suba imágenes desde su dispositivo.
- **Entradas:** Buffer de imagen original capturada desde cámara o galería móvil.
- **Procesamiento y Reglas de Negocio:** Ejecuta redimensionamiento proporcional, recodificación WebP al 80% de calidad y limpieza de cabeceras EXIF antes de la transferencia al bucket.
- **Salidas y Efectos de Estado:** Archivo optimizado menor a 250 KB almacenado en la nube sin exponer coordenadas GPS privadas del estudiante.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-004`: Clasificación taxonómica en categorías circulares con factor ambiental
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ clasificar obligatoriamente cada artículo dentro de una de las 6 categorías oficiales del reto (1. Batas e Indumentaria de Laboratorio, 2. Libros y Material Bibliográfico, 3. Calculadoras y Electrónica Menor, 4. Instrumentos de Dibujo y Diseño, 5. Materiales de Maqueta y Arte, 6. Accesorios Universitarios) al momento del registro.
- **Entradas:** Identificador de categoría seleccionada por el donante.
- **Procesamiento y Reglas de Negocio:** Vincula el artículo con los parámetros técnicos de la categoría (valor base en TL, peso promedio en gramos y factor de emisión PELCAN en kg CO2e).
- **Salidas y Efectos de Estado:** Asociación relacional establecida entre el artículo, su tabla de tasación y su matriz de impacto ecológico.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-005`: Declaración jurada de operatividad e integridad del bien
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ requerir que el donante marque una casilla de verificación específica según la categoría (ej. 'Limpia, sin roturas ni manchas químicas' para batas; 'Pantalla y teclas 100% operativas' para calculadoras) cuando complete el formulario de oferta.
- **Entradas:** Checklist booleano de atributos de calidad según categoría del ítem.
- **Procesamiento y Reglas de Negocio:** Verifica que todos los criterios mínimos de seguridad e higiene estén marcados; rechaza el registro si el artículo representa un riesgo sanitario.
- **Salidas y Efectos de Estado:** Metadatos de condición física guardados como respaldo vinculante para la inspección presencial del receptor.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-006`: Edición restringida de artículos sin solicitudes activas
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al donante editar la descripción, fotografías o valor en Trokilines de su publicación únicamente cuando el artículo se encuentre en estado 'AVAILABLE' y no tenga reservas en Escrow ni cola de espera.
- **Entradas:** UUID del artículo, campos modificados, UUID del propietario.
- **Procesamiento y Reglas de Negocio:** Comprueba la propiedad del registro y verifica que 'status == AVAILABLE' y 'queue_count == 0' antes de aplicar la actualización.
- **Salidas y Efectos de Estado:** Publicación actualizada con registro de fecha de modificación; bloqueo HTTP 409 (Conflict) si ya está comprometida.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-007`: Pausa temporal y retiro voluntario de oferta disponible
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al donante pausar o retirar del catálogo un artículo propio cuando este no posea un proceso de entrega con Escrow bloqueado en curso.
- **Entradas:** UUID del artículo, acción solicitada ('PAUSE' o 'WITHDRAW').
- **Procesamiento y Reglas de Negocio:** Actualiza el estado del artículo a 'PAUSED' o 'WITHDRAWN' y lo excluye de los índices de búsqueda activa sin borrar su trazabilidad histórica.
- **Salidas y Efectos de Estado:** Artículo oculto del catálogo público de inmediato.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-008`: Detección y bloqueo de publicaciones duplicadas por huella visual y texto
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ impedir que un mismo usuario publique dos veces el mismo artículo en un intervalo menor a 7 días cuando detecte coincidencia mayor al 90% en el título o el mismo hash perceptivo (pHash) en las fotografías.
- **Entradas:** UUID del donante, título normalizado, hashes SHA-256/pHash de las imágenes subidas.
- **Procesamiento y Reglas de Negocio:** Compara los hashes contra las publicaciones activas o recientes del mismo usuario para evitar duplicidad de ofertas en el catálogo.
- **Salidas y Efectos de Estado:** Rechazo de la publicación duplicada con mensaje explicativo al usuario.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-009`: Especificación de atributos físicos estandarizados por subcategoría (Talla, Formato o Dimensión)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ solicitar atributos físicos específicos de compatibilidad (ej. Talla S/M/L/XL para batas e indumentaria; Formato A4/A3/A2 para tableros y carpetas; Idioma para textos) cuando el donante elija la subcategoría correspondiente.
- **Entradas:** ID de subcategoría, valor del atributo técnico seleccionado de lista desplegable cerrada.
- **Procesamiento y Reglas de Negocio:** Valida que el atributo corresponda al esquema de la subcategoría y lo almacena en el campo estructurado 'technical_specs'.
- **Salidas y Efectos de Estado:** Ficha de producto precisa que evita entregas fallidas por incompatibilidad de talla o tamaño.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-010`: Caducidad automática a los 30 días de inactividad
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ cambiar el estado de una publicación a 'EXPIRED_INACTIVE' cuando transcurran 30 días calendario sin recibir solicitudes ni confirmación de disponibilidad por parte del donante.
- **Entradas:** Fecha de última actualización de la publicación, tarea programada diaria (Cron Job).
- **Procesamiento y Reglas de Negocio:** Envía notificación preventiva al día 25; si el donante no renueva la vigencia con un clic antes del día 30, archiva automáticamente la oferta.
- **Salidas y Efectos de Estado:** Catálogo depurado garantizando que solo se muestren artículos con disponibilidad vigente en el mes actual.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

#### `RF-CAT-011`: Clonación rápida de ficha para re-circulación posterior ('Re-Trokear')
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a un estudiante que adquirió un artículo mediante Troki volver a publicarlo cuando termine de darle uso mediante un botón ('Re-Trokear artículo') precargando sus especificaciones técnicas.
- **Entradas:** UUID de la transacción histórica completada por el receptor actual, nuevas fotografías del estado actual.
- **Procesamiento y Reglas de Negocio:** Recupera la categoría, subcategoría y atributos físicos originales, exige fotos actualizadas del estado y vincula el ID del artículo padre.
- **Salidas y Efectos de Estado:** Nueva publicación creada con trazabilidad de linaje circular (contabilizando su 2da, 3ra o N-ésima vida útil en el campus).
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogManagementService` | **Caso de Uso:** `UC-02`

### 3.1.3 Módulo 3: Motor de Tasación Algorítmica en Trokilines y Modo Solidario (VAL)

#### `RF-VAL-001`: Cálculo automático del Valor Base en Trokilines (TL) por Categoría
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ determinar el valor base referencial en Trokilines (TL) consultando la matriz paramétrica oficial cuando el donante seleccione la categoría y subcategoría del artículo.
- **Entradas:** ID de categoría (ej. Batas: base 45 TL; Calculadoras: base 125 TL; Libros: base 45 TL; Instrumentos dibujo: base 35 TL; Maquetas: base 20 TL).
- **Procesamiento y Reglas de Negocio:** Recupera el parámetro 'base_tl_value' vigente en la tabla 'category_valuation_rules'.
- **Salidas y Efectos de Estado:** Valor base inicial en TL retornado al formulario de publicación en menos de 50 ms.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-002`: Ponderación del valor por factor de estado de conservación física
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ multiplicar el valor base de la categoría por el coeficiente de estado físico (1.00 para 'EXCELENTE', 0.80 para 'BUENO', 0.60 para 'FUNCIONAL') cuando el donante declare la condición del bien.
- **Entradas:** Valor base de categoría en TL, enum de estado de conservación seleccionado.
- **Procesamiento y Reglas de Negocio:** Calcula 'TL_sugerido = REDONDEAR(TL_base * Coeficiente_Estado)' asegurando siempre valores enteros positivos.
- **Salidas y Efectos de Estado:** Monto sugerido en Trokilines (TL) calculado de forma objetiva y transparente.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-003`: Restricción de ajuste manual acotada a la banda anti-inflación (±15%)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al donante ajustar el precio final del artículo únicamente dentro de un rango de ±15% respecto al valor sugerido por el algoritmo cuando desee personalizar su oferta.
- **Entradas:** Monto 'TL_sugerido', valor manual ingresado por el usuario 'TL_usuario'.
- **Procesamiento y Reglas de Negocio:** Calcula el límite inferior 'FLOOR(TL_sugerido * 0.85)' y el límite superior 'CEIL(TL_sugerido * 1.15)'; rechaza cualquier cifra fuera del intervalo.
- **Salidas y Efectos de Estado:** Precio final en TL validado y fijado sin permitir especulación ni inflación en la plataforma.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-004`: Habilitación del modo 'Donación Solidaria a 0 TL' para cachimbos y becados
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al donante marcar su publicación como 'Donación Solidaria (0 TL)' eximiendo al receptor de cualquier cobro en Trokilines cuando desee apoyar a ingresantes de primer ciclo o alumnos vulnerables.
- **Entradas:** Flag booleano 'is_solidarity_donation = true' activado por el donante al publicar.
- **Procesamiento y Reglas de Negocio:** Fija el precio de transferencia al receptor en 0 TL y restringe la solicitud prioritaria a usuarios con atributo 'is_freshman' o beca registrada durante las primeras 48 horas.
- **Salidas y Efectos de Estado:** Artículo publicado con etiqueta especial 'Solidario 0 TL' en el catálogo.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-005`: Exclusión absoluta de cobro o emisión de Trokilines en Donación Solidaria
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ garantizar que cuando un artículo sea publicado y entregado bajo la modalidad 'Donación Solidaria (0 TL)', el donante no reciba Trokilines (0 TL) en ningún momento del flujo (ni del receptor, ni del fondo institucional, ni por bono de Punto Seguro), otorgándole exclusivamente el cómputo de impacto ecológico y progreso hacia su Insignia y Constancia RSU-DARS.
- **Entradas:** Transacción con flag 'is_solidarity_donation = true', UUID del donante, UUID del receptor.
- **Procesamiento y Reglas de Negocio:** Omite cualquier asiento de abono de Trokilines a favor del donante al liquidar el QR y registra +1 entrega solidaria verificada en su historial RSU.
- **Salidas y Efectos de Estado:** Altruismo puro garantizado sin emisión inflacionaria de moneda social.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-006`: Restricción de publicación estrictamente unitaria (Prohibición de lotes o packs)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ exigir que cada publicación corresponda a un único artículo físico individual, bloqueando el registro de lotes, combos o paquetes múltiples.
- **Entradas:** Formulario de publicación y declaración de unidad física ('quantity == 1').
- **Procesamiento y Reglas de Negocio:** Valida que la oferta represente un solo objeto con su respectivo factor unitario de peso y huella de carbono PELCAN.
- **Salidas y Efectos de Estado:** Estandarización contable y ambiental exacta por cada unidad recirculada.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-007`: Validación de límites del tabulador oficial en base de datos (10 TL a 150 TL)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ validar mediante una restricción de integridad en la base de datos que toda publicación regular (no solidaria) se sitúe estrictamente entre el piso mínimo del tabulador (10 TL) y el techo máximo posible de la categoría superior con ajuste de +15% (150 TL).
- **Entradas:** Monto 'price_tl' calculado por el motor de tasación y bandera 'is_solidarity_donation'.
- **Procesamiento y Reglas de Negocio:** Aplica el constraint relacional 'CHECK ((is_solidarity_donation = true AND price_tl = 0) OR (is_solidarity_donation = false AND price_tl BETWEEN 10 AND 150))'.
- **Salidas y Efectos de Estado:** Blindaje a nivel de motor PostgreSQL contra alteraciones manuales o errores de parametrización.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-008`: Visualización de Equivalencia de Impacto Ecológico en la Ficha del Artículo
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar junto al valor en Trokilines (TL) los indicadores ambientales que se preservarán al reutilizar el artículo (kilogramos de CO2e evitados, gramos de materia prima virgen ahorrada y litros de agua virtual preservados según factores PELCAN).
- **Entradas:** ID de categoría del artículo, coeficientes ambientales vigentes en la tabla 'pelcan_impact_factors'.
- **Procesamiento y Reglas de Negocio:** Recupera las métricas ecológicas de la categoría y las renderiza en la tarjeta informativa del producto sin realizar estimaciones monetarias.
- **Salidas y Efectos de Estado:** Conciencia ambiental inmediata alineada con el ODS 12 y ODS 13 en cada decisión de intercambio.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-009`: Actualización paramétrica de valores base por el comité DARS/CIDE
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a los usuarios con rol 'ROLE_AUDITOR' actualizar los valores base en TL de cada categoría al inicio de cada semestre académico dentro de los límites del sistema (10 a 130 TL base) sin afectar los artículos que ya se encuentren en Escrow.
- **Entradas:** Tabla de nuevos valores base por categoría, justificación técnica de ajuste semestral.
- **Procesamiento y Reglas de Negocio:** Registra el cambio en la tabla de auditoría 'valuation_history' y aplica las nuevas tarifas únicamente a publicaciones creadas a partir de ese instante.
- **Salidas y Efectos de Estado:** Política monetaria ajustable dinámicamente sin necesidad de redesplegar el código fuente.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-010`: Ajuste automático sugerido (-10%) por cada ciclo adicional de reúso en Troki
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ reducir automáticamente en un 10% el valor base sugerido en TL cuando un artículo sea re-publicado ('Re-Trokeado') por segunda o tercera vez consecutiva dentro de la plataforma.
- **Entradas:** Contador de linaje circular 'lifecycle_generation' del artículo.
- **Procesamiento y Reglas de Negocio:** Si 'lifecycle_generation > 1', aplica un descuento suave del 10% por generación adicional hasta un piso mínimo del 60% del valor base de su categoría.
- **Salidas y Efectos de Estado:** Mayor accesibilidad en TL para bienes que continúan rotando en su 2da o 3ra vida útil.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

#### `RF-VAL-011`: Simulador interactivo de tasación previa para el estudiante
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ proveer una vista previa instantánea en el formulario de publicación donde el estudiante visualice el rango de Trokilines (TL) permitido para su artículo (o el puntaje RSU si elige Donación Solidaria a 0 TL) al seleccionar categoría y estado físico.
- **Entradas:** Categoría seleccionada, estado físico y modalidad (Intercambio en TL vs Donación Solidaria 0 TL).
- **Procesamiento y Reglas de Negocio:** Ejecuta en tiempo real la fórmula de tasación y muestra la banda exacta (mínimo, sugerido y máximo ±15%).
- **Salidas y Efectos de Estado:** Claridad inmediata para el donante antes de completar la carga fotográfica.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `TokenValuationEngine` | **Caso de Uso:** `UC-03`

### 3.1.4 Módulo 4: Búsqueda de Catálogo, Filtros de Material y Descubrimiento en Vivo (SRCH)

#### `RF-SRCH-001`: Búsqueda de texto completo tolerante a errores tipográficos y tildes
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ ejecutar búsquedas de texto completo (Full-Text Search con trigramas 'pg_trgm' e 'unaccent') sobre títulos, descripciones y subcategorías cuando el estudiante ingrese una consulta en la barra principal.
- **Entradas:** Cadena de búsqueda (2 a 80 caracteres), ej. 'bata laboratorio', 'escalimetro', 'calculadora casio'.
- **Procesamiento y Reglas de Negocio:** Normaliza el texto eliminando tildes, evalúa similitud léxica por trigramas en PostgreSQL y ordena los resultados por coincidencia y fecha.
- **Salidas y Efectos de Estado:** Listado de artículos activos coincidentes retornado en menos de 250 ms.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-002`: Filtrado multicriterio por Categoría, Subcategoría/Talla, Estado Físico y Rango de TL
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir combinar simultáneamente filtros de Categoría Oficial, Subcategoría/Atributo físico (ej. Talla M, Formato A3), Estado de Conservación, Punto Seguro de entrega y rango máximo de Trokilines (TL).
- **Entradas:** Parámetros de consulta query-string: 'category_id', 'subcategory_id', 'spec_attr', 'condition', 'safe_point_id', 'max_tl'.
- **Procesamiento y Reglas de Negocio:** Construye una consulta parametrizada sobre índices compuestos filtrando artículos activos en el catálogo.
- **Salidas y Efectos de Estado:** Conjunto de resultados filtrado con contador exacto de artículos disponibles.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-003`: Filtro rápido 'Me alcanza con mis Trokilines actuales'
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ ofrecer un interruptor de un solo toque que filtre el catálogo mostrando únicamente aquellos artículos cuyo valor en TL sea menor o igual al saldo disponible del estudiante autenticado.
- **Entradas:** Saldo disponible actual 'available_balance_tl' del usuario en sesión.
- **Procesamiento y Reglas de Negocio:** Aplica el predicado 'item.price_tl <= user.available_balance_tl' en la consulta del catálogo.
- **Salidas y Efectos de Estado:** Vista inmediata de artículos que el estudiante puede solicitar al instante.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-004`: Carrusel personalizado según Categorías de Interés del Estudiante
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar en la pantalla de inicio una sección destacada con los artículos disponibles en ese instante que pertenezcan a las categorías de interés seleccionadas por el estudiante en su perfil.
- **Entradas:** Arreglo 'user_category_interests' del estudiante en sesión.
- **Procesamiento y Reglas de Negocio:** Prioriza los artículos activos cuya categoría coincida con las preferencias del usuario y hayan sido publicados recientemente.
- **Salidas y Efectos de Estado:** Descubrimiento rápido de materiales relevantes al ingresar a la aplicación.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-005`: Visualización diferenciada de artículos disponibles vs en Lista de Espera
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar una insignia visual clara ('Disponible ahora' en verde o 'En reserva - Únete a la cola (N en espera)' en ámbar) en cada tarjeta del catálogo.
- **Entradas:** Estado actual del artículo ('AVAILABLE' vs 'RESERVED_ESCROW') y longitud actual de la cola FIFO.
- **Procesamiento y Reglas de Negocio:** Renderiza el estado operativo real de cada publicación para que el alumno decida si solicita uno libre o se anota en la cola de espera.
- **Salidas y Efectos de Estado:** Transparencia total sobre la disponibilidad de cada artículo en tiempo real.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-006`: Ordenamiento dinámico por novedad, menor valor en TL, impacto ambiental o proximidad horaria
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir ordenar los resultados de búsqueda por 'Más recientes', 'Menor valor en TL', 'Mayor impacto ecológico (kg CO2e)' o 'Mejor compatibilidad de horario en campus'.
- **Entradas:** Criterio de ordenamiento seleccionado ('CREATED_DESC', 'PRICE_ASC', 'CO2_DESC', 'SCHEDULE_MATCH').
- **Procesamiento y Reglas de Negocio:** Reordena el conjunto de resultados aplicando el índice correspondiente sin utilizar estimaciones monetarias.
- **Salidas y Efectos de Estado:** Lista ordenada según la prioridad de búsqueda del estudiante.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-007`: Consulta exclusiva del inventario activo en vivo al ingresar a la plataforma
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar únicamente los artículos que se encuentren activos en el catálogo en el instante en que el usuario ingresa a la plataforma, sin almacenar suscripciones de búsqueda ni enviar alertas externas sobre futuras publicaciones.
- **Entradas:** Petición de carga de catálogo en sesión activa.
- **Procesamiento y Reglas de Negocio:** Consulta en tiempo real los registros con 'status IN (AVAILABLE, RESERVED_ESCROW)' y 'expires_at > now()', prescindiendo de colas de notificación por palabras clave.
- **Salidas y Efectos de Estado:** Experiencia de exploración limpia, bajo demanda y libre de spam de notificaciones.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-008`: Sección exclusiva de 'Donaciones Solidarias (0 TL)' para Cachimbos
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ presentar una pestaña dedicada a los artículos publicados a 0 TL, habilitando el botón de solicitud prioritaria para los estudiantes con condición verificada de ingresante o becado.
- **Entradas:** Atributo 'is_freshman' del usuario, listado de artículos activos con 'price_tl == 0'.
- **Procesamiento y Reglas de Negocio:** Filtra las ofertas solidarias vigentes y valida la elegibilidad del solicitante durante la ventana de prioridad de 48 horas.
- **Salidas y Efectos de Estado:** Canal directo de apoyo comunitario para los nuevos estudiantes de la universidad.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-009`: Carga progresiva por bloques de 12 artículos (Desplazamiento Infinito)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ cargar el catálogo en bloques sucesivos de 12 artículos a medida que el estudiante se desplace hacia abajo en la pantalla móvil ('Infinite Scroll').
- **Entradas:** Identificador y fecha del último artículo visible en pantalla, tamaño de bloque fijo (12 unidades).
- **Procesamiento y Reglas de Negocio:** Solicita al servidor el siguiente lote de 12 artículos anteriores al último elemento renderizado, evitando recargar toda la página.
- **Salidas y Efectos de Estado:** Navegación fluida y rápida con bajo consumo de datos móviles.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-010`: Lista de artículos marcados como Favoritos durante la navegación
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al estudiante guardar artículos activos en una lista personal de 'Favoritos' para revisarlos o compararlos mientras navega en la plataforma.
- **Entradas:** UUID del usuario, UUID del artículo marcado.
- **Procesamiento y Reglas de Negocio:** Persiste la relación en la tabla 'user_favorites' y muestra en tiempo real si el artículo sigue disponible o ya fue trokeado.
- **Salidas y Efectos de Estado:** Acceso rápido a los artículos preseleccionados por el estudiante.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

#### `RF-SRCH-011`: Visualización de Punto Seguro preferido del donante en la tarjeta del producto
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ indicar en la vista previa del artículo cuál es el Punto Seguro del campus preferido por el donante (ej. 'Entrega preferida: Tinkuy' o 'CIA') para facilitar la decisión logística del receptor.
- **Entradas:** Puntos Seguros seleccionados por el donante al publicar.
- **Procesamiento y Reglas de Negocio:** Muestra la etiqueta de ubicación dentro del campus en la tarjeta resumen del catálogo.
- **Salidas y Efectos de Estado:** Reducción de fricciones de coordinación geográfica dentro del campus.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `CatalogDiscoveryService` | **Caso de Uso:** `UC-04`

### 3.1.5 Módulo 5: Billetera Digital de Trokilines (TL), Ledger Contable y Política Monetaria (WAL)

#### `RF-WAL-001`: Creación automática de Billetera en Trokilines (TL) al aprovisionar cuenta
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ crear automáticamente una billetera digital única denominada en Trokilines (símbolo: TL) con saldo disponible, saldo en garantía (Escrow) y saldo total cuando el estudiante valide su cuenta institucional.
- **Entradas:** UUID del nuevo estudiante verificado.
- **Procesamiento y Reglas de Negocio:** Inserta el registro inicial en la tabla 'wallets' dentro de la misma transacción de base de datos del registro de usuario.
- **Salidas y Efectos de Estado:** Billetera activa e inicializada lista para recibir el bono semilla.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-002`: Acreditación única e irrepetible del Bono Semilla de Bienvenida (+50 TL)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ abonar por única vez 50 Trokilines (+50 TL) por concepto de 'BONO_SEMILLA_BIENVENIDA' cuando el estudiante complete su registro y acepte el código de ética por primera vez.
- **Entradas:** UUID del estudiante, código PUCP único de 8 dígitos.
- **Procesamiento y Reglas de Negocio:** Verifica en el registro histórico 'seed_bonus_registry' que dicho código de alumno nunca haya recibido el bono (incluso si cerró y reabrió cuenta) y acredita 50 TL.
- **Salidas y Efectos de Estado:** Saldo disponible incrementado a 50 TL y asiento contable inmutable registrado en el ledger.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-003`: Registro contable de doble partida en libro mayor inmutable (Append-Only Ledger)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ registrar todo movimiento de Trokilines (emisión, bloqueo en Escrow, liberación, transferencia P2P, bono de Punto Seguro o penalidad) como un asiento de doble partida en una tabla 'ledger_entries' de solo adición (append-only).
- **Entradas:** Cuenta origen, cuenta destino, monto en TL, tipo de operación, ID de transacción de referencia, firma hash del asiento previo.
- **Procesamiento y Reglas de Negocio:** Prohíbe sentencias UPDATE o DELETE sobre 'ledger_entries' mediante triggers de PostgreSQL; calcula que la suma de débitos y créditos sea exactamente cero.
- **Salidas y Efectos de Estado:** Trazabilidad contable 100% auditable y a prueba de manipulación de saldos.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-004`: Separación estricta entre Saldo Disponible y Saldo Retenido en Garantía (Escrow)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mantener separados en todo momento el 'available_balance_tl' (disponible para nuevas solicitudes) y el 'escrow_locked_tl' (comprometido en reservas activas) dentro de la billetera del usuario.
- **Entradas:** Consultas y mutaciones sobre la tabla 'wallets'.
- **Procesamiento y Reglas de Negocio:** Garantiza la invariante matemática 'total_balance_tl = available_balance_tl + escrow_locked_tl' con restricción 'CHECK (available_balance_tl >= 0 AND escrow_locked_tl >= 0)'.
- **Salidas y Efectos de Estado:** Imposibilidad técnica de doble gasto (double-spending) de Trokilines en múltiples artículos simultáneos.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-005`: Consulta de historial detallado de movimientos y extracto en TL
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar al estudiante el historial cronológico de todas sus transacciones en Trokilines indicando fecha, hora, concepto, contraparte, artículo involucrado y saldo resultante.
- **Entradas:** UUID de la billetera del estudiante autenticado, filtros de fecha o tipo de movimiento.
- **Procesamiento y Reglas de Negocio:** Consulta los asientos del ledger vinculados a la billetera ordenados de forma descendente por marca de tiempo.
- **Salidas y Efectos de Estado:** Estado de cuenta claro y transparente accesible desde la sección 'Mi Billetera TL'.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-006`: Emisión de Bono de Punto Seguro (+5 TL) exclusiva para intercambios regulares en TL
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ emitir y acreditar 5 Trokilines (+5 TL) adicionales tanto al donante como al receptor únicamente cuando se liquide con Check-in en Punto Seguro un intercambio regular ('price_tl > 0'); cuando el artículo sea una 'Donación Solidaria (0 TL)', el donante no recibirá ningún bono en TL en estricto cumplimiento de la regla de gratuidad solidaria.
- **Entradas:** ID de transacción liquidada con flag 'verified_safe_point = true', 'is_solidarity_donation', UUID donante, UUID receptor.
- **Procesamiento y Reglas de Negocio:** Verifica 'is_solidarity_donation == false' antes de emitir los +5 TL hacia el donante desde la cuenta 'TESORERIA_DARS_TL'.
- **Salidas y Efectos de Estado:** Cumplimiento estricto de que el donante solidario nunca recibe TL bajo ningún concepto.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-007`: Aplicación de multiplicador de recompensa por Nivel de Insignia DARS en intercambios regulares
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ aplicar automáticamente el multiplicador de bonificación (x1.1 en Nivel 2 'Guardián', x1.2 en Nivel 3 'Embajador', x1.3 en Nivel 4 'Héroe') sobre los Trokilines ganados por el donante al entregar un artículo de intercambio regular ('price_tl > 0').
- **Entradas:** Monto del artículo 'price_tl > 0', nivel de insignia actual del donante.
- **Procesamiento y Reglas de Negocio:** Calcula el excedente bonificado 'ROUND(price_tl * (multiplier - 1))' y lo acredita desde la reserva comunitaria al liquidar la entrega.
- **Salidas y Efectos de Estado:** Recompensa progresiva que premia la recurrencia de los usuarios activos en intercambios regulares.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-008`: Ejecución de penalidad en Trokilines (-15 TL) por inasistencia comprobada (Ghosting)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ debitar 15 Trokilines (-15 TL) de la billetera del usuario infractor y transferir 5 TL de compensación al usuario afectado cuando se confirme un incumplimiento de cita con Check-in en Punto Seguro.
- **Entradas:** Reporte automático de expiración de ventana de encuentro con Check-in unilateral verificado.
- **Procesamiento y Reglas de Negocio:** Descuenta 15 TL del infractor (registrando deuda deducible de futuros ingresos si su saldo disponible es menor a 15 TL) y abona 5 TL al estudiante que sí asistió.
- **Salidas y Efectos de Estado:** Sanción automática ejecutada y compensación inmediata por el tiempo perdido del alumno puntual.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-009`: Prohibición de transferencias libres de TL sin artículo subyacente (Anti-Mercado Negro)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ impedir cualquier transferencia directa de Trokilines (TL) de persona a persona que no esté vinculada a la entrega física verificada por QR de un artículo del catálogo.
- **Entradas:** Solicitudes al motor de transferencias del servicio de billetera.
- **Procesamiento y Reglas de Negocio:** Exige como clave foránea obligatoria un 'escrow_transaction_id' con estado 'QR_VERIFIED' para autorizar cualquier movimiento P2P de Trokilines.
- **Salidas y Efectos de Estado:** Prevención absoluta de compra/venta especulativa de Trokilines por fuera de la app.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-010`: Aviso de saldo acumulado para estimular la circulación de Trokilines
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar un aviso en pantalla al estudiante cuya billetera supere los 400 TL acumulados sin solicitar artículos durante más de 60 días, invitándolo a adquirir materiales del catálogo.
- **Entradas:** Saldo disponible > 400 TL al iniciar sesión, fecha de última adquisición > 60 días.
- **Procesamiento y Reglas de Negocio:** Evalúa la condición durante el inicio de sesión y destaca el filtro 'Me alcanza con mis TL actuales'.
- **Salidas y Efectos de Estado:** Estímulo conductual para mantener los Trokilines en movimiento dentro del campus.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

#### `RF-WAL-011`: Verificación diaria de integridad criptográfica del suministro total de Trokilines
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ ejecutar una auditoría automatizada cada 24 horas comprobando que la suma de los saldos de todas las billeteras coincida exactamente con el balance neto histórico del libro mayor ('ledger_entries').
- **Entradas:** Tabla 'wallets' completa y tabla 'ledger_entries' completa.
- **Procesamiento y Reglas de Negocio:** Compara 'SUM(available_balance_tl + escrow_locked_tl)' contra la suma algebraica del ledger; si detecta discrepancia != 0, emite alerta crítica a los auditores.
- **Salidas y Efectos de Estado:** Reporte diario de solvencia e integridad contable del ecosistema Troki.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `TrokilinesLedgerService` | **Caso de Uso:** `UC-05`

### 3.1.6 Módulo 6: Motor de Reserva, Custodia en Garantía (Escrow) y Cola FIFO (ESC)

#### `RF-ESC-001`: Reserva instantánea y bloqueo atómico en Escrow para el primer solicitante
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ cambiar el estado del artículo a 'RESERVED_ESCROW' y congelar de forma atómica los Trokilines (TL) requeridos en la cuenta de garantía cuando el primer estudiante con saldo suficiente presione 'Trokear Artículo'.
- **Entradas:** UUID del artículo disponible, UUID del estudiante solicitante, precio del artículo en TL.
- **Procesamiento y Reglas de Negocio:** Inicia una transacción ACID con aislamiento 'SERIALIZABLE' (o bloqueo 'SELECT FOR UPDATE'), resta 'price_tl' de 'available_balance_tl', lo suma a 'escrow_locked_tl' y crea el contrato Escrow.
- **Salidas y Efectos de Estado:** Contrato de custodia activo con temporizador de 72 horas y artículo reservado para el solicitante.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-002`: Validación previa de saldo suficiente y ausencia de deudas por penalidad
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ rechazar cualquier intento de reserva o ingreso a la Lista de Espera cuando el saldo disponible del estudiante sea inferior al valor en TL del artículo o posea una deuda pendiente por inasistencia.
- **Entradas:** Saldo disponible 'available_balance_tl' del usuario, valor 'price_tl' del artículo.
- **Procesamiento y Reglas de Negocio:** Comprueba 'available_balance_tl >= price_tl' y 'account_status == ACTIVE' antes de abrir el contrato de reserva.
- **Salidas y Efectos de Estado:** Rechazo HTTP 422 (Unprocessable Entity) indicando cuántos Trokilines le faltan al usuario.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-003`: Encolamiento FIFO en Lista de Espera cuando el artículo ya está reservado
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a hasta 5 estudiantes adicionales inscribirse en una Cola FIFO ('First-In, First-Out') de espera cuando intenten solicitar un artículo que ya se encuentra en estado 'RESERVED_ESCROW'.
- **Entradas:** UUID del artículo reservado, UUID del estudiante interesado con saldo suficiente en el momento de anotarse.
- **Procesamiento y Reglas de Negocio:** Registra al usuario en la tabla 'item_waitlist_queue' con su posición secuencial ('position = 1..5') y marca de tiempo exacta, sin congelar aún sus TL.
- **Salidas y Efectos de Estado:** Posición confirmada en la Lista de Espera visible para el estudiante.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-004`: Temporizador de caducidad de 72 horas para concretar la entrega en Escrow
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ asignar un plazo máximo improrrogable de 72 horas a todo nuevo contrato de Escrow para que donante y receptor concreten la entrega presencial en el campus.
- **Entradas:** Marca de tiempo de creación del contrato 'created_at', plazo 'expires_at = created_at + 72 hours'.
- **Procesamiento y Reglas de Negocio:** Monitorea mediante un worker programado los contratos próximos a vencer, emitiendo alertas operativas a las 48h y 66h.
- **Salidas y Efectos de Estado:** Liberación automática del compromiso si se supera la hora 72 sin liquidación QR.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-005`: Reasignación automática al siguiente en la Cola FIFO tras expiración o cancelación
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ devolver los Trokilines congelados al solicitante original y asignar automáticamente la reserva en Escrow al siguiente estudiante en la Cola FIFO que posea saldo disponible cuando expire el plazo de 72h o se cancele la solicitud.
- **Entradas:** Evento de expiración o cancelación del contrato Escrow activo, registros ordenados de 'item_waitlist_queue'.
- **Procesamiento y Reglas de Negocio:** Itera en orden FIFO sobre la cola de espera; al primer candidato con 'available_balance_tl >= price_tl', le congela los TL, le abre un nuevo Escrow de 72h y actualiza su estado.
- **Salidas y Efectos de Estado:** Continuidad automática del flujo de reúso sin que el donante tenga que volver a publicar el artículo.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-006`: Cancelación libre de penalidad con más de 6 horas de anticipación a la cita
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al receptor o al donante cancelar una reserva en Escrow sin sufrir descuento de Trokilines ni pérdida de reputación cuando la cancelación se ejecute antes de pactar cita o con más de 6 horas de antelación al encuentro.
- **Entradas:** UUID del contrato Escrow, marca de tiempo actual vs hora de cita agendada.
- **Procesamiento y Reglas de Negocio:** Verifica 'now() < scheduled_meeting_time - 6 hours', descongela los TL devolviéndolos a 'available_balance_tl' y promueve al siguiente en la Cola FIFO.
- **Salidas y Efectos de Estado:** Reembolso inmediato del 100% de los TL retenidos en Escrow.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-007`: Penalización moderada (-5 TL) por cancelación tardía unilateral
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ aplicar un cargo de 5 Trokilines (-5 TL) cuando un usuario cancele unilateralmente una entrega dentro de las 6 horas previas a la cita ya confirmada por ambas partes.
- **Entradas:** Solicitud de cancelación con 'now() >= scheduled_meeting_time - 6 hours', UUID del actor que cancela.
- **Procesamiento y Reglas de Negocio:** Debita 5 TL al actor que cancela tardíamente, abona esos 5 TL a la contraparte perjudicada y libera el resto del Escrow al siguiente de la cola.
- **Salidas y Efectos de Estado:** Desincentivo efectivo contra cancelaciones de último minuto.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-008`: Límite máximo de 3 reservas simultáneas en Escrow por estudiante
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ impedir que un mismo estudiante mantenga más de 3 contratos de Escrow activos como receptor al mismo tiempo para evitar el acaparamiento de materiales.
- **Entradas:** UUID del estudiante solicitante, conteo de contratos en estado 'ESCROW_LOCKED'.
- **Procesamiento y Reglas de Negocio:** Evalúa 'COUNT(*) WHERE buyer_id = :uid AND status = ESCROW_LOCKED'; si es igual a 3, bloquea nuevas solicitudes hasta que liquide o libere una.
- **Salidas y Efectos de Estado:** Distribución equitativa de materiales entre la comunidad estudiantil.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-009`: Prohibición de auto-solicitud y validación de partes distintas
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ bloquear cualquier solicitud de reserva o encolamiento cuando el UUID del solicitante coincida con el UUID del donante propietario del artículo.
- **Entradas:** UUID del donante ('seller_id'), UUID del solicitante ('buyer_id').
- **Procesamiento y Reglas de Negocio:** Valida a nivel de servicio y mediante constraint en base de datos 'CHECK (seller_id <> buyer_id)'.
- **Salidas y Efectos de Estado:** Rechazo inmediato de auto-transacciones.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-010`: Extensión única de 24 horas por cierre imprevisto del campus
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir extender por única vez el vencimiento del Escrow en 24 horas adicionales cuando ambos estudiantes confirmen la postergación estructurada o la DARS declare día no laborable en el campus.
- **Entradas:** Solicitud de prórroga aceptada por contraparte o flag institucional 'campus_closed_override'.
- **Procesamiento y Reglas de Negocio:** Incrementa 'expires_at' en 24 horas y actualiza el estado del agendamiento sin penalizar a ninguno de los usuarios.
- **Salidas y Efectos de Estado:** Flexibilidad operativa ante feriados o contingencias universitarias.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

#### `RF-ESC-011`: Retiro voluntario de la Lista de Espera FIFO en cualquier momento
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a cualquier estudiante anotado en la Cola FIFO de un artículo retirarse de la lista con un clic sin costo ni penalidad antes de que se le asigne el turno de Escrow.
- **Entradas:** UUID del estudiante en espera, UUID del artículo.
- **Procesamiento y Reglas de Negocio:** Elimina el registro de 'item_waitlist_queue' y recalcula los números de orden de los estudiantes posteriores en la cola.
- **Salidas y Efectos de Estado:** Actualización inmediata de las posiciones en la cola de espera.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `EscrowQueueEngine` | **Caso de Uso:** `UC-06`

### 3.1.7 Módulo 7: Coordinación Estructurada de Encuentros sin Texto Libre y Puntos Seguros (MEET)

#### `RF-MEET-001`: Apertura de Panel de Coordinación Estructurada (Cero Texto Libre) al activar Escrow
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ habilitar un Panel de Coordinación Estructurada basado exclusivamente en tarjetas interactivas y botones de opción cerrada entre el donante y el receptor actual en cuanto el contrato de Escrow quede constituido.
- **Entradas:** ID del contrato Escrow activo, UUID del donante, UUID del receptor.
- **Procesamiento y Reglas de Negocio:** Inicializa el estado de coordinación en la tabla 'meeting_schedules' sin habilitar cajas de texto libre ni envío de archivos multimedia entre las partes.
- **Salidas y Efectos de Estado:** Coordinación 100% guiada, segura, de costo operativo nulo y libre de riesgos de acoso o regateo.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-002`: Catálogo interactivo de Puntos Seguros Oficiales dentro del Campus PUCP
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ presentar en el panel de coordinación un selector cerrado con los Puntos Seguros Oficiales autorizados (1. Tinkuy Plaza Central, 2. Complejo de Innovación Académica - CIA Piso 1, 3. Comedor Central, 4. Jardines de EEGGCC, 5. Módulo DARS) con sus coordenadas GPS y fotografía institucional de referencia.
- **Entradas:** Consulta al catálogo georreferenciado 'campus_safe_points'.
- **Procesamiento y Reglas de Negocio:** Muestra el mapa del campus San Miguel con los puntos oficiales donde se ubican los tótems físicos de verificación.
- **Salidas y Efectos de Estado:** Selección estandarizada y segura del punto de entrega dentro de la universidad.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-003`: Propuesta y confirmación mediante Tarjeta Estructurada de Cita (Lugar, Fecha y Hora)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir que cualquiera de las dos partes envíe una 'Tarjeta de Propuesta de Cita' seleccionando de listas desplegables el Punto Seguro, el día y el bloque horario (de 08:00 a 21:00 en intervalos de 15 min) para que la contraparte pulse 'Aceptar Cita' o 'Proponer Otro Horario'.
- **Entradas:** ID del Punto Seguro, fecha y hora seleccionada dentro de las 72h de vigencia del Escrow.
- **Procesamiento y Reglas de Negocio:** Registra la propuesta en 'meeting_schedules'; cuando la contraparte pulsa 'Aceptar Cita', cambia el estado a 'MEETING_CONFIRMED'.
- **Salidas y Efectos de Estado:** Cita formalmente pactada mediante controles cerrados que activa las reglas de Check-in.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-004`: Resaltado automático de franjas horarias compatibles en el campus
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ destacar en color verde los bloques horarios en los que coincidan las grillas de disponibilidad declaradas por el donante y el receptor al abrir el selector de agendamiento.
- **Entradas:** Matrices JSONB de disponibilidad horaria de ambos estudiantes.
- **Procesamiento y Reglas de Negocio:** Calcula la intersección de conjuntos horarios entre lunes y sábado y presenta las mejores opciones de encuentro al principio de la lista.
- **Salidas y Efectos de Estado:** Agendamiento rápido en menos de 20 segundos sin necesidad de conversar.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-005`: Bloqueo arquitectónico de entrada de texto libre para erradicar cobros en Soles y acoso
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ prescindir por completo de campos de entrada de texto abierto ('input text' / 'textarea') en el módulo de encuentro, restringiendo toda comunicación a eventos tipificados de máquina de estados.
- **Entradas:** Peticiones POST al endpoint '/api/v1/meetings/events' validadas contra un enumerado cerrado de códigos de acción.
- **Procesamiento y Reglas de Negocio:** Rechaza cualquier payload que contenga cadenas arbitrarias fuera del catálogo de estados permitidos ('PROPOSE_SLOT', 'ACCEPT_SLOT', 'STATUS_ON_WAY', 'STATUS_AT_TOTEM', 'STATUS_DELAY_5M').
- **Salidas y Efectos de Estado:** Imposibilidad técnica absoluta de intercambiar números de Yape/Plin, teléfonos personales o mensajes ofensivos.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-006`: Botones de estado predefinidos en tiempo real durante la ventana de encuentro
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ habilitar 4 botones de aviso rápido de un solo toque ('Estoy en camino', 'Ya estoy junto al tótem de Troki', 'Me demoro 5 minutos', 'Esperando inspección') durante los 30 minutos previos a la cita pactada.
- **Entradas:** Código de estado predefinido pulsado por el estudiante.
- **Procesamiento y Reglas de Negocio:** Registra el cambio de estado con marca de tiempo del servidor y actualiza el indicador visual en la pantalla de la contraparte.
- **Salidas y Efectos de Estado:** Coordinación puntual en campo sin exponer datos privados ni usar mensajería abierta.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-007`: Cierre inmediato del panel de coordinación tras liquidar o cancelar el Escrow
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ desactivar todos los controles interactivos del panel de encuentro pasando el registro a estado histórico cerrado inmediatamente después de que se escanee el QR de entrega o se cancele la reserva.
- **Entradas:** Cambio de estado del contrato Escrow a 'COMPLETED' o 'CANCELLED'.
- **Procesamiento y Reglas de Negocio:** Actualiza el estado de 'meeting_schedules' a 'ARCHIVED' bloqueando cualquier interacción posterior.
- **Salidas y Efectos de Estado:** Finalización limpia del vínculo operativo entre ambos estudiantes.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-008`: Recordatorio automático 30 minutos antes del encuentro en el campus
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ enviar una notificación crítica a ambos estudiantes exactamente 30 minutos antes de la hora pactada recordando el Punto Seguro acordado y la penalidad de -15 TL por inasistencia.
- **Entradas:** Citas en estado 'MEETING_CONFIRMED' cuya hora de inicio sea 'now() + 30 minutes'.
- **Procesamiento y Reglas de Negocio:** Dispara notificación Web Push y correo institucional breve con enlace directo a la pantalla de Check-in y QR.
- **Salidas y Efectos de Estado:** Reducción drástica de olvidos involuntarios entre clases.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-009`: Solicitud estructurada de reprogramación de cita por única vez
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir modificar por única vez la hora o el Punto Seguro de una cita confirmada cuando una parte seleccione un nuevo bloque horario del calendario y la otra lo acepte al menos 1 hora antes del encuentro original.
- **Entradas:** Nueva fecha/hora seleccionada dentro del límite de 72h del Escrow, confirmación con un clic de la contraparte.
- **Procesamiento y Reglas de Negocio:** Actualiza el registro 'meeting_schedules' sin aplicar sanciones y recalcula los recordatorios programados.
- **Salidas y Efectos de Estado:** Flexibilidad ordenada ante imprevistos académicos.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-010`: Selector estructurado de distintivo visual de vestimenta para reconocimiento en el Punto Seguro
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a cada estudiante seleccionar de dos listas desplegables cerradas su prenda superior y color (ej. 'Polera / Casaca / Polo / Camisa' + 'Azul / Negro / Blanco / Rojo / Verde / Gris') durante los 15 minutos previos a la cita para identificarse fácilmente junto al tótem sin subir fotografías.
- **Entradas:** Enum de tipo de prenda y enum de color seleccionados por el estudiante.
- **Procesamiento y Reglas de Negocio:** Muestra en la tarjeta del encuentro la etiqueta estructurada (ej. 'Donante junto al tótem: Casaca Azul y Mochila Negra').
- **Salidas y Efectos de Estado:** Reconocimiento visual inmediato en zonas concurridas con cero almacenamiento de imágenes.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

#### `RF-MEET-011`: Botón de reporte de incidente presencial desde el panel de encuentro
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ incluir un botón de alerta ('Reportar incidente en el encuentro') con motivos tipificados cerrados que congele preventivamente el plazo del Escrow y derive el caso a los moderadores FEPUC/DARS.
- **Entradas:** Código de motivo seleccionado de lista cerrada (ej. 'Intento de cobro verbal en efectivo', 'Conducta inapropiada', 'Tótem inaccesible').
- **Procesamiento y Reglas de Negocio:** Pausa el temporizador de expiración, marca el contrato en 'DISPUTE_REVIEW' y adjunta la bitácora de eventos y tiempos de Check-in.
- **Salidas y Efectos de Estado:** Respaldo institucional inmediato ante anomalías en el encuentro físico.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `StructuredCoordinationService` | **Caso de Uso:** `UC-07`

### 3.1.8 Módulo 8: Validación Presencial por QR Dinámico, Check-in en Tótem y Anti-Ghosting (QR)

#### `RF-QR-001`: Check-in presencial en Tótem del Punto Seguro combinando QR de estación y Geocerca GPS (50m)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ registrar la asistencia puntual ('Check-in Verificado') de un estudiante cuando escanee el código QR físico del tótem del Punto Seguro y su navegador confirme coordenadas GPS a menos de 50 metros del punto dentro de la ventana de cita (-15 min a +20 min).
- **Entradas:** Payload firmado del QR del tótem, coordenadas GPS del dispositivo (latitud, longitud, precisión), hora del servidor.
- **Procesamiento y Reglas de Negocio:** Calcula la distancia ortodrómica (fórmula de Haversine) entre el dispositivo y la coordenada oficial del Punto Seguro; si es <= 50 metros, marca 'checked_in_at = now()'.
- **Salidas y Efectos de Estado:** Asistencia física comprobada que habilita el bono de +5 TL (en intercambios regulares) y protege al estudiante frente a inasistencias de la contraparte.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-002`: Modo de contingencia de Check-in cuando el GPS tenga baja señal en interiores techados
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ validar el Check-in en el Punto Seguro mediante la lectura en vivo del QR del tótem desde el flujo de cámara WebRTC cuando la señal GPS interior (ej. primer piso techado del CIA) presente una incertidumbre mayor a 50 metros.
- **Entradas:** Lectura directa desde stream de video de cámara en tiempo real del código QR del tótem sin permitir carga desde galería.
- **Procesamiento y Reglas de Negocio:** Verifica el identificador criptográfico del tótem y la firma de sesión de cámara activa.
- **Salidas y Efectos de Estado:** Validación confiable de presencia en interiores de pabellones.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-003`: Generación de Código QR Dinámico de Entrega (JWT efímero de 5 minutos)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ generar en la pantalla del donante un Código QR Dinámico que codifique un JSON Web Token (JWT) firmado con algoritmo EdDSA (Ed25519) y tiempo de vida estricto de 300 segundos cuando presione 'Mostrar QR de Entrega'.
- **Entradas:** ID del contrato Escrow, UUID del donante, nonce aleatorio criptográfico de 128 bits, timestamp de expiración ('exp = now + 300s').
- **Procesamiento y Reglas de Negocio:** Firma el payload en el servidor, almacena el 'nonce' en caché con TTL de 5 minutos y renderiza el gráfico QR de alto contraste en la pantalla del donante.
- **Salidas y Efectos de Estado:** Código QR único, infalsificable y resistente a ataques de repetición por captura de pantalla.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-004`: Renovación automática del QR Dinámico cada 5 minutos mientras la vista permanezca abierta
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ invalidar el nonce anterior y regenerar automáticamente un nuevo Código QR Dinámico cuando el contador regresivo de 5 minutos llegue a cero sin haber sido escaneado.
- **Entradas:** Evento de expiración del temporizador en el cliente del donante.
- **Procesamiento y Reglas de Negocio:** Solicita un nuevo token efímero al endpoint '/api/v1/qr-validation/refresh' anulando inmediatamente el código previo.
- **Salidas y Efectos de Estado:** Seguridad continua durante la inspección física del artículo.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-005`: Escaneo del QR desde el navegador móvil del receptor sin apps externas
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ activar el visor de cámara integrado en la PWA del receptor (mediante WebRTC / 'MediaDevices.getUserMedia') para decodificar el QR mostrado en el celular del donante.
- **Entradas:** Stream de video de la cámara trasera del teléfono del receptor.
- **Procesamiento y Reglas de Negocio:** Decodifica la matriz QR localmente a 15 fps y envía el token JWT extraído al servidor mediante petición HTTPS POST.
- **Salidas y Efectos de Estado:** Lectura instantánea en menos de 1.5 segundos en cualquier smartphone moderno.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-006`: Liquidación atómica del Escrow y transferencia de TL tras escaneo válido
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ ejecutar en una única transacción atómica la liberación del Escrow, el abono de los Trokilines (TL) correspondientes (0 TL al donante si es Donación Solidaria, o el precio pactado + bono de +5 TL si es intercambio regular en Punto Seguro) y el cierre del artículo cuando el token QR sea validado exitosamente.
- **Entradas:** Token JWT del QR escaneado, UUID del receptor autenticado que realiza el escaneo.
- **Procesamiento y Reglas de Negocio:** Verifica firma EdDSA, vigencia ('exp > now'), coincidencia de 'buyer_id' y consumo único del 'nonce'; ejecuta los asientos en 'ledger_entries' y marca el artículo como 'TROKEADO_COMPLETED'.
- **Salidas y Efectos de Estado:** Liquidación instantánea con pantalla de confirmación y recibo ambiental en ambos dispositivos.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-007`: Rechazo presencial sin penalidad por discrepancia de estado físico en el Punto de Encuentro
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir al receptor cancelar la recepción en el acto y recuperar el 100% de sus Trokilines congelados sin penalidad cuando al revisar físicamente el artículo compruebe que está dañado o no coincide con las fotos publicadas.
- **Entradas:** Botón 'Rechazar por estado físico defectuoso' presionado durante la cita, 1 fotografía obligatoria tomada en vivo mostrando el desperfecto.
- **Procesamiento y Reglas de Negocio:** Verifica que el receptor esté en la ventana de encuentro, libera de inmediato sus TL del Escrow, pausa la publicación del artículo y envía la evidencia a moderación.
- **Salidas y Efectos de Estado:** Protección total al estudiante receptor contra entregas de material deteriorado.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-008`: Detección automática de inasistencia unilateral (Ghosting) tras 20 minutos de tolerancia
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ declarar automáticamente 'Incumplimiento por Inasistencia (No-Show)' cuando transcurran 20 minutos desde la hora pactada de la cita y solo uno de los dos estudiantes haya registrado su Check-in en el Punto Seguro.
- **Entradas:** Registro 'meeting_schedules' con 'checked_in_buyer != NULL AND checked_in_seller == NULL' (o viceversa) a 'scheduled_time + 20 min'.
- **Procesamiento y Reglas de Negocio:** Identifica al actor ausente, dispara el cobro de penalidad de -15 TL en su billetera, abona +5 TL de compensación al asistente puntual y libera el Escrow.
- **Salidas y Efectos de Estado:** Justicia automatizada sin necesidad de reclamos manuales burocráticos.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-009`: Anulación neutra cuando ninguno de los dos estudiantes asiste a la cita
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ cancelar la cita agendada y restar 5 puntos de reputación a ambos usuarios cuando se cumplan los 20 minutos de tolerancia y ninguno de los dos haya registrado Check-in en el Punto Seguro.
- **Entradas:** Registro 'meeting_schedules' con ambos campos de Check-in nulos a 'scheduled_time + 20 min'.
- **Procesamiento y Reglas de Negocio:** Anula el contrato de Escrow devolviendo los TL base y promueve el artículo al siguiente estudiante de la Cola FIFO.
- **Salidas y Efectos de Estado:** Desbloqueo automático de artículos estancados por inasistencia mutua.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-010`: Código alfanumérico de respaldo de 6 caracteres para celulares con cámara averiada
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar debajo del código QR del donante un código alfanumérico efímero de 6 caracteres (ej. 'TRK-89F') que el receptor pueda digitar manualmente en caso de que la lente de su cámara móvil esté dañada.
- **Entradas:** Código corto de 6 caracteres vinculado al mismo JWT efímero y con límite de 3 intentos de digitación.
- **Procesamiento y Reglas de Negocio:** Valida el código corto contra el contrato Escrow activo de ambos usuarios y ejecuta exactamente la misma liquidación atómica que el escaneo óptico.
- **Salidas y Efectos de Estado:** Inclusión y accesibilidad garantizada aunque falle el hardware de cámara de un alumno.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

#### `RF-QR-011`: Emisión de Comprobante Digital de Intercambio Circular con métricas ecológicas
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ generar un recibo digital descargable al concluir el escaneo QR, detallando el artículo reutilizado, los Trokilines transferidos, los gramos de materia prima preservada y los kg de CO2e evitados.
- **Entradas:** ID de la transacción completada, datos ambientales de la categoría del artículo.
- **Procesamiento y Reglas de Negocio:** Renderiza una tarjeta gráfica resumen con el sello de Troki y DARS PUCP sin incluir estimaciones monetarias.
- **Salidas y Efectos de Estado:** Evidencia verificable de transacción y difusión de impacto ecológico estudiantil.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `PresencialVerificationService` | **Caso de Uso:** `UC-08`

### 3.1.9 Módulo 9: Gamificación, Reputación, Insignias RSU-DARS y Calculadora Ambiental PELCAN (GAM)

#### `RF-GAM-001`: Evaluación recíproca obligatoria de 1 a 5 estrellas tras cada intercambio
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ solicitar a ambos estudiantes calificar su experiencia mutua de 1 a 5 estrellas y seleccionar etiquetas rápidas ('Puntual', 'Artículo impecable', 'Trato amable') inmediatamente después de la liquidación por QR.
- **Entradas:** ID de transacción completada, puntuación entera (1..5), etiquetas cerradas seleccionadas.
- **Procesamiento y Reglas de Negocio:** Almacena la calificación en 'user_reviews' y recalcula el promedio ponderado de reputación en el perfil de cada estudiante.
- **Salidas y Efectos de Estado:** Sistema de confianza comunitaria actualizado en tiempo real.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-002`: Progresión automática en los 4 Niveles de Insignias Oficiales DARS
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ ascender automáticamente de nivel al estudiante cuando alcance los umbrales de artículos cedidos y reputación mínima: Nivel 1 'Novato Circular' (1 intercambio), Nivel 2 'Guardián del Campus' (5 artículos cedidos con >= 4.5 estrellas), Nivel 3 'Embajador de Regeneración' (12 artículos cedidos + 1 donación solidaria a 0 TL), Nivel 4 'Héroe de la Economía Circular' (25 artículos recirculados).
- **Entradas:** Contador acumulado de entregas exitosas del usuario, promedio de estrellas y donaciones solidarias a cachimbos.
- **Procesamiento y Reglas de Negocio:** Evalúa mediante un trigger post-liquidación si el usuario cumple los requisitos del siguiente escalafón y desbloquea la insignia correspondiente.
- **Salidas y Efectos de Estado:** Nueva insignia otorgada con notificación de logro y activación automática de beneficios RSU.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-003`: Cálculo científico de Huella de Carbono evitada (kg CO2e) y masa recuperada según PELCAN
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ calcular y acumular los kilogramos de CO2 equivalente (kg CO2e) evitados, los litros de agua virtual ahorrados y los gramos de materia prima secundaria preservada en cada intercambio utilizando los factores de Análisis de Ciclo de Vida (ACV) de PELCAN.
- **Entradas:** Categoría del artículo intercambiado, masa estándar en gramos y factor de emisión evitada (ej. Bata algodón: 450g / 6.8 kg CO2e; Libro: 650g / 2.4 kg CO2e; Calculadora: 180g / 11.5 kg CO2e).
- **Procesamiento y Reglas de Negocio:** Multiplica el factor técnico oficial de la categoría y suma el impacto tanto al contador individual de ambos alumnos como al agregador global del campus.
- **Salidas y Efectos de Estado:** Métricas ambientales rigurosas respaldadas metodológicamente por la red PELCAN.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-004`: Generación de Constancia Oficial RSU-DARS con código QR de verificación curricular
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ generar un documento PDF oficial de 'Constancia de Participación en Economía Circular y Responsabilidad Social Universitaria' cuando un estudiante alcance el Nivel 3 ('Embajador') o Nivel 4 ('Héroe') y el auditor DARS apruebe el lote semestral.
- **Entradas:** Datos académicos del estudiante (Nombre completo, Código PUCP, Facultad), métricas ecológicas logradas, firma digitalizada DARS y hash de verificación.
- **Procesamiento y Reglas de Negocio:** Maqueta el certificado PDF con una URL pública de validación ('troki.app/verify/<hash>') para que pueda adjuntarse en el CV o LinkedIn del alumno.
- **Salidas y Efectos de Estado:** Reconocimiento curricular formal que impulsa la participación sostenida del estudiantado.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-005`: Leaderboard interactivo en tiempo real por Facultades ('Ranking Circular de Facultades')
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar una tabla de posiciones en vivo comparando el impacto ambiental acumulado (en kg de CO2e evitados, masa en kg recuperada y total de artículos trokeados) entre todas las facultades de la PUCP.
- **Entradas:** Transacciones liquidadas agrupadas por 'faculty_id' de los participantes en el semestre activo.
- **Procesamiento y Reglas de Negocio:** Actualiza la vista materializada del ranking inter-facultades cada vez que se completa un intercambio en el campus.
- **Salidas y Efectos de Estado:** Competencia sana e identidad de facultad que multiplica la adopción del proyecto.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-006`: Contador de 'Vidas Útiles' e historial genealógico de cada objeto ('Pasaporte Circular')
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar en la ficha de todo artículo re-publicado su 'Pasaporte Circular' indicando por cuántos estudiantes y ciclos ha pasado dentro de la PUCP (ej. '3ra generación circular en el campus').
- **Entradas:** Cadena de identificadores 'parent_item_id' del artículo a lo largo del tiempo.
- **Procesamiento y Reglas de Negocio:** Recorre el grafo de transferencias previas del objeto y construye su contador de ciclos de vida cumplidos.
- **Salidas y Efectos de Estado:** Visibilidad directa de la extensión de vida útil del material conforme al ODS 12.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-007`: Módulo de canje de incentivos físicos y vales de cafeterías aliadas para Niveles 3 y 4
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a los estudiantes que alcancen los Niveles 3 y 4 reservar premios físicos del pool de la subvención DARS (tomatodos grabados, tote bags o vales de refrigerio en quioscos concesionados) sin descontar sus Trokilines de intercambio académico.
- **Entradas:** Nivel de insignia verificado del usuario, stock disponible en la tabla 'dars_physical_rewards'.
- **Procesamiento y Reglas de Negocio:** Verifica que el usuario no haya reclamado ya ese premio en el semestre, descuenta 1 unidad del stock y genera un cupón QR para recogerlo en la DARS.
- **Salidas y Efectos de Estado:** Premiación tangible financiada con el fondo del reto para los líderes circulares del campus.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-008`: Misiones temporales durante la 'Semana del Desprendimiento Circular'
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ activar retos especiales de tiempo limitado al inicio y fin de cada ciclo académico (ej. 'Dona o trokea 2 artículos esta semana para desbloquear insignia especial') configurados por FEPUC y DARS.
- **Entradas:** Campaña activa en la tabla 'seasonal_campaigns', fecha de inicio y fin, regla de progreso RSU.
- **Procesamiento y Reglas de Negocio:** Evalúa las entregas completadas dentro de la ventana de la campaña y acredita automáticamente el logro al cumplirse la meta.
- **Salidas y Efectos de Estado:** Picos de oferta de materiales en las semanas clave del calendario universitario.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-009`: Dashboard personal de impacto ecológico y circular del estudiante
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ presentar en el perfil del usuario tres indicadores cuantitativos de su aporte ambiental acumulado: 'Carbono evitado (kg CO2e)', 'Residuos desviados del relleno sanitario (kg de materia prima)' y 'Agua virtual preservada (Litros)'.
- **Entradas:** UUID del estudiante autenticado.
- **Procesamiento y Reglas de Negocio:** Suma exclusivamente las métricas ecológicas y físicas de todas las transacciones donde el usuario participó, sin mostrar estimaciones financieras ni valores en moneda nacional.
- **Salidas y Efectos de Estado:** Retroalimentación ambiental rigurosa alineada al 100% con el ODS 12 y ODS 13.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-010`: Insignia especial 'Mentor Cachimbo' por Donaciones Solidarias a 0 TL
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ otorgar la distinción especial 'Mentor Cachimbo' a todo estudiante que complete al menos 3 entregas en modalidad 'Donación Solidaria (0 TL)' hacia alumnos ingresantes de primer ciclo.
- **Entradas:** Conteo de transacciones liquidadas con 'is_solidarity_donation == true' y receptor con 'is_freshman == true'.
- **Procesamiento y Reglas de Negocio:** Asigna la medalla verificada en el perfil público y otorga prioridad de ordenamiento cuando dicho mentor se anote en una Lista de Espera FIFO.
- **Salidas y Efectos de Estado:** Recompensa no monetaria de alto valor reputacional para quienes donan a 0 TL.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

#### `RF-GAM-011`: Widget público de impacto ecológico global del Campus PUCP para pantallas informativas
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ exponer un endpoint público de solo lectura y una vista en modo pantalla completa ('Kiosk Mode') con las métricas ambientales globales de Troki en tiempo real para proyectarse en las pantallas de Tinkuy y el CIA.
- **Entradas:** Agregados globales de artículos reutilizados, kg de materia prima recuperada, litros de agua preservados y kg de CO2e evitados.
- **Procesamiento y Reglas de Negocio:** Sirve los datos ecológicos agregados con caché de 60 segundos sin exponer ningún dato personal de los estudiantes ni cifras monetarias.
- **Salidas y Efectos de Estado:** Herramienta de difusión institucional continua exigida en el Criterio C2 de las bases del reto.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `ImpactGamificationService` | **Caso de Uso:** `UC-09`

### 3.1.10 Módulo 10: Moderación FEPUC, Resolución de Disputas y Auditoría Institucional DARS (GOV)

#### `RF-GOV-001`: Cola de moderación comunitaria para artículos reportados por usuarios
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ ocultar preventivamente del catálogo cualquier artículo que acumule 3 reportes independientes de estudiantes ('Sospecha de cobro externo', 'Material peligroso/prohibido', 'Fotos no corresponden') y enviarlo a la bandeja de moderadores FEPUC.
- **Entradas:** Reportes registrados en la tabla 'item_flags', umbral de 3 denuncias.
- **Procesamiento y Reglas de Negocio:** Cambia el estado del artículo a 'UNDER_MODERATION_HOLD' y genera un ticket prioritario en el panel de 'ROLE_MODERATOR'.
- **Salidas y Efectos de Estado:** Autodepuración rápida del catálogo ante contenido inapropiado.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-002`: Bandeja de arbitraje de disputas por rechazo presencial o reclamo de Check-in
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ proveer a los moderadores una interfaz de resolución de disputas donde visualicen la evidencia fotográfica del rechazo en el Punto Seguro, los registros GPS de Check-in y la bitácora de eventos del panel de coordinación estructurada.
- **Entradas:** ID del caso en disputa, fotografía de evidencia del desperfecto, logs de coordenadas y marcas de tiempo.
- **Procesamiento y Reglas de Negocio:** Permite al moderador emitir un fallo con un clic: 'Confirmar rechazo sin penalidad', 'Sancionar donante por artículo engañoso (-15 TL)' o 'Anular penalidad por causa justificada'.
- **Salidas y Efectos de Estado:** Resolución justa y documentada de controversias en menos de 24 horas.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-003`: Panel de Auditoría Ambiental y Exportación de Reportes para DARS y PELCAN
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a los usuarios con rol 'ROLE_AUDITOR' descargar reportes estructurados en formato CSV y PDF con el balance de flujo de materiales (MFA en kg), huella hídrica y emisiones evitadas (kg CO2e) por categoría y facultad.
- **Entradas:** Rango de fechas seleccionado (mensual, semestral o piloto de 90 días), filtros de facultad y categoría.
- **Procesamiento y Reglas de Negocio:** Ejecuta consultas analíticas sobre las transacciones completadas y genera el archivo descargable con las ecuaciones y factores de conversión PELCAN aplicados.
- **Salidas y Efectos de Estado:** Insumo científico listo para las memorias de sostenibilidad de la DARS y estudios de PELCAN.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-004`: Aprobación y emisión masiva de Constancias RSU al cierre del semestre
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ presentar al auditor de la DARS el padrón de estudiantes que cumplieron los requisitos de Nivel 3 y Nivel 4 durante el semestre para autorizar y firmar digitalmente en lote sus constancias oficiales.
- **Entradas:** Listado de candidatos elegibles con el detalle verificable de sus entregas regulares y donaciones solidarias a 0 TL.
- **Procesamiento y Reglas de Negocio:** Al confirmar el lote, genera los certificados PDF individuales, los almacena en el repositorio seguro y los envía al correo '@pucp.edu.pe' de cada alumno premiado.
- **Salidas y Efectos de Estado:** Automatización total del trámite de reconocimiento RSU sin carga administrativa manual para la DARS.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-005`: Monitoreo de circulación de Trokilines (TL) y proporción de Donaciones Solidarias
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ mostrar en el panel administrativo los indicadores de salud del sistema: Total de Trokilines activos, Velocidad de Circulación, Tiempo Promedio de Liquidación y Porcentaje de Donaciones Solidarias (0 TL) frente a intercambios regulares.
- **Entradas:** Datos agregados de 'wallets', 'ledger_entries' e 'items'.
- **Procesamiento y Reglas de Negocio:** Calcula los KPIs operativos para que el equipo y CIDE PUCP evalúen el equilibrio de liquidez y solidaridad en el campus.
- **Salidas y Efectos de Estado:** Control riguroso de la economía circular libre de inflación.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-006`: Gestión de Puntos Seguros Oficiales y regeneración de QR de Tótems
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a los administradores dar de alta nuevos Puntos Seguros en el campus (ej. Pabellón Z, Polideportivo, Biblioteca Central), definir su radio GPS permitido y descargar el arte vectorial del código QR del tótem.
- **Entradas:** Nombre del punto, latitud, longitud, radio permitido en metros, horario de atención.
- **Procesamiento y Reglas de Negocio:** Inserta o actualiza el registro en 'campus_safe_points' y genera el payload firmado para impresión física en acrílico.
- **Salidas y Efectos de Estado:** Escalabilidad sencilla para sumar nuevos puntos de entrega en los meses posteriores al piloto.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-007`: Administración del catálogo de Factores de Conversión Ambiental PELCAN
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a los especialistas de PELCAN actualizar los coeficientes de peso medio (gramos), huella de carbono (kg CO2e/unidad) y huella hídrica (litros/unidad) asociados a cada categoría de artículo.
- **Entradas:** ID de categoría, nuevos coeficientes científicos y referencia bibliográfica de respaldo.
- **Procesamiento y Reglas de Negocio:** Versiona los factores ambientales en la tabla 'pelcan_impact_factors' manteniendo la trazabilidad de la versión con la que se calculó cada reporte pasado.
- **Salidas y Efectos de Estado:** Rigor científico continuo en la cuantificación ambiental del proyecto.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-008`: Activación de banners informativos de campañas semestrales en la pantalla de inicio
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a los moderadores FEPUC/DARS activar banners informativos en la pantalla principal de la app para anunciar campañas presenciales como la 'Semana del Desprendimiento Circular'.
- **Entradas:** Título del banner, texto informativo, facultades destino, fecha de inicio y fin de exhibición.
- **Procesamiento y Reglas de Negocio:** Muestra el banner temático en el home de los usuarios cuando ingresen a la aplicación durante los días de campaña.
- **Salidas y Efectos de Estado:** Difusión institucional directa sin envío de spam invasivo.
- **Prioridad MoSCoW:** `Could Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-009`: Registro inmutable de auditoría de acciones administrativas (Admin Audit Log)
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ registrar en una bitácora inmutable toda acción ejecutada por un moderador o auditor (sanciones, fallos de disputa, ajustes de parámetros o emisión de certificados) indicando actor, fecha, IP y estado anterior/posterior.
- **Entradas:** Contexto de la petición administrativa autenticada.
- **Procesamiento y Reglas de Negocio:** Inserta automáticamente el evento en la tabla 'admin_audit_logs' protegida contra borrado.
- **Salidas y Efectos de Estado:** Transparencia y rendición de cuentas en la gobernanza estudiantil e institucional.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-010`: Mecanismo de apelación única por parte del estudiante sancionado
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ permitir a un estudiante que haya recibido una penalización automática de -15 TL o una suspensión presentar un descargo con evidencia documental (ej. constancia de atención médica en el tópico PUCP) dentro de las 48 horas siguientes.
- **Entradas:** ID de la sanción, texto de descargo y archivo adjunto de sustento.
- **Procesamiento y Reglas de Negocio:** Registra el ticket de apelación para que un moderador distinto al que emitió la sanción evalúe y, de ser procedente, revierta el cargo en el ledger.
- **Salidas y Efectos de Estado:** Garantía de debido proceso para todos los miembros de la comunidad universitaria.
- **Prioridad MoSCoW:** `Should Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

#### `RF-GOV-011`: Exportación de métricas clave para el Informe Ejecutivo de Subvención de 90 Días
- **Declaración Formal (ISO 29148):** El sistema DEBERÁ contar con un generador de 'Reporte Ejecutivo de Piloto 90 Días' que consolide automáticamente el número de usuarios registrados, tasa de retención, artículos trokeados, donaciones solidarias a 0 TL, kilogramos de residuos evitados y huella de carbono total evitada.
- **Entradas:** Solicitud del administrador del proyecto o jurado evaluador.
- **Procesamiento y Reglas de Negocio:** Compila todas las métricas operativas y ambientales exigidas en las bases del Quinto Reto de Innovación Ambiental en un informe listo para presentación.
- **Salidas y Efectos de Estado:** Cumplimiento verificable y automatizado de los compromisos de subvención ante DARS y CIDE PUCP.
- **Prioridad MoSCoW:** `Must Have` | **Módulo:** `InstitutionalGovernanceService` | **Caso de Uso:** `UC-10`

---

## 4. Especificación de Requerimientos No Funcionales (28 RNF Cuantitativos)

De conformidad con el **SWEBOK v4** y el estándar **ISO/IEC 25010**, todos los Requerimientos No Funcionales se expresan mediante umbrales cuantitativos verificables en pruebas de carga, auditorías de seguridad y métricas de telemetría.

### 3.2.1 Rendimiento y Latencia (Performance & Latency)

| ID RNF | Atributo / Título | Especificación Cuantitativa y Umbral de Verificación |
| :--- | :--- | :--- |
| `RNF-PERF-001` | **Latencia de API en Consultas de Catálogo y Búsqueda** | El percentil 95 (P95) del tiempo de respuesta de los endpoints de búsqueda y filtrado del catálogo ('GET /api/v1/search') NO DEBERÁ superar los 250 ms bajo una carga concurrente nominal de 100 peticiones por segundo (RPS). |
| `RNF-PERF-002` | **Latencia de Transacciones Atómicas de Escrow y Liquidación QR** | El percentil 95 (P95) del procesamiento criptográfico y liquidación contable del código QR ('POST /api/v1/qr-validation/redeem') NO DEBERÁ superar los 400 ms, garantizando retroalimentación instantánea cara a cara en el Punto Seguro. |
| `RNF-PERF-003` | **Tiempo de Carga Inicial e Interactividad de la PWA (Core Web Vitals)** | La aplicación web progresiva DEBERÁ alcanzar un Largest Contentful Paint (LCP) <= 1.8 segundos y un Time to Interactive (TTI) <= 2.2 segundos sobre una conexión móvil 4G estándar (latencia RTT de 70 ms y ancho de banda de 10 Mbps). |
| `RNF-PERF-004` | **Latencia de Sincronización del Panel de Coordinación Estructurada** | La actualización de tarjetas de cita y botones de estado predefinidos ('En camino', 'En el tótem') entre donante y receptor DEBERÁ presentar una latencia extremo a extremo inferior a 150 ms en el percentil 99 (P99). |

### 3.2.2 Capacidad, Escalabilidad y Concurrencia (Capacity & Throughput)

| ID RNF | Atributo / Título | Especificación Cuantitativa y Umbral de Verificación |
| :--- | :--- | :--- |
| `RNF-CAP-001` | **Concurrencia en Picos de Inicio y Fin de Ciclo Académico** | El sistema DEBERÁ soportar al menos 1,500 usuarios concurrentes activos y picos de hasta 150 transacciones por segundo (TPS) durante la 'Semana del Desprendimiento Circular' sin degradación del servicio ni tasa de error superior al 0.1%. |
| `RNF-CAP-002` | **Capacidad de Almacenamiento y Crecimiento del Catálogo** | La base de datos relacional DEBERÁ soportar el almacenamiento indexado de al menos 100,000 publicaciones históricas de artículos y 1,000,000 de asientos contables en 'ledger_entries' manteniendo tiempos de consulta inferiores a 50 ms. |
| `RNF-CAP-003` | **Optimización de Peso de Activos Multimedia** | El pipeline de compresión en cliente DEBERÁ garantizar que ninguna imagen de artículo almacenada en el bucket supere los 300 KB en formato WebP, permitiendo gestionar más de 15,000 fotografías dentro de la cuota gratuita de almacenamiento. |
| `RNF-CAP-004` | **Escalado Automático Serverless (Zero-Scale to Peak)** | La infraestructura de cómputo en Vercel Edge/Serverless y Supabase DEBERÁ escalar horizontalmente de forma automática desde 0 instancias en horas de madrugada hasta la capacidad máxima en menos de 1.5 segundos (Cold Start <= 1,500 ms). |

### 3.2.3 Seguridad, Privacidad y Criptografía (Security & Privacy)

| ID RNF | Atributo / Título | Especificación Cuantitativa y Umbral de Verificación |
| :--- | :--- | :--- |
| `RNF-SEC-001` | **Cifrado en Tránsito y en Reposo de Grado Bancario** | Todas las comunicaciones entre el cliente móvil y los servidores DEBERÁN cifrarse mediante TLS 1.3 (con HSTS activo), y todos los datos en reposo en PostgreSQL y buckets de almacenamiento DEBERÁN estar cifrados mediante AES-256-GCM. |
| `RNF-SEC-002` | **Aislamiento de Datos mediante Row Level Security (RLS)** | El 100% de las tablas del esquema en Supabase/PostgreSQL DEBERÁN tener habilitadas políticas de Row Level Security (RLS) a nivel de motor de base de datos, impidiendo que un cliente autenticado modifique billeteras o citas ajenas incluso si intenta invocar la API directamente. |
| `RNF-SEC-003` | **Seguridad Criptográfica de Tokens QR Dinámicos** | Los códigos QR de entrega presencial DEBERÁN firmarse digitalmente utilizando curvas elípticas Ed25519 (EdDSA) con un tiempo de expiración estricto de 300 segundos y un 'nonce' de un solo uso para neutralizar cualquier intento de falsificación o ataque de repetición (Replay Attack). |
| `RNF-SEC-004` | **Cumplimiento de la Ley de Protección de Datos Personales del Perú (Ley N.° 29733)** | El sistema DEBERÁ garantizar la minimización de datos personales, eliminando coordenadas EXIF de las fotografías subidas y ocultando el número telefónico personal y dirección de domicilio de los estudiantes en todas las vistas. |
| `RNF-SEC-005` | **Protección contra Vulnerabilidades OWASP Top 10 y Cero Texto Libre en Encuentros** | La aplicación DEBERÁ implementar cabeceras estrictas Content-Security-Policy (CSP), consultas 100% parametrizadas y bloqueo de texto libre en la coordinación de entregas para eliminar vectores de phishing, XSS e ingeniería social. |
| `RNF-SEC-006` | **Inmutabilidad Criptográfica del Libro Mayor de Trokilines** | La tabla 'ledger_entries' DEBERÁ encadenar cada asiento contable mediante un hash SHA-256 que incluya el hash del asiento inmediato anterior (estructura tipo Hash-Chain), haciendo matemáticamente detectable cualquier alteración manual en la base de datos. |

### 3.2.4 Confiabilidad, Disponibilidad y Tolerancia a Fallos (Reliability & Availability)

| ID RNF | Atributo / Título | Especificación Cuantitativa y Umbral de Verificación |
| :--- | :--- | :--- |
| `RNF-REL-001` | **Acuerdo de Nivel de Servicio (SLA) de Disponibilidad** | El sistema DEBERÁ garantizar una disponibilidad operativa mínima del 99.9% durante el horario académico del campus (07:00 a 22:00 horas de lunes a sábado), tolerando menos de 43 minutos de inactividad no programada al mes. |
| `RNF-REL-002` | **Garantía de Consistencia Transaccional ACID contra Doble Gasto** | Todas las operaciones que involucren bloqueo en Escrow y liquidación de Trokilines DEBERÁN ejecutarse bajo transacciones ACID con bloqueo pesimista de fila ('FOR UPDATE') o nivel de aislamiento 'SERIALIZABLE', garantizando 0% de condiciones de carrera (Race Conditions). |
| `RNF-REL-003` | **Tiempo Medio de Recuperación (MTTR) y Copias de Seguridad (RPO/RTO)** | El sistema DEBERÁ realizar respaldos automáticos diarios con recuperación a un punto en el tiempo (PITR), asegurando un Recovery Point Objective (RPO) <= 15 minutos y un Recovery Time Objective (RTO / MTTR) <= 30 minutos ante fallos críticos. |
| `RNF-REL-004` | **Degradación Elegante y Soporte Offline Parcial en PWA** | Mediante Service Workers y almacenamiento en IndexedDB, la PWA DEBERÁ permitir al estudiante visualizar su código QR de entrega pre-generado y los datos de su cita agendada incluso si experimenta micro-cortes de señal Wi-Fi ('PUCP-Red') en jardines o interiores. |

### 3.2.5 Usabilidad, Accesibilidad y Experiencia de Usuario (Usability & Accessibility)

| ID RNF | Atributo / Título | Especificación Cuantitativa y Umbral de Verificación |
| :--- | :--- | :--- |
| `RNF-USA-001` | **Eficiencia de Publicación y Coordinación (Time-on-Task)** | El flujo de publicación asistida de un artículo unitario DEBERÁ completarse en un máximo de 60 segundos (4 pasos), y el agendamiento de cita en Punto Seguro mediante tarjetas cerradas DEBERÁ completarse en menos de 20 segundos. |
| `RNF-USA-002` | **Cumplimiento de Estándares de Accesibilidad Web WCAG 2.1 Nivel AA** | Todas las pantallas de la interfaz DEBERÁN mantener una relación de contraste de color mínima de 4.5:1 para texto normal, áreas táctiles mínimas de 44x44 píxeles para botones móviles y etiquetas 'aria-label' completas para lectores de pantalla. |
| `RNF-USA-003` | **Diseño Mobile-First y Cero Fricción de Instalación** | El 100% de las funcionalidades de estudiante DEBERÁN ser operables con una sola mano en pantallas móviles desde 360px de ancho sin requerir descarga obligatoria desde App Store o Google Play (acceso inmediato vía URL e instalación PWA en 1 toque). |
| `RNF-USA-004` | **Prevención de Errores en Acciones Críticas** | Toda acción con impacto en Trokilines o reputación (confirmar reserva en Escrow, marcar Donación Solidaria a 0 TL sin retorno de TL, cancelar cita tardíamente o rechazar artículo) DEBERÁ presentar un modal de confirmación explícita detallando las consecuencias exactas antes de ejecutarse. |

### 3.2.6 Mantenibilidad, Modularidad y Verificabilidad (Maintainability & Testability)

| ID RNF | Atributo / Título | Especificación Cuantitativa y Umbral de Verificación |
| :--- | :--- | :--- |
| `RNF-MAIN-001` | **Cobertura de Pruebas Automatizadas en Motor Monetario y Escrow** | Los módulos críticos de negocio ('TokenValuationEngine', 'TrokilinesLedgerService' y 'EscrowQueueEngine') DEBERÁN contar con una cobertura de pruebas unitarias y de integración superior al 90% verificada en cada integración continua (CI). |
| `RNF-MAIN-002` | **Tipado Estático Estricto y Contratos de API Documentados** | El 100% del código fuente en TypeScript DEBERÁ compilar con la bandera 'strict: true' sin uso del tipo 'any', y todos los endpoints REST DEBERÁN validar sus esquemas de entrada/salida mediante Zod y especificación OpenAPI 3.1. |
| `RNF-MAIN-003` | **Costo Operativo de Infraestructura Sostenible (S/ 0 en Servidores)** | Al reemplazar el chat libre y envío de fotos en chat por el Panel de Coordinación Estructurada, la arquitectura técnica DEBERÁ mantenerse holgadamente dentro de las capas gratuitas de Vercel y Supabase durante todo el piloto de 6 meses (S/ 0.00 en servidores). |

### 3.2.7 Portabilidad y Compatibilidad Multiplataforma (Portability & Compatibility)

| ID RNF | Atributo / Título | Especificación Cuantitativa y Umbral de Verificación |
| :--- | :--- | :--- |
| `RNF-PORT-001` | **Compatibilidad Multi-Navegador Móvil y de Escritorio** | La PWA DEBERÁ funcionar sin errores visuales ni funcionales en las últimas 3 versiones mayores de Google Chrome (Android/Desktop), Apple Safari (iOS 15+ / macOS), Mozilla Firefox y Microsoft Edge. |
| `RNF-PORT-002` | **Compatibilidad Estándar de API de Cámara y Geolocalización** | El módulo de lectura QR y Check-in DEBERÁ operar utilizando únicamente APIs estándar del W3C ('MediaDevices.getUserMedia' y 'Geolocation API') sin depender de plugins nativos propietarios. |
| `RNF-PORT-003` | **Portabilidad y Replicabilidad Inter-Universitaria** | Los parámetros institucionales (dominio OAuth, lista de facultades, coordenadas de Puntos Seguros y nombre de la moneda social) DEBERÁN estar externalizados en tablas de configuración para permitir replicar Troki en cualquier otra universidad de la Red Peruana de Universidades en menos de 48 horas. |

---

## 5. Modelado de Comportamiento: Historias de Usuario (Gherkin Given-When-Then)

### US-01: Registro Institucional y Acreditación de Bono Semilla (+50 TL)
- **Como** Estudiante PUCP (Ingresante o Regular)
- **Quiero** autenticarme con mi cuenta de correo institucional @pucp.edu.pe y recibir un saldo inicial de bienvenida en Trokilines (TL)
- **Para** tener liquidez inmediata que me permita adquirir mi primera bata de laboratorio o libro sin usar dinero

#### Criterios de Aceptación (Gherkin):
- **Escenario 1: Primer registro exitoso con correo PUCP**
  - **Dado** que el estudiante posee una cuenta Google activa con dominio '@pucp.edu.pe' y su código de 8 dígitos no figura en 'seed_bonus_registry',
  - **Cuando** completa el flujo OAuth 2.0 y acepta la Declaración Jurada de No Comercialización,
  - **Entonces** el sistema crea su perfil con rol 'ROLE_STUDENT' y su billetera digital en estado activo,
  - **Y** acredita un asiento inmutable en 'ledger_entries' por +50 TL desde el fondo semilla hacia su 'available_balance_tl'.
- **Escenario 2: Rechazo de correo externo ajeno a la universidad**
  - **Dado** que un usuario intenta autenticarse utilizando una cuenta personal '@gmail.com' o de otra institución,
  - **Cuando** el proveedor OIDC retorna el token de identidad sin el reclamo 'hd = pucp.edu.pe',
  - **Entonces** el sistema aborta la creación de sesión sin registrar datos en la tabla 'users',
  - **Y** retorna un código HTTP 403 mostrando el mensaje 'Acceso exclusivo para miembros activos de la comunidad PUCP'.

### US-02: Publicación Unitaria con Tasación Algorítmica Acotada (±15%) o Modo Solidario (0 TL)
- **Como** Estudiante Donante
- **Quiero** publicar un artículo individual recibiendo una valoración justa y acotada en Trokilines (TL) o donarlo solidariamente a 0 TL
- **Para** poner en circulación mis materiales con reglas claras y contribuir al impacto ecológico del campus

#### Criterios de Aceptación (Gherkin):
- **Escenario 1: Tasación y publicación unitaria dentro de la banda permitida**
  - **Dado** que el estudiante sube 3 fotografías reales de una 'Bata de Laboratorio' (base 45 TL, Talla M) y declara estado 'EXCELENTE' (coeficiente 1.0),
  - **Cuando** ajusta el valor sugerido de 45 TL a 50 TL (dentro del margen permitido de ±15%: 38 TL a 52 TL) y confirma la publicación,
  - **Entonces** el sistema comprime las fotos a WebP eliminando metadatos EXIF y publica el artículo con estado 'AVAILABLE' por 50 TL y vigencia de 30 días,
  - **Y** muestra en su ficha los indicadores ecológicos (6.8 kg CO2e y 450g de algodón preservados según factores PELCAN).
- **Escenario 2: Publicación en modalidad Donación Solidaria (0 TL sin retorno de TL)**
  - **Dado** que el estudiante marca la opción 'Donación Solidaria a 0 TL para Cachimbos',
  - **Cuando** confirma el modal de advertencia que indica que no recibirá Trokilines (0 TL) en ningún momento por esta entrega,
  - **Entonces** el sistema publica el artículo a 0 TL con prioridad de 48 horas para alumnos ingresantes ('is_freshman = true'),
  - **Y** configura la transacción para que al liquidarse el QR acredite únicamente los kg de CO2e evitados y +1 entrega solidaria hacia la Insignia RSU-DARS del donante.

### US-03: Reserva en Garantía (Escrow), Cola FIFO y Coordinación Estructurada sin Chat Libre
- **Como** Estudiante Receptor
- **Quiero** reservar un artículo disponible congelando mis Trokilines en garantía y agendar la entrega mediante tarjetas cerradas
- **Para** coordinar el encuentro en menos de 20 segundos en un Punto Seguro sin exponer mis datos ni usar un chat abierto

#### Criterios de Aceptación (Gherkin):
- **Escenario 1: Reserva instantánea y agendamiento estructurado de cita**
  - **Dado** que un libro está en estado 'AVAILABLE' por 40 TL y el Estudiante B posee 50 TL de saldo disponible,
  - **Cuando** el Estudiante B presiona 'Trokear Artículo' y selecciona en la tarjeta estructurada 'Punto Seguro: Tinkuy, Jueves 14:00',
  - **Entonces** el sistema congela 40 TL en 'escrow_locked_tl', inicia el temporizador de 72 horas y notifica la propuesta cerrada al donante,
  - **Y** habilita únicamente los botones predefinidos de encuentro ('En camino', 'Estoy en el tótem', selector de color de prenda) sin campos de texto libre.
- **Escenario 2: Encolamiento FIFO y reasignación automática tras vencimiento de 72 horas**
  - **Dado** que el artículo ya está en 'RESERVED_ESCROW' por el Estudiante B y el Estudiante C (con 45 TL disponibles) se anota en la posición #1 de la Cola FIFO,
  - **Cuando** transcurren las 72 horas sin que el Estudiante B liquide el intercambio o este cancela su reserva,
  - **Entonces** el sistema devuelve los 40 TL al saldo disponible del Estudiante B y congela automáticamente 40 TL del Estudiante C,
  - **Y** asigna un nuevo contrato de Escrow de 72 horas al Estudiante C habilitando su Panel de Coordinación Estructurada.

### US-04: Check-in en Punto Seguro, Liquidación por QR Dinámico y Penalidad Anti-Ghosting
- **Como** Estudiante en Encuentro Presencial
- **Quiero** registrar mi asistencia en el tótem de Tinkuy/CIA y escanear el código QR dinámico de mi compañero al recibir el artículo
- **Para** liberar los Trokilines al instante, ganar el bono de +5 TL en intercambios regulares y estar protegido si la otra parte no asiste

#### Criterios de Aceptación (Gherkin):
- **Escenario 1: Intercambio regular exitoso en Punto Seguro con bono de +5 TL**
  - **Dado** que se trata de un intercambio regular ('price_tl > 0') y ambos estudiantes registraron su Check-in en el tótem de Tinkuy (GPS <= 50m),
  - **Cuando** el donante muestra su QR dinámico (JWT EdDSA vigente por 5 min) y el receptor lo escanea tras verificar el buen estado del bien,
  - **Entonces** el sistema transfiere los TL del Escrow a la billetera del donante y acredita +5 TL adicionales a ambos desde la reserva DARS,
  - **Y** cierra el artículo como 'TROKEADO_COMPLETED', suma los kg de CO2e evitados y habilita la calificación mutua en estrellas.
- **Escenario 2: Inasistencia unilateral (Ghosting) tras 20 minutos de tolerancia**
  - **Dado** que el Estudiante Receptor realizó su Check-in verificado en el tótem de Tinkuy a la hora pactada pero el Donante no se presentó,
  - **Cuando** se cumplen 20 minutos desde la hora oficial de la cita sin registro de Check-in del Donante,
  - **Entonces** el sistema declara 'No-Show', libera el 100% de los TL del Receptor y le abona +5 TL de compensación por su tiempo,
  - **Y** aplica automáticamente una penalidad de -15 TL en la billetera del Donante infractor y reduce su índice de puntualidad.

### US-05: Auditoría de Impacto Ambiental PELCAN y Emisión de Constancias RSU-DARS
- **Como** Auditor Institucional DARS / PELCAN
- **Quiero** consultar las métricas verificadas de flujo de materiales y emitir los certificados oficiales RSU para los alumnos Nivel 3 y 4
- **Para** respaldar con evidencia cuantitativa los reportes de Campus Sostenible y reconocer curricularmente el compromiso estudiantil

#### Criterios de Aceptación (Gherkin):
- **Escenario 1: Emisión masiva de Constancias RSU al cierre del semestre**
  - **Dado** que un grupo de estudiantes ha alcanzado el Nivel 3 ('Embajador': >= 12 entregas + 1 donación solidaria a 0 TL) con reputación >= 4.5 estrellas,
  - **Cuando** el auditor DARS revisa el padrón en el panel de gobernanza y autoriza el lote de certificación semestral,
  - **Entonces** el sistema genera los certificados PDF firmados con código QR único de validación curricular y los envía a cada correo '@pucp.edu.pe',
  - **Y** registra la emisión en 'admin_audit_logs' y actualiza el reporte ejecutivo del piloto.
- **Escenario 2: Exportación de matriz de ciclo de vida para PELCAN**
  - **Dado** que el especialista de PELCAN selecciona el rango temporal de los 90 días del piloto,
  - **Cuando** solicita la exportación del balance de masa y huella de carbono evitada,
  - **Entonces** el sistema descarga un archivo CSV/PDF desglosando gramos de algodón, celulosa y polímeros recuperados y kg de CO2e evitados por facultad,
  - **Y** incluye la referencia de la versión de factores de conversión utilizada en cada cálculo.

---

## 6. Matriz de Trazabilidad Bidireccional de Requerimientos (RTM)

La siguiente Matriz de Trazabilidad Bidireccional (*Requirements Traceability Matrix* — **RTM**) vincula los **110 Requerimientos Funcionales (RF)** y los **28 Requerimientos No Funcionales (RNF)** con sus respectivos Casos de Uso, Componentes de Arquitectura, Contratos de API y Casos de Prueba Automatizados.

| ID Req. | Título Sintético del Requerimiento | Prioridad | Caso de Uso | Componente / Servicio | Endpoint / Contrato Técnico | ID Caso de Prueba |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `RF-AUTH-001` | Autenticación OAuth 2.0 restringida al dominio institucional PUCP | `Must Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-001` | `TEST-AUTH-001` |
| `RF-AUTH-002` | Extracción y vinculación de código de matrícula universitario | `Must Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-002` | `TEST-AUTH-002` |
| `RF-AUTH-003` | Asignación de rol inicial según padrón institucional | `Must Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-003` | `TEST-AUTH-003` |
| `RF-AUTH-004` | Identificación de condición de ingresante (Cachimbo) para acceso solidario | `Should Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-004` | `TEST-AUTH-004` |
| `RF-AUTH-005` | Aceptación criptográfica del Código de Ética y No Comercialización | `Must Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-005` | `TEST-AUTH-005` |
| `RF-AUTH-006` | Configuración de Unidad Académica (Facultad) y Categorías de Interés Circular | `Should Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-006` | `TEST-AUTH-006` |
| `RF-AUTH-007` | Revocación inmediata de sesión y bloqueo por sanción disciplinaria | `Must Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-007` | `TEST-AUTH-007` |
| `RF-AUTH-008` | Visualización de tarjeta pública de reputación e impacto ecológico estudiantil | `Must Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-008` | `TEST-AUTH-008` |
| `RF-AUTH-009` | Gestión de privacidad y derecho de supresión de cuenta (Ley N.° 29733) | `Should Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-009` | `TEST-AUTH-009` |
| `RF-AUTH-010` | Vinculación opcional de disponibilidad horaria en el campus | `Could Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-010` | `TEST-AUTH-010` |
| `RF-AUTH-011` | Protección contra ataques de fuerza bruta y abuso de sesiones | `Must Have` | `UC-01` | `IdentityAuthService` | `/api/v1/auth/op-011` | `TEST-AUTH-011` |
| `RF-CAT-001` | Creación de publicación unitaria con ficha técnica estandarizada | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-001` | `TEST-CAT-001` |
| `RF-CAT-002` | Exigencia y validación de evidencia fotográfica multi-ángulo | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-002` | `TEST-CAT-002` |
| `RF-CAT-003` | Compresión automática en cliente y eliminación de metadatos EXIF | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-003` | `TEST-CAT-003` |
| `RF-CAT-004` | Clasificación taxonómica en categorías circulares con factor ambiental | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-004` | `TEST-CAT-004` |
| `RF-CAT-005` | Declaración jurada de operatividad e integridad del bien | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-005` | `TEST-CAT-005` |
| `RF-CAT-006` | Edición restringida de artículos sin solicitudes activas | `Should Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-006` | `TEST-CAT-006` |
| `RF-CAT-007` | Pausa temporal y retiro voluntario de oferta disponible | `Should Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-007` | `TEST-CAT-007` |
| `RF-CAT-008` | Detección y bloqueo de publicaciones duplicadas por huella visual y texto | `Should Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-008` | `TEST-CAT-008` |
| `RF-CAT-009` | Especificación de atributos físicos estandarizados por subcategoría (Talla, Formato o Dimensión) | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-009` | `TEST-CAT-009` |
| `RF-CAT-010` | Caducidad automática a los 30 días de inactividad | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-010` | `TEST-CAT-010` |
| `RF-CAT-011` | Clonación rápida de ficha para re-circulación posterior ('Re-Trokear') | `Must Have` | `UC-02` | `CatalogManagementService` | `/api/v1/items/op-011` | `TEST-CAT-011` |
| `RF-VAL-001` | Cálculo automático del Valor Base en Trokilines (TL) por Categoría | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-001` | `TEST-VAL-001` |
| `RF-VAL-002` | Ponderación del valor por factor de estado de conservación física | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-002` | `TEST-VAL-002` |
| `RF-VAL-003` | Restricción de ajuste manual acotada a la banda anti-inflación (±15%) | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-003` | `TEST-VAL-003` |
| `RF-VAL-004` | Habilitación del modo 'Donación Solidaria a 0 TL' para cachimbos y becados | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-004` | `TEST-VAL-004` |
| `RF-VAL-005` | Exclusión absoluta de cobro o emisión de Trokilines en Donación Solidaria | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-005` | `TEST-VAL-005` |
| `RF-VAL-006` | Restricción de publicación estrictamente unitaria (Prohibición de lotes o packs) | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-006` | `TEST-VAL-006` |
| `RF-VAL-007` | Validación de límites del tabulador oficial en base de datos (10 TL a 150 TL) | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-007` | `TEST-VAL-007` |
| `RF-VAL-008` | Visualización de Equivalencia de Impacto Ecológico en la Ficha del Artículo | `Must Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-008` | `TEST-VAL-008` |
| `RF-VAL-009` | Actualización paramétrica de valores base por el comité DARS/CIDE | `Should Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-009` | `TEST-VAL-009` |
| `RF-VAL-010` | Ajuste automático sugerido (-10%) por cada ciclo adicional de reúso en Troki | `Could Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-010` | `TEST-VAL-010` |
| `RF-VAL-011` | Simulador interactivo de tasación previa para el estudiante | `Should Have` | `UC-03` | `TokenValuationEngine` | `/api/v1/valuation/op-011` | `TEST-VAL-011` |
| `RF-SRCH-001` | Búsqueda de texto completo tolerante a errores tipográficos y tildes | `Must Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-001` | `TEST-SRCH-001` |
| `RF-SRCH-002` | Filtrado multicriterio por Categoría, Subcategoría/Talla, Estado Físico y Rango de TL | `Must Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-002` | `TEST-SRCH-002` |
| `RF-SRCH-003` | Filtro rápido 'Me alcanza con mis Trokilines actuales' | `Must Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-003` | `TEST-SRCH-003` |
| `RF-SRCH-004` | Carrusel personalizado según Categorías de Interés del Estudiante | `Should Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-004` | `TEST-SRCH-004` |
| `RF-SRCH-005` | Visualización diferenciada de artículos disponibles vs en Lista de Espera | `Must Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-005` | `TEST-SRCH-005` |
| `RF-SRCH-006` | Ordenamiento dinámico por novedad, menor valor en TL, impacto ambiental o proximidad horaria | `Should Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-006` | `TEST-SRCH-006` |
| `RF-SRCH-007` | Consulta exclusiva del inventario activo en vivo al ingresar a la plataforma | `Must Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-007` | `TEST-SRCH-007` |
| `RF-SRCH-008` | Sección exclusiva de 'Donaciones Solidarias (0 TL)' para Cachimbos | `Must Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-008` | `TEST-SRCH-008` |
| `RF-SRCH-009` | Carga progresiva por bloques de 12 artículos (Desplazamiento Infinito) | `Should Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-009` | `TEST-SRCH-009` |
| `RF-SRCH-010` | Lista de artículos marcados como Favoritos durante la navegación | `Could Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-010` | `TEST-SRCH-010` |
| `RF-SRCH-011` | Visualización de Punto Seguro preferido del donante en la tarjeta del producto | `Must Have` | `UC-04` | `CatalogDiscoveryService` | `/api/v1/search/op-011` | `TEST-SRCH-011` |
| `RF-WAL-001` | Creación automática de Billetera en Trokilines (TL) al aprovisionar cuenta | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-001` | `TEST-WAL-001` |
| `RF-WAL-002` | Acreditación única e irrepetible del Bono Semilla de Bienvenida (+50 TL) | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-002` | `TEST-WAL-002` |
| `RF-WAL-003` | Registro contable de doble partida en libro mayor inmutable (Append-Only Ledger) | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-003` | `TEST-WAL-003` |
| `RF-WAL-004` | Separación estricta entre Saldo Disponible y Saldo Retenido en Garantía (Escrow) | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-004` | `TEST-WAL-004` |
| `RF-WAL-005` | Consulta de historial detallado de movimientos y extracto en TL | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-005` | `TEST-WAL-005` |
| `RF-WAL-006` | Emisión de Bono de Punto Seguro (+5 TL) exclusiva para intercambios regulares en TL | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-006` | `TEST-WAL-006` |
| `RF-WAL-007` | Aplicación de multiplicador de recompensa por Nivel de Insignia DARS en intercambios regulares | `Should Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-007` | `TEST-WAL-007` |
| `RF-WAL-008` | Ejecución de penalidad en Trokilines (-15 TL) por inasistencia comprobada (Ghosting) | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-008` | `TEST-WAL-008` |
| `RF-WAL-009` | Prohibición de transferencias libres de TL sin artículo subyacente (Anti-Mercado Negro) | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-009` | `TEST-WAL-009` |
| `RF-WAL-010` | Aviso de saldo acumulado para estimular la circulación de Trokilines | `Could Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-010` | `TEST-WAL-010` |
| `RF-WAL-011` | Verificación diaria de integridad criptográfica del suministro total de Trokilines | `Must Have` | `UC-05` | `TrokilinesLedgerService` | `/api/v1/wallet/op-011` | `TEST-WAL-011` |
| `RF-ESC-001` | Reserva instantánea y bloqueo atómico en Escrow para el primer solicitante | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-001` | `TEST-ESC-001` |
| `RF-ESC-002` | Validación previa de saldo suficiente y ausencia de deudas por penalidad | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-002` | `TEST-ESC-002` |
| `RF-ESC-003` | Encolamiento FIFO en Lista de Espera cuando el artículo ya está reservado | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-003` | `TEST-ESC-003` |
| `RF-ESC-004` | Temporizador de caducidad de 72 horas para concretar la entrega en Escrow | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-004` | `TEST-ESC-004` |
| `RF-ESC-005` | Reasignación automática al siguiente en la Cola FIFO tras expiración o cancelación | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-005` | `TEST-ESC-005` |
| `RF-ESC-006` | Cancelación libre de penalidad con más de 6 horas de anticipación a la cita | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-006` | `TEST-ESC-006` |
| `RF-ESC-007` | Penalización moderada (-5 TL) por cancelación tardía unilateral | `Should Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-007` | `TEST-ESC-007` |
| `RF-ESC-008` | Límite máximo de 3 reservas simultáneas en Escrow por estudiante | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-008` | `TEST-ESC-008` |
| `RF-ESC-009` | Prohibición de auto-solicitud y validación de partes distintas | `Must Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-009` | `TEST-ESC-009` |
| `RF-ESC-010` | Extensión única de 24 horas por cierre imprevisto del campus | `Could Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-010` | `TEST-ESC-010` |
| `RF-ESC-011` | Retiro voluntario de la Lista de Espera FIFO en cualquier momento | `Should Have` | `UC-06` | `EscrowQueueEngine` | `/api/v1/escrow/op-011` | `TEST-ESC-011` |
| `RF-MEET-001` | Apertura de Panel de Coordinación Estructurada (Cero Texto Libre) al activar Escrow | `Must Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-001` | `TEST-MEET-001` |
| `RF-MEET-002` | Catálogo interactivo de Puntos Seguros Oficiales dentro del Campus PUCP | `Must Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-002` | `TEST-MEET-002` |
| `RF-MEET-003` | Propuesta y confirmación mediante Tarjeta Estructurada de Cita (Lugar, Fecha y Hora) | `Must Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-003` | `TEST-MEET-003` |
| `RF-MEET-004` | Resaltado automático de franjas horarias compatibles en el campus | `Could Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-004` | `TEST-MEET-004` |
| `RF-MEET-005` | Bloqueo arquitectónico de entrada de texto libre para erradicar cobros en Soles y acoso | `Must Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-005` | `TEST-MEET-005` |
| `RF-MEET-006` | Botones de estado predefinidos en tiempo real durante la ventana de encuentro | `Should Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-006` | `TEST-MEET-006` |
| `RF-MEET-007` | Cierre inmediato del panel de coordinación tras liquidar o cancelar el Escrow | `Must Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-007` | `TEST-MEET-007` |
| `RF-MEET-008` | Recordatorio automático 30 minutos antes del encuentro en el campus | `Must Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-008` | `TEST-MEET-008` |
| `RF-MEET-009` | Solicitud estructurada de reprogramación de cita por única vez | `Should Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-009` | `TEST-MEET-009` |
| `RF-MEET-010` | Selector estructurado de distintivo visual de vestimenta para reconocimiento en el Punto Seguro | `Should Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-010` | `TEST-MEET-010` |
| `RF-MEET-011` | Botón de reporte de incidente presencial desde el panel de encuentro | `Must Have` | `UC-07` | `StructuredCoordinationService` | `/api/v1/meetings/op-011` | `TEST-MEET-011` |
| `RF-QR-001` | Check-in presencial en Tótem del Punto Seguro combinando QR de estación y Geocerca GPS (50m) | `Must Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-001` | `TEST-QR-001` |
| `RF-QR-002` | Modo de contingencia de Check-in cuando el GPS tenga baja señal en interiores techados | `Should Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-002` | `TEST-QR-002` |
| `RF-QR-003` | Generación de Código QR Dinámico de Entrega (JWT efímero de 5 minutos) | `Must Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-003` | `TEST-QR-003` |
| `RF-QR-004` | Renovación automática del QR Dinámico cada 5 minutos mientras la vista permanezca abierta | `Should Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-004` | `TEST-QR-004` |
| `RF-QR-005` | Escaneo del QR desde el navegador móvil del receptor sin apps externas | `Must Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-005` | `TEST-QR-005` |
| `RF-QR-006` | Liquidación atómica del Escrow y transferencia de TL tras escaneo válido | `Must Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-006` | `TEST-QR-006` |
| `RF-QR-007` | Rechazo presencial sin penalidad por discrepancia de estado físico en el Punto de Encuentro | `Must Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-007` | `TEST-QR-007` |
| `RF-QR-008` | Detección automática de inasistencia unilateral (Ghosting) tras 20 minutos de tolerancia | `Must Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-008` | `TEST-QR-008` |
| `RF-QR-009` | Anulación neutra cuando ninguno de los dos estudiantes asiste a la cita | `Should Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-009` | `TEST-QR-009` |
| `RF-QR-010` | Código alfanumérico de respaldo de 6 caracteres para celulares con cámara averiada | `Should Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-010` | `TEST-QR-010` |
| `RF-QR-011` | Emisión de Comprobante Digital de Intercambio Circular con métricas ecológicas | `Could Have` | `UC-08` | `PresencialVerificationService` | `/api/v1/qr-validation/op-011` | `TEST-QR-011` |
| `RF-GAM-001` | Evaluación recíproca obligatoria de 1 a 5 estrellas tras cada intercambio | `Must Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-001` | `TEST-GAM-001` |
| `RF-GAM-002` | Progresión automática en los 4 Niveles de Insignias Oficiales DARS | `Must Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-002` | `TEST-GAM-002` |
| `RF-GAM-003` | Cálculo científico de Huella de Carbono evitada (kg CO2e) y masa recuperada según PELCAN | `Must Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-003` | `TEST-GAM-003` |
| `RF-GAM-004` | Generación de Constancia Oficial RSU-DARS con código QR de verificación curricular | `Must Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-004` | `TEST-GAM-004` |
| `RF-GAM-005` | Leaderboard interactivo en tiempo real por Facultades ('Ranking Circular de Facultades') | `Should Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-005` | `TEST-GAM-005` |
| `RF-GAM-006` | Contador de 'Vidas Útiles' e historial genealógico de cada objeto ('Pasaporte Circular') | `Should Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-006` | `TEST-GAM-006` |
| `RF-GAM-007` | Módulo de canje de incentivos físicos y vales de cafeterías aliadas para Niveles 3 y 4 | `Should Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-007` | `TEST-GAM-007` |
| `RF-GAM-008` | Misiones temporales durante la 'Semana del Desprendimiento Circular' | `Could Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-008` | `TEST-GAM-008` |
| `RF-GAM-009` | Dashboard personal de impacto ecológico y circular del estudiante | `Must Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-009` | `TEST-GAM-009` |
| `RF-GAM-010` | Insignia especial 'Mentor Cachimbo' por Donaciones Solidarias a 0 TL | `Must Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-010` | `TEST-GAM-010` |
| `RF-GAM-011` | Widget público de impacto ecológico global del Campus PUCP para pantallas informativas | `Must Have` | `UC-09` | `ImpactGamificationService` | `/api/v1/gamification/op-011` | `TEST-GAM-011` |
| `RF-GOV-001` | Cola de moderación comunitaria para artículos reportados por usuarios | `Must Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-001` | `TEST-GOV-001` |
| `RF-GOV-002` | Bandeja de arbitraje de disputas por rechazo presencial o reclamo de Check-in | `Must Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-002` | `TEST-GOV-002` |
| `RF-GOV-003` | Panel de Auditoría Ambiental y Exportación de Reportes para DARS y PELCAN | `Must Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-003` | `TEST-GOV-003` |
| `RF-GOV-004` | Aprobación y emisión masiva de Constancias RSU al cierre del semestre | `Must Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-004` | `TEST-GOV-004` |
| `RF-GOV-005` | Monitoreo de circulación de Trokilines (TL) y proporción de Donaciones Solidarias | `Should Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-005` | `TEST-GOV-005` |
| `RF-GOV-006` | Gestión de Puntos Seguros Oficiales y regeneración de QR de Tótems | `Should Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-006` | `TEST-GOV-006` |
| `RF-GOV-007` | Administración del catálogo de Factores de Conversión Ambiental PELCAN | `Should Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-007` | `TEST-GOV-007` |
| `RF-GOV-008` | Activación de banners informativos de campañas semestrales en la pantalla de inicio | `Could Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-008` | `TEST-GOV-008` |
| `RF-GOV-009` | Registro inmutable de auditoría de acciones administrativas (Admin Audit Log) | `Must Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-009` | `TEST-GOV-009` |
| `RF-GOV-010` | Mecanismo de apelación única por parte del estudiante sancionado | `Should Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-010` | `TEST-GOV-010` |
| `RF-GOV-011` | Exportación de métricas clave para el Informe Ejecutivo de Subvención de 90 Días | `Must Have` | `UC-10` | `InstitutionalGovernanceService` | `/api/v1/governance/op-011` | `TEST-GOV-011` |
| `RNF-PERF-001` | Latencia de API en Consultas de Catálogo y Búsqueda | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-PERF-001` |
| `RNF-PERF-002` | Latencia de Transacciones Atómicas de Escrow y Liquidación QR | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-PERF-002` |
| `RNF-PERF-003` | Tiempo de Carga Inicial e Interactividad de la PWA (Core Web Vitals) | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-PERF-003` |
| `RNF-PERF-004` | Latencia de Sincronización del Panel de Coordinación Estructurada | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-PERF-004` |
| `RNF-CAP-001` | Concurrencia en Picos de Inicio y Fin de Ciclo Académico | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-CAP-001` |
| `RNF-CAP-002` | Capacidad de Almacenamiento y Crecimiento del Catálogo | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-CAP-002` |
| `RNF-CAP-003` | Optimización de Peso de Activos Multimedia | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-CAP-003` |
| `RNF-CAP-004` | Escalado Automático Serverless (Zero-Scale to Peak) | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-CAP-004` |
| `RNF-SEC-001` | Cifrado en Tránsito y en Reposo de Grado Bancario | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-SEC-001` |
| `RNF-SEC-002` | Aislamiento de Datos mediante Row Level Security (RLS) | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-SEC-002` |
| `RNF-SEC-003` | Seguridad Criptográfica de Tokens QR Dinámicos | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-SEC-003` |
| `RNF-SEC-004` | Cumplimiento de la Ley de Protección de Datos Personales del Perú (Ley N.° 29733) | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-SEC-004` |
| `RNF-SEC-005` | Protección contra Vulnerabilidades OWASP Top 10 y Cero Texto Libre en Encuentros | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-SEC-005` |
| `RNF-SEC-006` | Inmutabilidad Criptográfica del Libro Mayor de Trokilines | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-SEC-006` |
| `RNF-REL-001` | Acuerdo de Nivel de Servicio (SLA) de Disponibilidad | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-REL-001` |
| `RNF-REL-002` | Garantía de Consistencia Transaccional ACID contra Doble Gasto | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-REL-002` |
| `RNF-REL-003` | Tiempo Medio de Recuperación (MTTR) y Copias de Seguridad (RPO/RTO) | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-REL-003` |
| `RNF-REL-004` | Degradación Elegante y Soporte Offline Parcial en PWA | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-REL-004` |
| `RNF-USA-001` | Eficiencia de Publicación y Coordinación (Time-on-Task) | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-USA-001` |
| `RNF-USA-002` | Cumplimiento de Estándares de Accesibilidad Web WCAG 2.1 Nivel AA | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-USA-002` |
| `RNF-USA-003` | Diseño Mobile-First y Cero Fricción de Instalación | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-USA-003` |
| `RNF-USA-004` | Prevención de Errores en Acciones Críticas | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-USA-004` |
| `RNF-MAIN-001` | Cobertura de Pruebas Automatizadas en Motor Monetario y Escrow | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-MAIN-001` |
| `RNF-MAIN-002` | Tipado Estático Estricto y Contratos de API Documentados | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-MAIN-002` |
| `RNF-MAIN-003` | Costo Operativo de Infraestructura Sostenible (S/ 0 en Servidores) | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-MAIN-003` |
| `RNF-PORT-001` | Compatibilidad Multi-Navegador Móvil y de Escritorio | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-PORT-001` |
| `RNF-PORT-002` | Compatibilidad Estándar de API de Cámara y Geolocalización | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-PORT-002` |
| `RNF-PORT-003` | Portabilidad y Replicabilidad Inter-Universitaria | `Must Have` | `Transversal` | `CloudInfra / EdgePWA` | `SLA / Telemetry Policy` | `BENCH-PORT-003` |

---
*Documento generado bajo los lineamientos de Ingeniería de Requerimientos ISO/IEC/IEEE 29148:2018 para el Proyecto Troki — Quinto Reto de Innovación Ambiental PUCP 2026.*