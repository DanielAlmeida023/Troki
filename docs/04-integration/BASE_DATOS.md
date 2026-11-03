# Base de datos compartida: contrato y evolución

Estado: migraciones 1–3, PostgreSQL 16. La base es **única y compartida**, aunque cada módulo tiene responsabilidad sobre sus datos. No crear una segunda tabla users/items/needs en Dev 2 ni sincronizar copias mediante HTTP.

## Fuente ejecutable y migraciones

| Versión | Archivo desde la raíz                                       | Efecto                                                                         |
| ------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1       | `src/shared/db/schema.sql`                                  | Tablas, catálogos, índices, triggers, rol y RLS iniciales                      |
| 2       | `src/shared/db/migrations/002-audit-integrity.sql`          | Alias OIDC de sesión, FK compuesta oferta/necesidad, trigger de dueño de fotos |
| 3       | `src/shared/db/migrations/003-public-search-projection.sql` | Proyección pública restringida de búsqueda y endurecimiento de funciones       |

El orden está en `src/shared/db/migration-files.ts`; **añadir un archivo no lo ejecuta** si no se registra allí. `pnpm db:migrate` usa DATABASE_URL del proceso como conexión administrativa; no hay una variable MIGRATION_DATABASE_URL implementada. Usar otro valor de DATABASE_URL en el job de migración, sin reemplazar el secreto de ejecución de la aplicación.

Migraciones con SHA-256 en `public.schema_migrations`, bloqueo advisory y transacción común. Las ya aplicadas son inmutables, incluidos cambios de texto que alteren checksum. No editar v1–v3, borrar historial, usar sincronización automática de ORM ni reiniciar la base para integrar. Reservar con ambos desarrolladores la siguiente versión libre; actualmente sería 4, pero no asumirla sin revisar la rama integrada. Rollback operativo mediante nueva migración compatible o restauración verificada; no hay scripts down.

## Propiedad y accesos entre módulos

| Datos                                                              | Responsable de escritura funcional                       | Uso de otros módulos                                                   |
| ------------------------------------------------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------- |
| users, sessions, auth_challenges                                   | M1 / Dev 1                                               | Dev 2 referencia users.id; reutiliza autenticación                     |
| categories                                                         | Catálogo/tasación Dev 1; cambios de producto coordinados | M10 puede referenciar code; no cambiar códigos unilateralmente         |
| safe_points                                                        | Catálogo compartido; ampliación/coordenadas por Dev 2    | Dev 1 valida FK; conservar code estable                                |
| items, item_images, item_photo_links                               | M2 / Dev 1                                               | Dev 2 lee datos necesarios y usa puerto de inventario para movimientos |
| needs, need_offers, need_commitments                               | M3 / Dev 1                                               | Dev 2 crea Escrow y llama callback; no duplica UPDATE de cantidades    |
| Futuras tablas wallet/ledger/escrow/FIFO/citas/QR/impacto/gobierno | M6–M11 / Dev 2                                           | No existen todavía; publicar DDL y contratos al integrarlas            |
| schema_migrations                                                  | Migrador administrativo compartido                       | API y navegador no lo modifican                                        |

«Responsable» describe la frontera funcional, no una base separada ni ACL por módulo: el backend comparte rol de confianza. La autorización de negocio sigue siendo necesaria.

## Relaciones actuales y futuras

```mermaid
erDiagram
  users ||--o{ sessions : autentica
  users ||--o{ items : publica
  users ||--o{ item_images : posee
  users ||--o{ needs : solicita
  users ||--o{ need_offers : ofrece
  categories ||--o{ items : clasifica
  categories ||--o{ needs : clasifica
  safe_points ||--o{ items : preferido
  safe_points ||--o{ needs : preferido
  items ||--o{ item_photo_links : ordena
  item_images ||--o| item_photo_links : enlaza
  needs ||--o{ need_offers : recibe
  needs ||--o{ need_commitments : compromete
  need_offers ||--o| need_commitments : acepta
```

`need_commitments.escrow_id` es UUID PK **sin FK a Escrow hoy**, porque la tabla de Dev 2 aún no existe. Al crear Escrow, acordar nombre/PK y añadir FK por migración si los datos existentes lo permiten. No inventar ahora el nombre de esa tabla. La FK compuesta `(offer_id,need_id)` ya impide vincular un compromiso a otra necesidad. No existe relación `need_offers.item_id`.

Todas las FK existentes usan NO ACTION por defecto: no hay cascadas de borrado. No borrar usuarios o catálogos referenciados. Cualquier anonimización, baja o retención requiere una política y migración coordinadas que preserve trazabilidad financiera. UUID y códigos se mantienen estables; no usar email como clave entre módulos.

## Diccionario físico

Definiciones extraídas de v1; las adiciones v2 se detallan después. Cada entrada conserva tipos, nulabilidad, defaults y checks exactos del DDL. En PostgreSQL, ausencia de NOT NULL permite NULL salvo PK. Las columnas JSONB son objetos de dominio, no texto JSON serializado dos veces. API aplica validaciones adicionales que SQL no enumera (tallas, máximos, especificaciones y banda de tasación).

### `users`

| Columna o restricción | Definición SQL                                                                                        |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| `id`                  | `uuid PRIMARY KEY DEFAULT gen_random_uuid()`                                                          |
| `google_sub`          | `text NOT NULL UNIQUE`                                                                                |
| `email`               | `text NOT NULL UNIQUE CHECK (email ~ '^[^@]+@pucp[.]edu[.]pe$')`                                      |
| `full_name`           | `text NOT NULL`                                                                                       |
| `is_freshman`         | `boolean NOT NULL`                                                                                    |
| `role`                | `text NOT NULL DEFAULT 'ROLE_STUDENT' CHECK (role IN ('ROLE_STUDENT','ROLE_MODERATOR','ROLE_ADMIN'))` |
| `created_at`          | `timestamptz NOT NULL DEFAULT now()`                                                                  |
| `updated_at`          | `timestamptz NOT NULL DEFAULT now()`                                                                  |

### `auth_challenges`

| Columna o restricción | Definición SQL                               |
| --------------------- | -------------------------------------------- |
| `id`                  | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` |
| `secret_hash`         | `text NOT NULL UNIQUE`                       |
| `nonce`               | `text NOT NULL`                              |
| `expires_at`          | `timestamptz NOT NULL`                       |

### `sessions`

| Columna o restricción | Definición SQL                       |
| --------------------- | ------------------------------------ |
| `token_hash`          | `text PRIMARY KEY`                   |
| `user_id`             | `uuid NOT NULL REFERENCES users(id)` |
| `expires_at`          | `timestamptz NOT NULL`               |
| `created_at`          | `timestamptz NOT NULL DEFAULT now()` |

### `categories`

| Columna o restricción | Definición SQL                                             |
| --------------------- | ---------------------------------------------------------- |
| `code`                | `text PRIMARY KEY`                                         |
| `label`               | `text NOT NULL`                                            |
| `base_price_tl`       | `integer NOT NULL CHECK(base_price_tl BETWEEN 10 AND 150)` |

### `safe_points`

| Columna o restricción | Definición SQL     |
| --------------------- | ------------------ |
| `code`                | `text PRIMARY KEY` |
| `label`               | `text NOT NULL`    |

### `item_images`

| Columna o restricción | Definición SQL                                                   |
| --------------------- | ---------------------------------------------------------------- |
| `id`                  | `uuid PRIMARY KEY DEFAULT gen_random_uuid()`                     |
| `owner_id`            | `uuid NOT NULL REFERENCES users(id)`                             |
| `storage_key`         | `text NOT NULL UNIQUE`                                           |
| `size_bytes`          | `integer NOT NULL CHECK(size_bytes > 0 AND size_bytes < 300000)` |
| `created_at`          | `timestamptz NOT NULL DEFAULT now()`                             |

### `items`

| Columna o restricción    | Definición SQL                                                                                                             |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | `uuid PRIMARY KEY DEFAULT gen_random_uuid()`                                                                               |
| `owner_id`               | `uuid NOT NULL REFERENCES users(id)`                                                                                       |
| `title`                  | `text NOT NULL CHECK(length(title) BETWEEN 3 AND 120)`                                                                     |
| `description`            | `text NOT NULL CHECK(length(description) <= 2000)`                                                                         |
| `category`               | `text NOT NULL REFERENCES categories(code)`                                                                                |
| `condition`              | `text NOT NULL CHECK(condition IN ('EXCELENTE','BUENO','FUNCIONAL'))`                                                      |
| `specs`                  | `jsonb NOT NULL`                                                                                                           |
| `operational_checklist`  | `jsonb NOT NULL CHECK(operational_checklist @> '{"functional":true,"safe":true,"clean":true}'::jsonb)`                     |
| `unit_price_tl`          | `integer NOT NULL CHECK(unit_price_tl BETWEEN 0 AND 150)`                                                                  |
| `is_solidarity_donation` | `boolean NOT NULL`                                                                                                         |
| `preferred_safe_point`   | `text NOT NULL REFERENCES safe_points(code)`                                                                               |
| `quantity_total`         | `integer NOT NULL CHECK(quantity_total > 0)`                                                                               |
| `quantity_available`     | `integer NOT NULL CHECK(quantity_available >= 0)`                                                                          |
| `quantity_reserved`      | `integer NOT NULL DEFAULT 0 CHECK(quantity_reserved >= 0)`                                                                 |
| `quantity_delivered`     | `integer NOT NULL DEFAULT 0 CHECK(quantity_delivered >= 0)`                                                                |
| `status`                 | `text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','PAUSED','EXPIRED'))`                                            |
| `created_at`             | `timestamptz NOT NULL`                                                                                                     |
| `last_activity_at`       | `timestamptz NOT NULL`                                                                                                     |
| `expires_at`             | `timestamptz NOT NULL`                                                                                                     |
| `search_text`            | `text NOT NULL DEFAULT ''`                                                                                                 |
| `search_vector`          | `tsvector NOT NULL DEFAULT ''::tsvector`                                                                                   |
| Restricción CHECK        | `CHECK(quantity_total = quantity_available + quantity_reserved + quantity_delivered)`                                      |
| Restricción CHECK        | `CHECK((is_solidarity_donation AND unit_price_tl=0) OR (NOT is_solidarity_donation AND unit_price_tl BETWEEN 10 AND 150))` |

### `item_photo_links`

| Columna o restricción   | Definición SQL                                     |
| ----------------------- | -------------------------------------------------- |
| `item_id`               | `uuid NOT NULL REFERENCES items(id)`               |
| `image_id`              | `uuid NOT NULL UNIQUE REFERENCES item_images(id)`  |
| `position`              | `integer NOT NULL CHECK(position BETWEEN 0 AND 4)` |
| Restricción PRIMARY KEY | `PRIMARY KEY(item_id,image_id)`                    |
| Restricción UNIQUE      | `UNIQUE(item_id,position)`                         |

### `needs`

| Columna o restricción  | Definición SQL                                                                 |
| ---------------------- | ------------------------------------------------------------------------------ |
| `id`                   | `uuid PRIMARY KEY DEFAULT gen_random_uuid()`                                   |
| `owner_id`             | `uuid NOT NULL REFERENCES users(id)`                                           |
| `title`                | `text NOT NULL CHECK(length(title) BETWEEN 3 AND 120)`                         |
| `description`          | `text NOT NULL CHECK(length(description)<=2000)`                               |
| `category`             | `text NOT NULL REFERENCES categories(code)`                                    |
| `specs`                | `jsonb NOT NULL`                                                               |
| `preferred_safe_point` | `text NOT NULL REFERENCES safe_points(code)`                                   |
| `quantity_needed`      | `integer NOT NULL CHECK(quantity_needed > 0)`                                  |
| `quantity_pending`     | `integer NOT NULL CHECK(quantity_pending >= 0)`                                |
| `quantity_committed`   | `integer NOT NULL DEFAULT 0 CHECK(quantity_committed >= 0)`                    |
| `quantity_received`    | `integer NOT NULL DEFAULT 0 CHECK(quantity_received >= 0)`                     |
| `status`               | `text NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','FULFILLED','EXPIRED'))` |
| `created_at`           | `timestamptz NOT NULL`                                                         |
| `expires_at`           | `timestamptz NOT NULL`                                                         |
| `search_text`          | `text NOT NULL DEFAULT ''`                                                     |
| `search_vector`        | `tsvector NOT NULL DEFAULT ''::tsvector`                                       |
| Restricción CHECK      | `CHECK(quantity_needed=quantity_pending+quantity_committed+quantity_received)` |

### `need_offers`

| Columna o restricción    | Definición SQL                                                                                                             |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | `uuid PRIMARY KEY DEFAULT gen_random_uuid()`                                                                               |
| `need_id`                | `uuid NOT NULL REFERENCES needs(id)`                                                                                       |
| `seller_id`              | `uuid NOT NULL REFERENCES users(id)`                                                                                       |
| `quantity_offered`       | `integer NOT NULL CHECK(quantity_offered > 0)`                                                                             |
| `condition`              | `text NOT NULL CHECK(condition IN ('EXCELENTE','BUENO','FUNCIONAL'))`                                                      |
| `specs`                  | `jsonb NOT NULL`                                                                                                           |
| `operational_checklist`  | `jsonb NOT NULL CHECK(operational_checklist @> '{"functional":true,"safe":true,"clean":true}'::jsonb)`                     |
| `unit_price_tl`          | `integer NOT NULL CHECK(unit_price_tl BETWEEN 0 AND 150)`                                                                  |
| `is_solidarity_donation` | `boolean NOT NULL`                                                                                                         |
| `status`                 | `text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','ACCEPTED','CANCELLED','COMPLETED'))`                          |
| `created_at`             | `timestamptz NOT NULL`                                                                                                     |
| Restricción CHECK        | `CHECK((is_solidarity_donation AND unit_price_tl=0) OR (NOT is_solidarity_donation AND unit_price_tl BETWEEN 10 AND 150))` |

### `need_commitments`

| Columna o restricción | Definición SQL                                                         |
| --------------------- | ---------------------------------------------------------------------- |
| `escrow_id`           | `uuid PRIMARY KEY`                                                     |
| `need_id`             | `uuid NOT NULL REFERENCES needs(id)`                                   |
| `offer_id`            | `uuid NOT NULL UNIQUE REFERENCES need_offers(id)`                      |
| `quantity`            | `integer NOT NULL CHECK(quantity > 0)`                                 |
| `status`              | `text NOT NULL CHECK(status IN ('COMMITTED','CANCELLED','COMPLETED'))` |
| `created_at`          | `timestamptz NOT NULL`                                                 |

### Adiciones vigentes de v2

- sessions: `oidc_token_hash text UNIQUE`, `oidc_expires_at timestamptz`, ambos nullable; CHECK obliga a que ambos sean NULL o ambos estén presentes. No se almacena el JWT ni el token de sesión original: solo hashes.
- need_offers: UNIQUE(id,need_id) habilita la referencia compuesta.
- need_commitments: FK(offer_id,need_id) → need_offers(id,need_id), adicional a sus FK individuales.
- item_photo_links: trigger `item_photo_owner`, BEFORE INSERT OR UPDATE, función `troki_photo_owner_check`; exige que foto y artículo tengan el mismo owner_id.

### `schema_migrations`

`version integer PRIMARY KEY`, `checksum text NOT NULL`, `applied_at timestamptz NOT NULL DEFAULT now()`. Creada por `migrateAll`, no por schema.sql. RLS habilitado, sin concesión a troki_app. Es control de despliegue, no entidad de negocio.

## Invariantes y semántica compartida

- Artículos: total = disponible + reservado + entregado; total >0 y componentes ≥0. Agotar disponibilidad no exige borrar ni cambiar estado. Pausa/caducidad detienen nuevas reservas, conservan compromisos.
- Necesidades: requerido = pendiente + comprometido + recibido. OPEN puede tener pendiente cero mientras todo está comprometido; FULFILLED significa recibido completo, no solo reservado.
- Una oferta tiene como máximo un compromiso; escrow_id identifica de forma única el compromiso. Aceptación parcial no habilita una segunda aceptación del remanente de esa misma oferta.
- TL: integer, precio 0 solo para donación; venta entre 10 y 150. La banda ±15% se aplica en servicio; no es un CHECK dinámico SQL. Cambiar categories.base_price_tl afecta nuevas tasaciones, no revaloriza contratos existentes.
- Fechas: timestamptz; transportar ISO 8601 con zona, no fechas locales sin offset. Elegibilidad anual usa America/Lima. Los contadores no renuevan vigencia por sí solos.
- No hacer escrituras de mercado desde cliente Supabase. Los DTO internos no son permiso de escritura.

## Índices, funciones y proyección

PK y UNIQUE crean sus índices. Índices adicionales v1: `sessions_user`, `items_fts`, `items_trgm`, `needs_fts`, `needs_trgm`, `items_filters` (ACTIVE), `items_expiry` (ACTIVE), `needs_expiry` (OPEN), `items_owner`, `needs_owner`, `offers_need`, `commitments_need`, `photos_item`. Los de búsqueda son GIN sobre search_vector y search_text. No eliminarlos al incorporar un ORM.

`troki_search_document` y triggers `items_search`/`needs_search` mantienen normalización y tsvector español al insertar o cambiar title/description. No escribir documentos de búsqueda manualmente. `troki_normalize`, `troki_uid`, `troki_system` son funciones compartidas; no redefinirlas desde Dev 2.

v3 añade `troki_search.catalog_page(text,timestamptz,text,text,text,text,text,integer,integer,integer,integer,integer) RETURNS jsonb`. Solo backend; SECURITY DEFINER con parámetros validados, predicados públicos fijos, sin SQL aportado por cliente. Retorna data y total; restringe estado, vigencia real y stock/pendiente. La instala un administrador con BYPASSRLS; **no conceder BYPASSRLS a troki_app**. No exponer el esquema troki_search en Data API ni ampliar columnas privadas sin revisión.

## Seguridad y RLS

Extensiones requeridas: pgcrypto, pg_trgm, unaccent; pueden residir en public o extensions. Rol `troki_app`: NOLOGIN, NOSUPERUSER, NOBYPASSRLS. La cuenta login de ejecución debe ser miembro, sin administración; cada UoW aplica SET LOCAL ROLE. Cuenta administrativa separada para migración.

Tablas de dominio v1 tienen ENABLE y FORCE ROW LEVEL SECURITY. RLS consulta `app.user_id` y `app.system`, establecidos localmente por UoW. El navegador no puede elegirlos. No hacer SET persistente en pooler transaccional. `app.system=true` es una capacidad del backend autorizado, no una prueba de rol de usuario.

| Familia                | Visibilidad/escritura actual relevante                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| users                  | Usuario propio o sistema; escritura requiere sistema                                          |
| challenges/sessions    | Solo contexto sistema                                                                         |
| categories/safe_points | Lectura para backend; sin grant de escritura a troki_app                                      |
| items/needs            | Lectura pública vigente o dueño/sistema; inserción por dueño; actualización por dueño/sistema |
| imágenes               | Metadatos por dueño/sistema; lectura pública del archivo se autoriza en ImageService          |
| enlaces de fotos       | Lectura según artículo visible; escritura por dueño del artículo, más trigger de propiedad    |
| ofertas                | Oferente, autor de necesidad o sistema; inserta oferente, actualiza autor/sistema             |
| compromisos            | Lectura vinculada a oferta o sistema; inserta autor de necesidad; actualiza sistema           |

RLS no sustituye validación de servicios y no concede TRUNCATE seguro. PUBLIC y roles web anon/authenticated no reciben acceso a estas tablas; no aplicar grants globales de Supabase que lo reviertan. Nuevas tablas Dev 2 necesitan sus propios grants limitados, RLS, checks e índices: los actuales no se heredan automáticamente. La membresía troki_app no se otorga a usuarios de navegador. No registrar secretos ni hashes de credenciales en trazas.

## Protocolo de cambio compartido

Antes de fusionar: publicar nueva versión SQL, entidades/FK afectadas, permisos, backfill, compatibilidad con versión anterior, impacto de locks y prueba de upgrade conservando datos. Añadir FK al Escrow exige reconciliar compromisos previos de simulación: no eliminarlos silenciosamente ni simular que son acuerdos financieros reales. Probar instalación limpia y upgrade v1→actual→integrada, ejecución repetida y checksum inmutable. Para cambios destructivos usar expandir/migrar/retirar en entregas coordinadas.

Los catálogos iniciales son seis categorías y tres puntos (ver API). Nuevos puntos pueden añadirse conservando code; coordenadas y geocercas pertenecen a Dev 2. No existe endpoint Dev 1 para listar puntos seguros: frontend necesita el contrato que Dev 2 publique o una configuración temporal explícita, sin simular un endpoint inexistente.
