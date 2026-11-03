# Architectural Decision Record (ADR)

* **Código:** `ADR-002`
* **Título:** Persistencia en PostgreSQL Supabase con Row Level Security (RLS) y Libro Mayor Inmutable (Append-Only Hash-Chain)
* **Fecha:** 2026-11-02
* **Estado:** Aceptado
* **Decisores:** Equipo de Arquitectura y Seguridad Troki

---

## 1. Contexto y Planteamiento del Problema
Troki maneja dos activos críticos:
1. La moneda social **Trokilines (TL)**, cuyo balance no debe ser manipulable retroactivamente ni sufrir discrepancias contables.
2. Los datos de perfil, reservas y quejas de los estudiantes, los cuales deben aislarse estrictamente conforme a la Ley N.° 29733 (Protección de Datos Personales).

Se requiere un motor de base de datos robusto que proporcione integridad contable de grado bancario, protección de filas a nivel de kernel y búsqueda de texto tolerante a tildes y errores tipográficos.

---

## 2. Fuerzas y Factores Decisores (Drivers)
* **Inmutabilidad Contable:** Prohibir física y lógicamente la modificación o borrado de asientos históricos de puntos.
* **Aislamiento de Datos por Usuario (Multi-Tenant Security):** Impedir que un alumno pueda consultar billeteras o citas ajenas manipulando IDs en peticiones API.
* **Búsqueda Avanzada de Catálogo:** Búsqueda difusa (*fuzzy search*) en español para artículos universitarios (ej. *"bata laboratorio"*, *"calculadora"*).
* **Compatibilidad Serverless:** Capacidad de soportar cientos de conexiones efímeras sin agotar los descriptores de sockets.

---

## 3. Alternativas Consideradas

### Alternativa A: PostgreSQL 16 Administrado en Supabase con RLS y Triggers Hash-Chain (Elegida)
* **Pros (+):**
  * Soporte nativo de **Row Level Security (RLS)** a nivel de motor SQL: incluso si una consulta no filtra por `user_id`, PostgreSQL rechaza filas no autorizadas.
  * Extensión `pg_trgm` y `unaccent` para búsqueda de texto completo rápida (<50 ms) y tolerante a faltas.
  * Inmutabilidad del ledger forzada con triggers `BEFORE UPDATE OR DELETE` y hash SHA-256 encadenado.
  * PgBouncer integrado en la capa gratuita para multiplexar conexiones serverless.
* **Contras (-):**
  * La escritura de políticas RLS complejas requiere pruebas exhaustivas de seguridad para evitar fugas lógicas.

### Alternativa B: Base de Datos NoSQL Documental (MongoDB / Firestore)
* **Pros (+):**
  * Flexibilidad inicial de esquemas JSON.
* **Contras (-):**
  * Dificultad extrema para garantizar consistencia contable de doble partida e invariantes relacionales entre existencias y saldo.
  * Costo por lectura/escritura en Firestore que escalaría fuera de la capa gratuita ante picos de búsqueda.
  * Ausencia de un motor de seguridad a nivel de fila tan maduro como RLS de PostgreSQL.

---

## 4. Decisión
Adoptamos **PostgreSQL 16 administrado sobre Supabase** con el 100% de las tablas protegidas mediante políticas **Row Level Security (RLS)** y la tabla `ledger_entries` implementada como un **libro contable de solo adición (*Append-Only*)** con hashes criptográficos encadenados (Hash-Chain SHA-256).

---

## 5. Consecuencias y Efectos Secundarios

### Consecuencias Positivas:
* Ningún usuario o atacante puede modificar saldos ajenos, aun si intercepta el cliente web.
* El historial de Trokilines es matemáticamente a prueba de fraude: cualquier alteración manual en la tabla rompería la cadena de hashes y dispararía una alerta en la auditoría diaria (`RF-WAL-010`).
* Las consultas de catálogo se ejecutan en menos de 30 ms gracias a índices GIN sobre trigramas.

### Consecuencias Negativas y Mitigación:
* *Riesgo:* Complejidad en la depuración de políticas RLS en pruebas de integración.
* *Mitigación:* Se implementa una suite de pruebas de integración automatizadas con roles simulados (`anon`, `authenticated`, `ROLE_STUDENT`, `ROLE_ADMIN`) en un contenedor Docker local de Supabase.

---

## 6. Referencias
* PostgreSQL Documentation: *Row Security Policies*.
* Satoshi Nakamoto: *Bitcoin: A Peer-to-Peer Electronic Cash System* (Concepto de Hash-Chain Ledger).
