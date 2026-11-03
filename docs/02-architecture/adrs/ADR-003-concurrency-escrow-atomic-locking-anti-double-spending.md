# Architectural Decision Record (ADR)

* **Código:** `ADR-003`
* **Título:** Control de Concurrencia en Escrow mediante Bloqueo Pesimista (SELECT ... FOR UPDATE) y Cola FIFO Atómica
* **Fecha:** 2026-11-02
* **Estado:** Aceptado
* **Decisores:** Equipo de Arquitectura de Backend Troki

---

## 1. Contexto y Planteamiento del Problema
En Troki, una oferta puede contener múltiples unidades disponibles (`quantity_available >= 1`), y una necesidad puede recibir múltiples ofertas. Cuando un bien de alta demanda (ej. una bata de laboratorio o calculadora) está en catálogo, múltiples estudiantes pueden intentar solicitarlo en el mismo segundo.

Si dos peticiones concurrentes leen simultáneamente que `quantity_available = 1` antes de que la otra confirme, ambas podrían crear un contrato Escrow, comprometiendo 2 unidades cuando solo existe 1 física (*overselling*). Asimismo, un estudiante podría intentar comprometer su saldo de 50 TL en dos ofertas distintas al mismo tiempo (*double spending*).

---

## 2. Fuerzas y Factores Decisores (Drivers)
* **Cero Sobre-Asignación de Stock:** La suma de unidades en Escrow más las unidades disponibles jamás debe superar el stock original.
* **Cero Doble Gasto de Puntos:** La suma de `available_balance_tl` y `escrow_locked_tl` debe ser exactamente igual al saldo total del usuario.
* **Transparencia en la Asignación:** Quienes no alcancen stock deben entrar a una lista de espera ordenada cronológicamente (Cola FIFO) sin cobro preventivo.

---

## 3. Alternativas Consideradas

### Alternativa A: Bloqueo Pesimista de Fila (SELECT ... FOR UPDATE) (Elegida)
* **Pros (+):**
  * La primera transacción adquiere un cerrojo exclusivo sobre la fila en base de datos; la segunda espera a que la primera termine o la rechaza limpiamente.
  * Garantiza 0% de carreras críticas en milisegundos sin requerir coordinadores externos ni Redis.
  * Permite atender reservas paralelas legítimas si `quantity_available >= requested_qty`, restando el stock de forma atómica.
* **Contras (-):**
  * Mantiene la conexión a la base de datos bloqueada durante la transacción (aunque solo dura <10 ms).

### Alternativa B: Bloqueo Optimista (Optimistic Locking con campo `version`)
* **Pros (+):**
  * No bloquea la base de datos.
* **Contras (-):**
  * Ante alta contención (picos de inicio de ciclo), la segunda transacción fallaría con excepción de colisión de versión, obligando a reintentos complejos en el cliente y empeorando la experiencia de usuario.

### Alternativa C: Coordinador Distribuido en Memoria (Redis Redlock)
* **Pros (+):**
  * Bloqueo muy rápido en memoria RAM.
* **Contras (-):**
  * Rompe la restricción de costo S/ 0 (requeriría mantener una instancia Redis dedicada activa).
  * Añade un punto de falla externo a la base de datos relacional.

---

## 4. Decisión
Adoptamos la **Alternativa A: Bloqueo Pesimista de Fila (`SELECT ... FOR UPDATE`) en PostgreSQL**. En cada solicitud de reserva o aceptación de oferta, se bloquea la fila del ítem y de la billetera dentro de una transacción `SERIALIZABLE`, ejecutando la siguiente lógica atómica:
1. Si `item.quantity_available >= requested_qty` Y `buyer.available_balance_tl >= total_tl`:
   - `item.quantity_available -= requested_qty`
   - `buyer.available_balance_tl -= total_tl; buyer.escrow_locked_tl += total_tl`
   - Crea `escrow_contracts` en estado `LOCKED_72H`.
2. Si `item.quantity_available == 0`:
   - Inserta al estudiante en `fifo_queue` con posición secuencial sin debitar Trokilines.
3. Commit inmediato liberando el bloqueo de fila en <10 ms.

---

## 5. Consecuencias y Efectos Secundarios

### Consecuencias Positivas:
* Cero sobre-asignación de stock garantizada por el motor transaccional de PostgreSQL.
* Múltiples alumnos pueden reservar unidades en paralelo si el stock lo permite, sin crear colas innecesarias.
* La cola FIFO solo se activa ante existencias agotadas.

### Consecuencias Negativas y Mitigación:
* *Riesgo:* Posibilidad de interbloqueos (*deadlocks*) si se bloquean tablas en distinto orden.
* *Mitigación:* Se establece un orden de bloqueo estricto en el código: siempre se bloquea primero la fila de `items`, luego la fila de `needs` (si aplica) y finalmente la fila de `wallets`.

---

## 6. Referencias
* PostgreSQL Documentation: *Explicit Locking (Row-Level Locks)*.
* Herlihy & Shavit: *The Art of Multiprocessor Programming*.
