# Contrato de integración backend con Dev 2

Consultar [la base compartida](BASE_DATOS.md) para tablas, permisos y migraciones. Los pasos de ensamblaje conectan las implementaciones de M6–M11 cuando estén disponibles.

## Compatibilidad con el contrato del plan

Las interfaces originales `IEscrowServiceContract`, `IWalletServiceContract` e `IItemStockReaderContract` conservan sus nombres y firmas en `exchange-contracts.ts`. La integración añade capacidades en `integration-contracts.ts`; conservar compatibilidad de tipos **no significa** que una implementación antigua pueda integrarse sin este adaptador transaccional.

| Ampliación                                          | Motivo                                                                                                                                                                             | Trabajo requerido de Dev 2                                                                                                                    |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `ITransactionalEscrowPort.forTransaction(tx)`       | El contrato original no expresaba cómo compartir la transacción entre Escrow/fondos y aceptación de necesidad. Dos transacciones independientes permiten confirmar solo una mitad. | Implementar el adaptador que devuelve IEscrowServiceContract ligado al tx recibido; no basta inyectar un servicio que use su propio pool/UoW. |
| `INeedFulfillmentContract`                          | Coordinar entrega/cancelación con los contadores de necesidades de forma atómica e idempotente.                                                                                    | Invocar el callback implementado por Dev 1 dentro de la resolución de Escrow/ledger; no volver a escribir esos contadores.                    |
| `IItemInventoryWriter`                              | El lector/restaurador original no cubría reserva y entrega dentro de una transacción externa.                                                                                      | Usar los movimientos transaccionales implementados por Dev 1 y deduplicar por transición de Escrow.                                           |
| `IUserEligibilityContract`                          | Evitar duplicar o congelar la regla anual de cachimbo.                                                                                                                             | Reutilizar la comprobación de Dev 1 al autorizar donaciones.                                                                                  |
| Esquemas Zod de saldo, resultado y estado de Escrow | Comprobar respuestas reales de adaptadores, además de sus tipos TypeScript.                                                                                                        | Devolver los campos y valores documentados; los resultados inválidos se rechazan.                                                             |

También se amplió `IValuationEngine.execute` para admitir `tx` opcional y resultado asíncrono, porque la base de tasación se obtiene de PostgreSQL. Sus consumidores deben usar await y pasar el tx existente si la tasación forma parte de una operación atómica.

Las extensiones anteriores existen en el código actual, pero no forman parte del contrato original del plan. Su aceptación o revisión está pendiente de decisión del responsable del proyecto antes de cerrar la integración.

## Interfaces ejecutables

| Archivo en `src/shared/contracts/` | Exportaciones relevantes                                            | Implementador / consumidor                                   |
| ---------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------ |
| `exchange-contracts.ts`            | `IWalletServiceContract`, `IEscrowServiceContract`, DTO y enums     | Dev 2 implementa; Dev 1 consume                              |
| `exchange-contracts.ts`            | `IItemStockReaderContract`                                          | `container.catalog` implementa; Dev 2 consume                |
| `integration-contracts.ts`         | `ITransactionalEscrowPort.forTransaction(tx)`                       | Dev 2 implementa; aceptación Dev 1 consume                   |
| `integration-contracts.ts`         | `INeedFulfillmentContract.settleInTransaction(tx,escrowId,outcome)` | `container.needs` implementa; Dev 2 consume                  |
| `integration-contracts.ts`         | `IItemInventoryWriter`                                              | `container.catalog` implementa; Dev 2 consume                |
| `integration-contracts.ts`         | `IUserEligibilityContract.isFreshmanInTransaction(tx,userId)`       | `container.auth` implementa; Dev 2 reutiliza                 |
| `valuation-contracts.ts`           | `IValuationEngine.execute(input,tx?)`                               | `container.valuation`; puede devolver Promise, siempre await |
| `error-contracts.ts`               | `AppError`, `ProblemDetails`, `invariant`                           | Compartidos; no devolver errores pg al navegador             |
| `marketplace-contracts.ts`         | Zod y tipos de entradas de mercado                                  | Dev 1; reutilizables sin inventar otra validación            |

Los esquemas `RequestItemEscrowSchema` y `AcceptNeedOfferEscrowSchema` actuales usan `.strict()`: rechazan claves desconocidas. El ejemplo original del plan no declaraba `.strict()` (Zod por defecto elimina campos extra). Se mantienen los campos/tipos publicados, pero este cambio de comportamiento también debe tenerse presente al revisar compatibilidad; no añadir metadatos al DTO sin acordarlo.

`SqlClient`, `Actor`, `IUnitOfWork` están en `src/shared/db/unit-of-work.ts`. `tx.query` devuelve `{rows,rowCount}`; no asumir cliente Supabase/PostgREST ni método `.from()`. Usar consultas parametrizadas.

### Billetera

Firma: `getAvailableBalance(userId: string): Promise<{availableTL:number;lockedTL:number}>`. Ambos saldos: enteros seguros, no negativos; TL sin decimales. Dev 1 valida el resultado y devuelve 503 `INVALID_WALLET_RESPONSE` si es inválido. Se consulta únicamente para búsqueda `affordable=true`; el filtro compara **una unidad**, no garantiza fondos al reservar. Dev 2 vuelve a comprobar/bloquear fondos dentro de la transacción de Escrow. No representar caída de billetera como saldo cero.

### Escrow

`ITransactionalEscrowPort.forTransaction(tx: SqlClient): IEscrowServiceContract` debe ligar todas las operaciones al **mismo tx recibido**, sin abrir conexión ni BEGIN/COMMIT/ROLLBACK propios.

`IEscrowServiceContract` publica:

- `createFromItemRequest({itemId,buyerId,requestedQuantity,unitPriceTL,isSolidarityDonation})`.
- `createFromNeedOffer({needId,offerId,buyerId,sellerId,acceptedQuantity,unitPriceTL,isSolidarityDonation})`.
- `getEscrowState(escrowId)` devuelve `{status,meetingScheduled:boolean}`.

Los dos métodos de creación devuelven `EscrowCreationResult`: `success`, `status`, y campos opcionales `escrowId`, `queuePosition`, `expiresAt`, `errorMessage`. UUID válidos; posición positiva; fecha ISO con zona. **La aceptación de necesidad exige success=true, escrowId y status=LOCKED_72H**. `WAITLIST_QUEUED` pertenece al contrato general de artículos: no es un éxito admisible para aceptar una oferta de necesidad. Rechazo con success=false produce 422 `ESCROW_REJECTED`; forma inválida o éxito incompatible produce 503 `INVALID_ESCROW_RESPONSE` y rollback.

Estados compartidos: `LOCKED_72H`, `MEETING_SCHEDULED`, `CHECKED_IN_BOTH`, `COMPLETED`, `CANCELLED_FREE`, `CANCELLED_LATE`, `CANCELLED_NO_SHOW`, `EXPIRED`, `DISPUTED`. No introducir un estado genérico `CANCELLED` en ese enum: es el resultado simplificado que recibe el callback de necesidades.

## Ensamblaje por integrar

1. Conservar un pool de ejecución y `PostgresUnitOfWork`; construir implementaciones Dev 2 del wallet y puerto Escrow.
2. Pasar `wallet` y `escrow` a `createContainer({pool,googleClientId,storage,wallet,escrow})` en `src/runtime.ts`. Actualmente esa función **no los pasa**. Cambiar el arranque es necesario; una variable de entorno no conecta servicios.
3. Proporcionar a Dev 2 `container.catalog` como lector/escritor de inventario, `container.needs` como callback de cumplimiento y `container.auth` para elegibilidad. Completar el enlace de estas dependencias antes de atender solicitudes. No llamar al contenedor global desde dominio ni crear un segundo runtime.
4. Mantener el singleton/lifecycle del runtime; cerrar el pool solo al terminar proceso/prueba, no por solicitud.
5. Montar rutas de Dev 2 en `src/http/handler.ts` y registrar cada método/ruta en `src/http/methods.ts`. El catch-all Next no las habilita automáticamente. Reutilizar `currentUser`, `mutationUser`, `readJson` y `problemResponse`; comprobar autorización del recurso además de sesión.
6. El prefijo es `/api/v1`: Dev 2 dispone de `/wallet/*`, `/escrow/*`, `/meetings/*`, `/qr/*`, `/impact/*`, `/governance/*`. Sus endpoints concretos y payloads aún deben entregarse por Dev 2; esta guía no los inventa.
7. Añadir migraciones y pruebas reales; retirar dobles de la composición de producción. `integrationMode=configured` solo indica presencia de puertos, no certifica su salud.

Para el ensamblaje, los exports actuales son `PostgresUnitOfWork`, `createPool` y `createContainer`, no un export `supabaseAdmin` ni una clase `SupabaseUnitOfWork`.

## Transacciones y concurrencia

El UoW usa SERIALIZABLE, `SET LOCAL ROLE troki_app`, contexto local `app.user_id`/`app.system`, timeout de sentencia de 10 segundos y hasta **tres reintentos después del intento inicial** para 40001/40P01. Un callback puede ejecutarse cuatro veces. No enviar correos, notificaciones, HTTP, QR publicados ni efectos no reversibles dentro de él; coordinar esos efectos después del commit sin duplicarlos al reintentar.

No anidar `db.run` dentro del callback para una operación que debe ser atómica. No ejecutar `Promise.all` con consultas sobre el mismo cliente. No cambiar el rol o contexto del `tx` recibido para saltar permisos. Una transacción interna de resolución puede iniciarse por backend autorizado con `{system:true}`; jamás con un campo del cliente.

Orden actual de aceptación: **needs → need_offers → bloqueos financieros de Dev 2**. La resolución debe respetar ese mismo orden: localizar referencias sin bloquear primero, bloquear necesidad/oferta antes de Escrow/wallet si comparten esas filas, y volver a validar estado bajo bloqueo. No bloquear Escrow y luego entrar al callback invirtiendo el orden. Para artículos, conservar `items → wallets` y orden determinista por UUID al bloquear varias billeteras. El orden final de Escrow/ledger/FIFO debe acordarse y probarse con Dev 2; los reintentos no sustituyen esta coordinación. Una oferta de necesidad actual **no tiene item_id**: no descontar stock de un artículo ficticio.

### Aceptación de necesidad

1. Dev 1 autentica al autor, bloquea necesidad y oferta, comprueba propiedad, vigencia, pendiente, cantidad y elegibilidad de donación.
2. Dev 2 crea Escrow y bloquea fondos con el tx recibido. Precio y participantes proceden de filas persistidas; no del navegador.
3. Dev 1 registra `need_commitments`, marca oferta ACCEPTED y mueve pendiente→comprometido. **Dev 2 no actualiza esos contadores.**
4. Cualquier fallo revierte Escrow, ledger y necesidad juntos. No ocultar excepciones después de escribir.
5. Repetir misma oferta/cantidad mientras COMMITTED devuelve el mismo escrow y su estado actual; diferente cantidad o compromiso ya resuelto da 409. Una aceptación parcial consume la oferta una vez; el remanente requiere otra oferta.

### Finalización o cancelación de necesidad

Dentro de la misma transacción que resuelve Escrow/ledger, Dev 2 llama:

```ts
await needs.settleInTransaction(tx, escrowId, 'COMPLETED');
// o 'CANCELLED'; nunca ambos para la misma resolución
```

COMPLETED mueve comprometido→recibido; CANCELLED mueve comprometido→pendiente. La oferta y el compromiso se actualizan juntos. Repetición del mismo resultado es no-op; resultado opuesto da 409 `CONFLICTING_SETTLEMENT`. Si no existe compromiso: 404 `COMMITMENT_NOT_FOUND`; el callback corresponde a Escrow originado en necesidad, no a todos los Escrow.

Dev 2 debe definir la correspondencia de sus estados terminales de cancelación/expiración al resultado CANCELLED, aplicar primero sus reglas de penalización y asegurar una sola resolución. DISPUTED no equivale automáticamente a entrega ni cancelación. La necesidad vuelve a OPEN o EXPIRED según vigencia, o FULFILLED si ya recibió todo. Cancelar no renueva su fecha de vencimiento.

### Inventario de artículos

| Operación interna                    | Disponible | Reservado | Entregado |
| ------------------------------------ | ---------: | --------: | --------: |
| `reserveInTransaction(tx,itemId,q)`  |         −q |        +q |         0 |
| `releaseInTransaction(tx,itemId,q)`  |         +q |        −q |         0 |
| `completeInTransaction(tx,itemId,q)` |          0 |        −q |        +q |

La reserva valida ACTIVE, vigencia y disponibilidad mediante UPDATE condicional. Liberar/completar exige reservado suficiente, incluso si el artículo fue pausado/caducó. Fallo: 409 `STOCK_CONFLICT`. El escritor no autentica compradores ni comprueba billetera: Dev 2 verifica propietario, precio, elegibilidad y reglas de M7 desde datos persistidos. El lector `checkStockAvailability` es orientativo; su resultado no bloquea ni reserva.

Estos movimientos no reciben escrowId: **Dev 2 debe deduplicar por transición de Escrow antes de invocarlos**, en la misma transacción. El método heredado `restoreStockOnCancellation` abre su propio UoW; no usarlo en una liquidación que necesita atomicidad con ledger. No mezclar llamadas al puerto con SQL duplicado de contadores.

## Identidad y primer acceso

El UUID estable es `users.id`; `google_sub` identifica al proveedor y el correo no es una FK. El bono inicial de 50 TL corresponde a M6; no está acreditado por M1. Dev 2 debe definir el hook idempotente o aprovisionamiento perezoso con clave única por usuario, sin duplicar bono en logins o reintentos. No consultar `is_freshman` como garantía perpetua: usar `auth.isFreshmanInTransaction` para donaciones, que evalúa identidad y año actual de Lima.

Dev 2 reutiliza sesión y CSRF del backend. El cliente no puede enviar buyerId/sellerId para elegir su identidad; esos campos son DTO **internos** construidos por servicios autorizados. El rol M11 y la ubicación/validación de puntos seguros requieren autorización propia, no simplemente login.
