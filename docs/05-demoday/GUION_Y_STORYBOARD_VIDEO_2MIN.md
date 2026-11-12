# Guion Técnico y Storyboard: Video Animado del Flujo Core de Troki (38s · Remotion)

**Proyecto:** Troki — Plataforma Universitaria de Economía Circular en Campus PUCP  
**Duración Total:** **38.0 segundos** (`1,140 frames` a `30 fps`, Full HD `1920x1080`)  
**Motor de Animación:** **Remotion 4.0** (`troki-video/`)  
**Identidad Visual:** Basada en los diseños oficiales (`design-splash.jpeg` y `design-login.jpeg`):
* **Azul Real Troki:** `#0047FF`
* **Azul Marino PUCP:** `#001E5A`
* **Amarillo Sol / Trokilines:** `#FCC015` (blobs orgánicos en esquinas, destellos de 4 puntas `✦`, flecha circular y punto de la «i»)
* **Tipografía:** `Baloo 2 ExtraBold` (titulares redondeados) + `Inter` (interfaz y subtítulos)

---

## 🎬 Estructura Escena por Escena (38 Segundos — Flujo Core Directo)

| Escena | Tiempo | Frames | Qué sucede en pantalla | Subtítulo / Locución |
| :--- | :---: | :---: | :--- | :--- |
| **01. Identidad e Ingreso PUCP** | `00:00 – 00:06.5` | `195f` | **Fase A:** Splash blanco con el logo oficial **Troki PUCP** (velero y flechas circulares) y destellos amarillos `✦`.<br>**Fase B:** Pantalla azul real **«Da una segunda vida»** con el velero blanco sobre olas. En el celular, clic en *«Continuar con Google»* (`@pucp.edu.pe`) $\rightarrow$ tarjeta flotante **`+50 TL de bienvenida`**. | *"Entra con tu correo @pucp.edu.pe y recibe 50 Trokilines (TL) de bienvenida."* |
| **02. Paso 1: Valeria Publica** | `00:06.5 – 00:13.5` | `225f` | **Valeria Cáceres** (saldo `20 TL`) sube su **Libro de Cálculo Diferencial** que ya no usa. El contador asigna **`45 TL`** (S/ 0). Botón cambia a **`✓ ¡Publicado en el Catálogo!`**. | *"Paso 1: Valeria publica el libro que ya no usa y el sistema le asigna un valor de 45 Trokilines."* |
| **03. Paso 2: Solicitud y Escrow** | `00:13.5 – 00:21.0` | `240f` | **Mateo Rojas** (cachimbo, saldo `50 TL`) solicita el libro. Sus **45 TL** viajan hacia la bóveda central **Custodia Segura Troki (Escrow Activo)** y el saldo de Mateo pasa a `5 TL`. Valeria recibe notificación de cita en **Tinkuy**. | *"Paso 2: Mateo pide el libro con sus Trokilines. El Escrow retiene los 45 TL hasta confirmar la entrega."* |
| **04. Paso 3: Encuentro y QR** | `00:21.0 – 00:28.5` | `240f` | Encuentro presencial en **Punto Seguro PUCP: Tinkuy** (geocerca `< 50m`). El celular de Valeria muestra su **QR Dinámico (Ed25519)** con cuenta regresiva `04:55`. El celular de Mateo barre el QR con un láser amarillo $\rightarrow$ **`✅ ¡QR Escaneado con Éxito! · ¡Libro Recibido!`**. | *"Paso 3: En el Punto Seguro del campus, Mateo revisa el libro y escanea el QR dinámico de Valeria."* |
| **05. Paso 4: Valeria recibe sus TL** | `00:28.5 – 00:35.0` | `210f` | **¡Recompensa circular!** Mateo ya tiene su libro de Cálculo (ahorró S/ 85) y el Escrow libera **`+45 TL`** directo a la billetera de Valeria, cuyo saldo sube de **`20 TL` $\rightarrow$ `65 TL`**. Debajo emergen los 3 impactos: `🌱 2.1 kg CO₂e evitados`, `💧 150 L agua ahorrada`, `🏅 +1 Insignia RSU DARS`. | *"¡Intercambio completado! Valeria recibe 45 Trokilines al instante y suma impacto ambiental verificado."* |
| **06. Cierre de Marca** | `00:35.0 – 00:38.0` | `105f` | Lockup central con el logo oficial **Troki PUCP**, destellos `✦`, titular **«Da una segunda vida · Trokea en la PUCP»** y lema *«Lo que hoy es descarte, mañana es recurso · Equipo Reuso Lab»*. | *"Da una segunda vida · Trokea en la PUCP."* |

---

## 🛠️ Archivos Generados

1. **Video Renderizado en Full HD (`.mp4`):**
   * [`docs/04-demoday/Troki_Flujo_Core_DemoDay.mp4`](./Troki_Flujo_Core_DemoDay.mp4)
   * [`troki-repo/docs/05-demoday/Troki_Flujo_Core_DemoDay.mp4`](../../troki-repo/docs/05-demoday/Troki_Flujo_Core_DemoDay.mp4)
2. **Proyecto Fuente en Remotion (`troki-video/`):**
   * Para abrir el editor interactivo **Remotion Studio** en vivo:
     ```bash
     cd troki-video
     npx remotion studio
     ```
   * Para volver a exportar el MP4 tras cualquier cambio:
     ```bash
     cd troki-video
     npx remotion render TrokiCoreFlow ../docs/04-demoday/Troki_Flujo_Core_DemoDay.mp4
     ```
