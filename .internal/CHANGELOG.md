# Changelog interno

## Lunes 12 de octubre de 2026, 8:16 p. m. — America/Mexico_City

Agente: Codex, basado en GPT-6. El identificador exacto de la variante y el nivel de esfuerzo no están expuestos a este agente.

Ajuste de paleta y estética solicitado y revisado por el propietario.

| Elemento | Antes | Después |
| --- | --- | --- |
| Fondo dark | #2c292f · rgb(44, 41, 47) | #1c1e1e · rgb(28, 30, 30) |
| Azul/acento y subrayados light | #4577b5 · rgb(69, 119, 181) | #4392ba · rgb(67, 146, 186) |
| Azul/acento y subrayados dark | #a0b9d9 · rgb(160, 185, 217) | #54bbee · rgb(84, 187, 238) |
| Subrayado rosado light | #ea1b5c · rgb(234, 27, 92) | #eb155c · rgb(235, 21, 92) |
| Subrayado doble y flecha junto a Francisco en dark | #ff96ac · rgb(255, 150, 172) | #ff1866 · rgb(255, 24, 102) |
| Highlight dark | Amarillo #ffe14d con opacidad 28 % | Amarillo #ffe14d sólido, continuo por línea, con texto #1c1e1e; contraste 12.86:1 |
| Panel de ajustes light/dark | Sombra/glow exterior | Sin sombra exterior |

- Subrayado rosado doble en ambas versiones de idioma.
- Texto general dark conservado en #fdfdfc; inversión de color solamente dentro del highlight amarillo, autorizada posteriormente.
- Ninguna palabra del contenido, traducciones o etiquetas accesibles cambió.
- Versiones de CSS y JavaScript actualizadas para evitar caché anterior.
- Verificación: sintaxis JavaScript, git diff --check y vista previa visual local.

Este archivo está en un directorio oculto, sin enlaces desde el sitio ni inclusión en sitemap. El directorio está excluido en robots.txt y Jekyll omite por defecto directorios que empiezan con punto. El historial del repositorio sigue siendo visible en GitHub.

## Lunes 12 de octubre de 2026, 8:36 p. m. — America/Mexico_City

Agente: Codex, basado en GPT-6. Variante exacta y nivel de esfuerzo no expuestos.

Correcciones visuales autorizadas por el propietario.

- Subrayado doble: altura de 0.82em a 0.28em y posición inferior de -0.58em a -0.22em. Las dos barras quedan más próximas y no invaden el siguiente renglón. Misma regla para inglés y español, desktop y mobile.
- Highlight dark: franja continua que incluye “to a” en inglés y “hasta un” en español. Los rangos de light se conservan.
- Colores de la paleta conservados; ninguna palabra del sitio modificada.
- Sitemap: lastmod actualizado de 2026-09-09 a 2026-10-12 por solicitud explícita del propietario. No se añadieron URLs ni el changelog interno.
- CSS y JavaScript: versión de caché actualizada de 20261012-palette1 a 20261012-palette2.
- Verificación: sintaxis JavaScript, XML del sitemap, git diff --check y capturas locales de desktop/mobile.

## Lunes 12 de octubre de 2026, 9:04 p. m. — America/Mexico_City

Agente: Codex, basado en GPT-6. Variante exacta y nivel de esfuerzo no expuestos.

Transiciones entre secciones aprobadas por el propietario.

- Navegación mediante document.startViewTransition: capturas del área main con fundido de 520 ms y desplazamiento de entrada de 8 px. La actualización de la sección ocurre dentro del callback de la API, evitando estados visuales intermedios.
- Menú, pie de página y retrato quedan fuera de la captura; la API se activa únicamente al navegar entre secciones.
- Alternativa para navegadores sin soporte: salida con opacidad de 180 ms y entrada de 360 ms mediante Web Animations API.
- Respeto de prefers-reduced-motion; bloqueo de cambios simultáneos hasta terminar la transición y limpieza al finalizar.
- Texts reveal de transitions.dev conservado para la entrada inicial, con sus tokens de 500 ms, 12 px, blur de 3 px y stagger de 40 ms. Snippet de referencia descargado con npx transitions-dev add texts-reveal.
- Mediciones de anotaciones agrupadas antes de las escrituras del DOM; recálculo al regresar a portada y después de cargar las fuentes.
- Código CSS y JavaScript del retrato comprobado idéntico a la versión anterior. Ninguna palabra del sitio modificada.
- Versión de caché de CSS/JavaScript actualizada de 20261012-palette2 a 20261012-motion1.
- Verificación: sintaxis JavaScript, git diff --check, ejecución y finalización de la API nativa al entrar y regresar, sin errores JavaScript en la vista previa local.

## Jueves 15 de octubre de 2026, 11:25 p. m. — America/Mexico_City

Agente: Claude (Claude Code, Anthropic).

Publicación del Librero en /librero/, solicitada por el propietario.

- Nueva carpeta `librero/`: copia de la versión web (1.6.1) del proyecto Librero, cuyo código fuente vive en el repositorio privado `fguadarrama/Hoomsa`, carpeta `librero/`.
- Se generó con `librero/tools/publicar_sitio.sh` desde Hoomsa. Solo incluye `index.html`, `css/`, `js/`, `iconos/`, `sonidos/`, `portadas/` y `data/libros.json`; no incluye scripts de datos, la hoja de cálculo ni documentación interna.
- No se modificó ningún otro archivo del sitio. `/libros/` y `librero_source/` son otro proyecto y no se tocaron. No se añadieron enlaces, sitemap ni robots.
- Para cambios futuros: editar en Hoomsa y volver a ejecutar el script. Las instrucciones para agentes están en `Hoomsa/librero/AGENTS.md`.
- Verificación: servidor local en /librero/, sin errores en consola ni archivos 404; lomos, gatos, portadas y favicon cargan.

## Viernes 16 de octubre de 2026, 8:50 p. m. — America/Mexico_City

Agente: Claude (Claude Code, Anthropic).

Actualización del Librero en /librero/ a la versión 1.7.1, solicitada y revisada en vista previa por el propietario.

- La portada se forma al abrir la ficha de un libro (componente «Generate» de Bencho, licencia MIT, traducido a JavaScript sin React). El lomo del libro 3D se forma a la par; sin píldora «Generar».
- La columna de calificación tiene tamaño fijo: ya no empuja el título ni la sinopsis.
- Archivos: `librero/js/generar.js` (nuevo), `librero/js/ficha.js`, `librero/css/librero.css`. Copia generada con `librero/tools/publicar_sitio.sh` desde `fguadarrama/Hoomsa` (commit 3f6c7d4).
- Ningún otro archivo del sitio se modificó.
- Verificación: servidor local en /librero/, sin errores en consola ni archivos 404; portada y lomo se forman y terminan correctamente.

## Domingo 25 de octubre de 2026, 1:45 p. m. — America/Mexico_City

Agente: Claude (Claude Code, Anthropic).

Actualización del Librero en /librero/ a la versión 1.8.0, solicitada por el propietario.

- Libros: 637 → 673. Se añaden los 13 libros pedidos el 25 de octubre (entre ellos *An Instance of the Fingerpost*, que el propietario no encontraba porque el sitio no se había vuelto a publicar) y 23 de su lista de deseos de Amazon. Las series quedan juntas y en orden de lectura.
- Nueva función: Exportar PDF por repisa (menú ≡).
- Archivos: `librero/data/libros.json`, `librero/index.html`, `librero/js/app.js`, `librero/js/exportar.js` (nuevo), `librero/css/librero.css` y 12 portadas nuevas en `librero/portadas/`. Copia generada con `librero/tools/publicar_sitio.sh` desde `fguadarrama/Hoomsa` (commit 82b481e).
- Ningún otro archivo del sitio se modificó.

## Domingo 25 de octubre de 2026 — America/Mexico_City

Agente: Claude (Claude Code, Anthropic).

Portadas de los libros nuevos del Librero (/librero/), encontradas por el robot de datos de Hoomsa (commit dabb236) y revisadas una por una: 17 portadas nuevas en `librero/portadas/` y `librero/data/libros.json` actualizado. Sin cambios de código ni en otros archivos del sitio.

## Domingo 25 de octubre de 2026 — America/Mexico_City

Agente: Codex (OpenAI).

Actualización de /health aprobada por el propietario:

- Login con siete casillas, caracteres ocultos progresivamente y sonidos de dígitos ascendentes con mayor volumen. Campo silencioso al hacer clic.
- Textos «Escribe el código», «Código incorrecto» y «Código correcto». Error y puntos en #ff0059; éxito en rgb(45, 103, 78) con sombra rgb(102, 219, 108). Acentos del login neutros.
- Fondo light rgb(246, 247, 249), tarjetas blancas y conservación de acentos de la aplicación.
- Sonidos de clic tap2wkhm y de descarga PDF successNf0fw. Hover sonoro sólo en gráficas, con deduplicación por punto.
- Corrección de paginación, tablas, unidades y etiquetas de los PDF de parámetros. Verificación de 181 parámetros y 961 resultados durante el desarrollo.
- Publicación del artefacto cifrado, sin contraseñas ni datos clínicos en texto plano. Pruebas de eventos, audio y tema aprobadas. La compilación completa y las auditorías que requieren archivos privados ausentes no pudieron ejecutarse en esta copia.


## Lunes 26 de octubre de 2026 — America/Mexico_City

Agente: Codex.

Actualización de /vacaciones/atenas/, solicitada por el propietario.

- Integradas cuatro entradas y un traslado confirmado, con sus comprobantes cifrados y vistas de las páginas para consulta sin conexión.
- Actualizado el itinerario a los horarios de reserva y diferenciados horarios confirmados de estimaciones del plan.
- Ahora prioriza entradas y recogidas próximas o en curso usando el reloj del dispositivo; refresca al volver a la app y conserva las zonas de cada evento.
- Acceso actualizado al componente compartido de cuatro dígitos, basado en One-time code de Bencho, con ocultación inmediata mediante puntos y apertura automática. Clave rotada sin incluir su valor en código ni documentación públicos.
- Reservas ampliada para transporte, entradas, tours y tipos adicionales. Service worker actualizado a grecia-2026-v4.
- Fuentes, documentos sin cifrar y changelog detallado conservados en el repositorio privado vacaciones-fuente.
- Validación: construcción y sintaxis, rechazo de clave anterior, integridad de PDFs, referencias de 11 reservas, ventanas de tiempo en tres zonas de dispositivo e inspección visual local.


## Lunes 26 de octubre de 2026 — Boletos KTEL

- Añadidos cuatro boletos de autobús: ida y regreso a Delfos, Atenas → Nafplio y Nafplio → Atenas.
- Itinerario ajustado a las salidas confirmadas; indicaciones de embarque con 15 minutos de anticipación y llegadas expresamente orientativas. Corregido el destino de regreso a la terminal Kifissos.
- PDF originales y vistas de sus páginas incluidos en el contenido cifrado. Ahora destaca los autobuses próximos y sus asientos.
- Tabla completa de 15 reservas y códigos guardada en las fuentes privadas y entregada al propietario como Markdown; no se publica en el sitio.
- Caché actualizada a grecia-2026-v5. Verificación de cifrado, comprobantes, referencias, tabla y ventanas horarias en tres zonas del dispositivo.


## Lunes 26 de octubre de 2026 — Pagos y traslado de salida

- Autobuses aparece como sección propia al principio de Reservas; los cuatro boletos se conservan y Traslados se muestra por separado.
- Todos los hoteles y el traslado aeropuerto → Mirabello se marcan Pagado según confirmación del propietario, retirando notas pendientes incompatibles.
- Añadido el traslado reservado del último alojamiento al aeropuerto, el 13 de noviembre a las 03:00, incluido en la estancia y enlazado al plan y Ahora.
- Tabla privada actualizada con 16 reservas y ciudad de pernocta por fecha. Fuentes y códigos permanecen en el repositorio privado.
- Caché grecia-2026-v6. Verificación ampliada de pagos, listado, traslado, ciudades y horarios del dispositivo.


## Lunes 26 de octubre de 2026 — Agrupación de transporte

- Autobuses, traslados y ferries se agrupan en Transporte, sin nuevas secciones, por preferencia del propietario.
- El traslado aeropuerto → Mirabello figura confirmado y pagado.
- Caché actualizada a grecia-2026-v7; comprobadas construcción y reservas.


## Lunes 26 de octubre de 2026 — Ferries de Egina

- Añadidos los ferries pagados de ida y regreso a Egina dentro de Transporte, con sus horarios confirmados, códigos de reserva y acceso dentro de los datos cifrados.
- Plan ajustado: ida el 9 nov, 12:30–13:10; regreso el 12 nov, 13:50–14:30. Retiradas las notas de compra pendiente.
- Confirmación de reserva y pago disponible cifrada para consulta sin conexión; no se presenta como tarjeta de embarque.
- Tabla privada actualizada a 18 reservas con ciudades de pernocta. Caché grecia-2026-v8; comprobados documentos, horarios, duración y referencias.


## Lunes 26 de octubre de 2026 — Plan equilibrado y coctelería

- Plan actualizado con días ligeros, moderados e intensos y ciudad de pernocta. Las actividades se distinguen entre con reserva, orientativas, opcionales y pendientes.
- Retiradas visitas duplicadas y respetados los días de descanso. Micenas + Epidauro del 7 queda como única reserva pendiente, sin códigos ni confirmaciones inventados.
- Conservados los horarios reservados y el traslado de salida de las 03:00 ya confirmado por el propietario. Añadidos enlaces y ventanas oficiales de web check-in de ferries.
- Comer incorpora la propuesta opcional del lunes 2 para coctelería, con Line como primera opción y alternativas, información de mesas y enlaces oficiales. No se ha efectuado ninguna reserva de bar.
- Completada la información de las 18 reservas desde los documentos privados, sin publicar sus códigos en texto abierto. Caché grecia-2026-v9.
- Verificación de datos y horarios, render de Plan y Comer e inspección visual en móvil y escritorio.


## Lunes 26 de octubre de 2026 — Plan original conciliado con los tickets

- Recuperados Kerameikos el 3, Palamidi y Tirinto el 8, y los bloques largos de comida, playa y descanso del plan original.
- Conservadas sin cambios las 18 reservas; los tickets prevalecen sobre horarios tentativos del borrador para autobuses, ferries, entradas y vuelos. Se mantiene el traslado de las 03:00 confirmado por el propietario.
- Tour del 7 todavía pendiente; horarios de visita y transporte local no reservado identificados como orientativos.
- Cocteles del lunes opcionales y temprano, actualizando la nota para reflejar Kerameikos a las 10:00 del martes.
- Pruebas de reservas intactas y actividades restauradas; inspección visual de Plan. Caché grecia-2026-v10.

## Viernes 20 de noviembre de 2026 — America/Mexico_City

Agente: Codex (OpenAI).

Actualización de los registros de peso de /health a partir de las capturas proporcionadas por el propietario. Se incorporan tres mediciones faltantes, conservando el esquema existente y sus datos de composición corporal. La cuarta medición ya estaba registrada y se verificó sin duplicarla. Se conserva íntegramente el historial previo y se publica únicamente el artefacto cifrado; no se incluyen datos clínicos en texto plano.

Validación: registros nuevos cotejados con las capturas y validados con el validador existente; segunda ejecución sin nuevas inserciones; descifrado de comprobación idéntico a la aplicación previa salvo por el arreglo de peso actualizado. El test antiguo de importación contiene una expectativa obsoleta del color del login y no pasa esa comprobación de estilo, ajena a esta actualización de datos.

## Viernes 20 de noviembre de 2026 — vista previa local, pendiente de aprobación

Agente: Codex (OpenAI).

Rediseño local del encabezado de peso en /health: gráfica editorial diaria sobre blanco, textos en español, tendencia LOESS y referencia de peso, con abanico de IMC a la derecha en escritorio. Se conservan las mediciones originales y los componentes de composición corporal. Los promedios diarios y el IMC calculado se identifican como derivados; no modifican datos registrados. Se reutiliza el sintetizador de sonificación existente y se deduplican selecciones por día. Iconos de PDF, impresión y nueva medición conservan sus acciones originales.

Vista previa animada con draw/fade/pop, soporte de movimiento reducido y botón de repetición. Pruebas específicas de agregación, tendencia, IMC y sonido aprobadas; compilación y comprobación TypeScript del nuevo componente aprobadas. Sin commit ni push de esta vista previa.

## Viernes 20 de noviembre de 2026 — corrección de la vista previa, sin publicar

Agente: Codex (OpenAI).

La vista de peso sigue la referencia B3-equal-height y el abanico B7-b-BMI-2 revisados por el propietario. Se retira la franja superior de cifras y la copia explicativa añadida. El eje vertical usa 60–85 kg en intervalos iguales de 5 kg; la unidad aparece una sola vez y cada fecha tiene etiqueta. Las lecturas máxima y reciente llevan líneas guía finas con fecha completa en español. La referencia se rotula «Peso ideal», sin método. Los tooltips muestran exclusivamente peso y fecha. El abanico tiene referencia azul de IMC ideal y rosa de IMC 25, rotulada «Sobrepeso».

Pantalla y PDF comparten la misma geometría vectorial. La descarga en color y la versión de impresión se comprobaron desde los botones reales; se conserva el resto del informe y las mediciones individuales. Se conserva la sonificación por punto y las animaciones con movimiento reducido. Sin commit ni push de esta vista previa.

## Viernes 20 de noviembre de 2026 — rediseño aprobado para publicación

Agente: Codex (OpenAI).

El propietario aprueba publicar las gráficas editoriales de peso e IMC y el exportador actualizado. Tarjetas dentro de la columna del sitio con esquinas de 16 px; gráfica de peso aproximadamente 20 % más estrecha y abanico ampliado manteniendo 350 px de alto. Albert Sans en todos los textos, valores actuales en azul #4392ba («Peso actual» e «IMC actual», unidad kg/m²) y corrección del contraste de etiquetas en tema oscuro. Tooltips junto al punto seleccionado, sólo con peso y fecha. PDF A4 vertical con peso arriba e IMC abajo, conservando el resto del informe.

Validación: agregación diaria, geometría compartida, sonificación y desbloqueo de audio aprobados; TypeScript de los componentes nuevos aprobado. Auditorías del artefacto cifrado y privacidad Git aprobadas. Descarga real y render del PDF inspeccionados. The Lab, capturas, informes de prueba y datos privados locales quedan fuera de la publicación.


## Viernes 4 de diciembre de 2026 — America/Mexico_City

Agente: Codex (OpenAI).

Actualización de animaciones y diseño adaptable de la portada, revisada en vista previa y aprobada por el propietario para publicación.

- Una sola secuencia de entrada: texto por renglones con fundido suave y desplazamiento corto; los iconos entran al mismo tiempo y terminan con el texto. Los subrayados y resaltados se revelan después de finalizar el texto.
- Entrada de portada una vez por carga del documento; regresar desde otra sección conserva texto y anotaciones completos.
- Navegación con fundido de salida de 240 ms y entrada de 520 ms, con cubic-bezier(0.77, 0, 0.175, 1).
- Marco de lectura centrado compartido con navegación en pantallas anchas; tipografía fluida sin salto al cruzar 700 px de altura ni desplazamiento lateral al cruzar 820 px de ancho.
- Código y física del retrato, inclinación y disolución de humo conservados. La imagen usa una ruta del mismo origen para permitir leer píxeles en canvas durante la disolución.
- Secuencias cancelables al cambiar tamaño, idioma o preferencia de movimiento; contenido accesible si falla la mejora progresiva. Se retira el segundo revelado de Kugiri.
- Contenido, traducciones y metadatos de identidad conservados; dateModified y lastmod del sitemap actualizados al 2026-12-04. CSS/JS con versión 20261204-motion2. Googlebot permitido explícitamente; se conserva el bloqueo de /.internal/ y la referencia al sitemap.
- Verificación: sintaxis JavaScript, XML/JSON-LD, diff sin errores, vista previa en móvil/escritorio/ultrawide, secuencia temporal, navegación de ida y vuelta, idiomas y tema oscuro. Error de canvas de origen cruzado reproducido y resuelto, con disolución y cierre del retrato verificados. No se publica la página de revisión local.


## Viernes 4 de diciembre de 2026 — corrección del modo oscuro

Agente: Codex (OpenAI). Publicación autorizada por el propietario.

- Resaltado amarillo y texto oscuro comparten la misma máscara de revelado; se elimina el cambio abrupto de color al terminar la secuencia.
- Los resaltados continuos del tema oscuro sustituyen las capas parciales superpuestas; el tema claro conserva su representación y animación.
- Capas decorativas sin interacción y ocultas a tecnologías de asistencia; contenido y animación de humo del retrato conservados.
- CSS/JS con versión 20261204-motion3 para renovar la caché.
- Validación: sintaxis JavaScript, diff sin errores, revisión visual en inglés y español, pantalla estrecha sin desbordamiento y comprobación de la representación original del modo claro. Código del retrato comparado con la versión anterior sin cambios.

## Lunes 7 de diciembre de 2026 — America/Mexico_City

Agente: Codex, basado en GPT-6.

- Footer: año obtenido con `new Date().getFullYear()` al cargar y al cambiar de idioma; conserva las traducciones en español e inglés y el texto estático como respaldo sin JavaScript.
- Versión del JavaScript actualizada a `20261207-footer-year1` para cargar la corrección sin reutilizar la versión anterior en caché.
- `dateModified` de WebPage y `lastmod` de la portada en sitemap actualizados a 2026-12-07.
- robots.txt: documentada la referencia al sitemap canónico; acceso de Googlebot a la portada y al JavaScript conservado.
- Feeds de publicaciones y llms.txt revisados: su contenido no cambia por este ajuste del footer.
- Verificación: sintaxis JavaScript, simulación de los años 2026, 2027 y 2028 en ambos idiomas, texto ajeno al footer conservado, XML/JSON-LD válidos y `git diff --check`.

## Martes 8 de diciembre de 2026 — America/Mexico_City

Agente: Codex (OpenAI). Cambios revisados en desarrollo y aprobados por el propietario para publicación.

- Subrayados azules: trazado SVG calculado por fragmento y ancho real. Amplitud, grosor y longitud de onda proporcionales a la tipografía; los fragmentos cortos contienen menos ondas, sin comprimirlas. Se elimina la distorsión del filtro solamente en las ondas.
- Francisco: se retira la reducción de opacidad en hover. Flecha roja original con segmento luminoso rosa claro (#ffb3d0) que recorre su silueta continuamente, con aceleración y frenado easeInOutCubic en ciclos de 1400 ms.
- Hover con puntero fino: flecha 12 % más grande y latido sutil del 3.5 %. El texto conserva su opacidad y el retrato sigue abriendo con clic o toque.
- Movimiento reducido: brillo estático y sin latido. El recorrido se suspende con la pestaña oculta y se reanuda al volver.
- CSS/JS versionados como 20261208-wave-glow1; dateModified y lastmod de portada actualizados a 2026-12-08. robots.txt documenta la actualización y conserva las reglas existentes y la exclusión de /.internal/.
- Validación local: 64 combinaciones de tamaño/tema/idioma para los subrayados, seis capturas Retina con movimiento normal, cambio de orientación y controles de revisión. Glow continuo y hover comprobados en claro/oscuro, escritorio, touch y movimiento reducido; apertura del retrato conservada. Pruebas en Chrome con tamaños emulados, no dispositivos físicos.
- Se publican solo archivos de producto y metadatos. Panel de revisión, capturas, pruebas y variantes descartadas quedan fuera del repositorio.

## Martes 8 de diciembre de 2026 — cierre del retrato

Agente: Codex (OpenAI). Versión revisada en desarrollo y aprobada para publicación.

- X del retrato del mismo rojo que la flecha en cada tema (#ea1b5c en claro, #ff1866 en oscuro).
- Sombra clara suave ajustada al contorno: 0 1px 1px con blanco al 45 % y 0 0 2px al 30 %.
- Cruz estática: sin glow, latido, crecimiento, reducción de opacidad ni escala al pulsar. Contorno de foco visible conservado.
- La flecha y su glow continuo, así como la apertura y disolución del retrato, conservan su comportamiento publicado.
- CSS versionado 20261208-close-soft1. Las fechas de portada y sitemap ya corresponden al 2026-12-08; robots conserva sus reglas.
