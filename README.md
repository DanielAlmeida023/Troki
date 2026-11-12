# Troki — Plataforma Universitaria de Economía Circular y Reutilización de Materiales

[![Troki CI Pipeline](https://github.com/placeholder-owner/troki/actions/workflows/ci.yml/badge.svg)](https://github.com/placeholder-owner/troki/actions)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8%2B-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Tested%20with-Vitest-green?logo=vitest)](https://vitest.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22.x-brightgreen?logo=node.js)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Sistema digital para el intercambio, donación y reutilización de materiales académicos, vestimenta y equipos entre estudiantes de la **Pontificia Universidad Católica del Perú (PUCP)**, impulsado por economía circular, incentivos no monetarios (**Trokilines**), verificación presencial segura en campus y métricas cuantificables de impacto ambiental (**ACV**).

---

## 🏛️ Estructura del Repositorio (Monorepo)

Este repositorio está organizado como un **monorepo modular** que desacopla la documentación técnica, el backend de microservicios modulares y el cliente frontend:

```
troki/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Pipeline automatizado de CI (Type Check + Vitest)
├── docs/                          # Documentación formal de ingeniería de software
│   ├── 01-requirements/           # Especificación de Requerimientos y Documento Integral
│   │   ├── Troki_Proyecto_Integral.docx  # Documento Maestro actualizado (Nov-2026)
│   │   ├── Troki_Proyecto_Integral.md    # Versión Markdown completa
│   │   ├── SRS-Troki-ISO29148-v3.0.md
│   │   └── SRS-Troki-ISO29148-v3.0.docx
│   ├── 02-architecture/           # Arquitectura de Software basada en arc42 y C4 Model
│   │   ├── SAD-Troki-arc42.md
│   │   ├── SAD-Troki-arc42.docx
│   │   ├── adrs/                  # Registros de Decisiones Arquitectónicas (ADR-001 al 005)
│   │   ├── design/                # Diseño detallado GoF y patrones de persistencia
│   │   └── testing/               # Pirámide de testing y matrices de valores límite (BVA)
│   ├── 03-implementation/         # Contratos y planes de trabajo
│   │   ├── PLAN_IMPLEMENTACION_2_PERSONAS.md  # Reparto de módulos backend entre 2 devs
│   │   └── CONTRATO_ENDPOINTS_FRONTEND.md     # Especificación formal de los 24 endpoints
│   ├── 04-integration/            # Guías operativas de backend, frontend y BD
│   └── 05-demoday/                # Materiales oficiales para el Demo Day (14/11/2026)
│       ├── Troki_Presentacion_DemoDay.pptx    # Diapositivas oficiales del pitch (8 slides)
│       ├── Troki_Presentacion_DemoDay.md      # Estructura visual y notas de cada slide
│       ├── Troki_Speech_DemoDay.docx          # Guion con tiempos (0:00 - 4:45) y Q&A
│       ├── Troki_Speech_DemoDay.md            # Guion en Markdown con tablas de preparación
│       └── README.md                          # Resumen de exposición y criterios del jurado
├── backend/                       # Núcleo Backend en Node.js, TypeScript y Clean Architecture
│   ├── src/
│   │   ├── core/                  # Contenedor de Inyección de Dependencias (IoC)
│   │   ├── modules/               # Módulos de dominio desacoplados (Dev 1 y Dev 2)
│   │   └── shared/                # Contratos, Criptografía Ed25519, Haversine, Concurrencia
│   ├── tests/                     # 33 pruebas unitarias e integración end-to-end
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/                      # Espacio de trabajo para la aplicación cliente (Web / Móvil)
│   ├── contracts/                 # Tipos TypeScript compartidos con el backend
│   ├── docs/                      # Contrato de endpoints para integración directa
│   └── README.md                  # Guía de inicialización para el equipo Frontend
├── .gitignore
└── README.md                      # Presentación general del repositorio
```

---

## 🧩 Resumen de Módulos Backend

| Módulo | Nombre | Responsable | Estado | Descripción Clave |
| :--- | :--- | :---: | :---: | :--- |
| **M1** | `CAT` | Dev 1 | 🛠️ *Stubs listos* | Catálogo de artículos, vigencia 60 días, fotos y búsqueda. |
| **M2** | `NEED` | Dev 1 | 🛠️ *Stubs listos* | Pizarrón de necesidades de estudiantes y ofertas de donantes. |
| **M3** | `AUTH` | Dev 1 | 🛠️ *Stubs listos* | Registro PUCP, detección automática de categoría Cachimbo. |
| **M4** | `NOTIF` | Dev 1 | 🛠️ *Stubs listos* | Notificaciones push e in-app en tiempo real. |
| **M6** | `WAL` | Dev 2 | ✅ **Implementado** | Billeteras, bono semilla 50 TL, ledger inmutable SHA-256. |
| **M7** | `ESC` | Dev 2 | ✅ **Implementado** | Custodia 72h, bloqueo pesimista de stock, cola FIFO. |
| **M8** | `MEET` | Dev 2 | ✅ **Implementado** | Puntos Seguros PUCP, política Zero Free-Text. |
| **M9** | `QR` | Dev 2 | ✅ **Implementado** | Check-in geocerca 50m (Haversine), QR efímero Ed25519 (300s). |
| **M10** | `GAM` | Dev 2 | ✅ **Implementado** | Calculadora ACV ($CO_2e$, agua, residuos), insignias, certificado. |
| **M11** | `GOV` | Dev 2 | ✅ **Implementado** | Penalidades automáticas por ghosting (-15 TL), compensación (+5 TL). |

---

## 🚀 Inicio Rápido

### Prerrequisitos
* Node.js v20.x o v22.x
* npm v10+

### Ejecución del Backend
```bash
# 1. Ingresar al directorio del backend
cd backend

# 2. Instalar dependencias
npm install

# 3. Ejecutar las pruebas unitarias y de integración
npm test

# 4. Verificar compilación y tipos TypeScript
npx tsc --noEmit
```

### Inicialización del Frontend
Consulta la guía detallada en [`frontend/README.md`](./frontend/README.md) para inicializar el framework web o móvil conectando los contratos de TypeScript provistos en [`frontend/contracts/api-contracts.ts`](./frontend/contracts/api-contracts.ts).

---

## 👥 Colaboración y Ramas

Para integrar el trabajo sin conflictos:
1. **Rama principal protegida**: `main`.
2. **Rama de integración continua**: `develop`.
3. **Ramas de funcionalidad**:
   * `feature/dev2-escrow-ledger`: Módulos M6 al M11 (completados).
   * `feature/dev1-catalog-auth`: Módulos M1 al M4 (a completar por Dev 1 sobre los stubs en `backend/src/modules/`).
   * `feature/frontend-ui`: Vistas e integración cliente.

---

## 📄 Licencia
Este proyecto está bajo la Licencia MIT. Desarrollado con fines académicos y de impacto ambiental para la Pontificia Universidad Católica del Perú (PUCP).
