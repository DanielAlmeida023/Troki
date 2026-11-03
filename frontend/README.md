# Troki — Guía de Integración para el Equipo de Frontend

Bienvenido al espacio de trabajo de **Frontend** para el proyecto **Troki: Plataforma Universitaria de Economía Circular y Reutilización de Materiales Académicos (PUCP)**.

Esta carpeta contiene las especificaciones de API, definiciones de tipos en TypeScript y los lineamientos de arquitectura necesarios para inicializar y conectar la aplicación cliente (Web React / Next.js / Vite o Móvil Flutter).

---

## 📁 Estructura de esta Carpeta

```
frontend/
├── contracts/
│   ├── api-contracts.ts          # Enums de dominio, DTOs con Zod e interfaces
│   └── error-contracts.ts        # Modelo estándar de errores RFC 7807 Problem Details
├── docs/
│   └── CONTRATO_ENDPOINTS_FRONTEND.md # Especificación formal de los 24 endpoints HTTP
└── README.md                     # Esta guía de integración
```

---

## 🚀 Inicio Rápido para el Equipo Frontend

El equipo de Frontend puede inicializar la aplicación con el framework acordado directamente dentro de esta carpeta `frontend/`:

### Opción A: React + Vite + TypeScript (Recomendado para Web PWA)
```bash
# Dentro de la carpeta frontend/:
npm create vite@latest . -- --template react-ts
npm install
npm install lucide-react clsx tailwindcss @radix-ui/react-slot
```

### Opción B: Next.js (App Router + Tailwind)
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app
```

---

## 🔌 Conexión con el Backend

* **Base URL de Desarrollo**: `http://localhost:3000/api/v1`
* **Autenticación**: Cabecera HTTP `Authorization: Bearer <TOKEN_SUPABASE_JWT>` en todas las rutas protegidas.
* **Formato de Contenido**: `Content-Type: application/json`

### Manejo de Errores Estándar (RFC 7807)
Todas las respuestas de error ($4xx$ y $5xx$) devuelven el esquema `application/problem+json` definido en [`contracts/error-contracts.ts`](./contracts/error-contracts.ts):

```json
{
  "type": "https://troki.app/errors/err-insufficient-funds",
  "title": "Saldo de Trokilines Insuficiente",
  "status": 422,
  "code": "ERR_INSUFFICIENT_FUNDS",
  "detail": "La operación requiere 20 TL, pero tu saldo disponible actual es de 10 TL.",
  "instance": "/api/v1/escrow/request",
  "timestamp": "2026-11-03T03:00:00.000Z"
}
```

---

## 📑 Resumen de Endpoints Disponibles

La API está organizada en los siguientes módulos (ver detalle exhaustivo en [`docs/CONTRATO_ENDPOINTS_FRONTEND.md`](./docs/CONTRATO_ENDPOINTS_FRONTEND.md)):

1. **Autenticación y Perfil (Dev 1)**: `/auth/register`, `/auth/login`, `/auth/profile/me`
2. **Catálogo y Búsqueda (Dev 1)**: `/catalog/items`, `/catalog/items/:id`, `/catalog/categories`
3. **Pizarrón de Necesidades (Dev 1)**: `/needs`, `/needs/:id`, `/needs/:id/offers`
4. **Billetera y Ledger (Dev 2)**: `GET /wallets/me`, `POST /wallets/seed`
5. **Custodia en Garantía y Escrow (Dev 2)**: `POST /escrow/request`, `POST /escrow/accept-offer`, `GET /escrow/:id`, `POST /escrow/:id/cancel`
6. **Coordinación Zero Free-Text (Dev 2)**: `GET /coordination/safe-points`, `POST /coordination/propose`, `POST /coordination/accept`, `POST /coordination/status`
7. **Verificación Presencial y QR (Dev 2)**: `POST /verification/totem-checkin`, `POST /verification/generate-qr`, `POST /verification/redeem-qr`, `POST /verification/reject-physical`
8. **Gamificación y Métricas ACV (Dev 2)**: `GET /gamification/impact/me`, `GET /gamification/kiosk`, `GET /gamification/certificate`
9. **Gobernanza y Disputas (Dev 2)**: `POST /governance/reports`, `POST /governance/ghosting-check`

---

## 🎨 Paleta de Diseño y Tokens UI

* **Color Primario (Verde Sostenible PUCP)**: `#1B4D3E` (Dark Green) / `#2E7D32`
* **Color Secundario / Acento (Trokilines Gold)**: `#F59E0B` (Amber)
* **Puntos Seguros (Azul Institucional)**: `#1E3A8A`
* **Fondos**: `#F8FAFC` (Slate 50) y `#FFFFFF`
* **Tipografía**: Sans-serif moderna (`Inter`, `Plus Jakarta Sans` o `Geist`)
