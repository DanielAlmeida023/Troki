# Architectural Decision Record (ADR)

* **Código:** `ADR-001`
* **Título:** Adopción de Monolito Modular con Clean Architecture y Despliegue en Edge Serverless
* **Fecha:** 2026-11-02
* **Estado:** Aceptado
* **Decisores:** Equipo de Arquitectura y Desarrollo Troki

---

## 1. Contexto y Planteamiento del Problema
Troki requiere procesar operaciones transaccionales complejas que vinculan la reserva de inventario físico, el congelamiento de fondos en garantía (*Escrow*), la coordinación estructurada y el registro de partidas contables inmutables. 

Al ser un proyecto estudiantil con una subvención enfocada en Puntos Seguros físicos (tótems acrílicos) y material de difusión, el sistema enfrenta dos fuerzas antagónicas:
1. Necesidad de **consistencia atómica estricta (ACID)** para evitar doble gasto de moneda social o sobre-asignación de stock.
2. Restricción innegociable de **costo de infraestructura S/ 0.00** en servidores de cómputo y base de datos.

---

## 2. Fuerzas y Factores Decisores (Drivers)
* **Consistencia ACID sin transacciones distribuidas:** El bloqueo de existencias y la retención de Trokilines deben ocurrir en una sola operación atómica.
* **Costo operativo cero (Zero-Dollar Infrastructure):** La arquitectura debe operar de forma continua dentro de los límites gratuitos de Vercel y Supabase.
* **Mantenibilidad y límites de dominio:** Módulos altamente desacoplados que prevengan código espagueti y permitan que distintos desarrolladores trabajen en paralelo.
* **Latencia móvil ultrabaja:** Los arranques en frío (*cold starts*) no deben superar los 100 ms en el campus.

---

## 3. Alternativas Consideradas

### Alternativa A: Monolito Modular con Clean Architecture (Elegida)
* **Pros (+):**
  * Fronteras transaccionales resueltas dentro de una única base de datos mediante transacciones locales ACID (`BEGIN ... COMMIT`).
  * Despliegue serverless nativo sobre Vercel Edge con costo S/ 0 y cold-starts < 50 ms.
  * Módulos aislados mediante interfaces y DTOs conforme al principio de inversión de dependencias (DIP).
* **Contras (-):**
  * Requiere disciplina estricta de equipo para no realizar llamadas cruzadas directas sin pasar por contratos o servicios de aplicación.

### Alternativa B: Arquitectura de Microservicios Distribuidos
* **Pros (+):**
  * Despliegue independiente por servicio.
* **Contras (-):**
  * Requiere orquestación de transacciones distribuidas (Sagas o Two-Phase Commit), aumentando exponencialmente el riesgo de estados inconsistentes.
  * Requiere múltiples contenedores activos o instancias de bases de datos separadas, superando holgadamente la cuota gratuita de cualquier proveedor cloud.
  * Sobrecarga de latencia de red por llamadas RPC/HTTP inter-servicio.

### Alternativa C: Monolito Tradicional sin Capas (Spaghetti Monolith)
* **Pros (+):**
  * Rapidez inicial de codificación sin abstracciones.
* **Contras (-):**
  * Acoplamiento masivo, imposibilidad de pruebas unitarias aisladas con mocks y alta probabilidad de regresiones en lógica contable.

---

## 4. Decisión
Adoptamos la **Alternativa A: Monolito Modular con Clean Architecture y Despliegue en Edge Serverless**. El código se organiza en 11 módulos de dominio desacoplados, implementando interfaces de repositorio y servicios de aplicación puros, empaquetados en un único artefacto desplegado en Vercel Edge Functions.

---

## 5. Consecuencias y Efectos Secundarios

### Consecuencias Positivas:
* Todas las operaciones de reserva y liquidación se ejecutan en microsegundos dentro de la misma transacción de PostgreSQL.
* El costo mensual de cómputo se mantiene garantizado en **S/ 0.00**.
* El 90% de la lógica de dominio se prueba en memoria mediante pruebas unitarias instantáneas sin levantar bases de datos ni servicios externos.

### Consecuencias Negativas y Mitigación:
* *Riesgo:* Acoplamiento accidental entre módulos.
* *Mitigación:* Se implementa análisis estático de dependencias (*ESLint boundary rules*) que impide que el Módulo A importe código interno de la infraestructura del Módulo B sin pasar por su interfaz pública.

---

## 6. Referencias
* Martin Fowler: *Modular Monolith Architecture*.
* Robert C. Martin: *Clean Architecture: A Craftsman's Guide to Software Structure and Design*.
