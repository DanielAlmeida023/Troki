# Architectural Decision Record (ADR)

* **Código:** `ADR-004`
* **Título:** Coordinación de Encuentros 100% Estructurada sin Mensajería de Texto Libre (Zero Free-Text Coordination)
* **Fecha:** 2026-11-02
* **Estado:** Aceptado
* **Decisores:** Equipo de Arquitectura, Producto y Seguridad Troki

---

## 1. Contexto y Planteamiento del Problema
Tras la constitución de un contrato de Escrow, el donante y el solicitante deben coordinar un encuentro físico en el campus universitario para entregar y verificar el bien.

En plataformas convencionales, esta etapa se resuelve incorporando un chat de texto abierto bidireccional con soporte de fotos. Sin embargo, en el contexto de Troki esto introduce graves riesgos:
1. **Cobros en Soles y Mercado Negro:** Los usuarios pueden utilizar el chat para acordar pagos en efectivo o transferencias por Yape/Plin (ej. *"Te doy 20 soles y cancelamos en la app"*), destruyendo el propósito ambiental y la economía de los Trokilines.
2. **Acoso e Invasión a la Privacidad:** Riesgo de envío de mensajes ofensivos, solicitud de redes sociales o insistencia inapropiada entre estudiantes.
3. **Costo de Servidores Inviable:** Implementar chat en tiempo real exige brokers WebSockets persistentes (Socket.io), almacenamiento masivo de mensajes y hosting de imágenes que rompen la restricción de costo S/ 0.

---

## 2. Fuerzas y Factores Decisores (Drivers)
* **Costo de Infraestructura S/ 0:** Eliminar servicios de mensajería persistente en streaming.
* **Seguridad y Cero Acoso:** Eliminar la exposición de datos personales y lenguaje ofensivo.
* **Erradicación del Regateo en Soles:** Blindar la plataforma para que sea imposible negociar dinero fiduciario.
* **Velocidad de Coordinación:** Acordar lugar y hora en menos de 20 segundos entre clases.

---

## 3. Alternativas Consideradas

### Alternativa A: Coordinación 100% Estructurada con Tarjetas Cerradas y Botones de Estado (Elegida)
* **Pros (+):**
  * Sin cajas de texto libre: solo tarjetas interactivas (Punto Seguro, Fecha, Bloque Horario de 15 min), botones de aviso rápido (*"En camino"*, *"En el tótem"*, *"Demora 5 min"*) y selector cerrado de color de casaca/mochila.
  * Se gestiona mediante una máquina de estados finitos simple en PostgreSQL (`meeting_schedules`), sin costo adicional de servidores.
  * Imposibilidad matemática de negociar pagos en soles o acosar.
* **Contras (-):**
  * Menor flexibilidad si los usuarios requieren comunicar una contingencia muy atípica (mitigado mediante el botón de reporte de incidente o reprogramación estructurada).

### Alternativa B: Integrar un Chat Externo o Chat Abierto Embebido
* **Pros (+):**
  * Libertad total de conversación.
* **Contras (-):**
  * Requiere servidores WebSockets y almacenamiento de texto que superan la capa gratuita.
  * Requiere un equipo permanente de moderación manual para leer chats y sancionar intentos de cobro en soles o acoso.
  * Fuga de usuarios hacia WhatsApp o Telegram.

---

## 4. Decisión
Adoptamos la **Alternativa A: Coordinación 100% Estructurada (Zero Free-Text)**. Todas las interacciones se modelan como transiciones de estado tipificadas procesadas vía endpoints HTTPS estándar, eliminando completamente cualquier campo de entrada de texto libre en el módulo de encuentro.

---

## 5. Consecuencias y Efectos Secundarios

### Consecuencias Positivas:
* Costo de servidores para el módulo de encuentro: **S/ 0.00**.
* Erradicación total de cobros clandestinos en dinero fiduciario dentro de la aplicación.
* Cumplimiento estricto de la Ley N.° 29733 (cero almacenamiento de conversaciones privadas).
* Tiempo promedio de coordinación reducido de 15 minutos (por chat) a menos de 20 segundos (por tarjeta).

### Consecuencias Negativas y Mitigación:
* *Riesgo:* Inflexibilidad si un estudiante se retrasa por una causa no contemplada en los botones.
* *Mitigación:* Se habilitaron botones estandarizados de tolerancia (*"Me demoro 5 minutos"*, *"Reprogramar cita por única vez"*) y una tolerancia estricta de 20 minutos antes de declarar inasistencia.

---

## 6. Referencias
* Nick Szabo: *Formalizing and Securing Relationships on Public Networks* (Concepto de contratos estructurados).
