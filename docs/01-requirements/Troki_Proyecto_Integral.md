# PONTIFICIA UNIVERSIDAD CATÓLICA DEL PERÚ


5.º Reto de Innovación Ambiental  |  CIDE PUCP  ·  DARS  ·  PELCAN

**Troki**

*Plataforma comunitaria de reúso académico con Trokilines, escrow y validación presencial por QR en el campus PUCP*

Documento integral del proyecto · Versión actualizada, noviembre de 2026



| Equipo | Reuso Lab — Yanody María Cáceres Huahuiza (Ingeniería Ambiental y Sostenible), Daniel Armando Almeida Salvador (Ingeniería Informática), Rodrigo Raul Altamirano Gomez (Ingeniería Informática), Keisy Meily Barzola Jacobin (Derecho) y Yanilet Pajuelo Ataucusi (Diseño Industrial). Cinco integrantes y cuatro carreras distintas, como piden y valoran las bases. |

| --- | --- |

| Reto | Quinto Reto de Innovación Ambiental PUCP 2026: «¿Cómo desarrollar soluciones de economía circular en el campus PUCP?» |

| Líneas temáticas | Línea 1: Consumo responsable, reúso y extensión de la vida útil · Línea 2: Circularidad de materiales · Línea 3: Tecnología, medición y cambio de comportamiento |

| ODS | ODS 12 (Producción y consumo responsables) y ODS 13 (Acción por el clima) |

| Usuario | Estudiantes de la PUCP (unos 30,000 matriculados en pregrado y posgrado), de todas las facultades |

| Mecanismo central | Moneda social Trokilines (TL) con retención en escrow de hasta 72 horas y validación presencial con QR dinámico de 5 minutos en Puntos Seguros del campus |

| Piloto | 90 días de implementación tras Road to Explorer, con la subvención de S/ 2,000 que la DARS otorga al equipo ganador |

| Demo Day | Sábado 14 de noviembre de 2026, 2:00 a 6:00 p. m., Campus PUCP. Pitch de 5 minutos ante un jurado de tres profesionales |




# 1. Resumen ejecutivo


**Troki** es una plataforma web para móvil (PWA) de uso exclusivo de la comunidad PUCP, donde los estudiantes intercambian libros, batas de laboratorio, calculadoras, instrumentos de dibujo, materiales de maqueta y otros útiles académicos que ya no usan. En lugar de dinero, el intercambio funciona con una moneda social interna: los **Trokilines (TL)**.

Cada estudiante entra con su correo @pucp.edu.pe y recibe 50 TL de bienvenida. Puede publicar lo que le sobra, pedir lo que necesita o responder a las necesidades que otros publican en el pizarrón. Cuando alguien solicita un artículo, sus TL quedan retenidos en un escrow hasta que ambos se encuentran en un Punto Seguro del campus y el receptor escanea el QR que genera el donante. Cada intercambio suma al perfil de la persona su impacto ambiental estimado y la acerca a nuevas insignias y a un certificado de impacto.


> El problema en una frase
> Al terminar cada ciclo, libros, batas, calculadoras y tableros en buen estado quedan guardados o se botan, mientras otros estudiantes compran esos mismos artículos nuevos. Falta un canal seguro, con incentivos y medible para que pasen de unas manos a otras.


**De la característica al valor.** Las bases piden comunicar lo que cambia, no solo lo que se tiene:



| Característica (qué es) | Beneficio (qué hace) | Valor (por qué importa) |

| --- | --- | --- |

| Trokilines con escrow | Nadie paga en soles y los puntos solo se liberan cuando el objeto llega a quien lo pidió | Confianza para dar y recibir entre compañeros que no se conocen |

| QR de 5 minutos en un Punto Seguro | El intercambio se valida cara a cara, en un lugar visible del campus | Cada objeto recirculado queda registrado y es medible |

| Pizarrón de necesidades | Quien necesita algo lo publica y otros responden con ofertas | La demanda activa lo que ya está guardado en casilleros y cajones |

| Registro ambiental, insignias y certificado | Cada intercambio suma CO₂e, agua y residuos evitados al perfil | Reconocimiento visible de RSU y motivación para seguir participando |




## 1.1 Objetivo del proyecto


**Objetivo general:** extender la vida útil de los materiales académicos del campus PUCP interviniendo **antes de que se conviertan en residuo**, y medir su impacto ambiental y económico. Es la respuesta directa al objetivo del reto: soluciones innovadoras y funcionales que promuevan la economía circular en el campus.

- **Facilitar** intercambios seguros entre estudiantes: meta de 300 artículos publicados y 50 intercambios validados por QR en el piloto.

- **Medir** el impacto de cada intercambio: CO₂e, agua, material y soles evitados.

- **Incentivar** la participación con Trokilines, insignias y reconocimiento de RSU.

- **Reportar y difundir** los resultados a la DARS, el CIDE y la comunidad con una pantalla pública y un certificado de impacto.


# 2. Problema y oportunidad



## 2.1 Situación de uso


- **Usuario principal:** cualquier estudiante de la PUCP. Un mismo estudiante puede ser donante y receptor: todos tenemos algo que sobra y algo que falta.

- **Cuándo y dónde:** en el campus, durante todo el semestre y con más movimiento al cerrar e iniciar cada ciclo, cuando se terminan o empiezan cursos con materiales físicos.

- **Actividad:** terminar un curso y quedarse con materiales sin uso, o empezar uno y necesitar esos mismos materiales.

**Escenario de referencia.** Una estudiante de Estudios Generales Ciencias termina Química General y guarda su bata, su calculadora y su libro. Un compañero empieza el curso y necesita exactamente los mismos tres artículos. Hoy no tienen un canal seguro, con garantía y con un incentivo para hacer el intercambio.


## 2.2 Contexto y problema


- **Limitación concreta:** no existe un canal seguro, con incentivos y trazabilidad para transferir materiales académicos entre estudiantes. Las alternativas actuales (grupos informales de mensajería y redes sociales) no ofrecen garantía de entrega ni registro del impacto.

- **Recursos que pierden valor:** celulosa de alta calidad (libros), metales y plásticos (calculadoras, instrumentos), algodón (batas) y materiales de maqueta. Se usan uno o dos ciclos y se guardan indefinidamente o se descartan.

- **Modelo actual:** lineal. Se compra nuevo, se usa poco y se descarta, con la huella de carbono de producir de nuevo algo que ya existe en el campus.

**Evidencia disponible.** Hasta ahora el problema está respaldado por observación directa del equipo: al cierre de cada ciclo hay libros, batas, calculadoras y materiales de maqueta en buen estado guardados o abandonados, mientras otros estudiantes compran los mismos artículos nuevos. El proyecto aún no cuenta con una medición propia. [Si el equipo realiza una encuesta o conteo antes del Demo Day, agregar aquí el resultado: «X de Y estudiantes encuestados tienen materiales sin uso y estarían dispuestos a intercambiarlos».] El piloto registrará artículos publicados, intercambios validados y cancelaciones.


## 2.3 Oportunidad circular




| Oportunidad | Reúso y extensión de la vida útil de materiales académicos mediante intercambio entre pares, de 1 ciclo a varios ciclos de uso. |

| --- | --- |

| Resultado ambiental | Menos residuos de celulosa, metales, plásticos y algodón, y menos compras de artículos nuevos. Se estimará CO₂e, agua y material evitados por categoría y cantidad (sección 7). |

| Resultado económico | El estudiante obtiene lo que necesita sin pagar en soles y gana TL por lo que ya no usa. La infraestructura tecnológica opera en capa gratuita y el piloto cuesta S/ 2,000. |

| Indicador principal | Artículos recirculados con intercambio validado por QR (número de intercambios). |

| Situación actual | 0 intercambios validados y 0 artículos en catálogo: la plataforma está en desarrollo y todavía no tiene uso real por estudiantes. |

| Meta del piloto (90 días) | 50 intercambios validados por QR y 300 artículos publicados en el catálogo. |

| Indicadores complementarios | kg de CO₂e, litros de agua y gramos de material evitados (estimados); soles evitados por intercambio y costo por intercambio validado; porcentaje de solicitudes que terminan en intercambio; tiempo de validación por QR; usuarios recurrentes. |




## 2.4 Dónde actúa Troki: la jerarquía de gestión de residuos


La economía circular ordena las acciones sobre los materiales de la más a la menos deseable: prevenir y reducir, reutilizar, reciclar, valorizar y, como último recurso, disponer. Cuanto más arriba se actúa, menos recursos, energía y emisiones se pierden. Muchas acciones en el campus trabajan en la parte baja (segregar, reciclar, disponer). **Troki actúa en la parte alta: llega antes de que exista el residuo**, cuando el objeto todavía es útil.



| Nivel | Qué significa | Dónde está Troki |

| --- | --- | --- |

| 1. Prevenir y reducir | Evitar generar el residuo y la compra de lo nuevo | Troki actúa aquí. Cada intercambio evita una compra nueva; el pizarrón de necesidades dirige la demanda hacia lo que ya existe. |

| 2. Reutilizar | Dar al objeto otro usuario sin transformarlo | Troki actúa aquí. Libros, batas, calculadoras y tableros pasan de un estudiante a otro con la misma función. |

| 3. Reciclar | Transformar el material en materia prima | Fuera del alcance. Troki retrasa la llegada del material a esta etapa. |

| 4. Valorizar | Aprovechar el residuo para obtener energía u otro uso | Fuera del alcance. |

| 5. Disponer | Relleno sanitario | Fuera del alcance. Es lo que Troki busca evitar. |



Reutilizar conserva el valor completo del objeto y la energía y el agua que costó fabricarlo; reciclar solo recupera parte del material. Por eso cada artículo con intercambio validado se contabiliza como **residuo evitado en los niveles 1 y 2**.


## 2.5 Impacto económico


Aunque el reto es de economía circular, Troki también genera valor económico concreto para quienes participan y para la universidad:



| Quién | Impacto económico | Cómo se medirá |

| --- | --- | --- |

| Estudiante que recibe | Obtiene sin pagar en soles materiales que habría comprado nuevos; alivia el gasto de inicio de ciclo | Soles evitados: precio de un artículo nuevo equivalente por cada intercambio, levantado con una encuesta en el piloto |

| Estudiante que dona | Recupera valor de lo que ya no usa, en Trokilines, para obtener otros materiales | TL ganados y gastados por usuario |

| Comunidad | El valor circula dentro de la comunidad en lugar de salir en compras nuevas | Usuarios recurrentes; ahorro declarado |

| Universidad | Servicio de bajo costo (infraestructura gratuita y piloto de S/ 2,000) con resultados medibles de RSU y menos residuos que gestionar | Costo por intercambio validado = presupuesto ejecutado ÷ intercambios validados (como máximo S/ 40 con la meta de 50, y baja al crecer el uso) |




# 3. Alineamiento con las bases y los criterios del jurado


El reto busca soluciones de **pequeña escala, con impactos concretos, medibles y replicables**. Troki toca las tres líneas temáticas y responde a los cuatro criterios con los que el jurado calificará el pitch:



| Criterio del jurado | Peso | Cómo responde Troki |

| --- | --- | --- |

| Viabilidad en un marco de seis meses | 20% | Las funciones centrales del sistema ya están desarrolladas (sección 8). El piloto cuesta S/ 2,000, la infraestructura opera en capa gratuita y los intercambios usan espacios existentes del campus. Hay un plan de seis meses por etapas (sección 10). |

| Claridad y coherencia: objetivos, mecanismos, reportes y difusión | 20% | Cada objetivo tiene un mecanismo, un indicador y un reporte (tabla 3.1). |

| Creatividad e innovación interdisciplinar | 30% | Combina cuatro carreras: ingeniería ambiental (jerarquía de residuos y estimación por ciclo de vida), ingeniería informática (plataforma, escrow y QR), derecho (reglas de uso, términos y protección de datos) y diseño industrial (experiencia de usuario y señalética), con diseño de incentivos mediante una moneda social. Incluye coordinación sin chat abierto y validación con QR y geocerca. |

| Beneficio para la sostenibilidad del campus | 30% | Actúa en lo más alto de la jerarquía de residuos (prevenir y reutilizar), antes de que el objeto sea residuo. Atiende a toda la comunidad (cualquier facultad y ciclo), reduce compras nuevas, genera ahorro económico, mide su impacto ambiental y económico, y es replicable en otras sedes y categorías. |



*Los criterios de creatividad e impacto en el campus suman el 60% de la nota, por lo que el pitch debe dejarles claro qué cambia para el estudiante y cómo se mide.*


## 3.1 Coherencia: objetivo, mecanismo, indicador y reporte




| Objetivo | Mecanismo | Indicador | Reporte y difusión |

| --- | --- | --- | --- |

| Extender la vida útil de materiales académicos | Catálogo, pizarrón de necesidades e intercambio con TL | Artículos publicados; intercambios validados por QR | Pantalla pública en Tinkuy y CIA; informe parcial y final a DARS y CIDE |

| Asegurar que cada intercambio ocurra | Escrow de 72 h, QR de 5 min, geocerca de 50 m | % de solicitudes completadas; cancelaciones e inasistencias | Panel de administración |

| Medir el impacto ambiental | Registro ambiental por categoría y cantidad | kg CO₂e, litros de agua, gramos de material | Certificado de impacto; pantalla pública; validación con PELCAN |

| Cambiar el comportamiento | TL, bono de +5 TL en Punto Seguro, insignias | Usuarios recurrentes; niveles alcanzados | Boletín de DARS y Clima de Cambios; campañas con centros federados |




# 4. La solución: cómo funciona


Troki propone **una sola solución**: una plataforma de reúso entre pares con moneda social, garantía en escrow y validación presencial. El recorrido del recurso es:

- **Ingreso.** El estudiante entra con Google usando su cuenta @pucp.edu.pe y recibe 50 TL de bienvenida.

- **Publicar o pedir.** Publica un artículo (título, descripción, categoría, estado de conservación, cantidad, hasta cinco fotos y Punto Seguro preferido) o publica una necesidad en el pizarrón. El sistema calcula un valor de referencia en TL según categoría y estado, con un margen permitido, o permite donar a 0 TL.

- **Solicitar.** Quien pide el artículo retiene sus TL en escrow hasta por 72 horas. Si no hay unidades disponibles, entra a una lista de espera.

- **Coordinar sin chat abierto.** Se propone y acepta una cita eligiendo Punto Seguro, fecha y horario en bloques de 15 minutos. Antes del encuentro se pueden enviar estados predefinidos («voy en camino») e indicar prenda y color para reconocerse.

- **Encontrarse y validar.** Ambos registran su llegada en el Punto Seguro (a menos de 50 metros). El donante genera un QR que vence a los 5 minutos; el receptor revisa el objeto y lo escanea. Si el objeto no coincide con lo publicado, lo rechaza sin penalidad.

- **Cierre.** Se liberan los TL al donante, cada participante recibe +5 TL por entregar en un Punto Seguro, se suma el impacto ambiental estimado y se avanza hacia nuevas insignias.

**Estrategia circular:** reusar y redistribuir. Los objetos que una persona ya no necesita son aprovechados por otra, lo que prolonga su vida útil. Es una economía de fichas cerrada que reemplaza al dinero y a la donación sin incentivo. **Material que permanece en circulación:** libros, batas, calculadoras, instrumentos de dibujo, materiales de maqueta y accesorios.


# 5. Economía de Trokilines


- **Bono de bienvenida:** 50 TL al registrarse con correo institucional. Alcanza para pedir un artículo básico desde el primer día.

- **Valor de referencia:** se calcula según categoría y estado (Excelente, Bueno o Funcional), con un margen de ±15% para ajustarlo y así evitar la especulación. Rangos de referencia: batas 40–50 TL, calculadoras programables 100–150 TL, libros 30–60 TL y materiales de maqueta 15–30 TL. Ejemplo del sistema: una calculadora con base de 125 TL en estado Bueno (×0.8) se sugiere en 100 TL y se permite entre 85 y 115 TL.

- **Escrow:** al solicitar, los TL del receptor se retienen y no pueden gastarse en otra operación. Solo se transfieren al donante cuando el receptor escanea el QR. Si no se concreta en 72 horas, los TL vuelven al solicitante.

- **Cancelación y puntualidad:** cancelar con más de 6 horas de anticipación no tiene penalidad. Cancelar con menos de 6 horas penaliza con −5 TL a quien cancela y compensa con +5 TL a la contraparte.

- **Bono por Punto Seguro:** +5 TL para cada participante cuando la entrega se valida en un Punto Seguro del campus.

- **Donación solidaria (0 TL):** permite regalar artículos sin costo. Esta modalidad está pensada para apoyar a ingresantes; la plataforma los identifica por el formato numérico de su correo y su año de ingreso.

- **Pizarrón de necesidades:** publicar una necesidad no exige saldo. Otros estudiantes responden con ofertas, pueden cubrirla por partes y el solicitante acepta una; recién ahí se retienen los TL.

- **Vigencia y control:** publicaciones y necesidades duran 60 días desde su última actividad. Las operaciones de saldo usan una clave de idempotencia para evitar dobles cobros y todos los movimientos quedan registrados en un libro de movimientos.


# 6. Confianza y seguridad en el encuentro




| Riesgo | Cómo lo resuelve Troki |

| --- | --- |

| Personas ajenas o cuentas falsas | Ingreso solo con cuenta institucional @pucp.edu.pe mediante Google. |

| Conversaciones fuera de control | Coordinación por opciones predefinidas (lugar, fecha, horario y estados), sin chat abierto. |

| Encuentro en lugares inseguros | Citas solo en Puntos Seguros; el registro de llegada exige estar a menos de 50 metros del punto. |

| Fraude en la entrega | QR firmado, de un solo uso y con vigencia de 5 minutos, más un código alterno para confirmar sin escanear. |

| Objeto distinto al publicado | El receptor lo revisa en el encuentro y puede rechazarlo sin penalidad ni cobro. Las fotos y el estado declarado dejan constancia. |

| Inasistencia | Los TL vuelven tras el vencimiento; hay penalidad y compensación según la anticipación de la cancelación. |

| Conflictos | Reporte de incidentes y resolución de disputas desde administración. |




# 7. Impacto ambiental, insignias y reconocimiento



## 7.1 Registro ambiental


Cada intercambio validado calcula estimaciones de **emisiones (kg CO₂e), agua (litros) y material o residuos evitados (gramos)** según la categoría y la cantidad del artículo, y las acumula en el perfil del participante. Existe además una consulta de cifras agregadas del campus pensada para una pantalla pública en Tinkuy y CIA.

Valores de referencia del sistema (ejemplos de las especificaciones): una bata ≈ 6.8 kg CO₂e, 450 g de material y 2,700 L de agua; una calculadora ≈ 11.5 kg CO₂e, 180 g y 1,200 L. **Son estimaciones por categoría.** Antes de reportarlas como resultado del piloto, el equipo las validará con la metodología de PELCAN y, cuando sea posible, con el peso real de los artículos.


## 7.2 Insignias y certificado de impacto


Las insignias se otorgan por número de intercambios completados. Los hitos de la implementación actual son 1, 5, 15 y 30 intercambios; además existe una distinción asociada a las entregas a ingresantes.



| Nivel | Intercambios | Reconocimiento propuesto con DARS (por validar) |

| --- | --- | --- |

| 1. Novato Circular | 1 | Mención en el boletín digital semestral de Clima de Cambios |

| 2. Guardián del Campus | 5 | Pase prioritario a talleres y ferias de sostenibilidad de la DARS |

| 3. Embajador de Regeneración | 15 | Constancia de participación en Responsabilidad Social Universitaria para el CV |

| 4. Héroe de la Economía Circular | 30 | Reconocimiento en el evento anual de sostenibilidad de la PUCP |



*Nota: los documentos de planificación anteriores usaban 1, 5, 12 y 25 intercambios. Se unificará antes del piloto. El ****certificado de impacto**** reúne nombre, intercambios, indicadores e insignias; hoy el sistema entrega los datos, y la descarga en PDF queda pendiente.*


# 8. Arquitectura y estado actual del desarrollo


Troki está pensado como aplicación web progresiva para celular, sin descarga desde tiendas de aplicaciones. Su interfaz de programación (API REST v1, JSON) usa base de datos PostgreSQL, validación de datos con esquemas, errores estandarizados (RFC 7807), ingreso con Google restringido al dominio institucional, sesión con tokens, fotos en formato WebP (menos de 300 KB) y códigos QR firmados criptográficamente. La infraestructura prevista opera en capa gratuita.

Para ser transparentes con el jurado, el estado real hoy es:



| Estado | Funciones |

| --- | --- |

| Desarrollado y con almacenamiento permanente | Catálogo de materiales: crear, editar, pausar, hasta cinco fotos y vigencia de 60 días<br>Búsqueda con filtros por categoría, estado y rango de TL<br>Valoración en TL con margen permitido y donaciones a 0 TL<br>Pizarrón de necesidades con ofertas y cantidades por partes<br>Cuenta institucional con Google e identificación de ingresantes |

| Desarrollado, con la conexión final pendiente | Billetera y reservas: bono inicial, saldo disponible y retenido, escrow de 72 h, cancelación, vencimiento y lista de espera<br>Citas, registro de llegada y estados predefinidos<br>Confirmación de entrega con QR, rechazo, incidentes y disputas<br>Registro ambiental, insignias y datos del certificado<br>Estas funciones tienen pruebas escritas, pero algunas rutas aún usan datos temporales en lugar de almacenamiento permanente |

| Pendiente | Pantallas para estudiantes (interfaz)<br>Avisos automáticos por correo o celular<br>Calificaciones entre usuarios y ranking por facultades<br>Pasaporte con la historia de cada objeto<br>Certificado en PDF y entrega de premios físicos |



**Integraciones por cerrar antes del piloto:** (1) conectar las rutas de intercambio con la billetera y las reservas de almacenamiento permanente; (2) pasar la categoría real del artículo al cálculo ambiental, que hoy usa «libros» por defecto; (3) pasar la condición de ingresante a la distinción correspondiente. Los Puntos Seguros cargados en el sistema son datos de configuración y no acreditan instalaciones físicas ya habilitadas. Tampoco existe todavía un servicio publicado con uso verificado por estudiantes: eso es justamente lo que validará el piloto.


# 9. Ejecución: espacio, permisos, costos y materiales



## 9.1 Espacio


Aplicación web en el celular de cada estudiante y Puntos Seguros con QR dentro del campus. Cargados en el sistema: **Tinkuy Plaza Central** y **CIA, piso 1** (8:00 a 21:00). Propuestos para habilitar: Comedor Central, Patio de Ciencias y módulos DARS.


## 9.2 Permisos y coordinaciones


- **DARS:** patrocinio, validación de insignias y constancias RSU, y autorización para instalar tótems en espacios compartidos. Primer paso: solicitar una reunión.

- **FEPUC y centros federados (CFEI, CFLL, CFA):** difusión y campaña «Semana del Desprendimiento Circular» al inicio de cada ciclo.

- **CIDE PUCP:** acompañamiento en el modelo de negocio mediante Road to Explorer.

- **Red PELCAN:** orientación para validar la estimación de huella y materiales evitados.


## 9.3 Costos


Subvención de **S/ 2,000** para el piloto, que otorga la DARS al equipo ganador. La infraestructura web y de datos opera en capa gratuita (S/ 0). La inversión se concentra en activar la comunidad en el campus:



| Rubro | Detalle | Cant. | Unit. (S/) | Subtotal (S/) |

| --- | --- | --- | --- | --- |

| Señalética de Puntos Seguros | Tótems de acrílico con código QR (Tinkuy, Comedor Central, CIA) | 3 | 120.00 | 360.00 |

| Incentivos físicos | Tomatodos de acero inoxidable grabados para usuarios de niveles altos | 15 | 35.00 | 525.00 |

| Vales de cafetería | Vales de café o snack para donantes de lanzamiento | 30 | 10.00 | 300.00 |

| Material gráfico | Afiches en papel reciclado y stickers informativos | 1 | 180.00 | 180.00 |

| Dominio y certificado | Dominio y certificado SSL | 1 | 110.00 | 110.00 |

| Merchandising | Bolsas de tela para los primeros 50 intercambios | 50 | 6.90 | 345.00 |

| Fondo de reserva | Imprevistos de eventos y soporte logístico | 1 | 180.00 | 180.00 |

| TOTAL |  |  |  | 2,000.00 |



*Sin el fondo de reserva, la inversión planificada es de S/ 1,820; hay que usar una sola cifra en todos los formatos.*


## 9.4 Materiales e insumos


Tres tótems de acrílico con QR; afiches en papel reciclado y stickers; tomatodos (15), vales de cafetería (30) y bolsas de tela (50); dominio y certificado SSL; y los componentes digitales de la aplicación web.


# 10. Plan a seis meses


Las bases dan al equipo ganador hasta 90 días calendario para implementar un componente del proyecto, contados desde el cierre de Road to Explorer (programa de preincubación virtual de 3 semanas), y exigen un informe parcial y uno final. El plan se organiza en etapas; los plazos se ajustarán a las fechas que comunique el CIDE.



| Etapa | Plazo | Hitos |

| --- | --- | --- |

| 0. Preparación del Demo Day | Hasta el 14/11/2026 | Asesoría de finalistas, pitch de 5 minutos ensayado y, si es posible, una encuesta breve para reforzar la evidencia. |

| 1. Road to Explorer | 3 semanas | Modelo de negocio con el CIDE; reunión con DARS; cerrar la conexión con almacenamiento permanente de billetera y reservas; fijar categorías y valores. |

| 2. Interfaz y beta cerrado | Mes 1 a 2 | Pantallas para estudiantes (publicar, buscar, solicitar, coordinar, QR); beta con unos 50 estudiantes; pruebas de uso del QR en el campus. |

| 3. Lanzamiento en campus | Mes 2 a 3 | Tótems en Puntos Seguros; campaña «Semana del Desprendimiento Circular» con centros federados; meta de 300 artículos publicados. |

| 4. Operación del piloto | Mes 3 a 4 | Meta de 50 intercambios validados; entrega de insignias; informe parcial. |

| 5. Medición y continuidad | Mes 5 a 6 | Validación de indicadores con PELCAN; avisos automáticos y certificado en PDF; informe final; propuesta de servicio permanente con DARS y ampliación a electrónicos de laboratorio. |




# 11. Validación del prototipo (Validation Board)




| Casilla | Respuesta |

| --- | --- |

| 1. Segmento de cliente | Estudiantes de pregrado de Estudios Generales Ciencias, Ingeniería y Arquitectura con materiales sin uso o que necesitan alguno. Prueba con 10 a 15 estudiantes con correo @pucp.edu.pe. |

| 2. Problema (hipótesis) | Los estudiantes no tienen un canal seguro y con incentivos para pasar sus materiales a otros; por eso los guardan o los botan y otros compran nuevos. Indicador afectado: artículos recirculados con intercambio validado por QR. |

| 3. Solución (hipótesis) | Con TL, escrow y QR en un Punto Seguro, los estudiantes completarán intercambios de forma segura y sin dinero. Supuestos: aceptan una moneda interna, llegan al encuentro y confían en el escrow. |

| 4. Supuesto más riesgoso | Que los estudiantes lleguen al encuentro y completen el intercambio. Otros riesgos: poca oferta inicial, fallas del QR con la señal del campus, permisos para los tótems. |

| 5. Experimento | Prueba presencial de una semana: 20 a 30 artículos reales cargados, solicitudes y entregas con QR en Tinkuy; se registra cuántos llegan, cuánto tardan y qué dificultades tienen. |

| 6. Criterios de éxito | Al menos 70% de solicitudes con intercambio validado; validación por QR en menos de 2 minutos; 8 de 10 participantes volverían a usar Troki; al menos 30 artículos publicados. CO₂e: se calculará como peso × factor de emisión del material con la metodología de PELCAN. |

| 7 a 9. Resultados, decisión y próximo paso | Se completan después de la prueba. Próximo paso: corregir las fallas halladas, solicitar reunión con DARS y confirmar que los Puntos Seguros sean visibles y tengan buena señal. |




# 12. Gobernanza y alianzas


- **DARS:** patrocinador previsto del piloto; valida las insignias y constancias RSU y respalda los tótems. Otorga la subvención de S/ 2,000 al equipo ganador.

- **FEPUC y centros federados:** canal masivo de difusión estudiantil.

- **CIDE PUCP:** acompañamiento del modelo de crecimiento y escalamiento con Road to Explorer.

- **PELCAN:** validación de la estimación de huella de carbono y materiales evitados.

- **Propiedad intelectual:** según las bases, el equipo conserva el reconocimiento de autoría y la PUCP puede difundir las propuestas con fines académicos e institucionales.


## 12.1 Equipo Reuso Lab y aporte de cada disciplina




| Integrante | Carrera | Aporte de la disciplina al proyecto |

| --- | --- | --- |

| Yanody María Cáceres Huahuiza | Ingeniería Ambiental y Sostenible | Jerarquía de residuos, estimación de impacto ambiental y validación con PELCAN |

| Daniel Armando Almeida Salvador | Ingeniería Informática | Plataforma, escrow, QR y seguridad |

| Rodrigo Raul Altamirano Gomez | Ingeniería Informática | Plataforma, escrow, QR y seguridad |

| Keisy Meily Barzola Jacobin | Derecho | Términos de uso, protección de datos personales, reglas de intercambio y resolución de disputas |

| Yanilet Pajuelo Ataucusi | Diseño Industrial | Experiencia de usuario, tótems y señalética de los Puntos Seguros, identidad visual |



*El aporte se describe por disciplina; ajústenlo a lo que cada integrante hace realmente.*


# 13. Riesgos y mitigación




| Riesgo | Nivel | Prevención | Respuesta |

| --- | --- | --- | --- |

| Poca oferta inicial | Alto | Artículos semilla del equipo, docentes y egresados antes de abrir; el pizarrón de necesidades activa la demanda | Bono extra de 100 TL a los primeros 100 donantes |

| Artículo en mal estado | Medio | Mínimo de fotos reales y estado declarado | Rechazo en el Punto Seguro sin penalidad ni cobro; reporte y resolución de disputas |

| Inasistencia al encuentro | Medio | Escrow de 72 h; penalidad de −5 TL si se cancela con menos de 6 h, con compensación a la contraparte | Los TL vuelven al solicitante; lista de espera para el siguiente interesado |

| Venta en dinero fuera de la plataforma | Bajo | Acceso solo con correo institucional; coordinación sin texto libre | Suspensión de la cuenta e informe a DARS |

| Avance técnico sin integrar | Medio | Cerrar la conexión con almacenamiento permanente en la etapa 1 y probar el recorrido completo | Priorizar el flujo mínimo: publicar, solicitar, encontrarse, escanear |

| Permisos para Puntos Seguros y tótems | Medio | Reunión temprana con DARS y uso de espacios ya concurridos | Iniciar el piloto con QR impreso en las ubicaciones aprobadas |




# 14. Guía para el Demo Day



## 14.1 Reglas del evento (según las bases)


- Sábado **14 de noviembre de 2026**, de 2:00 a 6:00 p. m., en el Campus PUCP.

- Exponen **uno o dos representantes** del equipo, durante **5 minutos**. Luego el jurado (tres profesionales) pregunta o da feedback y el equipo responde; se califica la presentación y las respuestas.

- Es obligatoria la presencia de **al menos 3 integrantes** durante toda la jornada. El equipo lleva su propio equipamiento de hardware y software.

- El taller mostró un pitch de 7 minutos y otro evento de CIDE usa 3; **para este Demo Day son 5**. Ensayen con cronómetro.


## 14.2 Estructura de 5 minutos (8 diapositivas, según el taller de pitch)




| Diapositiva | Tiempo | Qué comunicar y qué criterio refuerza |

| --- | --- | --- |

| 1. Portada (gancho hablado) | 0:00–0:35 | Regalo de un libro al público y revelación del nombre, con la portada ya proyectada. Sin saludo. |

| 2. Problema y oportunidad | 0:35–1:25 | Quién lo vive, qué sucede y por qué importa (ODS 12 y 13). Refuerza claridad y beneficio al campus. |

| 3. Solución | 1:25–2:20 | El mismo relato resuelto con Troki: Trokilines, escrow, Punto Seguro y QR. Refuerza creatividad e innovación. |

| 4. Mercado | 2:20–2:40 | A quién va dirigido: 30,000 estudiantes, todas las facultades. |

| 5. Escenario competitivo | 2:40–3:10 | Alternativas actuales y jerarquía de residuos: Troki llega antes del residuo. |

| 6. Modelo y valor | 3:10–3:50 | Impacto ambiental, económico y social; costo y continuidad con DARS. Refuerza beneficio al campus (30%). |

| 7. Tracción y métricas | 3:50–4:15 | Qué está desarrollado y metas medibles. Refuerza viabilidad en 6 meses y coherencia. |

| 8. Equipo y cierre | 4:15–4:45 | Equipo interdisciplinar y frase final que cierra el relato. |



*Quedan unos 15 segundos de margen en el guion para no pasarse del tiempo.*


## 14.3 Guion borrador


La versión completa, emocional y con indicaciones de escena está en el documento aparte **Troki_Speech_DemoDay.docx**: el pitch abre con un libro que se regala al público y se cuenta con Valeria y Mateo.


## 14.4 Frases a evitar


Los organizadores advirtieron que frases como «somos una plataforma innovadora», «revolucionamos la industria», «somos la solución integral» o «usamos tecnología de última generación» las puede decir cualquier equipo. En su lugar, comuniquen **qué cambia** para el estudiante y cómo se mide.


## 14.5 Preguntas probables del jurado




| Pregunta | Respuesta sugerida |

| --- | --- |

| ¿Por qué usarían Troki en vez de regalar o vender por grupos informales? | Porque agrega garantía de entrega con escrow, validación presencial, un incentivo (TL, insignias y certificado de RSU) y medición del impacto. |

| ¿Y si al inicio nadie publica? | Se parte con artículos semilla del equipo, docentes y egresados; el pizarrón de necesidades activa la oferta; y hay un bono de 100 TL para los primeros 100 donantes. |

| ¿Qué pasa si alguien no llega al encuentro? | Los TL retenidos vuelven al solicitante al vencer las 72 horas, y cancelar con menos de 6 horas penaliza con −5 TL y compensa a la otra persona. |

| ¿Cómo evitan la especulación o el uso de dinero real? | Los valores tienen un margen de ±15% sobre el valor de referencia por categoría y estado; el acceso es solo con correo institucional y hay reportes y suspensión de cuentas. |

| ¿Cómo miden el impacto ambiental? | Con estimaciones por categoría y cantidad (CO₂e, agua y material). Las validaremos con PELCAN y, cuando se pueda, con el peso real de los artículos. Aclarar siempre que son estimaciones. |

| ¿Qué tienen construido hoy? | Las funciones centrales del sistema están desarrolladas y probadas. Falta la interfaz para estudiantes y cerrar la conexión con almacenamiento permanente. Aún no hay uso real; el piloto lo validará. |

| ¿Cuánto cuesta y quién lo mantiene? | El piloto cuesta S/ 2,000 y la infraestructura es gratuita. La propuesta es que la DARS lo adopte como servicio permanente tras el piloto. |

| ¿Es replicable? | Sí: el mismo modelo sirve para otras categorías (por ejemplo electrónicos de laboratorio) y para otras sedes o universidades, con sus propios Puntos Seguros. |

| ¿Qué datos personales usan? | Solo la cuenta institucional. La coordinación es por opciones predefinidas, sin chat abierto, y la ubicación se usa para registrar la llegada al Punto Seguro. |




## 14.6 Recomendaciones del taller que aplica el pitch


- **No empiezan con «buenas noches»:** se arranca con un relato o una pregunta.

- **Las diapositivas no exponen:** sin títulos, con la mínima información e imágenes; el discurso lleva el contenido.

- **La solución debe resolver un problema** y **el jurado es el cliente:** hablarle como a quien tiene que decidir si lo adopta.

- **Es un concurso de emprendimiento, no solo de prototipos:** pesan el modelo, las métricas y la continuidad, no solo la tecnología.

- **Uno expone** y el resto se prepara para las preguntas (sección 14.5). **Cronómetro y sonrisa.**


# 15. Pendientes del equipo antes del Demo Day


- Definir quién expone (uno o dos) y quiénes responden preguntas.

- Si es posible, hacer una encuesta o conteo breve en el campus y agregar el resultado en la sección 2.2.

- Elegir una sola cifra de presupuesto (S/ 2,000 o S/ 1,820) y usarla en todos los formatos.

- Confirmar los hitos y nombres de las insignias para que coincidan con el sistema.

- Decidir si se mostrará una demostración (por ejemplo, un video corto del flujo) y probar el equipo que se llevará, ya que cada equipo lleva su propio hardware.

- Ensayar el pitch con cronómetro: 5 minutos exactos, y practicar las respuestas a las preguntas probables.


# 16. Referencias y fuentes


- Bases del Quinto Reto de Innovación Ambiental, CIDE PUCP (actualizadas al 01/10/2026).

- Ellen MacArthur Foundation: «Towards a Circular Economy: Business Rationale for an Accelerated Transition».

- DARS PUCP: «Guía de Políticas de Sostenibilidad y Responsabilidad Social Universitaria en el Campus».

- Clima de Cambios PUCP: «Campaña de Segregación y Gestión Integral de Residuos en el Campus Universitario».

- FEPUC: «Diagnóstico de Costos de Materiales de Estudio y Bienestar Estudiantil en el Campus San Miguel».

- PuntoEdu PUCP: «Iniciativas Estudiantiles de Innovación Social y Reúso de Bienes Académicos».

- Red PELCAN: «Metodología de Cuantificación de Emisiones Evitadas por Reincorporación de Materiales Secundarios».

- Documentos internos de Troki: Funcionalidades desarrolladas y estado actual; Contrato de endpoints de API REST (v1.0).