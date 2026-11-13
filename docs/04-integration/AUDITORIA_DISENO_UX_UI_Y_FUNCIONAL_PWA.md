# Auditoría Integral de Diseño UX/UI, PWA y Cumplimiento Funcional/SRS — Troki PUCP

**Fecha de auditoría:** 2026-11-12  
**Alcance:** Toda la aplicación web progresiva (`troki-repo/frontend`), configuración PWA/Vite, integración HTTP/API y contratos reales de base de datos PostgreSQL (`troki-repo/backend`) contrastados contra [`SRS-Troki-ISO29148.md`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/docs/01-requirements/SRS-Troki-ISO29148.md) y evidencia visual reportada en producción (`https://troki-production.up.railway.app`).  
**Principio rector:** Cero parches temporales ("por ahora"), cero datos mock/hardcodeados en flujos productivos, lenguaje 100% orientado al estudiante PUCP (sin jerga técnica) y arquitectura profesional responsive/PWA.

---

## 1. Resumen Ejecutivo y Severidades

La versión actual desplegada combina problemas visuales graves (clases CSS inexistentes en Tailwind v3 que rompen márgenes, recortes de texto, doble navegación, solapamiento con la barra inferior y un splash nativo azul sin contraste) con fallos estructurales y funcionales críticos (desfase entre repositorios PostgreSQL y migraciones SQL que hace fallar la solicitud de productos, simulación de GPS/QR en verificación, horarios ignorados al coordinar cita, exposición de jerga técnica/hashes al alumno y fuga de credenciales de base de datos en `vite.config.ts`).

| Severidad | Cantidad de Hallazgos | Impacto Directo |
| :--- | :---: | :--- |
| **P0 — Bloqueante / Seguridad / Caída Funcional** | 7 | Impide solicitar artículos disponibles (`checked_in_buyer_at`), rompe reuniones/insignias/auditoría en BD, filtra errores SQL crudos al usuario, expone credenciales de Postgres en frontend `vite.config.ts`, permite login institucional sin validación OAuth real en fallback, y falsea Check-in GPS/Tótem. |
| **P1 — Defectos Graves UX/UI y Layout Móvil/Web** | 12 | Splash azul nativo de Android WebAPK inconsistente con `SplashScreen`, clases Tailwind v4 inválidas en Tailwind v3.4.17 que anulan `padding`/`shadows`/`blur` y cortan títulos en `ProfileScreen`, scroll bloqueado/tapado por `BottomNav`, doble botón "Volver" y recorte lateral en `ProductDetailScreen`/`CoordinationScreen`, modal que tapa tarjeta/precio, auto-productos visibles en catálogo, e inconsistencia visual de iconos en `BottomNav`. |
| **P2 — Incumplimiento SRS, Lenguaje Técnico y UX Parcial** | 14 | Jerga técnica (`SHA256:`, `Escrow 72h`, `ledger`, `Billetera`, `RN-02`, `JSON.stringify`), ausencia de Service Worker/IndexedDB real (`RNF-REL-004`), viewport desktop encerrado en marco de celular, bloqueos de zoom WCAG (`user-scalable=no`), libro de reclamaciones simulado sin persistencia, horario fijo 14:00 que ignora la selección del alumno, y brechas funcionales del SRS (`CAT`, `SRCH`, `MEET`, `QR`, `GAM`). |

---

## 2. Diagnóstico de los 7 Problemas Reportados en Capturas (Causa Raíz Exacta)

### 2.1 Splash azul previo al `SplashScreen` formal e ícono oscuro en WebAPK (Captura 1)
- **Evidencia observada:**
  - [`frontend/public/manifest.json`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/public/manifest.json#L8-L22): define `"background_color": "#0047FF"`, `"theme_color": "#0047FF"` y usa los mismos PNG (`/logo192.png`, `/logo512.png`) con `"purpose": "any maskable"`.
  - [`frontend/index.html`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/index.html#L11): declara `<meta name="theme-color" content="#1565C0" />` (un azul distinto al `#0047FF` del manifest).
  - [`frontend/src/views/SplashScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/SplashScreen.tsx#L18-L37): renderiza pantalla blanca (`bg-white`) con `OfficialLogo` recién cuando React termina de hidratar.
- **Causa raíz:** Android Chrome / WebAPK construye el splash screen del sistema operativo usando exclusivamente `manifest.json` (`background_color` + icono `maskable` en el centro) *antes* de cargar el JS de React. Como `background_color` es `#0047FF`, `logo512.png` no tiene zona segura ni fondo blanco opaco (`purpose: "any maskable"` mezcla ambos formatos y el texto azul marino "Troki PUCP" pierde contraste dentro de un squircle oscuro), el alumno ve primero una pantalla azul de baja legibilidad y luego un salto brusco hacia `SplashScreen` blanco. Además, `theme_color: "#0047FF"` pinta de azul eléctrico la barra de estado superior y la barra de navegación inferior de Android (visibles en Capturas 2 y 5), chocando con los encabezados blancos de la app.
- **Solución profesional requerida:**
  1. Unificar la identidad de arranque: usar `"background_color": "#FFFFFF"` y `"theme_color": "#FFFFFF"` (o `#0F2A6B` si el diseño del sistema fuera oscuro, alineado con `<meta name="theme-color">` en `index.html`).
  2. Separar los iconos del manifest: crear iconos `"purpose": "any"` transparentes/limpios e iconos `"purpose": "maskable"` dedicados de 512×512 y 192×192 con margen de seguridad del 20% (safe-zone) sobre fondo blanco o azul institucional de marca, con solo el isotipo legible de alto contraste (sin microtexto ilegible como `"— PUCP —"` en 48dp).
  3. Mantener un único diseño continuo entre el splash nativo del manifest y `SplashScreen.tsx` para eliminar el parpadeo azul→blanco.

### 2.2 Error al solicitar producto disponible y modal solapado (Captura 2)
- **Evidencia observada:**
  - Toast rojo en producción: `error: column "checked_in_buyer_at" does not exist`.
  - [`backend/src/shared/db/migrations/004-dev2-financial-coordination.sql`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/shared/db/migrations/004-dev2-financial-coordination.sql#L52-L72): la tabla `escrows` solo define `id`, `item_id`, `buyer_id`, `seller_id`, `amount_tl`, `is_solidarity`, `status`, `expires_at`, `meeting_id`, `rejection_reason`, `cancellation_reason`, `created_at`, `settled_at`. **No existen** `checked_in_buyer_at`, `checked_in_seller_at` ni `fallback_code`. Tampoco se agregan en [`005-dev2-hardening-and-integrity.sql`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/shared/db/migrations/005-dev2-hardening-and-integrity.sql#L1-L145).
  - [`backend/src/modules/escrow/repositories/PostgresEscrowRepository.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/modules/escrow/repositories/PostgresEscrowRepository.ts#L48-L49): consulta, inserta y actualiza explícitamente `checked_in_buyer_at`, `checked_in_seller_at` y `fallback_code`. Las pruebas unitarias de Dev2 no detectaron el fallo porque usaron repositorios en memoria en lugar de PostgreSQL real.
  - [`backend/src/http/handler.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/http/handler.ts#L37-L64): `problemResponse` asigna `detail = `${error.name}: ${error.message}`` a todo `Error` cuyo código PostgreSQL no esté en `409` ni `503`. Los errores de esquema (`42703`, `42P01`) pasan como HTTP 500 con el mensaje SQL crudo hacia el toast de la PWA.
  - [`frontend/src/views/CoordinationScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/CoordinationScreen.tsx#L210-L212): el modal flotante (`fixed inset-0 z-50 ... items-end`) deja parcialmente visibles arriba la foto, el título y el precio `45.00`, cortando visualmente la moneda Troki y superponiendo el diálogo sobre la información del producto.
- **Solución profesional requerida:**
  1. Alinear mediante migración SQL (`006-...`) todas las columnas y tablas reales usadas por los repositorios PostgreSQL (ver Sección 5) y ejecutar pruebas de integración contra Postgres real en CI.
  2. Sanitizar en `problemResponse` (`handler.ts`) cualquier error no esperado: jamás exponer `error.message` crudo de PostgreSQL al cliente; registrar internamente con trace ID y devolver un mensaje amigable en español para el estudiante.
  3. Rediseñar el flujo de `CoordinationScreen`: usar un stepper/bottom-sheet real con backdrop opaco y altura segura (`max-h-[85dvh]`) o una página dedicada sin modal superpuesto sobre el precio/imagen, en lugar de encajar controles de selección dentro de un modal encima de la ficha.

### 2.3 El usuario ve sus propios productos en "Artículos Disponibles"
- **Evidencia observada:**
  - [`backend/src/modules/search/CatalogDiscoveryService.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/modules/search/CatalogDiscoveryService.ts#L14-L29) y [`PostgresSearchRepository.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/modules/search/infrastructure/PostgresSearchRepository.ts#L9-L26): llaman a `troki_search.catalog_page(...)` sin pasar `userId` para excluir publicaciones donde `owner_id = user.id`.
  - [`frontend/src/views/HomeScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/HomeScreen.tsx#L36-L43) y [`SwipeScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/SwipeScreen.tsx#L25-L44): no filtran `item.sellerId !== user?.id`. En `HomeScreen`, el botón rápido `+` (`HomeScreen.tsx#L267-L275`) incluso permite abrir la pantalla de solicitud sobre un artículo propio.
  - **Acoplamiento oculto detectado:** [`ProfileScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/ProfileScreen.tsx#L75) obtiene "Mis Publicaciones" filtrando el estado global `items` (`items.filter((i) => user && i.sellerId === user.id)`). Por lo tanto, si solo se excluyeran los artículos propios del endpoint `/api/v1/search/items` sin crear un endpoint dedicado `/api/v1/items/my`, desaparecerían las publicaciones propias de `ProfileScreen`.
- **Solución profesional requerida:**
  1. Exponer un endpoint dedicado `GET /api/v1/items/my` en backend para `ProfileScreen` (incluyendo publicaciones activas, pausadas y en reserva).
  2. Excluir `owner_id = currentUser.id` en el catálogo público (`HomeScreen`, `SwipeScreen` y consulta `search/items` cuando hay usuario autenticado, o parámetro controlado `excludeOwnerId`), además de mantener la validación `RF-ESC-009` en backend.

### 2.4 Doble flecha de retorno y título superior recortado (Captura 3)
- **Evidencia observada:**
  - [`ProductDetailScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/ProductDetailScreen.tsx#L47-L89) y [`CoordinationScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/CoordinationScreen.tsx#L101-L143):
    1. Contenedor raíz usa `px-9` (**36 px de padding por cada lado**, dejando apenas 288 px útiles en una pantalla de 360 px). Esto empuja `"DETALLE DEL ARTÍCULO"` contra el borde derecho hasta recortar su última letra/margen (Captura 3).
    2. Ambos componentes renderizan **dos botones `goBack` simultáneos**: un header `< Volver` (líneas 50-65 / 104-119) y una segunda flecha circular flotante `absolute top-3 left-3` encima de la fotografía (líneas 79-88 / 133-142).
- **Solución profesional requerida:**
  1. Estandarizar un único componente `ScreenHeader` reutilizable en toda la aplicación con `px-4 sm:px-5`, botón único de retorno (`44×44px`), título centrado o alineado y truncamiento limpio (`truncate`).
  2. Eliminar la flecha flotante duplicada sobre la foto (o, si se elige diseño hero full-bleed, usar únicamente la flecha sobre la foto y eliminar la barra superior, nunca ambas).

### 2.5 Palabras recortadas a los bordes y tarjetas sin padding (Captura 4)
- **Evidencia observada:**
  - [`frontend/package.json`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/package.json#L31): el proyecto usa **`"tailwindcss": "^3.4.17"`** (Tailwind v3), sin ninguna extensión de `spacing`, `boxShadow` o `backdropBlur` en [`tailwind.config.js`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/tailwind.config.js#L4-L52).
  - [`ProfileScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/ProfileScreen.tsx#L219-L220) (y líneas 282-283, 457-458, 505-506, 553): usa clases de **Tailwind v4** (`px-4.5`, `p-4.5`) dentro de contenedores con `overflow-hidden`. En Tailwind v3.4.17, la escala de espaciado llega en `.5` solo hasta `3.5` (`14px`) y salta a `4` (`16px`) y `5` (`20px`); `px-4.5` y `p-4.5` **no generan ninguna regla CSS (`padding: 0px`)**.
  - Consecuencia directa en Captura 4: los encabezados `IDENTIDAD UNIVERSITARIA PUCP` y `MIS ARTÍCULOS Y ACTIVIDAD` quedan con `0px` de padding izquierdo y sus primeras letras (`I`, `M`) quedan mordidas por `rounded-[20px] overflow-hidden`, mientras `+ Publicar nuevo` roza el borde derecho. En Captura 5, `SEGURIDAD Y CUENTA` y el botón `Cerrar sesión` quedan pegados al borde por `p-4.5`.
  - **Propagación masiva en todo el frontend:** se detectaron decenas de usos de otras clases exclusivas de Tailwind v4 (`shadow-xs`, `shadow-2xs`, `backdrop-blur-xs`, `backdrop-blur-2xs`) en `BrandAssets.tsx`, `LoginScreen.tsx`, `HomeScreen.tsx`, `SwipeScreen.tsx`, `ProductDetailScreen.tsx`, `CoordinationScreen.tsx`, `DonateScreen.tsx`, `WalletScreen.tsx`, `ProfileScreen.tsx`, `NeedsBoardScreen.tsx` y `SavedItemsScreen.tsx`. Todas compilan a nada en Tailwind v3.4.17 (desapareciendo sombras de tarjetas y desenfoques de modales).
- **Solución profesional requerida:**
  1. Reemplazar todas las clases v4 inexistentes por equivalentes válidos de Tailwind v3 (`px-4`/`p-4`, `shadow-sm`, `backdrop-blur-sm`) o definir tokens explícitos en `tailwind.config.js` / migrar formalmente a Tailwind v4 con verificación visual.
  2. Agregar una regla de lint o verificación en build para evitar utilidades fantasma.

### 2.6 Diseño no uniforme en la barra inferior `BottomNav` (Captura 5)
- **Evidencia observada:** [`frontend/src/components/layout/BottomNav.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/components/layout/BottomNav.tsx#L12-L111)
  1. **Inconsistencia iconográfica:** `Inicio` (línea 25), `Donar` (línea 44) y `Perfil` (línea 97) usan iconos SVG **sólidos (`fill-white`)**, mientras `Trokilines` (líneas 76-80) dibuja un círculo blanco, un aro interior amarillo `#F5BE1E` y trazos `stroke="white"` de grosor `1.6`, generando un estilo visual híbrido/bicolor desalineado respecto al resto y de menor legibilidad a `20×20px`.
  2. **Falla grave de contraste (WCAG AA `RNF-USA-002`):** el texto inactivo blanco (`text-white` sobre gradiente amarillo `#F7CE46` → `#F5BE1E`, líneas 30/49/83/102) tiene contraste muy bajo (~1.6:1, muy por debajo del mínimo de 4.5:1). Cuando una pestaña está activa (`Inicio`, `Donar`, `Trokilines`, `Perfil`), **el texto cambia a `#001E5A` pero el icono sigue blanco**, rompiendo la unidad icono-etiqueta.
  3. **Pestañas inalcanzables desde la navegación primaria:** no existe un acceso claro para `Necesidades` ni `Impacto` ni `Mis Entregas`, y el botón central (`w-[66px] h-[66px] -mt-8`) recorta/invade el área de contenido superior.
- **Solución profesional requerida:**
  1. Usar un sistema iconográfico único (p. ej. `lucide-react` uniforme con `strokeWidth={2}` o SVGs sólidos diseñados en la misma grilla 24×24 con peso óptico idéntico — incluyendo un icono de moneda Trokilines consistente con el estilo de la barra).
  2. Aplicar contraste ≥ 4.5:1 en **todos** los estados (texto e iconos oscuros `#0F172A`/`#001E5A` sobre fondo ámbar/dorado, o barra blanca/azul limpia con indicador activo pill sólido), garantizando consistencia entre icono y etiqueta en estado activo/inactivo.

### 2.7 `ProfileScreen` no permite scrollear hasta abajo y queda tapado por `BottomNav` (Captura 5)
- **Evidencia observada:**
  - [`AppShell.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/components/layout/AppShell.tsx#L39-L47): el contenedor de scroll usa `flex-1 overflow-y-auto no-scrollbar relative flex flex-col pb-[112px]` dentro de un marco `h-[100dvh] overflow-hidden`, mientras `BottomNav` es `absolute bottom-0 left-0 right-0 z-40` (altura real ~82 px de barra + 32 px del botón circular central sobresaliente = **~114 px**, más `env(safe-area-inset-bottom)` en Android/iOS).
  - [`ProfileScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/ProfileScreen.tsx#L128): define `flex-1 bg-slate-50 min-h-full flex flex-col select-none pb-[120px]`.
  - [`AppContext.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/context/AppContext.tsx#L162): `navigate()` llama a `window.scrollTo({ top: 0, behavior: 'smooth' })`, lo cual **no hace scroll en absoluto** porque quien tiene `overflow-y-auto` es el `div` interno de `AppShell`, no `window` (de modo que al cambiar de vista se arrastra la posición de scroll anterior).
- **Causa raíz del bloqueo/recorte inferior:**
  1. En CSS Flexbox, colocar `padding-bottom` (`pb-[112px]` en `AppShell.tsx#L41`) directamente sobre un contenedor con `display: flex; flex-direction: column; overflow-y: auto` provoca que los navegadores omitan ese `padding-bottom` al final del área scrolleable cuando los hijos superan la altura del viewport.
  2. `ProfileScreen` usa además `min-h-full` junto a `flex-1` dentro de ese mismo scrollport flex-col, y el último bloque (`Seguridad y Cuenta`, líneas 553-575) tiene altura insuficiente frente a la zona ocluida por `BottomNav` + el área interceptada por el contenedor flotante del círculo central (`z-40`) y la barra del sistema Android (`navigation bar`), dejando el botón `Cerrar sesión` atrapado justo detrás de `BottomNav` en la Captura 5.
- **Solución profesional requerida:**
  1. Sacar `BottomNav` de una superposición opaca sobre contenido interactivo o convertir `AppShell` en un layout `grid-rows-[1fr_auto]` (donde el área de scroll y `BottomNav` **nunca** se superpongan, eliminando por diseño cualquier recorte en TODAS las pantallas). Si el botón central sobresale ligeramente, mantener un espaciador real de bloque (`<div className="h-8 shrink-0" />` fuera de `overflow-y-auto` flex-col).
  2. Resetear el `scrollTop` del `ref` real del contenedor de `AppShell` en cada cambio de `currentView`.

---

## 3. Auditoría Sistémica de Infraestructura PWA, Seguridad, Responsive y Accesibilidad

### 3.1 Seguridad Crítica y Arquitectura del Bundle Frontend
1. **Credenciales de Producción PostgreSQL hardcodeadas en el repositorio Frontend (CRÍTICO — P0):**
   - [`frontend/vite.config.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/vite.config.ts#L7-L9) contiene en texto plano el string de conexión completo (`postgresql://postgres...:MaxSecurity_023_TRoki@...pooler.supabase.com:5432/postgres`).
   - [`frontend/package.json`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/package.json#L12-L17) incluye `pg` y `@types/pg` como `dependencies` de frontend.
   - `vite.config.ts` ejecuta un plugin `institutionalAuthPlugin()` con queries SQL directas (`/api/v1/users/names` y rutas de auth locales) que solo existen bajo `vite dev` / `vite preview`, creando divergencia total entre entorno local y producción Railway.
2. **Bypass de Autenticación OAuth 2.0 en `LoginScreen` (P0):**
   - [`LoginScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/LoginScreen.tsx#L64-L75): si Google One Tap no se muestra o el usuario cierra el prompt (`isNotDisplayed()` / `isSkippedMoment()`), la UI abre un modal manual (`showInstitutionalModal`) que solicita únicamente texto libre de correo y nombre sin verificación criptográfica ni token de Google (`RF-AUTH-001`), violando la seguridad institucional.
3. **Ausencia de Service Worker y Soporte Offline (`RNF-REL-004`):**
   - [`frontend/package.json`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/package.json) y [`frontend/vite.config.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/vite.config.ts) no registran `vite-plugin-pwa` ni ningún `sw.js` en `frontend/public/`. Tampoco existe persistencia en IndexedDB para citas ni QR offline.
4. **Basura y activos no productivos en `frontend/public/`:**
   - Existen 7 archivos residuales de diseño/pruebas sirviéndose públicamente en producción: `design-login.jpeg`, `design-splash.jpeg`, `logo_preview.png`, `logo_preview_blue.png`, `logo_preview_navy.png`, `mark_preview.png`, `hero-basket.png`.
5. **Tipografía inconsistente:**
   - [`frontend/index.html`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/index.html#L15) descarga `Plus Jakarta Sans` desde Google Fonts (dependencia externa de red) y `tailwind.config.js#L22` la declara como `font-sans`, pero `index.css` carga `@font-face` locales (`Baloo 2` e `Inter`) que compiten con ella.

### 3.2 Diseño Responsive Web vs Móvil (`AppShell.tsx`)
- En [`AppShell.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/components/layout/AppShell.tsx#L11-L13), la versión de escritorio no tiene diseño web responsive profesional: encierra toda la aplicación dentro de un **simulador falso de teléfono móvil** (`sm:max-w-[414px] h-[100dvh] sm:h-[870px] sm:rounded-[44px] sm:border-[7px] sm:border-slate-800/80`) sobre un fondo azul oscuro vacío. Como ya señaló el usuario, para quienes abren la URL en navegador de escritorio o tablet se ve artificial, desperdicia el 70% de la pantalla y genera problemas de barra/encuadre.
- **Diseño profesional recomendado:** arquitectura **Mobile-First Responsive real**:
  - En móvil (`< 768px`): app edge-to-edge limpia sin marcos falsos ni doble scroll.
  - En tablet/desktop (`>= 768px`): contenedor amplio (`max-w-5xl` / `max-w-6xl`), barra de navegación superior o sidebar lateral institucional PUCP + grillas multi-columna (`grid-cols-2 md:grid-cols-3 lg:grid-cols-4`) sin emular un celular dentro del navegador.

### 3.3 Accesibilidad WCAG 2.1 AA (`RNF-USA-002`)
- [`index.html`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/index.html#L10) bloquea el zoom con `maximum-scale=1.0, user-scalable=no` (barrera grave de accesibilidad).
- Prácticamente todas las vistas aplican `select-none` en su div raíz, impidiendo copiar códigos, descripciones o montos si el alumno lo necesita.
- Botones críticos por debajo del mínimo táctil de `44×44px`: ej. botón `+` rápido (`w-7 h-7` = 28×28px en `HomeScreen.tsx#L275`), botón cerrar modales (`w-7 h-7` / `w-8 h-8`), botón `+` en `SavedItemsScreen.tsx#L43` (`28×28px`), stepper `- 1 TL` / `+ 1 TL` (`h-7` = 28px en `DonateScreen.tsx#L483`).
- Uso de emojis/símbolos Unicode (`✕`, `×`) o flechas de texto sin roles semánticos de diálogo (`role="dialog"`, `aria-modal="true"`, cierre con `Escape`, trampa de foco).

---

## 4. Auditoría Pantalla por Pantalla (Todas las Vistas)

| Pantalla | Archivo | Defectos UX/UI y Funcionales Detectados | Estado |
| :--- | :--- | :--- | :---: |
| **1. Splash** | [`SplashScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/SplashScreen.tsx) | 1. Salta visualmente después del splash azul `#0047FF` de `manifest.json`.<br>2. Timeout ciego de `1500ms` (penaliza `RNF-PERF-003` LCP/TTI innecesariamente cuando la sesión ya está lista) y `onClick` en un `<div>` no accesible por teclado. | Rehacer arranque + manifest |
| **2. Login** | [`LoginScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/LoginScreen.tsx) | 1. Fallback abre `showInstitutionalModal` sin OAuth real (riesgo de suplantación).<br>2. Texto de ayuda menciona regla técnica interna `"regla RN-02"` (línea 232) al estudiante.<br>3. `backdrop-blur-xs` inválido en Tailwind v3.<br>4. Botón cerrar modal usa `w-8 h-8` (<44px) y carácter `×`. | Crítico (Seguridad + Copy) |
| **3. Home** | [`HomeScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/HomeScreen.tsx) | 1. Muestra publicaciones del propio usuario.<br>2. Header duplica marca (`logo.png` que ya dice Troki + texto `"Troki PUCP"` al lado).<br>3. Tooltip del saldo dice `"Ver mi Billetera de Trokilines"` (línea 65), término financiero rechazado.<br>4. Dots de carrusel estáticos/falsos (líneas 128-132: 3 bolitas decorativas sin slides reales ni banners de campaña `RF-GOV-008`).<br>5. Botón `+` de tarjeta (`28×28px`, línea 275) salta directamente a `coordination` sin mostrar el detalle, y no distingue artículos en custodia/lista de espera (`RF-SRCH-005`).<br>6. Solo muestra búsqueda local sobre lo ya descargado (sin paginación infinita de 12 items `RF-SRCH-009` ni sección dedicada `Donaciones Solidarias 0 TL` `RF-SRCH-008`). | Refactor mayor |
| **4. Explorar (Swipe)** | [`SwipeScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/SwipeScreen.tsx) | 1. Muestra productos propios.<br>2. Usa `shadow-xs`, `shadow-2xs`, `backdrop-blur-xs` (nulos en v3).<br>3. Si se arrastra con el mouse y el cursor sale de la tarjeta antes de soltar, `onMouseUp` (línea 234) no se dispara y la tarjeta queda atascada inclinada (`dragX != 0`).<br>4. Metadatos concatenan strings en minúsculas sin mapeo amigable (`punto: CIA · excelente · calculadoras`).<br>5. Faltan ordenamientos dinámicos (`RF-SRCH-006`: novedad, menor TL, impacto ambiental) y badge de "En Lista de Espera". | Refactor funcional + gestos |
| **5. Detalle del Producto** | [`ProductDetailScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/ProductDetailScreen.tsx) | 1. **Doble botón Volver** (header + botón circular sobre imagen, líneas 50-88).<br>2. `px-9` (36px) comprime y recorta `"DETALLE DEL ARTÍCULO"`.<br>3. Texto hardcodeado `"Con lista de espera"` (línea 95) incluso cuando el artículo está disponible y tiene 0 reservas.<br>4. Falta mostrar el Punto Seguro sugerido por el donante, especificaciones técnicas del artículo (`talla`/`modelo`/`formato`) y la genealogía `'Pasaporte Circular'` (`RF-GAM-006`). | Corregir layout + datos reales |
| **6. Coordinación de Cita** | [`CoordinationScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/CoordinationScreen.tsx) | 1. **Doble botón Volver** y `px-9` recortando header.<br>2. **Bug funcional grave:** `handleConfirmRequest` (líneas 74-75) **ignora completamente `selectedTimeSlot`** y fija todas las citas a las `19:00 UTC` (14:00 Lima).<br>3. Botón `Hora` muestra `Hora (Hoy · 14:00 hrs)` preseleccionado antes de que el usuario elija.<br>4. Slots de tiempo estáticos en texto (p. ej. si son las 19:00 hrs muestra `"Hoy · 12:00 hrs"` en el pasado).<br>5. `"Con lista de espera"` hardcodeado (línea 149).<br>6. Modal inferior se superpone sobre imagen/título/precio de la ficha y no muestra un modal de confirmación previa explícita detallando retención de TL (`RNF-USA-004`). | Bugs funcionales + UX |
| **7. Verificación / Entrega** | [`VerificationScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/VerificationScreen.tsx) | 1. **Simulación GPS/Tótem ("por ahora"):** `handleTotemCheckin` (líneas 95-101) envía `matchedSafePoint.totemQrStaticSecret`, `latitude` y `longitude` del catálogo en lugar de usar `Geolocation API` real y lectura del QR del tótem (`RF-QR-001`, `RNF-PORT-002`).<br>2. **Vestimenta hardcodeada:** `handleAcceptMeeting` (líneas 76-78) envía `{ CASACA, NEGRO, MOCHILA }` fijos en lugar de pedir al vendedor su vestimenta real.<br>3. **Bypass del QR:** `handleGenerateEd25519Qr` (línea 119) autorrellena `redeemInput` con `res.alphanumericFallback`, permitiendo que el mismo dispositivo genere y canjee el código sin escaneo presencial ni cámara (`getUserMedia` `RF-QR-005`).<br>4. Toast técnico en inglés: `Estado actualizado: ON_MY_WAY` (línea 62).<br>5. No distingue claramente acciones de Vendedor (mostrar QR / confirmar vestimenta) vs Comprador (escanear QR / ingresar código). | Rehacer flujo real |
| **8. Donar / Publicar** | [`DonateScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/DonateScreen.tsx) | 1. Falta captura multi-ángulo (`RF-CAT-002`) y compresión/limpieza EXIF explícita en cliente (`RF-CAT-003`, `RNF-CAP-003`).<br>2. Modo `Donación Solidaria 0 TL` carece de modal de confirmación de renuncia a TL (`RNF-USA-004`).<br>3. Usa `shadow-xs` en steppers (`h-7`, área táctil insuficiente `<44px`).<br>4. En móvil, el botón final `Publicar en Troki PUCP` puede quedar muy cerca de `BottomNav` si el teclado o viewport es compacto. | Mejorar validación y ergonomía |
| **9. Mis Trokilines** | [`WalletScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/WalletScreen.tsx) | 1. Expone jerga técnica explícita prohibida: `Custodias Activas (Escrow 72h)` (línea 132), `SHA256: ...` en cada fila (línea 221), y estados crudos `LOCKED_72H` / `CHECKED_IN` (línea 144).<br>2. Cancelación de intercambio no advierte si faltan < 6 horas y aplicará penalidad de -5 TL (`RF-ESC-006/007`, `RNF-USA-004`).<br>3. Usa `toLocaleString()` sin locale `'es-PE'` y `shadow-xs`. | Limpiar lenguaje + confirmación |
| **10. Perfil** | [`ProfileScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/ProfileScreen.tsx) | 1. Clases inválidas `px-4.5`, `p-4.5`, `shadow-xs`, `backdrop-blur-2xs` recortan textos en todas las secciones (Captura 4 y 5).<br>2. Scroll atrapado detrás de `BottomNav` (Captura 5).<br>3. Jerga técnica: `en ledger de economía circular PUCP` (línea 272).<br>4. `Libro de Reclamaciones` (línea 726) es **simulado**: muestra toast de éxito sin guardar en BD ni enviar correo.<br>5. No permite editar Facultad / Categorías de Interés (`RF-AUTH-006`), ni disponibilidad horaria (`RF-AUTH-010`), ni editar artículos publicados (`RF-CAT-006`), ni eliminar/reactivar pausados, ni ver lista real de insignias ganadas vs nivel actual (muestra texto fijo `Nivel Campus`). | Rediseño completo + persistencia |
| **11. Pizarrón de Necesidades** | [`NeedsBoardScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/NeedsBoardScreen.tsx) | 1. Renderiza `Especificación: {JSON.stringify(need.specs)}` (línea 189 y 303), exponiendo JSON crudo al estudiante.<br>2. `handleSubmitOffer` (línea 70) hardcodea `condition: 'EXCELENTE'` sin preguntar al estudiante el estado real de su objeto.<br>3. Etiquetas de categoría/punto seguro en mayúsculas crudas (`BATAS · CIA`).<br>4. No es accesible directamente desde `BottomNav` (solo desde un enlace escondido en `HomeScreen`). | Limpiar copy + formulario oferta |
| **12. Impacto ACV** | [`ImpactScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/ImpactScreen.tsx) | 1. Falta **Ranking Circular de Facultades** (`RF-GAM-005`), **Misiones de Semana Circular** (`RF-GAM-008`), **Incentivos Niveles 3-4** (`RF-GAM-007`) y código QR verificable en el certificado (`RF-GAM-004`).<br>2. `currentLevel` se imprime como slug/mayúsculas crudas.<br>3. En backend, `PostgresImpactRepository` falla contra la BD real (ver Sección 5). | Completar módulos SRS + corregir BD |
| **13. Objetos Guardados** | [`SavedItemsScreen.tsx`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/frontend/src/views/SavedItemsScreen.tsx) | 1. Solo persiste en `localStorage` (`troki_saved_ids_v2` en `AppContext.tsx#L69`): si el usuario cambia de dispositivo o reinstala PWA pierde sus favoritos (`RF-SRCH-010`).<br>2. La primera tarjeta usa fondo gris oscuro (`bg-[#CACACA]`) distinto al resto (`bg-[#EFEFEF]`) sin razón semántica.<br>3. Botón `+` (`28×28px`) y `✕` menores a área táctil 44px; usa `shadow-xs`/`shadow-2xs`. | Unificar estilo + persistir en backend |

---

## 5. Desfase Crítico entre Repositorios PostgreSQL y Migraciones SQL (Bloqueo en Producción)

Los tests actuales no detectaron estos fallos porque la lógica de negocio se validó principalmente contra implementaciones `InMemory*`. En el PostgreSQL real de producción ocurren los siguientes errores fatales:

| Repositorio Backend | Tabla en Migración `004` / `005` | Discrepancia Exacta | Impacto en Flujos de la PWA |
| :--- | :--- | :--- | :--- |
| [`PostgresEscrowRepository.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/modules/escrow/repositories/PostgresEscrowRepository.ts#L48-L73) | `escrows` ([`004` #L52-L72](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/shared/db/migrations/004-dev2-financial-coordination.sql#L52-L72)) | Usa columnas inexistentes: `checked_in_buyer_at`, `checked_in_seller_at`, `fallback_code`. | **Bloqueo total** al pedir cualquier producto disponible (`POST /api/v1/escrows/request`) o consultar `myEscrows`. |
| [`PostgresMeetingRepository.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/modules/coordination/repositories/PostgresMeetingRepository.ts#L17-L64) | `meetings` ([`004` #L88](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/shared/db/migrations/004-dev2-financial-coordination.sql#L88)) | Consulta e inserta columna `safe_point_id`, pero la tabla define `safe_point_code`. | **Falla HTTP 500** al proponer cita tras crear la custodia (`POST /api/v1/meetings/...`). |
| [`PostgresImpactRepository.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/modules/gamification/repositories/PostgresImpactRepository.ts#L47-L115) | `user_impact_profiles` ([`004` #L108](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/shared/db/migrations/004-dev2-financial-coordination.sql#L108)) | Lee e inserta en tabla inexistente `user_badges`; el esquema guarda `badges jsonb` en `user_impact_profiles`. | **Falla HTTP 500** al cargar impacto personal (`ImpactScreen`) o liquidar entregas. |
| [`PostgresGovernanceRepository.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/modules/governance/repositories/PostgresGovernanceRepository.ts#L90) | `audit_logs` ([`004` #L133](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/shared/db/migrations/004-dev2-financial-coordination.sql#L133)) | Inserta columna `created_at`, pero la tabla define `timestamp`. | **Falla HTTP 500** al registrar auditorías o acciones de moderación/reportes. |
| [`handler.ts`](file:///c:/Users/Acer/Desktop/Estudio/Proyectos/Innovacion_ambiental/troki-repo/backend/src/http/handler.ts#L38) | N/A | `detail = ${error.name}: ${error.message}` en errores SQL no mapeados (`42703`, `42P01`). | Expone nombres internos de columnas/tablas en los toasts rojos de la app. |

---

## 6. Inventario de Jerga Técnica y "Soluciones Por Ahora" a Erradicar

El usuario indicó explícitamente cero tecnicismos hacia los alumnos y cero parches temporales:

1. **Lenguaje técnico visible al estudiante:**
   - `ProfileScreen.tsx#L272`: `"en ledger de economía circular PUCP"` → cambiar por `"Trokilines acumulados en tu cuenta"`.
   - `WalletScreen.tsx#L221`: `"SHA256: ..."` → eliminar hash criptográfico visible para alumnos; mostrar comprobante o código de operación legible.
   - `WalletScreen.tsx#L132` y `api.ts#L159-L161`: `"Escrow 72h"` → usar `"Reserva protegida (72h)"` o `"Intercambio en curso (72h)"`.
   - `HomeScreen.tsx#L65`: `title="Ver mi Billetera de Trokilines"` → cambiar `"Billetera"` por `"Mis Trokilines"`.
   - `LoginScreen.tsx#L232`: `"según la regla RN-02"` → explicar en lenguaje simple institucional (`"Beneficio automático para ingresantes con código del año en curso"`).
   - `NeedsBoardScreen.tsx#L189, L303`: `JSON.stringify(need.specs)` → formatear campos humanos (`Talla: M`, `Modelo: Casio fx-991LA X`).
   - `VerificationScreen.tsx#L62`: toast `"Estado actualizado: ON_MY_WAY"` y `WalletScreen.tsx#L144` `${esc.status}` (`LOCKED_72H`, `CHECKED_IN`) → mapear a etiquetas en español natural.
2. **Simulaciones y atajos ("por ahora") detectados:**
   - `HomeScreen` puntos del carrusel sin interacción ni banners reales.
   - `CoordinationScreen` ignorando la hora elegida y forzando `19:00 UTC`.
   - `VerificationScreen` autollenando coordenadas/secreto de tótem y código de respaldo sin GPS ni cámara real, y enviando vestimenta fija `{CASACA, NEGRO, MOCHILA}`.
   - `NeedsBoardScreen` enviando `condition: 'EXCELENTE'` sin preguntar al ofertante.
   - `ProfileScreen` simulando registro de Hoja de Reclamaciones solo con un `showToast`.
   - `LoginScreen` abriendo un modal sin verificación OAuth real cuando falla Google One Tap, apoyado en middleware Vite con conexión directa a Supabase.

---

## 7. Matriz de Brechas frente al SRS (`SRS-Troki-ISO29148.md`)

| Área SRS | Requerimientos con Brecha UX/Funcional | Qué Falta Implementar Bien |
| :--- | :--- | :--- |
| **AUTH** | `RF-AUTH-001`, `005`, `006`, `008`, `010` | Flujo OAuth real sin bypass por modal; pantalla de aceptación del Código de Ética; edición de Facultad, intereses circulares y disponibilidad horaria; tarjeta pública de reputación al ver vendedor. |
| **CAT** | `RF-CAT-002`, `003`, `006`, `007`, `011` | Soporte multi-foto real + compresión/EXIF visible al alumno; edición de artículos propios desde Perfil; reactivación/retiro definitivo; botón `'Re-Trokear'` en historial. |
| **VAL** | `RF-VAL-010`, `011` | Simulador previo de tasación y visualización explícita de ajuste `-10%` en artículos re-trokeados. |
| **SRCH** | `RF-SRCH-004`..`011` | Exclusión de artículos propios; carrusel personalizado funcional; badge real de `Disponible` vs `En Lista de Espera`; ordenamientos dinámicos; sección dedicada `Donaciones Solidarias (0 TL)`; paginación progresiva; favoritos sincronizados en servidor. |
| **WAL / ESC** | `RF-WAL-006`, `007`, `010`, `RF-ESC-005`..`011` | Modales de confirmación previa (`RNF-USA-004`) antes de bloquear TL, cancelar con menos de 6h o donar a 0 TL; retiro visible de lista de espera FIFO; extensión por cierre de campus. |
| **MEET / QR** | `RF-MEET-004`, `006`, `009`, `010`, `RF-QR-001`..`011` | Respeto real al horario seleccionado; selección real de vestimenta del vendedor; reprogramación única; Check-in real con `Geolocation API` + lector cámara `getUserMedia` (sin auto-completado fake); flujo claro comprador/vendedor y renovación automática cada 5 min del QR. |
| **GAM / GOV** | `RF-GAM-001`, `004`, `005`, `007`, `008`, `RF-GOV-008` | Calificación recíproca 1–5 estrellas post-intercambio; QR verificable en constancia DARS; Ranking por Facultades; banners de campaña reales; persistencia real de reclamos y apelaciones. |
| **RNF** | `RNF-USA-002`, `003`, `004`, `RNF-REL-004`, `RNF-PORT-001` | Contraste WCAG AA (≥ 4.5:1), botones ≥ 44×44px, permitir zoom en viewport, diseño web responsive profesional (no marco falso de teléfono), Service Worker + cache/IndexedDB offline para QR y cita activa. |

---

## 8. Plan de Remediación Profesional (Sin Parches Temporales)

### Fase 1 — Integridad de Base de Datos, Seguridad y API (Bloqueante P0)
1. **Migración SQL `006-reconcile-schema-repositories.sql`:** agregar a `escrows` las columnas (`checked_in_buyer_at`, `checked_in_seller_at`, `fallback_code`), corregir `safe_point_code` en `PostgresMeetingRepository`, alinear `user_badges`/`badges` en `PostgresImpactRepository` y `timestamp` en `PostgresGovernanceRepository`. Añadir tests de integración contra PostgreSQL real.
2. **Sanitización HTTP (`handler.ts`) y Seguridad Frontend:** asegurar que errores `DatabaseError` jamás filtren mensajes SQL al cliente; eliminar `pg` y las credenciales de Supabase de `frontend/vite.config.ts` y `frontend/package.json`; cerrar cualquier bypass passwordless fuera de entorno controlado de test.
3. **Endpoints faltantes para UX real:** agregar `GET /api/v1/items/my` (para `ProfileScreen`), excluir propios en catálogo de exploración cuando aplique, persistir favoritos (`RF-SRCH-010`) y reclamos (`Libro de Reclamaciones`).

### Fase 2 — Infraestructura PWA, Sistema de Diseño y Shell Responsive
1. **PWA real (`manifest.json`, `index.html`, Service Worker):**
   - Cambiar `manifest.json` a `background_color: "#FFFFFF"` y `theme_color: "#FFFFFF"` (alineado con `index.html`), eliminar `user-scalable=no`, generar iconos `any` y `maskable` dedicados de alta legibilidad sin microtexto.
   - Integrar `vite-plugin-pwa` (Workbox) + IndexedDB para disponibilidad offline del QR y cita (`RNF-REL-004`).
   - Limpiar activos de prueba de `frontend/public/` y unificar la carga de tipografía (`Inter` + `Baloo 2`, eliminando llamadas redundantes).
2. **Eliminación de clases Tailwind v4 rotas:** auditar y sustituir todas las clases inexistentes en v3.4.17 (`p-4.5`, `px-4.5`, `shadow-xs`, `shadow-2xs`, `backdrop-blur-xs`, `backdrop-blur-2xs`) o completar migración ordenada a Tailwind v4.
3. **Layout Shell Responsive y Navegación (`AppShell` + `BottomNav` + `ScreenHeader`):**
   - Abandonar el simulador de celular en escritorio: usar barra lateral/superior en `md:`/`lg:` y navegación inferior fija en móvil mediante CSS Grid (`grid-rows-[1fr_auto]`) sin superposición ni ocultamiento del último contenido de `ProfileScreen`.
   - Resetear scroll del contenedor activo al navegar entre vistas.
   - Reconstruir `BottomNav` con iconografía uniforme, contraste ≥ 4.5:1 en todos los estados y acceso claro a secciones clave.
   - Crear un `ScreenHeader` único para eliminar dobles flechas de retorno y recortes laterales.

### Fase 3 — Reconstrucción Funcional y UX Pantalla por Pantalla
1. **Lenguaje 100% estudiantil PUCP:** eliminar `SHA256`, `Escrow`, `ledger`, `Billetera`, `RN-02`, `JSON.stringify` y enums crudos en inglés o mayúsculas en todas las pantallas y `api.ts`.
2. **Flujos de intercambio reales (`ProductDetail`, `Coordination`, `Verification`, `Wallet`):**
   - Respetar fecha/hora real elegida (filtrando horarios ya pasados del día), mostrar disponibilidad real (`Disponible` vs `En lista de espera`), exigir vestimenta al aceptar encuentro, y añadir modales de confirmación explícita (`RNF-USA-004`).
   - Implementar escaneo QR con cámara (`MediaDevices.getUserMedia`) y verificación GPS real (`navigator.geolocation` + modo contingencia en interiores `RF-QR-002`) sin auto-completar secretos ni códigos.
3. **Catálogo, Necesidades y Perfil (`Home`, `Swipe`, `Donate`, `NeedsBoard`, `Profile`, `Impact`):**
   - Filtrar productos propios en `Home` y `Swipe`, reemplazar los dots decorativos de `Home` por banners reales/interactivos y añadir sección `Donaciones Solidarias 0 TL`, ordenamiento y paginación.
   - Arreglar gestos de arrastre en `SwipeScreen` con `PointerEvents` / listeners en `window` para evitar tarjetas colgadas.
   - Completar `ProfileScreen` (edición de facultad/intereses/horarios, gestión real de publicaciones, historial de insignias reales, Libro de Reclamaciones persistente) y `ImpactScreen` (Ranking de Facultades, calificación 1–5 estrellas y verificación QR del certificado).

### Fase 4 — Verificación End-to-End y Criterios de Aceptación
- Pruebas visuales en móvil real Android WebAPK (360px), iOS Safari (390px) y navegador desktop (1280px+) verificando: splash continuo blanco, cero solapamientos con `BottomNav`, scroll completo en `ProfileScreen`, ausencia de palabras cortadas, contraste AA, y prueba E2E real contra PostgreSQL de publicar → ocultar propios → explorar → solicitar → coordinar hora real → check-in → liquidar QR → calificar → emitir impacto.
