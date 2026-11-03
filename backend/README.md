# Troki — Backend Architecture & Developer Integration Guide

Bienvenido al backend de **Troki**, la plataforma de economía circular y reutilización de materiales académicos para la comunidad universitaria de la **Pontificia Universidad Católica del Perú (PUCP)**.

Este backend está diseñado bajo **Clean Architecture**, **Domain-Driven Design (DDD)** y TypeScript en modo estricto, desacoplado en dos frentes de trabajo independientes para facilitar el desarrollo en paralelo sin conflictos.

---

## 🏗️ División del Trabajo (2 Desarrolladores)

### Scope de Dev 2 (Completamente Implementado y Probado ✅)
* **Módulo 6: WAL (`modules/wallet`)**: Billetera digital de Trokilines (TL), bono semilla de bienvenida de 50 TL, ledger inmutable con encadenamiento criptográfico de hashes (SHA-256), bonos de punto seguro (+5 TL) y débitos por penalidad.
* **Módulo 7: ESC (`modules/escrow`)**: Motor de custodia en garantía de 72 horas con bloqueo pesimista de stock, reservas paralelas, cola FIFO condicional cuando no hay stock disponible, cancelaciones gratuitas/tardías y cron de caducidad.
* **Módulo 8: MEET (`modules/coordination`)**: Coordinación presencial en Puntos Seguros PUCP (Biblioteca Central, Mac Gregor, Tinkuy, CIA, Pabellón Z) con política **Zero Free-Text** (únicamente estados predefinidos y selección de vestimenta).
* **Módulo 9: QR (`modules/verification`)**: Verificación presencial con validación de tótem mediante fórmula **Haversine** (geocerca $\le 50$ metros), tokens dinámicos efímeros firmados con **Ed25519** (TTL de 300 segundos), código alternativo alfanumérico de 6 caracteres (`TRK-XXX`) y rechazo por defecto físico sin penalidad.
* **Módulo 10: GAM (`modules/gamification`)**: Calculadora de impacto ambiental ACV (Análisis de Ciclo de Vida: $kg\, CO_2e$, litros de agua, $kg$ residuos evitados), progresión automática de insignias Troki (Novato a Héroe, Mentor Cachimbo), métricas para tótems interactivos de campus y certificados digitales firmados.
* **Módulo 11: GOV (`modules/governance`)**: Motor automático de penalidades por inasistencia (ghosting) tras ventana de tolerancia de 15 minutos (-15 TL multa, +5 TL compensación a la víctima, 100% reembolso al comprador), reporte de disputas y mesa de moderación.

### Scope de Dev 1 (Estructuras y Stubs Preparados para Completar 🛠️)
* **Módulo 1: CAT (`modules/catalog`)**: Registro y búsqueda de artículos, categorización, fotos y vigencia de 60 días. Implementa la interfaz `IItemStockReaderContract` para conectarse fluidamente con el Escrow de Dev 2.
* **Módulo 2: NEED (`modules/needs`)**: Pizarrón de necesidades de estudiantes, ofertas de donantes y caducidad por inactividad de 60 días.
* **Módulo 3: AUTH (`modules/auth`)**: Registro y autenticación de usuarios `@pucp.edu.pe`. Incluye la lógica de asignación automática de categoría **Cachimbo** a partir del correo original de 8 dígitos (`YYYYxxxx@pucp.edu.pe`), o alumno regular para correos modificados.
* **Módulo 4: NOTIF (`modules/notifications`)**: Envío y consulta de notificaciones de eventos en tiempo real.

---

## 📂 Estructura de Carpetas

```
backend/
├── src/
│   ├── core/
│   │   └── container.ts          # Contenedor IoC donde se inyectan repositorios y servicios
│   ├── modules/
│   │   ├── auth/                 # M3: Autenticación PUCP & Cachimbo (Dev 1)
│   │   ├── catalog/              # M1: Catálogo y Stock (Dev 1)
│   │   ├── needs/                # M2: Pizarrón de Necesidades (Dev 1)
│   │   ├── notifications/        # M4: Notificaciones Push/In-App (Dev 1)
│   │   ├── wallet/               # M6: Wallets & Ledger (Dev 2)
│   │   ├── escrow/               # M7: Custodia 72h & Cola FIFO (Dev 2)
│   │   ├── coordination/         # M8: Coordinación Zero Free-Text (Dev 2)
│   │   ├── verification/         # M9: Verificación QR & Geocerca 50m (Dev 2)
│   │   ├── gamification/         # M10: Métricas ACV e Insignias (Dev 2)
│   │   └── governance/           # M11: Penalidades Ghosting y Disputas (Dev 2)
│   └── shared/
│       ├── adapters/             # InMemoryItemStockReader (simulador de stock)
│       ├── contracts/            # exchange-contracts.ts & error-contracts.ts
│       ├── crypto/               # Ed25519 QR Signer
│       ├── db/                   # UnitOfWork & AsyncLockManager (concurrencia)
│       └── utils/                # haversine.ts (distancia geodésica)
├── tests/
│   ├── dev2/                     # Pruebas de Wallet, Escrow, Meet, QR, Gam, Gov
│   └── integration/              # Prueba integral end-to-end de intercambio
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## 🛠️ Comandos de Desarrollo

```bash
# 1. Instalar dependencias
npm install

# 2. Ejecutar la suite completa de pruebas (Vitest)
npm test

# 3. Verificar tipado estricto de TypeScript
npx tsc --noEmit
```

---

## 🤝 Cómo Integrar el Trabajo de Dev 1 sin Conflictos

1. **Trabaja dentro de tus módulos**: Edita únicamente las carpetas `src/modules/catalog/`, `src/modules/needs/`, `src/modules/auth/` y `src/modules/notifications/`.
2. **Implementa `ICatalogRepository`**: Tu repositorio de catálogo debe implementar la interfaz `IItemStockReaderContract` ubicada en `src/shared/contracts/exchange-contracts.ts` (`getItemDetails`, `checkStockAvailability`, `restoreStockOnCancellation`). De esta forma, el motor de custodia (`escrow`) de Dev 2 consumirá tu base de datos directamente sin tocar una sola línea de código existente.
3. **Conexión en el Contenedor**: Cuando tengas tus repositorios reales con Supabase/PostgreSQL, reemplaza `itemStockReader` en `src/core/container.ts` por tu clase de catálogo.
