# Guía de Puesta en Producción y Despliegue con Usuarios Piloto — Troki

Esta guía describe la arquitectura de infraestructura recomendada, las opciones de proveedores Cloud (Cloudflare vs Supabase vs PaaS) y el checklist paso a paso para pasar a producción.

---

## 1. Proveedores Cloud: Cloudflare vs Supabase vs Alternativas

### ¿Podemos usar Cloudflare en lugar de Supabase?
**Sí, pero diferenciando Base de Datos vs Storage:**

1. **Para Imágenes y Assets (Cloudflare R2):**
   - **¡Excelente opción!** Cloudflare R2 es compatible con la API de Amazon S3, **no cobra egress fees (ancho de banda de salida a \$0)** y cuenta con CDN global integrado. Es considerablemente más económico que AWS S3 o Supabase Storage si hay mucho tráfico.
   - Para usarlo en Troki, solo basta implementar o conectar el adaptador S3 en `ImageStorage.ts` apuntando a las credenciales S3 de tu bucket R2.

2. **Para la Base de Datos Relacional (PostgreSQL):**
   - Cloudflare ofrece **D1** (SQLite distribuido) y **Hyperdrive** (proxy de conexión a Postgres). **No ofrece un motor PostgreSQL nativo administrado**.
   - Como Troki utiliza características avanzadas de PostgreSQL 16 (`pg_trgm`, `pgcrypto`, `SELECT ... FOR UPDATE`, Row Level Security `RLS` estricto, triggers de inmutabilidad y procedimientos PL/pgSQL en `troki_search`), **D1 de Cloudflare no es compatible para la base de datos central**.

### Recomendación de Proveedores según Presupuesto y Enfoque:

| Componente | Opción Recomendada (Económica / Ágil) | Opción Enterprise / Escalable |
| :--- | :--- | :--- |
| **Compute / Contenedor (Backend)** | **Render** o **Railway** (despliegue directo del `Dockerfile` con HTTPS y auto-restart). | **AWS ECS Fargate** o **Google Cloud Run**. |
| **Base de Datos (PostgreSQL 16)** | **Neon.tech** (Postgres serverless con branching, capa gratuita generosa) o **Supabase**. | **AWS RDS PostgreSQL** o **Supabase Pro**. |
| **Storage de Imágenes** | **Cloudflare R2** o almacenamiento persistente del contenedor (`STORAGE_DRIVER=local`). | **AWS S3** o **Cloudflare R2**. |
| **DNS, CDN y Protección DDoS** | **Cloudflare** (Plan gratuito: proxy, SSL/TLS universal y WAF). | **Cloudflare Pro**. |

---

## 2. Despliegue con Docker

El proyecto ya cuenta con su archivo `Dockerfile` optimizado (multi-stage con Node 22 Alpine, usuario no privilegiado `nextjs`) y `docker-compose.yml`.

### Ejecución Local / Servidor VPS (Ubuntu/Debian):
```bash
# 1. Clonar el repositorio
git clone <url-del-repo>
cd troki-repo

# 2. Levantar la base de datos, ejecutar migraciones automáticas y arrancar el backend
docker compose up -d --build

# 3. Comprobar salud del sistema
curl http://localhost:3000/health
# Retorna: {"status":"ok"}
```

---

## 3. Checklist: ¿Qué falta para desplegar y recibir a los primeros usuarios?

Para que los estudiantes de la PUCP puedan interactuar con la plataforma en un piloto real, se deben completar los siguientes 5 pasos:

```mermaid
flowchart LR
    A["1. Google OIDC Console"] --> B["2. Servidor / Cloud Deploy"]
    B --> C["3. Migraciones v1..v5"]
    C --> D["4. Tareas Cron"]
    D --> E["5. Frontend Web / Móvil"]
```

### Paso 1: Configurar Google Cloud Console (OIDC PUCP)
1. Ingresar a [Google Cloud Console](https://console.cloud.google.com/).
2. Crear un proyecto y configurar la pantalla de consentimiento OAuth 2.0 (marcar acceso restringido a usuarios del dominio `@pucp.edu.pe`).
3. Crear un **ID de cliente de OAuth** (Aplicación web):
   - **Orígenes de JavaScript autorizados:** `https://tu-dominio.pucp.edu.pe`
   - **URIs de redireccionamiento autorizados:** `https://tu-dominio.pucp.edu.pe/api/v1/auth/callback`
4. Configurar las variables en el servidor:
   ```env
   GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
   APP_ORIGIN=https://tu-dominio.pucp.edu.pe
   ```

### Paso 2: Ejecutar las Migraciones en la Base de Datos de Producción
Al desplegar en el servidor (o en el primer arranque de Docker):
```bash
cd backend
npm run db:migrate
```
Esto asegurará la creación de todas las tablas, índices trigramáticos `pg_trgm`, Safe Points oficiales de la PUCP, triggers inmutables del libro mayor contable y las políticas RLS.

### Paso 3: Configurar el Cronjob de Expiración
Configurar una tarea automática que se ejecute cada hora (o mediante Vercel Cron / GitHub Actions / Cron de Linux):
```bash
curl -X POST https://tu-dominio.pucp.edu.pe/api/v1/internal/expire \
  -H "Authorization: Bearer <TU_CRON_SECRET>"
```
Esto libera automáticamente los artículos inactivos tras 60 días y cancela las custodias no concretadas tras 72 horas.

### Paso 4: Frontend y Códigos QR de los Tótems Físicos
1. **Frontend:** Desplegar la interfaz web/PWA conectada a las rutas `/api/v1/*` (ya alineadas con `CONTRATO_ENDPOINTS_FRONTEND.md`).
2. **Tótems Físicos:** Imprimir y ubicar en los Puntos Seguros del campus (Biblioteca Central, Mac Gregor, Tinkuy, CIA, Pabellón Z) los códigos QR estáticos correspondientes con el secreto configurado en el backend (`TOTEM_SECRET_*`), para permitir el check-in presencial geolocalizado.

### Paso 5: Lanzamiento con Grupo de Prueba (Cachimbos y Seniors)
1. Invitar a un grupo piloto de 15 a 30 estudiantes PUCP.
2. Cada nuevo alumno recibirá automáticamente sus **+50 TL de saldo semilla** en su primer login.
3. Los cachimbos podrán adquirir artículos marcados a **0 TL** (donaciones solidarias) y coordinar el intercambio presencial en los tótems asignados.
