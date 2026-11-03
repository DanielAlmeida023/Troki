# Integración del frontend

Contrato observado del backend actual; complementar con [API_DEV1](../API_DEV1.md). No están implementadas aquí las pantallas ni las rutas de M6–M11.

Salvo que se escriba la ruta completa, las rutas abreviadas de esta guía llevan el prefijo `/api/v1`. Ejemplo: `/search/categories` significa `/api/v1/search/categories`.

## Montaje y límites de confianza

Integrar las páginas en el mismo App Router y origen que `/api/v1`. Conservar `src/app/api/v1/[...path]/route.ts` y `src/app/health/route.ts`, runtime Node. No crear otra ruta catch-all con el mismo prefijo ni importar pool, Storage administrativo o servicios en componentes cliente. El backend usa pg/sharp y no se ejecuta en Edge puro. La versión actual de Next/React está fijada en package.json; fusionar dependencias y lockfile, sin cambiar stack ni degradar parches para encajar un scaffolding del frontend.

`APP_ORIGIN` es un origen exacto (protocolo, host y puerto), sin ruta; unificar localhost/127.0.0.1 en desarrollo. La API no implementa CORS para un frontend en otra procedencia; OPTIONS devuelve Allow, no Access-Control-Allow-Origin. Usar el despliegue conjunto previsto; un despliegue separado requiere acordar e implementar CORS/cookies/CSRF y probarlo antes de adoptarlo.

No acceder a las tablas mediante Supabase desde navegador. Ninguna variable DATABASE_URL, CRON_SECRET o SUPABASE_SERVICE_ROLE_KEY debe tener prefijo NEXT_PUBLIC_. El Client ID web de Google es público; usar el mismo valor que verifica el servidor. Configurar los orígenes autorizados de Google para cada entorno.

## Sesión de navegador

1. POST `/api/v1/auth/challenge` sin payload. Conservar cookie HttpOnly `troki_auth_challenge`. Respuesta: `{nonce,csrfToken,expiresAt}`.
2. Inicializar Google Identity Services con ese nonce y el Client ID correcto. Obtener un **ID token**, no un access token OAuth.
3. POST `/api/v1/auth/callback`, JSON `{idToken,csrfToken}` del desafío. El navegador conserva cookie del paso 1. Respuesta: `{user,csrfToken,expiresAt}`; cookie HttpOnly `troki_session`; desafío consumido.
4. Mantener csrfToken de sesión en memoria. Tras recarga, GET `/api/v1/auth/me` devuelve `{user,csrfToken}`. No devuelve expiresAt en me. No leer la cookie desde JavaScript ni guardar JWT/sesión en localStorage.
5. En mutaciones autenticadas enviar `X-CSRF-Token` y conservar cookie. POST `/api/v1/auth/logout` exige esa protección; éxito 204. Limpiar estado privado y cachés del cliente.

En fetch del navegador conservar credenciales (`credentials: "same-origin"`, valor por defecto, en el despliegue conjunto). En renderizado servidor de Next no se propagan automáticamente las cookies del navegador a un fetch HTTP interno: reenviar únicamente las credenciales necesarias al backend propio y no compartir su respuesta entre usuarios.

Cookie de sesión SameSite=Lax y Secure en producción; desafío SameSite=Strict. Sesión vence al menor entre 7 días y exp del ID token Google. **No existe refresh token ni endpoint de renovación**; ante 401 solicitar autenticación de nuevo. Login repetido no acredita bono por Dev 1.

Bearer está admitido para clientes con credencial registrada: `Authorization: Bearer <ID token Google validado en callback>`. No es necesario para el frontend de navegador con cookies. El callback no devuelve la credencial opaca de sesión; no intentar obtenerla. Authorization tiene precedencia y uno inválido no hace fallback a cookie. Mutación con bearer no exige X-CSRF-Token, pero sigue la comprobación de Origin cuando está presente. Logout revoca la asociación persistida. Una credencial inválida puede producir 401 incluso en lecturas públicas si se envía; no adjuntar tokens obsoletos.

## Formatos de respuesta reales

**Las entradas de mercado son camelCase, las entidades devueltas son snake_case.** No cambiarlo implícitamente al consumirlas. Fechas son strings ISO en JSON (aunque en TypeScript del servidor sean Date), cantidades/precios son números enteros, IDs son UUID strings. El cliente puede mapear a su modelo de vista en un único adaptador.

| Operación                                   | HTTP y cuerpo de éxito                                                                               |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| challenge/callback/me                       | 200, envoltorios descritos arriba                                                                    |
| logout / pausa de artículo                  | 204, sin cuerpo: no llamar response.json()                                                           |
| crear artículo/necesidad/oferta             | 201, entidad directamente, sin `{data}`                                                              |
| detalle artículo/necesidad y PATCH artículo | 200, entidad directamente                                                                            |
| listar ofertas                              | 200, `{data: NeedOffer[]}`; sin paginación publicada                                                 |
| búsqueda artículos/necesidades y GET /needs | 200, `{data:[],page,pageSize,total}`                                                                 |
| categorías                                  | 200, `{data:[{code,label,base_price_tl}]}`                                                           |
| subir foto                                  | 201, `{id,url,sizeBytes,contentType}`                                                                |
| leer foto                                   | 200 WebP local o 307 a URL firmada en Supabase                                                       |
| calcular tasación                           | 200, `{suggestedPriceTL,unitPriceTL,minTL,maxTL,isSolidarityDonation}`                               |
| simular tasación                            | 200, `{scenarios:[{condition,...camposDeTasacion}]}`                                                 |
| aceptar oferta                              | 200, `{success,escrowId,status,need}` y campos opcionales del resultado Escrow en primera aceptación |

Reaceptar una oferta activa puede no devolver expiresAt; no depender de ese campo para renderizar ni construir cuenta regresiva ficticia. Consultar el detalle de Escrow que publique Dev 2 cuando exista.

### Campos de entidades

| Entidad                     | Campos devueltos                                                                                                                                                                                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User                        | id, email, full_name, is_freshman, role                                                                                                                                                                                                                                                  |
| Item detalle/creación/PATCH | id, owner_id, title, description, category, condition, specs, operational_checklist, unit_price_tl, is_solidarity_donation, preferred_safe_point, quantity_total, quantity_available, quantity_reserved, quantity_delivered, status, created_at, last_activity_at, expires_at, image_ids |
| Need detalle/creación       | id, owner_id, title, description, category, specs, preferred_safe_point, quantity_needed, quantity_pending, quantity_committed, quantity_received, status, created_at, expires_at                                                                                                        |
| NeedOffer                   | id, need_id, seller_id, quantity_offered, condition, specs, operational_checklist, unit_price_tl, is_solidarity_donation, status, created_at                                                                                                                                             |

La búsqueda devuelve proyecciones reducidas: Item incluye id, owner_id, title, description, category, condition, specs, unit_price_tl, is_solidarity_donation, preferred_safe_point, quantity_available, expires_at, image_ids; **no** checklist, total/reservado/entregado, status ni fechas de creación. Need en búsqueda incluye los campos de detalle salvo status y created_at. Solicitar detalle para editar; no tipar una tarjeta de búsqueda como entidad completa.

No hay nombres ni correos del propietario en tarjetas públicas; owner_id no sirve para consultar perfiles arbitrarios (no hay endpoint para ello).

## Recorridos y reglas de interfaz

### Publicar/editar artículo

Obtener categorías de `/search/categories`; las bases SQL son vigentes, no hardcodear precios sugeridos. Usar `/valuation/calculate` o `/valuation/simulate` para vista previa. La creación vuelve a calcular y validar: la vista previa no bloquea un precio. Precios son por unidad; el total de una aceptación/reserva es cantidad × precio unitario, y Dev 2 valida fondos y reglas transaccionales de nuevo.

Subir fotos por `/items/images`, un solo File por multipart (por ejemplo campo `file`), sin fijar Content-Type manualmente: fetch añade boundary. JPEG/PNG/WebP estáticos, máximo 4 MiB y 25 MP; reducir antes de subir si es necesario. El servidor valida bytes y sanitiza; no confiar solo en extensión. Publicar usando los UUID devueltos, no URLs ni storage_key. Fotos opcionales 0–5 propias, orden según imageIds.

Usar `url` del upload o `/api/v1/items/images/{id}` para mostrar imagen. Permitir la redirección 307, no persistir como URL permanente el destino firmado de 60 segundos. Si se usa next/image con optimizador, acordar/probar hosts remotos y cookies; una imagen privada requiere lectura autorizada y no debe compartirse desde una caché pública. El URL del backend puede usarse con img normal.

En PATCH enviar solo campos modificados. Omitido conserva; imageIds:[] quita enlaces; null no equivale a omisión; category no se puede cambiar. Con reservas, cambios materiales dan 409 ACTIVE_RESERVATIONS; todavía puede editarse texto y reponerse total. quantityTotal incluye reservado y entregado, no solo lo disponible. Pausar es DELETE `/items/{id}/pause`; no borra y no cancela reservas. Reactivar con PATCH `{status:"ACTIVE"}`. No ofrecer un botón de borrado definitivo que la API no tiene.

### Necesidad y oferta

Crear necesidad no requiere saldo. Mostrar pendiente, comprometido y recibido por separado. Solo oferente o autor ve sus ofertas según RLS; un array vacío no certifica ausencia global de ofertas. Necesidades no tienen condición/precio hasta que existe oferta. Su búsqueda rechaza condition, minTL, maxTL y affordable=true con 400 UNSUPPORTED_NEED_FILTER; affordable=false se admite como filtro inactivo. No enviar filtros de precio/condición a esta búsqueda.

Aceptar usa POST `/needs/accept-offer` con needId, offerId, acceptedQuantity. El backend determina comprador/vendedor/precio. Una aceptación parcial consume la oferta una vez. Ante 409 refrescar detalle/ofertas; ante 503 no presentar un acuerdo ni descontar saldo localmente. En modo simulation mostrar que no hay movimiento financiero real. Donación 0 TL requiere elegibilidad vigente del solicitante, comprobada en servidor.

### Buscar y reservar

URLSearchParams con filtros de API_DEV1; booleanos query son strings true/false. page empieza en 1, pageSize máximo 50. Parámetros desconocidos/repetidos se rechazan. Búsqueda sin resultados es 200 con data:[], total:0; no un error. No asumir snapshot estable entre páginas mientras otros publican.

`affordable=true` exige sesión y billetera real; no garantiza precio total de varias unidades. La reserva de artículos es responsabilidad de Dev 2 y **no existe todavía en la API Dev 1**. No simularla con PATCH de stock. Un listado puede quedar obsoleto; el resultado de la reserva es la autoridad.

## Errores y reintentos

Cuerpo de error: `application/problem+json`, `{type,title,status,detail,instance,code}`. Tomar decisiones por status/code, no por texto detail. No son enlaces de documentación necesariamente navegables los valores type. Mostrar detail como texto escapado, nunca HTML.

| HTTP / códigos relevantes                                                                                                   | Comportamiento de interfaz                                                 |
| --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 400 INVALID_JSON, DUPLICATE_QUERY, INVALID_MULTIPART                                                                        | Corregir construcción de solicitud; no reintentar idéntica automáticamente |
| 401 UNAUTHENTICATED / INVALID_ID_TOKEN                                                                                      | Limpiar sesión inválida y pedir login                                      |
| 403 INVALID_CSRF / INVALID_ORIGIN                                                                                           | Revisar sesión/configuración; no reenviar mutaciones a ciegas              |
| 403 NOT_OWNER / FRESHMAN_REQUIRED                                                                                           | Explicar restricción; autorización decide el servidor                      |
| 404 ITEM_NOT_FOUND / NEED_NOT_FOUND / IMAGE_NOT_FOUND                                                                       | Recurso ausente o no visible; quitar vista obsoleta                        |
| 409 ACTIVE_RESERVATIONS / STOCK_CONFLICT / OFFER_ALREADY_RESOLVED / PERSISTENCE_CONFLICT                                    | Recargar recurso y pedir decisión sobre datos actuales                     |
| 413 BODY_TOO_LARGE / IMAGE_TOO_LARGE                                                                                        | Reducir archivo/cuerpo                                                     |
| 415 UNSUPPORTED_MEDIA_TYPE                                                                                                  | Usar JSON o multipart apropiado                                            |
| 422 VALIDATION_ERROR / PRICE_OUTSIDE_BAND / SPEC_MISMATCH / EXCESS_QUANTITY / ESCROW_REJECTED                               | Corregir datos/regla; no es fallo de red                                   |
| 429 RATE_LIMITED                                                                                                            | Esperar antes de nuevo intento; no hay Retry-After garantizado             |
| 503 SERVICE_UNAVAILABLE / ESCROW_NOT_CONFIGURED / WALLET_NOT_CONFIGURED / INVALID_ESCROW_RESPONSE / INVALID_WALLET_RESPONSE | Informar indisponibilidad; no inventar éxito/saldo                         |
| 500 INTERNAL_ERROR                                                                                                          | Mensaje general; registrar diagnóstico sin credenciales                    |

No existe clave Idempotency-Key genérica para todos los POST. Deshabilitar doble envío y no reintentar publicaciones/uploads automáticamente tras una respuesta perdida: pueden haberse confirmado. La aceptación sí deduplica por oferta/cantidad mientras el compromiso siga activo; esa propiedad no se extiende al resto de endpoints. GET puede reintentarse de forma acotada. Las respuestas API llevan no-store: no cachear datos privados en service worker ni guardar respuestas mutables como verdad permanente.

## Capacidades aún no publicadas

No hay GET de «mis publicaciones», edición/borrado de necesidades, retiro de ofertas, endpoint de puntos seguros, perfiles públicos, ni rutas financieras en Dev 1. Si una pantalla los necesita, registrar la necesidad y acordar la ampliación con el responsable; no deducirlos a partir de rutas existentes ni acceder directo a SQL. El catálogo SQL de puntos existe, pero frontend requiere contrato de lectura acordado con Dev 2. El saldo inicial, Escrow, FIFO, citas, QR, impacto y disputas esperan M6–M11.
