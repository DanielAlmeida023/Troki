# E2E Test Suite Ready — Troki PUCP

## Test Runner
- **Command**: `npm run test:e2e` (or `npx tsx tests-e2e/run-all-e2e.ts`)
- **Working Directory**: `troki-repo/`
- **Execution Target**: Milestone 6 (M6) Final Integration & Acceptance Testing
- **Expected Outcome**: All 391 tests pass with exit code 0 against integrated build.

## Coverage Summary
| Tier | Count | Description |
|------|------:|-------------|
| 1. Feature Coverage | 170 | 5 tests per feature across F-01 to F-34 (Category-Partition) |
| 2. Boundary & Corner | 170 | 5 boundary tests per feature across F-01 to F-34 (BVA) |
| 3. Cross-Feature | 34 | Pairwise combinatorial interactions between core domains |
| 4. Real-World Application | 17 | Multi-step end-to-end user journeys & scenarios |
| **Total Suite** | **391** | Comprehensive opaque-box specification coverage |

## Feature Checklist
| Feature Code | Name | Tier 1 (5 tests) | Tier 2 (5 tests) | Tier 3 (Pairwise) | Tier 4 (Scenario) |
|--------------|------|:----------------:|:----------------:|:-----------------:|:-----------------:|
| F-01 | Google OAuth PUCP | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-02 | Código de Ética | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-03 | Perfil y Preferencias | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-04 | Publicación Asistida Stock | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-05 | Gestión Publicaciones Propias | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-06 | Re-Trokear Circular | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-07 | Pizarrón de Necesidades | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-08 | Ofertas a Necesidades | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-09 | Aceptación Oferta Escrow | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-10 | Tasación Algorítmica Bandas | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-11 | Donación Solidaria (0 TL) | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-12 | Catálogo Exclusión Propios | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-13 | Sección Donaciones 0 TL | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-14 | Objetos Guardados | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-15 | Ledger Inmutable | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-16 | Bono Punto Seguro (+5 TL) | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-17 | Solicitud Directa Escrow | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-18 | Cola FIFO Stock Agotado | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-19 | Cancelación y Anti-Ghost | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-20 | Coordinación Estructurada | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-21 | Botones Estado y Prenda | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-22 | Check-in Tótem Geocerca | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-23 | QR Dinámico JWT Ed25519 | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-24 | Escaneo y Liquidación | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-25 | Rechazo Físico Entrega | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-26 | Calificación Mutua | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-27 | Insignias Troki | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-28 | Métricas Ambientales ACV | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-29 | Libro de Reclamaciones | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-30 | Offline Cita y QR | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-31 | Guía PWA Adaptativa | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-32 | Onboarding 3 Pasos | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-33 | Skeletons Anti-CLS | 5 / 5 | 5 / 5 | ✓ | ✓ |
| F-34 | Timeline por Rol | 5 / 5 | 5 / 5 | ✓ | ✓ |

## Test Infrastructure Artifacts
- **Harness & Runner**: `troki-repo/tests-e2e/run-all-e2e.ts`
- **Tier 1 (Feature Tests)**: `troki-repo/tests-e2e/tier1-feature/` (F-01 to F-34)
- **Tier 2 (Boundary Tests)**: `troki-repo/tests-e2e/tier2-boundary/` (F-01 to F-34)
- **Tier 3 (Cross-Feature Tests)**: `troki-repo/tests-e2e/tier3-cross-feature/` (34 interactions)
- **Tier 4 (Real-World Workloads)**: `troki-repo/tests-e2e/tier4-real-world/` (17 scenarios)
- **Shared Helpers**: `troki-repo/tests-e2e/helpers/` (HTTP client, auth tokens, assertions, mock server)
- **Directives & Status**: Test suite fully authored and certified for Final Milestone (M6) execution.
