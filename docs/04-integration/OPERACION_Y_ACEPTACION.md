# Operación y aceptación de la integración

Procedimiento para ensamblar y comprobar los servicios reales. Complementa [backend](BACKEND_DEV2.md), [frontend](FRONTEND.md) y [base compartida](BASE_DATOS.md).

## Preparación y configuración

Usar versiones de package.json/lockfile (Node 24 recomendado, engines >=22; pnpm 11.25.0). `pnpm install --frozen-lockfile`. En Windows sin pnpm en PATH, `./scripts/pnpm.ps1` acepta sus mismos argumentos. PostgreSQL 16; desarrollo puede usar `pnpm db:local`. Copiar .env.example a .env sin versionar secretos.

| Variable                  | Alcance / requisito                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| DATABASE_URL              | Servidor. PostgreSQL, login dedicado de runtime miembro de troki_app; en migración usar valor administrativo separado en ese proceso |
| DATABASE_SSL              | true para migración remota y runtime remoto; producción runtime impone TLS remoto incluso si no se declara                           |
| GOOGLE_CLIENT_ID          | Obligatoria backend; debe coincidir con Client ID web que usa frontend                                                               |
| APP_ORIGIN                | Obligatoria, origen exacto; HTTPS en producción; no admite lista de orígenes                                                         |
| INTEGRATION_MODE          | unavailable (default) o simulation; simulation prohibida en producción. No admite configured como entrada                            |
| STORAGE_DRIVER            | local en desarrollo, supabase obligatorio en producción                                                                              |
| IMAGE_DIRECTORY           | Solo almacenamiento local; default .local/images                                                                                     |
| SUPABASE_URL              | Backend; HTTPS en producción con Storage Supabase                                                                                    |
| SUPABASE_SERVICE_ROLE_KEY | Secreto exclusivo backend; no es la contraseña de PostgreSQL ni debe llegar al navegador                                             |
| SUPABASE_STORAGE_BUCKET   | Bucket privado, default item-images                                                                                                  |
| CRON_SECRET               | Secreto aleatorio mínimo 32 caracteres; necesario para invocar job HTTP autenticado                                                  |
| PORT                      | Puerto Next local/start; no modifica APP_ORIGIN automáticamente                                                                      |
| NEXT_TELEMETRY_DISABLED   | 1 para desactivar telemetría en build/ejecución                                                                                      |
| TEST_DATABASE_URL         | Solo tests; conexión con capacidad de crear bases/roles de prueba; nunca credencial del navegador                                    |

El código no administra un gestor de secretos: configurarlo por entorno en el proveedor. Mantener desarrollo, pruebas y producción separados en DB, bucket, OAuth y secretos. Dev 2 debe proporcionar las variables y secretos que requieran QR y sus demás jobs.

## Fusión y despliegue conjunto

1. Comparar ramas con los documentos originales y el inventario de archivos compartidos. Resolver contratos, esquema y versiones antes de fusionar composición.
2. Integrar migraciones Dev 2 sobre v1–v3; preservar SQL/checksums existentes. Revisar tablas/FK, grants, RLS, claves únicas idempotentes, backfill y orden de bloqueos.
3. Conectar los servicios reales en container/runtime y registrar métodos/rutas. No sustituir los puertos con HTTP entre funciones serverless si requieren una transacción SQL común.
4. Integrar páginas frontend manteniendo Route Handlers y runtime Node, configuración Next y versiones compatibles. Fusionar package.json/lockfile, no instalar un segundo backend.
5. Probar instalación limpia y actualización de base con datos; ejecutar controles locales y pruebas reales de integración antes del despliegue.
6. En staging, ejecutar pnpm db:migrate con credencial administrativa y DATABASE_SSL=true para PostgreSQL remoto. El administrador debe poder instalar extensiones, crear/conceder troki_app y ser BYPASSRLS para proyección v3. Verificar las capacidades del proveedor antes del rollout, no conceder privilegios extra al runtime para compensar un error.
7. Conceder membresía troki_app al login dedicado, sin BYPASSRLS/superuser. Crear bucket privado. Configurar runtime y OAuth. pnpm build y pnpm start para ejecución Node; Vercel reconoce framework nextjs en vercel.json.
8. Realizar smoke de /health y /api/v1/search/categories. Health prueba proceso y declara modo; **no comprueba conexión, saldo ni salud de Dev 2**. Categorías comprueba consulta SQL. Probar una operación real autorizada por cada módulo integrado.
9. Activar cron y probar Authorization Bearer CRON_SECRET. Horario actual `0 5 * * *`: 05:00 UTC, 00:00 Lima. No duplicarlo accidentalmente al fusionar crons Dev 2. Disponible pnpm worker:expire por CLI. Las lecturas aplican caducidad aunque cron se retrase.
10. Registrar release, versiones SQL aplicadas, resultados y rollback viable. Migrar de forma compatible antes de activar código dependiente. Si hay fallo, no borrar historial: volver a código compatible o aplicar corrección aditiva/restauración ensayada.

Pool actual: máximo 10 conexiones por instancia, timeout de conexión 5 s e inactividad 10 s. Dimensionar concurrencia serverless/pooler según presupuesto de conexiones; no interpretar max=10 como límite global. La persistencia debe usar contexto local de transacción para ser compatible con pooler transaccional. El runtime valida TLS y certificados; resolver trust/CA, no desactivar verificación.

## Matriz de aceptación conjunta

Registrar por fila versión, entorno, resultado y evidencia (sin tokens ni PII). «Pendiente» hasta ejecutar con implementaciones reales; los dobles actuales no satisfacen esta matriz.

| ID      | Participantes / escenario                                | Resultado verificable requerido                                                                                                |
| ------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| DB-01   | Ambos: instalación limpia + upgrade con datos v1/v3      | Versiones únicas, datos conservados, checksum estable, segunda ejecución no-op                                                 |
| DB-02   | Ambos: roles runtime y navegador                         | Runtime asume rol; navegador no lee/escribe/trunca; RLS separa identidades en conexiones reutilizadas                          |
| DB-03   | Ambos: Escrow/FK y catálogos                             | UUID compatibles, referencia cruzada válida, puntos existentes conservados y nuevos utilizables                                |
| AUTH-01 | Frontend + M1: Google real, recarga, logout              | nonce de un uso, sesión/CSRF correctos, bearer revocado, sesión caducada vuelve a login                                        |
| WAL-01  | M1 + M6: logins/reintentos simultáneos                   | Un solo bono de 50 TL, una sola billetera por usuario; fallo no duplica acreditación                                           |
| ITEM-01 | M2 + M6/M7: varias reservas por última unidad            | Nunca stock/saldo negativo ni doble reserva; transacción perdedora no deja ledger/escrow parcial                               |
| ITEM-02 | M2 + M7: cancelar/completar repetidos                    | Un único movimiento de stock por transición; disputa no liquida sola; pausa conserva reserva                                   |
| NEED-01 | M3 + M6/M7: aceptar oferta parcial y repetir             | Un Escrow/compromiso, contadores coherentes, rechazo de cantidad distinta o resultado incompatible                             |
| NEED-02 | M3 + M6/M7: dos ofertas compiten por pendiente           | Nunca se excede cantidad; rollback conjunto de fondos y compromiso                                                             |
| NEED-03 | M3 + Dev 2: resolver/cancelar, repetir y contradecir     | Restitución/recepción una sola vez, conflicto contrario rechazado, ledger consistente                                          |
| TX-01   | Ambos: fallo entre creación Escrow y commit necesidad    | No queda una mitad confirmada, aunque adaptador haya escrito antes de fallar                                                   |
| TX-02   | Ambos: deadlock/serialización/timeout/desconexión        | Reintentos acotados, sin efectos externos duplicados, error recuperable y conexión descartada si falla rollback                |
| DON-01  | M1/M2/M3 + M7: donación 0 TL                             | Elegibilidad actual de servidor, sin confiar en flags/precios/identidades del cliente                                          |
| UI-01   | Frontend + M2: imagen, creación, PATCH, pausa            | Fotos propias, redirección firmada, omitidos preservados, 204 manejado sin JSON, 409 actualiza vista                           |
| UI-02   | Frontend + M5/M6: búsqueda/filtros/páginas/saldo         | Proyecciones parciales bien tipadas, vacío válido, saldo no se interpreta como autorización de reserva                         |
| SEC-01  | Todos: ID ajeno, CSRF, Origin, campos extra, 401/403/404 | Rechazo sin fuga, sin acceso directo desde navegador a tablas o claves                                                         |
| OPS-01  | Backend + despliegue: Storage, cron, reinicio            | Bucket privado, sanitización, URLs temporales, caducidad idempotente y sesiones persistentes                                   |
| E2E-01  | Todos: recorrido del plan §6                             | Artículo stock 2 → reserva 1 y bloqueo 45 TL → cita/punto → check-in/geocerca/QR → liquidación y bono +5 TL según reglas Dev 2 |

Para E2E-01, preparar un artículo tasado a 45 TL y añadir `tests/integration/full-exchange-flow.test.ts` al integrar M1–M11. Ejecutarlo con los servicios reales, no con los dobles de simulación.

Comandos existentes:

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm build
pnpm test:coverage
pnpm test:deployment
# o pnpm check para toda la secuencia
```

`test:deployment` requiere build previo. Tests Dev 1 crean bases aisladas aleatorias; si se usa TEST_DATABASE_URL no se vacía la base indicada. Dev 2 debe añadir sus pruebas a la suite/CI sin sobreescribir fixtures de Dev 1 ni usar datos productivos. `.github/workflows/backend.yml` ya comprueba Dev 1 con PostgreSQL 16; ampliarla para módulos nuevos. Ejecutar las pruebas de carga previstas en el SAD sobre el despliegue integrado.

## Registro de decisiones pendientes

| Tema                                                            | Responsable que debe cerrar   | Condición para cierre                                                           |
| --------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------- |
| DDL de M6–M11, FK escrow y versiones compartidas                | Dev 2 + Dev 1                 | Migración publicada y upgrade probado, incluidos datos de simulación existentes |
| Orden completo de locks y terminales Escrow→callback            | Dev 2 + Dev 1                 | Orden documentado y pruebas concurrentes cruzadas                               |
| Aprovisionamiento de billetera y bono inicial                   | M6 + M1                       | Hook o estrategia perezosa idempotente probada                                  |
| Rutas/DTO de M6–M11 y catálogo de puntos                        | Dev 2 + frontend              | Contratos entregados, métodos registrados y pruebas de consumidor               |
| Pantallas que requieren listados propios u otras rutas ausentes | Frontend + módulo propietario | Necesidad acordada; endpoint implementado o alcance ajustado explícitamente     |
| SRS ausente y bases/formatos sin definición original completa   | Producto + ambos backend      | Fuente confirmada; cambios mínimos y trazables, sin inventar requisitos         |
| Credenciales/roles efectivos Supabase, OAuth, Vercel y jobs     | Responsable de despliegue     | Smoke real de staging y permisos verificados                                    |
| Retención de fotos huérfanas y datos personales                 | Producto + backend/operación  | Política y reconciliación/purga definidas y probadas                            |

## Diagnóstico de fallos

Guardar versión de aplicación/migraciones, entorno, escenario, timestamp con zona, status/code y resultado de invariantes. No guardar Authorization, cookies, JWT, claves de servicio ni cuerpos con datos personales en reportes. Los errores públicos son genéricos; distinguir configuración, conflicto de negocio y caída temporal con trazas del servidor. Ante foto huérfana por fallo SQL y fallo de compensación, revisar diagnóstico y Storage antes de purgar: no borrar objetos enlazados.
