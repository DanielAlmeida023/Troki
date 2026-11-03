# Proyecto Troki: Plataforma de Reúso Académico y Economía Circular en Campus PUCP
## Quinto Reto de Innovación Ambiental PUCP (2026)

**Organizan:** Centro de Innovación y Desarrollo Emprendedor (CIDE PUCP), Especialidad de Ingeniería Ambiental y Sostenible, Dirección Académica de Responsabilidad Social (DARS) y Red Peruana de Ciclo de Vida y Ecología Industrial (PELCAN).  
**Desafío Central:** *¿Cómo desarrollar soluciones de economía circular en el campus PUCP?*  
**Enfoque ODS:** ODS 12 (Producción y Consumo Responsables) y ODS 13 (Acción por el Clima).  
**Subvención del Piloto:** S/ 2,000 otorgados por DARS + S/ 1,500 en efectivo + Programa de preincubación *Road to Explorer* (CIDE PUCP).  
**Ventana de Ejecución:** Piloto funcional en 90 días tras la preincubación; marco global de viabilidad de 6 meses.

---

## 1. Identidad del Proyecto y Filosofía de Marca

- **Nombre Oficial:** **Troki** (Verbo: *Trokear* / *"Trókealo"*, *"¿lo trokeamos?"*).
- **Moneda Social del Sistema:** **Trokilines** (Símbolo: **TL**).
- **Propuesta de Valor:** Plataforma móvil colaborativa (PWA) de economía circular entre estudiantes que extiende la vida útil de materiales académicos y de laboratorio mediante un sistema cerrado de tokenomics en Trokilines (TL), eliminando el uso de dinero fiduciario, garantizando entregas seguras con contrato de garantía (*Escrow*) y reconociendo el impacto estudiantil con Insignias Oficiales de Responsabilidad Social Universitaria (DARS).

---

## 2. Alineación Estratégica con la Rúbrica Oficial del Jurado

| Criterio Oficial del Reto | Peso (%) | Justificación y Ventaja Competitiva de Troki |
| :--- | :---: | :--- |
| **C1: Viabilidad a 6 meses y piloto a 90 días** | 20% | **Alta y Autónoma:** Funciona sobre arquitectura PWA y backend serverless en capa gratuita (S/ 0 en servidores). Los S/ 2,000 de DARS se destinan al 100% en puntos de difusión físicos en Tinkuy, stickers/afiches y un pool de incentivos ecológicos. No requiere obras civiles ni trámites burocráticos lentos con DINFRA. |
| **C2: Claridad y coherencia: objetivos, mecanismos y difusión** | 20% | **Coherencia Total:** Objetivo nítido (eliminar el descarte semestral de materiales en campus). Mecanismo probado (Escrow + QR dinámico de 5 min). Trazabilidad de transacciones en Trokilines y reporte de kg de CO2 y masa de celulosa/algodón evitada supervisada por PELCAN. |
| **C3: Creatividad e innovación interdisciplinar** | 30% | **Enfoque Multidisciplinar Completo:**<br/>- *Ingeniería (Informática/Electrónica):* Desarrollo PWA, autenticación Google OAuth PUCP, contratos de escrow y lectura QR.<br/>- *Ciencias Sociales / Psicología:* Economía del comportamiento (*Nudge Theory*), incentivos no monetarios y superación de la inercia estudiantil.<br/>- *Diseño / Comunicaciones:* Identidad de marca amigable y campañas temáticas (*Semana del Desprendimiento Circular* con FEPUC).<br/>- *Gestión / Economía:* Política monetaria y estabilidad de los Trokilines (TL) sin inflación. |
| **C4: Beneficio en sostenibilidad y necesidades de la comunidad** | 30% | **Impacto Directo en Alumnos (ODS 12):** Alivia el gasto de inicio de ciclo para cachimbos y estudiantes vulnerables (batas, libros, calculadoras, tableros), y convierte a la comunidad en agentes activos de economía circular mediante insignias oficiales DARS para su CV. |

---

## 3. Arquitectura de Tokenomics: Dinámica de los Trokilines (TL)

Para asegurar la liquidez y evitar especulación o devaluación de la moneda social, Troki se basa en un bucle cerrado autorregulado:

```mermaid
flowchart TD
    REG["Registro con correo @pucp.edu.pe"] --> BONO["Bono Semilla de Bienvenida (+50 TL)"]
    BONO --> SOL["Usuario B solicita artículo en catálogo"]
    SOL --> ESCROW["Congelamiento en Escrow (Trokilines retenidos)"]
    ESCROW --> CITA["Encuentro en Punto Seguro (Tinkuy / CIA)"]
    CITA --> QR["Usuario A genera QR efímero de entrega"]
    QR --> SCAN["Usuario B escanea QR tras revisar el bien"]
    SCAN --> LIQ["Liberación instantánea de TL a Usuario A (+5 TL bono DARS a ambos)"]
    LIQ --> BADGE["Suma de puntos para Insignia RSU DARS"]
```

### Tabla de Valoración Estandarizada en Trokilines (TL)
- **Batas de laboratorio (algodón 100% para Ciencias/Ing.):** 40 – 50 TL
- **Calculadoras científicas y programables:** 100 – 150 TL
- **Libros de texto universitarios y compendios:** 30 – 60 TL
- **Instrumentos de dibujo técnico y arquitectura:** 25 – 45 TL
- **Materiales sobrantes de maquetas y prototipado:** 15 – 30 TL
- **Prendas y abrigos en buen estado:** 20 – 40 TL

---

## 4. Gobernanza y Alianzas en Campus PUCP

1. **DARS (Dirección Académica de Responsabilidad Social):** Emisión de constancias extracurriculares RSU según nivel alcanzado en Troki (Novato, Guardián, Embajador, Héroe Circular).
2. **FEPUC y Centros Federados (CFEI, CFLL, CFA):** Difusión masiva y activación de la *"Semana del Desprendimiento Circular"* al cierre e inicio de cada ciclo académico.
3. **CIDE PUCP (Road to Explorer):** Validación de métricas de retención, modelo de servicio y proyección de escalamiento a otras sedes/universidades.
4. **PELCAN:** Validación del factor de emisión evitada por cada categoría de bien reutilizado.
