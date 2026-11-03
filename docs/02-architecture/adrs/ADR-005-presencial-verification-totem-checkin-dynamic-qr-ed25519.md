# Architectural Decision Record (ADR)

* **Código:** `ADR-005`
* **Título:** Validación Presencial Dual mediante Check-in en Tótem (Geocerca Haversine) y QR Dinámico JWT Firmado con Ed25519
* **Fecha:** 2026-11-02
* **Estado:** Aceptado
* **Decisores:** Equipo de Arquitectura, Ciberseguridad y Operaciones Troki

---

## 1. Contexto y Planteamiento del Problema
El intercambio presencial cara a cara es el hito culminante donde se transfieren los Trokilines en el libro mayor y se cierran los compromisos de las unidades. 

Se requiere un protocolo criptográfico y físico que resuelva simultáneamente tres amenazas:
1. **Ataques de Repetición (*Replay Attacks*) y Fraude Remoto:** Un usuario podría capturar la pantalla del código QR y enviársela por mensajería a otra persona fuera del campus para liquidar la entrega sin encontrarse físicamente.
2. **Inasistencias (*Ghosting*) y Deslindes Ambiguos:** Si una entrega no se concreta, se debe determinar de forma objetiva e irrefutable quién asistió y quién faltó al encuentro, sin depender de declaraciones verbales contrapuestas.
3. **Fallas de Conectividad o Cámara en el Campus:** El protocolo debe funcionar con fluidez en pasillos con señal móvil débil o en dispositivos con cámaras de baja resolución.

---

## 2. Fuerzas y Factores Decisores (Drivers)
* **Verificación de Co-presencia Física Real:** Comprobar que donante y receptor se encuentran en el mismo espacio físico oficial en el momento del escaneo.
* **Inmutabilidad y No-Repudio Criptográfico:** El código QR debe ser efímero, único y contener firma digital no falsificable.
* **Detección Objetiva de Inasistencia:** Automatizar el cobro de la penalidad de -15 TL y la compensación de +5 TL sin intervención burocrática manual.
* **Compatibilidad Web Móvil PWA:** Ejecutar el escaneo óptico directamente en el navegador del teléfono sin instalar aplicaciones propietarias de tiendas.

---

## 3. Alternativas Consideradas

### Alternativa A: Validación Dual (Check-in en Tótem con GPS 50m + QR Dinámico JWT Ed25519 de 5 min) (Elegida)
* **Pros (+):**
  * **Check-in previo:** Ambos alumnos escanean el código QR fijo del tótem del Punto Seguro; el servidor calcula la distancia ortodrómica mediante la fórmula de Haversine y valida que GPS <= 50m. Esto prueba objetivamente la asistencia puntual.
  * **QR efímero firmado:** El donante genera un JWT firmado con curvas elípticas **Ed25519 (EdDSA)** con tiempo de vida estricto de 300 segundos y nonce único consumible una sola vez. Anula el fraude por captura de pantalla.
  * **Liquidación atómica:** Al escanear el receptor, el servidor verifica la firma, corrobora el check-in previo de ambos y ejecuta la transferencia de Trokilines en una sola transacción.
* **Contras (-):**
  * Depende de la precisión del GPS móvil (mitigado con modo de contingencia en interiores mediante lectura del QR del tótem vía WebRTC).

### Alternativa B: Código QR Estático por Publicación
* **Pros (+):**
  * Muy simple de implementar.
* **Contras (-):**
  * Vulnerabilidad crítica: el código QR puede fotografiarse, compartirse por chat o imprimirse, permitiendo liquidar entregas fraudulentas sin estar en el campus.

### Alternativa C: Confirmación Unilateral por Botón ("Confirmar que recibí")
* **Pros (+):**
  * Sin escáner de cámara.
* **Contras (-):**
  * Fraude masivo por colusión o confirmaciones accidentales sin haber recibido el bien.

---

## 4. Decisión
Adoptamos la **Alternativa A: Validación Dual (Check-in en Tótem con Geocerca Haversine + QR Dinámico JWT Ed25519 de 5 min)**. La liquidación de Trokilines exige la concurrencia de ambos factores: Check-in presencial registrado en la ventana de cita y escaneo en vivo del token efímero firmado.

---

## 5. Consecuencias y Efectos Secundarios

### Consecuencias Positivas:
* Erradicación total de transferencias simuladas o remotas fuera del campus.
* Automatización de la justicia comunitaria: si solo el receptor tiene Check-in verificado tras 20 minutos de espera, el sistema declara *No-Show*, sanciona al oferente ausente con -15 TL y compensa al receptor con +5 TL.
* Rendimiento criptográfico: la verificación de firmas Ed25519 toma menos de 1 milisegundo en Node.js Edge Runtime.

### Consecuencias Negativas y Mitigación:
* *Riesgo:* Inconsistencia de señal GPS dentro de pabellones techados (ej. Complejo de Innovación Académica - CIA).
* *Mitigación:* Si la incertidumbre del sensor GPS supera los 50 metros, el sistema activa automáticamente el **modo de contingencia en interiores (`RF-QR-002`)**, validando la presencia física mediante el escaneo óptico en vivo del QR acrílico del tótem físico.

---

## 6. Referencias
* RFC 8032: *Edwards-Curve Digital Signature Algorithm (EdDSA)*.
* W3C Geolocation API Specification.
