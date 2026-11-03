# Integración de Dev 1 con Dev 2 y frontend

Guía para conectar M6–M11 y el frontend con el backend de mercado existente.

## Documentos y orden de lectura

1. [Base de datos compartida](BASE_DATOS.md): diccionario, relaciones, invariantes, RLS, propiedad y evolución del esquema.
2. [Integración backend](BACKEND_DEV2.md): puertos, ensamblaje, transacciones, bloqueos y liquidaciones.
3. [Integración frontend](FRONTEND.md): sesión, formatos de respuesta, recorridos, errores y capacidades ausentes.
4. [Operación y aceptación](OPERACION_Y_ACEPTACION.md): configuración, migración, despliegue, pruebas y registro de acuerdos pendientes.
5. [API de Dev 1](../API_DEV1.md): inventario de endpoints, payloads, validaciones y filtros. Complementa esta guía; no es una API de M6–M11.

## Fuentes y precedencia

- Requisitos y reparto: [plan original](../PLAN_IMPLEMENTACION_2_PERSONAS.md), [SAD](../02-architecture/SAD-Troki-arc42.md) y ADR en `docs/02-architecture/`.
- Definiciones ejecutables: `src/shared/contracts/`, `src/shared/db/migration-files.ts`, SQL versionado, servicios y Route Handlers.
- Diseño detallado: [patrones y servicios](../02-architecture/design/detailed-design-patterns.md); [estrategia de pruebas](../02-architecture/testing/test-strategy-plan.md).
- Decisiones de frontera: [ADR-001 monolito modular](../02-architecture/adrs/ADR-001-architectural-style-modular-monolith-clean-architecture.md), [ADR-002 persistencia/RLS/ledger](../02-architecture/adrs/ADR-002-persistence-postgresql-rls-append-only-ledger.md), [ADR-003 concurrencia](../02-architecture/adrs/ADR-003-concurrency-escrow-atomic-locking-anti-double-spending.md), [ADR-004 coordinación](../02-architecture/adrs/ADR-004-structured-coordination-zero-free-text-infra-cost-zero.md), [ADR-005 QR/presencia](../02-architecture/adrs/ADR-005-presencial-verification-totem-checkin-dynamic-qr-ed25519.md).

La arquitectura y el plan originales son la fuente de requisitos. Las diferencias de contratos que afectan al ensamblaje están identificadas en [BACKEND_DEV2](BACKEND_DEV2.md); deben resolverse antes de cerrar la integración.

Las rutas de código escritas entre comillas invertidas son relativas a la raíz del repositorio. Los contratos TypeScript se importan desde su fuente: no crear copias divergentes en cada módulo. El frontend usa DTO HTTP; no importa `pg`, servicios internos ni secretos.

## Reparto y archivos de coordinación

| Superficie                                                           | Responsable de implementación | Coordinación obligatoria                           |
| -------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------- |
| M1–M5, contadores y fotos del mercado                                | Dev 1                         | Consumidores de sus contratos                      |
| M6–M11, ledger, Escrow, FIFO, citas, QR, impacto y gobierno          | Dev 2                         | Dev 1 para atomicidad, identidad y referencias SQL |
| Base PostgreSQL, manifiesto de migraciones y catálogos referenciados | Compartida                    | Ambos antes de asignar versiones, FK o permisos    |
| `src/shared/contracts/`, `src/core/container.ts`, `src/runtime.ts`   | Compartida                    | Ambos; preservar compatibilidad                    |
| `src/http/handler.ts`, `src/http/methods.ts`, App Router             | Compartida                    | Ambos y frontend; sin solapar rutas                |
| `package.json`, lockfile, configuración Next/TS/CI/Vercel            | Compartida                    | Backend, frontend y responsable de despliegue      |
| Pantallas, estado de sesión, formularios y accesibilidad             | Frontend                      | Contrato HTTP y disponibilidad real de módulos     |

El aislamiento por carpetas no evita conflictos en estos archivos compartidos. Revisarlos explícitamente en la fusión. No reemplazar sus versiones completas con las de otra rama ni mantener dos UoW o dos servidores.

## Estado de integración

`unavailable` devuelve 503 cuando se necesita billetera/Escrow; `simulation` usa dobles sin valor financiero, solo desarrollo. **Ninguno equivale a integración productiva.** El contenedor admite servicios reales por inyección; el runtime actual todavía no los construye. No existe un valor de entorno `configured`: ese estado de health lo calcula el contenedor cuando recibe ambos puertos.

El esquema actual contiene tablas de Dev 1 y catálogos compartidos. Las tablas financieras y de coordinación de Dev 2 todavía no existen. Deben añadirse mediante migraciones, sin reconstruir ni renombrar la base existente.
