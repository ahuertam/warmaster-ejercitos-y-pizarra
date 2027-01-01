# Revisión adversarial de uso

## Asistente opcional y mejoras de mesa · 1 de enero de 2027

Se ejecutó `npm test` con Node 22 y Chromium. Pasaron 147 pruebas de lógica, 25 de servidor y los recorridos de navegador. El [recorrido nuevo](../tests/table-extras.cjs) usa una pantalla táctil emulada de 375 × 812 para la pizarra.

- **Preferencia local.** Con el asistente apagado de inicio, dos salvas pendientes dejan oculto el panel. Tras activarlo y recargar aparecen las dos. Al apagarlo desaparece el detalle por peana. Se puede seguir moviendo a mano.
- **Armaduras.** Se comprobó que dos salvas del mismo origen al mismo blanco conservan por separado 5+ y 6+ al vaciar el historial y al importar una copia después de 51 tiradas. Se probó resolver una con dados de la app y cerrar la otra en mesa. El servidor rechaza resolver dos veces la misma salva. Los archivos antiguos ambiguos requieren arbitraje manual.
- **Recuperación y práctica.** Se vació y recuperó una mesa. La primera práctica en ventana aparte falló sin conexión. Tras integrarla en la página, fue posible ejecutar la carga de flanco sin red, repetir y salir. Los autoguardados y los informes de Pizarra y Solo coincidieron antes y después. El ensayo completo de carga se hizo con la misión de flanco.
- **Objetivos.** Se comprobó la puntuación de ambos bandos, la disputa por voladores y la persistencia del historial de [A toda costa](https://warmaster.info/en/revolution/rules/battlefields). La colocación final de los objetivos queda en manos de los jugadores.
- **Solo.** Con la misma semilla, mostrar la explicación conserva las decisiones y las tiradas. Se ejecutó `node scripts/solo-balance.cjs general veterano 4 1000 --paired` y se repitió a 2.000 puntos intercambiando los niveles entre bandos. La muestra sirve para probar el simulador. Se mantuvo la dificultad.

| Puntos | Victorias General / Veterano | Empates | Órdenes fallidas de General | Órdenes fallidas de Veterano | Tiempo medio por turno |
| --- | --- | --- | --- | --- | --- |
| 1.000 | 2 / 1 | 1 | 25 de 70 | 22 de 80 | 334 ms |
| 2.000 | 2 / 2 | 0 | 46 de 129 | 46 de 139 | 1.048 ms |

Las órdenes observadas proceden del historial al final de cada turno, limitado a las últimas 50 tiradas.

**Espectadores.** Con el servidor local se comprobó la vista restringida durante el despliegue secreto, el rechazo de movimientos, el zoom independiente y la revocación del enlace con expulsión. Quedan [pruebas pendientes](../pendings.md) en iPhone y Android físicos, con almacenamiento lleno y con jugadores en redes distintas antes de abrir una beta pública.

## Misiones de aprendizaje · segunda revisión

- **Cargas y medidas.** Al pasar de −69° a −31° los caballeros entraban en la duna y a 0° saltaban 7 cm respecto al inicio. Se recolocó la duna y se mantuvo el punto de partida a 0°. Se prueban las 181 posiciones del control, con la misma peana de referencia visible y la caballería dentro del mapa. Las líneas de medida llegan al borde de cada peana, incluido el mando circular. La longitud dibujada se compara con el valor en centímetros.
- **Órdenes y regreso.** El lector aceptaba la posición inicial, pero rechazaba los pasos siguientes porque faltaba el indicador de general. Ahora se registran el avance de 5 cm y el fallo de la segunda orden. La ayuda propone entonces 0 cm de movimiento. Las águilas consumen el regreso y siguen pudiendo recibir una orden. Ambas maniobras usan las acciones de la pizarra.
- **Impactos.** El ejercicio de disparo conserva los dos impactos sin salvar durante el retroceso. En [combate](https://warmaster.info/en/revolution/rules/combat) se cuentan los tres apoyos antes de retirar una peana de alabarderos. Una cruz marca la baja. Los orcos conservan los dos impactos recibidos al retroceder 2 cm.
- **Teclado y móvil.** Al pedir una pista, el foco vuelve a la primera respuesta. Tras acertar pasa al deslizador si lo hay. Se comprueba su visibilidad, el cambio con teclado y la separación entre medidas y letras en las misiones de iniciativa y disparo.
- **Partidas guardadas.** Cada misión tiene sus propios identificadores para que la miniatura personalizada en una copia no cambie las de otras misiones. Se comprueba la escritura y lectura de los 40 estados de las veinte decisiones. En Chromium se descarga la posición inicial de flanco, se importa sin conexión y se ejecuta y deshace la carga con los controles de la pizarra.

## Misiones de aprendizaje

- **Reglas.** Se contrastaron las ocho situaciones con los [capítulos indicados en el tutorial](TUTORIAL.md#misiones-de-aprendizaje). Se comprobó que la amenaza a espaldas del cañón es más cercana pero no visible, que el mando baja al repetir una orden y que se usan las esquinas de la peana visible más cercana para los sectores de carga.
- **Mapa y controles.** En las primeras pruebas las letras tapaban fichas y las cifras resultaban pequeñas en el móvil. Se separaron las letras, se habilitó la selección de la propia unidad y se repitieron las distancias junto a las opciones. Una captura detectó el botón central de magia recortado. La prueba ahora comprueba los cuatro bordes de todos los botones del mapa.
- **Decisiones y conservación.** Se recorrieron los veinte pasos en ES, EN y PT, incluyendo una respuesta incorrecta, pista, reinicio, cambio de idioma, recarga sin red y datos de progreso con identificadores desconocidos. La prueba compara la mesa, los autoguardados y el informe antes y después. El lector de partidas comprueba los ocho JSON iniciales.
- **Cambios de posición.** Las pruebas varían el ángulo de la carga, la posición del general, la separación de filas y el rayo de magia. Comparan el estado original tras cada experimento. El rayo puede cruzar una unidad aliada y otra enemiga, ninguna o dos enemigas.
- **Alcance.** Se usó Chromium de escritorio y emulación táctil de 320 y 375 px de ancho, con un control adicional en horizontal de 568 × 320. Queda la comprobación en móviles físicos.

## Informe ilustrado

- **Revisión equivocada.** La sala entrega el estado confirmado antes de redibujar el tablero. El mapa se genera desde esa revisión congelada. El cliente descarta revisiones repetidas y espera a la revelación durante el despliegue secreto. Se comprobó con cuatro plazas, una recarga en secreto y tres idiomas.
- **Reconexión.** Una primera prueba perdió tres tiradas al saltar de revisión. Ahora se recuperan las tiradas disponibles en el historial y se marca el corte en el mapa. El duelo de PC y móvil comprueba además dos disparos intercalados, armadura, magia, carga con apoyo, deshacer aceptado y propuesta rechazada.
- **Recarga.** Se encontró un error al abrir una partida con disparos guardados. Se aplazó el dibujo del historial hasta cargar los nombres y la función de distancias. Se comprobó que sobreviven las notas y el número movido tras recargar.
- **Interpretación.** Pruebas independientes distinguen una ida y vuelta de un deshacer, una carga de un desplazamiento hasta el contacto, una baja de una eliminación de edición y el giro de 359° a 1°. La máquina entrega sus pasos también a velocidad instantánea. Deshacer su turno recupera el álbum anterior.
- **Exportación y almacenamiento.** En Chromium se revisó La vega del puente en escritorio y a 375 px de ancho, con la mesa girada y zoom. Con seis fichas, miniaturas y escenografía cenital, las imágenes comprimidas de 16 capturas de prueba ocuparon unos 103 KiB. La cifra excluye texto, anotaciones y HTML descomprimido. Se comprobó la apertura sin red, la impresión A4, el escape de texto con etiquetas y la continuidad del registro al simular un fallo de cuota en IndexedDB.
- **Pendiente de comprobación física.** Impresión y límites de almacenamiento en Safari de iOS y Chrome de Android, y partida entre dos redes externas. La emulación de Chromium usa un servidor local.

## Batallas legendarias y escenografía

- Se detectaron salientes rocosos y un bosque fuera de los límites al generar el catálogo. Se corrigieron las posiciones y se comprobó la importación de los 29 mapas. Una prueba rechaza datos de variante falsos, tipos no admitidos y secciones de asedio con variantes.
- Se reprodujo una colisión del despliegue del Caos con la muralla de Kislev. Se ajustaron por separado tropas y personajes. En las cuatro partidas preparadas se verifican franja de 20 cm, solapamientos, puntos, primer turno y lectura de la partida exportada. Se permiten unidades sobre carreteras. En Solo se repite la verificación sin modificar la mesa de Pizarra.
- Se probaron la cancelación de la partida nueva, el cambio de un bosque alternativo a río, las 14 parejas de dibujos, la igualdad de reglas y la vista sencilla. La galería se comprobó a 320 px en los tres idiomas.
- Una ejecución de máquina contra máquina con la semilla de cada desafío terminó en las cuatro mesas. Se comprobó el archivo tras cada turno. En Hel Fenn y Finuval apareció una maniobra pendiente de resolución manual por partida. Estas pruebas no establecen el equilibrio competitivo. Los desempates de la guía son opcionales y manuales.

## Tutoriales en inglés y portugués

- Se repitieron las demostraciones con el idioma correspondiente en Chromium, incluidas las vistas táctiles y dos clientes conectados al servidor local. Las tiradas de ejemplo están preparadas para mostrar un éxito y un fallo. El juego conserva sus dados habituales. Las imágenes de montaje y los modelos de voz quedan locales.
- Se corrigieron nombres de unidades en disparo, magia, órdenes e informe, junto con términos de la interfaz portuguesa y nombres de menús en inglés. Se comprueba que las traducciones respetan los nombres personalizados y las coordenadas del registro.
- Cada MP4 contiene 15.300 fotogramas a 30 fps en 1920 × 1080, sonido AAC y 16 capítulos. Se decodificaron los dos archivos completos con FFmpeg. Se revisaron muestras visuales y sonoras y la secuencia temporal de los SRT. La locución sintética usa Kokoro con la voz británica Emma y Piper con la voz portuguesa Tugão.
- La prueba de navegador recorre las 48 imágenes, comprueba los enlaces y, cuando hay códec MP4, reproduce y cambia de capítulo en los tres idiomas. También se prueban los rangos de bytes del servidor. La aplicación no añade los vídeos al precargado sin conexión. Para servirlos en una sala propia hay que actualizar los archivos del servidor y los medios.

## Ayuda, seguimiento e idiomas

- La selección automática considera la lista del navegador en orden y respeta la selección manual, incluido el español o el mismo idioma que se detectó. Una preferencia desconocida se ignora. La bandera permite volver al modo automático. Las pruebas de interfaz que buscan textos castellanos fijan el idioma del contexto de prueba de forma explícita.

- Se comprobó el salto de capítulo en el reproductor, el cierre con Escape y el acceso a la guía sin pedir el MP4. El servidor de salas sirve intervalos de bytes y rechaza los rangos fuera del archivo. Los materiales de montaje quedan fuera de la publicación y del contexto de Docker.
- Se revisaron las barras de ayuda y Solo en Chromium a 320, 375, 844, 980 y 1200 px. La velocidad y el seguimiento comparten grupo y desaparecen al preparar el despliegue. En la vista móvil, la ayuda también se abre desde Opciones.
- El selector de idioma conserva ES y EN y admite PT de Portugal. La prueba de cuatro plazas usa tres idiomas, despliegue secreto, órdenes entre aliados y reconexión. Se comparan las cuatro copias al final. Otra prueba cambia de idioma con una lista y una mesa abiertas, conserva un nombre de terreno personalizado, inicia un informe en portugués y vuelve a abrir la app sin conexión.
- El diccionario portugués se preparó con traducción automática local y revisión manual de menús, términos y guía. Se comprueban las cifras de efectos y equipos respecto del original. Queda la revisión terminológica con jugadores lusófonos y la prueba en dispositivos físicos.

## Giro y cámara de Solo

En Chromium, el segundo toque a 844 × 390 en la interfaz clásica caía en el fondo. Al aparecer la ficha variaba la altura de la mesa. Se conserva el punto bajo el dedo al soltar. En vertical a 320 × 568 la rueda tapaba la previsualización, por lo que las acciones pasan a una columna junto al aro. Se mantienen los botones de giro y la entrada de grados en Pieza.

- `tests/facing.cjs` prueba ratón, pantalla táctil, mesa girada, flechas de teclado, cancelación, ajuste de un grado, gasto de una brigada, deshacer y rehacer. Las posiciones provisionales se dibujan en la vista local. Solo Aplicar ejecuta el giro.
- `tests/zoom.cjs` prueba que una pinza interrumpa el arrastre sin mover la brigada. `tests/solo.cjs` parte de un zoom del 500 %, pausa, sigue a la máquina, desactiva el seguimiento, compara los dos desplazamientos y la escala, vuelve a activarlo y cambia de interfaz. Al finalizar se recupera el zoom previo.
- La cámara se limita a los bordes de la mesa. Un actor junto al borde puede quedar descentrado. Queda validar los gestos en dispositivos físicos.

## Asedios locales

- Los JSON de compra se validan incluso al abrir listas antiguas. Las pruebas alteran precios, roles, versiones, identificadores y enlaces. Al borrar una unidad o una sección se libera su material y volver a añadirla no lo recupera por error. La combinación de torre de asedio y ariete cubierto conserva los dos importes.
- Los 23 escenarios anteriores siguen siendo válidos. La altura de 1 o 2 cm solo se admite para secciones compatibles. El mapa no contiene los portadores privados. Las referencias AS se mantienen al guardar y volver a abrir. El resultado campal producía veredictos incorrectos en asedios, por lo que ambos mapas dejan la victoria al árbitro salvo rendición.
- En Chromium a 320 × 680 y 1320 × 850 se comprueban cancelación, cambio de portador, exportación e importación, apertura desde Mis listas, ruptura al desplegar, cambio de mapa y recarga sin red. En móvil se accede a Mis listas desde Opciones y se vuelve a abrir Mesa tras aplicar el mapa.
- Pruebas en `tests/asedios.test.js`, `tests/archive.test.js`, `tests/battle.test.js` y `tests/siege.cjs`. Quedan pendientes dispositivos físicos y la resolución asistida de asedios.

## Bestiario · 30 de diciembre de 2026

La comparación de [miniaturas ampliadas](capturas/bestiario.png) y peanas reducidas mostró que varias monturas tenían el mismo cuerpo de ave y que los mastines perdían las patas entre las púas. Se separaron las anatomías, se modificaron las poses y se revisaron las dos series. El gráfico del mamut se genera aparte del elefante. Las dos alfombras conservan un contorno rectangular.

La primera comprobación de límites detectó cuatro desbordamientos, en el gigante de Albión y la Bestia del Pantano de ambas series. Se recolocaron la maza y la mano dentro del dibujo. [La prueba en navegador](../tests/art.cjs) revisa 768 dibujos y 234 combinaciones adicionales con jinete, comprueba los píxeles fuera de las peanas redondas, la exportación y la recarga sin conexión. [La prueba de formas](../tests/art.test.js) compara familias sin depender del color. La identificación a simple vista requiere además revisar las láminas y probar dispositivos físicos.

## Mando, terreno y evasión · 30 de diciembre de 2026

**Comprobaciones de reglas.** Se contrastaron [mando](https://warmaster.info/en/revolution/rules/command), [movimiento](https://warmaster.info/en/revolution/rules/movement), [voladores](https://warmaster.info/en/revolution/rules/flying-units) y [aclaraciones](https://warmaster.info/en/revolution/rules/questions-and-answers). Las listas de [Reyes Funerarios](https://warmaster.info/en/revolution/armies/tomb-kings) y [Condes Vampiro](https://warmaster.info/en/revolution/armies/vampire-counts) resuelven de forma distinta la distancia de regreso.

| Prueba adversarial | Resultado y corrección |
| --- | --- |
| Empezar a 20 cm exactos o a 20,01 cm de un personaje, moverlo y cambiar de paso | Se mide de borde a borde y se conserva la distancia inicial. Se cuenta también al aliado. Solo los Buitres tienen la excepción de distancia. |
| Cerrar la animación en un móvil de 375 × 812 | El panel se cerraba y ocultaba el destino. Ahora se puede elegir personaje y confirmar después de cerrar el dado. |
| Guardar entre tirada y regreso, repetir el dado, cambiar de dueño o enviar coordenadas inventadas | La sala valida jugador y destino, calcula la posición y rechaza el segundo regreso. Tras la maniobra sigue disponible el arrastre libre. |
| Volver a mando y resolver un hechizo ya anotado | Usar el nombre del paso como identificador de tirada rompía la dispersión y los ataques de hechizos anteriores. Se conserva el identificador de fase y el informe distingue los pasos. |
| Cargar con el centro de una brigada y separar los dos extremos | La próxima orden avisa aunque se haya desagrupado. Se excluyen quienes han cargado y se comprueba la última orden de cada jugador. |
| Cruzar la esquina vacía de una elipse o un bosque irregular | Se usa el contorno al comprobar visibilidad, solapamiento y barrido recto. El gráfico de terreno se conserva al cambiar las reglas y exportar el escenario. |
| Evadir con empate, girar 90°, pasar a columna y deshacer | La peana elegida sigue la recta. La ayuda mide el recorrido mayor y comprueba la separación final. Se recupera la formación previa al deshacer. |

**Reproducción.** Ejecutar `npm run test:unit`, `npm run test:server` y `npm run test:browser` con Chromium de Playwright. Casos nuevos en [mando](../tests/mando.test.js), [salas](../server/test.cjs), [panel móvil](../tests/shooting.cjs) y [maniobras](../tests/charges.cjs). Las pruebas táctiles usan emulación. La revisión de la maniobra cubre 1366 × 900, 375 × 812, 568 × 320 y 320 × 568.

**Límites.** El regreso conserva la formación y, si el destino está ocupado, busca un punto libre sobre la recta a intervalos de 1 mm. La exclusión de enemigos por barreras solo se aplica cuando se puede demostrar el desvío mínimo en una sección rectangular. Las curvas, los giros intermedios y otras excepciones quedan para revisión manual. Véase [pendientes de juego](../pendings.md#82-ayudas-de-juego-incompletas).

## Reglas, peanas y movimiento manual · 30 de diciembre de 2026

**Primera pasada.** Se reprodujeron las diferencias de [reglamento](../pendings.md#81-correcciones-prioritarias) en Node. La [batería de regresión](../tests/reglamento.test.js) incluye bases y rotaciones reales, perfiles del catálogo, órdenes, resultado, retirada, franja de disparo, dispersión, carreteras y variantes. El arrastre manual se prueba con una unidad confundida que recorre 45 cm pese a tener paso de 10.

| Prueba adversarial | Corrección y comprobación |
| --- | --- |
| Mamut, estegadón, campana y trabuquete al guardar la orden | Se conserva 4 × 6 cm también en la formación inicial de la orden y en sala. El gigante conserva 2 × 4. |
| Galería con el nuevo formato | El primer intento recortaba los ocho dibujos grandes. Se regeneraron con lienzo 136 × 204 y los dos Ulfwerener con frente corto. Chromium comprueba el contorno de los 768 dibujos y de 234 combinaciones montadas. |
| Retirada con 200 PV contra 50 | Empate si se retira el primero, victoria del primero si se retira el segundo. La rendición, en cambio, deja a cero a quien concede. |
| Cambio de líder o separación de la brigada | La pifia sigue en la tropa. El −1 por confusión se aplica una sola vez al atacar. El estado de combate se mantiene cuando desaparece la confusión. |
| Dos bosques separados 0,9 cm o 1 cm | Se exige la franja de 1 cm para disparar. La visión de iniciativa sigue disponible. |
| Dos tropas homónimas, cambio de nombre y tiradas borradas | Las áreas y los rayos guardan sus blancos por identificador. Se distingue una dispersión de un hechizo que se resolvió sin daño. Los registros de salvas separan ataque y armadura. |
| Dos combates unidos por un apoyo | Una peana de apoyo suma una sola vez. Los participantes y el divisor se fijan antes de las bajas. Se conservan impactos pendientes si continúa el combate. |
| Aliados bloqueando la retirada | Se valida toda la cadena antes de desplazarla. En B → C → D se tiran respectivamente una, dos y una pruebas. La prueba de colocación abarca seis semillas y mantiene el límite previo de intervenciones manuales. |

**Segunda pasada.** Se comprobó el perfil del mamut en una pantalla emulada de 375 × 812, la corrección de la rendición, las salas con anfitrión e invitado, el cambio de turno, la edición manual y la recarga sin red. Las pruebas del servidor comprueban que un invitado no puede cambiar por su cuenta las condiciones pactadas. El cliente de Pages y el proceso de salas deben usar la misma revisión.

**Límites de las ayudas.** Las visuales prueban varios puntos del borde y las piezas irregulares se aproximan mediante cajas orientadas. En cruces oblicuos, vías con curvas, reparto de fuego entre varios blancos, bajas parciales de retirada y persecuciones indirectas se necesita criterio de mesa. La IA elige la primera unidad de una brigada para la pifia y propone revisar el nuevo combate después de avanzar. Las opciones de infantería ligera en sala requieren comprobar el dado a mano. Los escenarios especiales y las pruebas con teléfonos físicos y redes distintas se mantienen en [pendientes](../pendings.md).

## Miniaturas de facción y mandos montados · 29 de diciembre de 2026

- **Anatomía.** Las tropas usaban un cuerpo común y muchos perfiles solo se diferenciaban por los colores. La [comparativa](capturas/comparativa.png) muestra la revisión por regimiento. Se comprueba que al quitar los valores de color sigan quedando 80 dibujos distintos para los mandos estándar. Esta prueba compara el trazado SVG. La facilidad de reconocer cada figura a tamaño de juego requiere valoración humana.
- **Monturas.** Se reutilizaba el mismo símbolo para un héroe, un general y un mago montados en un grifo. Ahora la clave incluye jinete y montura. [La prueba de navegador](../tests/art.cjs) verifica que dos jinetes usen símbolos distintos y que al repetir el primero se reutilice el suyo.
- **Recortes.** Se ajustaron los colmillos del carro de los Hombres Bestia y los tentáculos de los engendros. Se comprueban los límites de 768 dibujos y de 234 combinaciones montadas. Para las peanas redondas se comprueban además los píxeles que quedan fuera del círculo.
- **Regeneración.** Las láminas de [mandos y tropas](MINIATURAS.md#personajes-por-ejército) se generan con `tests/art-preview.cjs` al ejecutar la batería de navegador con `WM_PREVIEW` apuntando a una carpeta de salida existente, con barra final.

## Escenografía y cobertura por ejército · 29 de diciembre de 2026

- **Detalle del terreno.** La [lámina](capturas/escenografia.png) incluye las 28 opciones del selector y los seis trazados. [La prueba](../tests/scenery.cjs) compara el catálogo con las reglas de terreno, comprueba los identificadores y referencias SVG, verifica un segundo dibujado idéntico y alterna entre ambas vistas sin modificar la partida. Los trazados mantienen el mismo contorno táctil. Las pruebas de [escenarios](../tests/terrain.cjs) cubren guardar, recargar, exportar y editar en móvil.
- **Apoyos.** Con la serie alternativa, la última peana usaba todavía el dibujo de la primera serie. Se ha corregido en los cuatro ejércitos afectados y se comprueba que la figura deje de aparecer al perder el apoyo.
- **Inventario.** Se cotejaron las 26 tablas de origen con los datos que distribuye la aplicación y se verificaron los 768 archivos de dibujo. El [desglose por ejército](COBERTURA.md) explica qué perfiles se despliegan con otras unidades.

## Interfaz táctica y retorno a Clásica · 29 de diciembre de 2026

- **Cargas en pantallas pequeñas.** Al recorrer las opciones podía quedar oculto **Cargar**. El botón queda fuera del área desplazable. Se comprueba la ejecución, la separación de brigadas y deshacer en PC y móvil.
- **Cámara.** En nueve formatos de 320 × 568 a 1920 × 1080 se compara el rectángulo real del SVG al seleccionar, disparar, preparar magia y cargar. Se incluye un caso con zoom del 300 %. Se comprueba el desbordamiento horizontal de la página, la barra y el panel.
- **Cambio de vista.** Se alterna con un blanco de disparo elegido y se compara la partida completa. Se comprueba también la selección en pantalla completa, el idioma y la recuperación de ambas preferencias tras recargar.
- **Tacto y movimiento.** Un toque en el hueco entre dos unidades iguales ofrece dos opciones con flechas. Se prueba el movimiento numérico, deshacer y la cancelación tras tocar un destino.
- **Sala.** El otro jugador no recibe una medida hasta compartirla. Se comprueban tanto el acceso directo como el del diálogo de sala. Escape deja prioridad a una propuesta pendiente.

### Segunda revisión antes de publicar

| Caso que podía fallar | Corrección y prueba |
| --- | --- |
| Al pausar a la máquina, la ficha táctica seguía disponible fuera del panel bloqueado. | Se bloquean también la ficha y los controles que cambian de sitio. [Solo](../tests/solo.cjs) cambia dos veces de vista con la máquina en pausa y comprueba la recuperación al volver al jugador. |
| Con el nombre del jugador, el número de revisión y el relevo de aliados, la fase podía quedar reducida a la flecha del selector. | La barra reparte los controles en varias filas cuando falta espacio. [Aliados](../tests/allies.cjs) verifica cuatro jugadores, con y sin pantalla completa, en anchos de 320, 375, 981 y 1366 px. También comprueba que la lista y las medidas respeten el plan secreto. |
| Un dedo que temblaba ligeramente al seleccionar podía registrar un movimiento. | Hasta 3 px de desplazamiento inicial se conserva la intención de tocar. [Gestos](../tests/zoom.cjs) comprueba con 2 px que cambia la selección y la partida queda intacta. |
| Elegir una unidad desde la lista descartaba un camino en curso o una medida parcial. | Durante el trazado se centra la cámara sin descartar los vértices. Al medir se usa el centro de la unidad como punto. [HUD](../tests/hud.cjs) cubre los dos flujos y rechaza un desplazamiento numérico fuera de la mesa. |

Pruebas reproducibles en [HUD](../tests/hud.cjs), [salas](../tests/online.cjs) y [cargas](../tests/charges.cjs), integradas en `npm run test:browser`. Se usó Chromium con emulación táctil. Quedan la prueba física en iOS y Android y la evaluación de superficie y comodidad del [plan](../mejorasHUd.md).

## Despliegue de Solo, zoom y salas de aliados · 28 de diciembre de 2026

**Qué se intentó romper y qué cambió**

| Caso | Riesgo y corrección | Prueba |
| --- | --- | --- |
| La máquina abre el turno | El jugador perdía la oportunidad de desplegar. La preparación manual inicial espera, permite agrupar y conserva la columna al cambiar de pestaña. Empezar limpia el movimiento de preparación. | `tests/solo.cjs` |
| Varias brigadas en ambos equipos | Los identificadores de órdenes podían repetirse al cambiar de turno. Incluyen color y ronda. Tras asignar reservas, las tropas automáticas compatibles en contacto forman brigadas de 2 a 4. Los personajes quedan fuera. | `tests/solo.test.js`, `tests/solo.cjs` |
| Reservas, exploración y magia | Se confundían los colores de aliados con los de equipo en exploración. El infiltrador vuelve una sola vez si falla la orden. La dispersión conserva el lanzamiento y los efectos sobre las peanas sobreviven entre fases de la máquina y al guardar. | `tests/solo.test.js`, `tests/solo.cjs` |
| Retirada, apoyos y frentes | Una retirada frontal descentrada podía tratarse como lateral. Se revisó la geometría, el reparto por contacto de cada peana y el medio movimiento tras fallar una orden. El avance deja aviso si requiere resolver otro combate. | `tests/solo.test.js`, [Mando](https://warmaster.info/en/revolution/rules/command), [Combate](https://warmaster.info/en/revolution/rules/combat) |
| Segundo dedo sobre tropa o medida | Se cancela la intención de arrastre y se descarta el toque pendiente. Rueda centrada en el puntero, gesto de dos dedos en 375 × 812 y comprobación de que la mesa permanece idéntica. La preparación manual abre ampliada en móvil. | `tests/zoom.cjs`, [captura móvil](capturas/solo-despliegue.png) |
| Cuatro enlaces y solicitudes casi simultáneas | Las plazas libres tienen enlaces propios por color y las solicitudes se atienden en cola. Solo se puede mover el ejército propio. El aliado no aprueba los cambios en nombre del rival. | `tests/allies.cjs`, `server/test.cjs` |
| Reinicio tras confirmar, sustitución y retirada | Se recupera el plan confirmado. Se revoca la credencial antigua y se borra el plan de la plaza retirada. Se espera al suplente salvo elección expresa de revelar con ambos equipos presentes y el resto listo. | `server/test.cjs`, `tests/allies.cjs` |

**Comprobaciones locales.** 90 pruebas de lógica, 18 del servidor y recorrido completo en Chromium con ratón, tacto emulado, cuatro clientes, reconexión y recarga sin red. Se comprobó la versión de recursos de la aplicación instalada. Los controles de movimiento manual se mantienen para resolver excepciones.

**Alcance pendiente.** El emulador no cubre el comportamiento de Safari en iPhone ni la suspensión del sistema. Faltan dispositivos físicos, redes independientes y una partida larga con mediciones. La campaña y las reglas automatizadas tienen [límites documentados](SOLO.md#6-estado). El [plan del servicio externo](../serversPlan.md) incluye los criterios de aceptación y reversión. [Pendientes](../pendings.md).



## Partida entre dos jugadores · 23 de diciembre de 2026

Se buscaron fallos que cambien el resultado de una jugada o desincronicen a los jugadores. `tests/duel.cjs` juega en un PC y un móvil simulado contra el servidor de salas. Los demás casos se comprobaron leyendo el código del cliente y del servidor.

| Caso adverso | Resultado |
| --- | --- |
| El rival tira dados entre los impactos y la armadura | **Corregido.** Se perdía el paso de armadura. Ahora el tirador busca su disparo en las tiradas posteriores al inicio. |
| El móvil pierde la conexión mientras el rival tira tres veces | **Corregido.** El informe del móvil solo anotaba la última tirada. Ahora registra todas en orden y coincide con el del PC. |
| Con los ballesteros seleccionados, abrir Cargas y tocar otra unidad propia | **Corregido.** La herramienta se bloqueaba con «Elige una unidad del bando contrario». Ahora cambia el atacante. |
| Tocar dos veces **Armadura** antes de la confirmación | Sin fallo. El cliente rechaza la segunda acción mientras espera la anterior. |
| Carga con apoyo de infantería y deshacer en sala | Sin fallo. Ambas mesas vuelven a la posición inicial. Deshacer requiere la aprobación del rival. |
| El rival **dispara** entre los impactos y la armadura | **Corregido.** Solo un nuevo disparo de la misma unidad cierra la secuencia. |
| El jugador del blanco quiere tirar su armadura | **Abierto.** La tira el tirador. El servidor rechaza un disparo enviado por el bando del blanco. Warmaster deja la salvación en manos del dueño de la unidad. |
| Recargar la página con el informe activo | **Corregido.** El informe recuerda la grabación y la reanuda al abrir. Al entrar en una sala toma la mesa de la sala como punto de partida. |
| Recibir una propuesta del rival durante un arrastre | **Corregido.** La propuesta aparece en un aviso con **Aceptar**, **Rechazar** y cuenta atrás que no detiene la mesa. |
| Consultar un hechizo en español | **Abierto.** Los 96 hechizos del catálogo solo tienen nombre en inglés, también en la interfaz y el informe en español. |
| Vaciar el historial o superar 50 tiradas en mitad de un disparo | **Riesgo bajo.** Se pierde la marca de inicio. Puede retomarse un disparo anterior entre las mismas unidades. |

### Segunda pasada sobre las correcciones

| Caso adverso | Resultado |
| --- | --- |
| Llega una propuesta con un diálogo modal abierto | **Corregido.** Todo lo que queda fuera de un modal es inerte y el aviso no se podía pulsar. Ahora se aloja en el diálogo superior. La prueba acepta una propuesta con **Tamaño de mesa** abierto. |
| Aviso dentro de un diálogo | **Corregido.** El estilo de los párrafos del diálogo dejaba el texto gris sobre fondo claro. **Rechazar** tenía poco contraste. |
| Dos pestañas con el mismo informe | **Corregido.** Con la reanudación automática, cada pestaña sobrescribía las entradas de la otra. Ahora se unen antes de guardar. |
| Volver a la mesa local desde una sala | Sin cambio. Cargar otra mesa pausa el informe, como antes. Se retiró una nota que nunca llegaba a escribirse. |
| Rechazar una propuesta de deshacer | Sin fallo nuevo. La mesa no cambia y se vacía el historial de deshacer de quien la propuso. Para repetirla hay que mover a mano. |
| Cerrar la herramienta de disparo con la armadura pendiente | **Abierto, previo.** Al reabrirla no se recupera el paso de armadura. Puede tirarse desde **Dados**. |
| Cambiar de idioma con un aviso visible | **Abierto, menor.** El motivo de la propuesta conserva el idioma en que llegó. |
| Solicitud de plaza del invitado | **Abierto, menor.** Sigue usando un `confirm` nativo. Ocurre antes de empezar la partida. |

### Tercera pasada · 24 de diciembre de 2026

| Caso adverso | Resultado |
| --- | --- |
| El invitado mueve o tira mientras decide una propuesta | **Corregido.** El servidor responde con un error en forma de estado y el aviso desaparecía. El rival esperaba 30 s a la cancelación. Ahora solo retiran el aviso una revisión nueva, la apertura de la sala o la cancelación, que el servidor marca con `cancelled`. |
| Cerrar el diálogo que aloja el aviso | **Corregido.** El aviso quedaba oculto hasta un segundo. Ahora vuelve a la página al cerrarse el diálogo. |
| Recargar dentro de una sala con el informe activo | **Corregido.** Se anotaba la mesa local guardada, con otra ronda y otro marcador, antes de la de la sala. Ahora la grabación espera a la sala. Si la sala ya no existe, se reanuda en local. |
| Empezar un informe nuevo en una pestaña con otra abierta | **Corregido.** La pestaña antigua sustituía el informe nuevo al anotar. Cada informe tiene ahora un identificador numérico y la pestaña antigua continúa el más reciente. La fecha de inicio era un texto local y no servía para ordenar. |
| Abrir la aplicación días después con la grabación activa | **Corregido.** Se habría seguido grabando otra partida en el mismo informe. La reanudación automática solo actúa si el informe se actualizó en las últimas 12 horas. |

**Alcance.** La reconexión se simula cerrando el socket con el modo sin red. No mide latencia ni redes distintas. Playwright no figura como dependencia del proyecto. Las pruebas de navegador necesitan `NODE_PATH` y `CHROMIUM_PATH` en este equipo. La versión de `sw.js` se actualiza a mano. Hoy incluye todos los scripts de `index.html`.

### Cuarta pasada · 24 de diciembre de 2026

Revisión de los cambios de disparo, magia, combate, exploración, propuestas e informe (22a5e33…a20a0cf).

| Caso adverso | Resultado |
| --- | --- |
| Armadura tras un cañón de llamas o cohetes con más de 10 impactos | **Corregido.** El servidor aplicaba a la armadura el límite de 10 peanas de los ataques variables y la rechazaba. |
| Volver a abrir un hechizo en otro turno | **Corregido.** **Ataques** y **Anotar efecto** respondían a lanzamientos antiguos, del rival o ya disipados, y permitían repetir los ataques. Ahora solo cuentan los lanzamientos propios posteriores a abrir la plantilla y una dispersión con éxito los anula. |
| Invitado en espera | **Corregido.** Veía «Tu propuesta» con 30 s y un **Retirar** sin efecto. Ahora ve «Solicitud enviada» sin plazo y **Retirar** cierra la conexión. |
| Deshacer varias jugadas propias tras una acción del rival | **Corregido.** Bastaba con que la última acción fuera propia para deshacer también jugadas anteriores a la del rival. El servidor cuenta ahora las jugadas propias con entrada en deshacer desde la última acción del rival, y las deshechas que se pueden rehacer. |
| Huecos entre peanas en una reforma con peanas reordenadas | **Corregido.** Se medía entre peanas consecutivas por número. Ahora se mide a la peana más cercana. |
| El invitado se marcha o la invitación caduca con la solicitud abierta | **Corregido.** El anfitrión conservaba el aviso. Ahora el servidor le avisa y lo retira. Escape ya no rechaza una solicitud: cierra diálogos como siempre. |
| Propuesta sin respuesta | **Corregido.** El servidor la cancelaba en la siguiente revisión periódica, hasta 15 s tarde. Ahora tiene su propio temporizador de 30 s. |
| Mesa importada con un número de tirada enorme | **Corregido.** Bloqueaba todas las tiradas de la sala. El número se acota a un día por delante del reloj. |
| Dos pestañas anotan casi a la vez | **Corregido.** El evento `storage` llega con retraso y se podía sobrescribir una entrada. Ahora también se une si el informe guardado no es el último que escribió la pestaña. |
| Dispersión fabricada | **Corregido.** El servidor aceptaba cualquier dificultad, de cualquier bando y sin hechizo previo. Ahora exige 1D6 a 4+, del bando contrario al lanzador y una vez por hechizo con éxito. |

**Sin cambios.** La armadura del defensor admite una sola tirada con los impactos y la dificultad del último disparo. La copia del historial de deshacer se recupera tras un rechazo. Los textos de las tablas de reglas no se han podido contrastar con jugadores.

### Infiltración y envolvente · 24 de diciembre de 2026

- La orden de infiltración se calcula con la misma función que el resto de órdenes. La marca `infiltrating` quita el límite de alcance y el terreno denso, y el servidor devuelve la unidad a Reservas si la orden falla.
- La formación `posed` guarda en cada peana su posición y su giro respecto a la unidad. Medidas, solapes, contacto, dibujo, miniaturas, guardado, inicio de órdenes y deshacer leen las peanas de esa lista. Reformar o elegir línea o columna la borra.
- `geometry.envelop` solo mueve peanas que no tocan al enemigo. Las apoya en el lado contiguo empezando por la esquina de la carga y descarta posiciones que se solapen con otras piezas. No comprueba el movimiento restante: el aviso lo recuerda.
- `routeIssue` acepta el paso disponible. Si la recta de una peana choca, `detour` busca en pasos de 0,5 cm un punto justo detrás de su puesto final y comprueba que no pisa nada, que ambos tramos están libres y que su suma no pasa del movimiento. La carga prefiere las opciones con menos rodeos. No se exploran rodeos laterales ni de más de dos tramos.
- Los objetos mágicos siguen la sección [Magia](https://warmaster.info/en/revolution/rules/magic) del reglamento 2.1.0. Los estandartes graduados se asignan por ataques: superior con 4 o más, mayor con 3 y menor con 2. La página habla de «5+ ataques al cargar» para el superior, así que la equivalencia queda a revisión. Los voladores identificados (Birdmen, Tengu) se excluyen por nombre. La lista valida el portador, el coste, el máximo de un objeto por portador y de uno de cada por ejército. El formato guardado solo admite identificadores del catálogo.
- Al probarlo apareció un error anterior: el aviso de fuego defensivo en la sala buscaba `maneuver==="charge"`, pero la carga marca `order` o `initiative`, así que nunca saltaba. Corregido.

### Quinta pasada · 24 de diciembre de 2026

Revisión adversarial de c09ffe6…0df8549 con dos revisores independientes. Se reprodujeron los fallos con guiones y se corrigieron:

| Hallazgo | Corrección |
| --- | --- |
| El servidor anotaba el contexto con el bando que tira. Las armaduras del defensor cortaban la suma del retroceso. | El contexto usa el bando activo, igual que el cliente. |
| Los ataques de un hechizo de un solo blanco se podían aplicar a varias unidades, también reapuntando en el cliente. | El lanzamiento fija lanzador, blanco y final del rayo. El cliente usa esos datos y el servidor exige el blanco fijado, el rayo o el área. |
| El servidor aceptaba ataques tras una dispersión con éxito, de otra fase, desde otro lanzador, a 2+ o sin la armadura del perfil. | Se rechazan esos casos. La armadura la fija el perfil o es 0 si el hechizo la ignora. Solo lanza el bando activo. |
| En rayos y áreas se perdía la armadura del primer blanco al tirar el segundo. | El botón espera a la armadura pendiente y el servidor la busca por tirador y blanco. |
| La mayoría de lanzavirotes había perdido el ensarte. | Se reconocen también por nombre. |
| El aviso de segundo hechizo confundía hechiceros con el mismo nombre, y los personajes contaban como blancos de un hechizo. | El lanzamiento guarda el identificador del lanzador y los personajes no son blancos. |
| La dispersión no exigía dispersor ni se cerraba tras los ataques. | El servidor exige herrero rúnico o shugenja y la rechaza tras los ataques del hechizo. |
| Una orden fallida a varias unidades con un infiltrado dejaba una brigada en Reservas. El servidor la rechazaba y se podía repetir hasta acertar. | La infiltración solo cuenta con una unidad; la orden múltiple se rechaza y la unidad devuelta se separa de la brigada. |
| Un parche podía marcar cualquier unidad como infiltrada y la marca no caducaba. | Solo al desplegar desde las propias reservas, en el propio turno, una unidad que infiltra y que no haya fallado ese turno. La marca se borra al pasar el turno. |
| La envolvente confundía un contacto frontal con uno de flanco y podía pisar sus propias peanas. Junto al borde, su caja empujaba la unidad contra el enemigo. | El lado se deduce de la peana apoyada y el frontal se rechaza. Se comprueban terreno, borde y peanas propias, y la unidad se recentra. |
| Las posiciones por peana admitían ±200 cm y cambiar la formación fuera de turno no pedía aprobación. | ±20 cm, peanas dentro de la mesa y sin solaparse. Cambiar formación, peanas o frente fuera de turno cuenta como movimiento. |
| Las alfombras mágicas y otros voladores de caballería o infantería podían llevar objetos. | Se excluyen. |
| El rodeo multiplicaba por 3 a 5 el coste de planificar la carga. | Solo se busca si ninguna recta vale, para 8 candidatas y obstáculos cercanos. Queda en torno a 1,4 veces en la mesa de 80 unidades. |

Quedan a criterio de los jugadores: el grado superior de los estandartes (4 ataques de perfil frente a «5 al cargar»), si los hechizos aplican la cobertura y retomar ataques pendientes tras salir de Magia.

## Perfil móvil, ayudas y planes privados · 23 de diciembre de 2026

| Prueba | Resultado y límite |
| --- | --- |
| Tocar ballesteros en móvil y tirar sin abrir el panel lateral | El perfil queda junto a la mesa. Se corrigió el recorte de **Disparar**. A 26 cm hay tres líneas y la revisión ofrece 3D6. Tras cerrar, **Magia** conserva el origen. Se puede consultar el perfil a 320 px. |
| Mover el blanco justo en el límite o taparlo | A 30 cm exactos entran tres peanas. Desplazar el blanco lateralmente deja dos. Una pantalla interpuesta anula las tres. La visión se estima por muestras. Contrastar cobertura, objetivo prioritario y armas especiales con [Disparo](https://warmaster.info/en/revolution/rules/shooting). |
| Cambiar la dificultad o el modificador | Se verifican umbrales de 4+ y 5+, extremos naturales, archivo y una sola tirada en sala al repetir la operación. La [magia](https://warmaster.info/en/revolution/rules/magic) deja la dispersión y el efecto a los jugadores. |
| Reorganizar cuatro unidades en pantalla completa | Se comprueban dos filas, columna y deshacer. También se ensayan frentes distintos y borde de mesa. Se corrigió una interferencia con el arrastre en escritorio. |
| Desplegar, mover en privado y recargar antes de revelar | La operación de movimiento ordinaria no guardaba el plan. Ahora se guarda la revisión privada. Se verifica la posición recuperada, la ausencia de tropas rivales y la igualdad de las piezas tras la segunda confirmación. La creación privada usa una operación distinta para evitar abrir una sala visible en servidores antiguos. |

Se ejecutaron 52 pruebas de lógica, 6 del servidor y la suite de Chromium con tamaños de escritorio y móvil. La prueba de 30 minutos de esta pasada usó reloj simulado. Las pruebas en teléfonos físicos y redes externas siguen en [pendings.md](../pendings.md).

## Idioma de la interfaz

- Los filtros y las opciones de estado usan valores estables. El texto de un botón traducido no se utiliza para identificar una categoría o un objetivo. La prueba de idioma añade un mago, busca infantería, despliega y comprueba el perfil sin modificar la lista al traducir.
- Se comprueba que una ficha de objetivo conserva el valor interno `Objetivo` y que al renombrar un río como **Bosque** se respeta el nombre escrito. El catálogo y las fichas usan el nombre inglés del perfil cuando conservan su nombre original.
- `tests/language.cjs` incluye una recarga sin red en una subruta, una cabecera de 320 px y la alternancia con un registro activo. `tests/online.cjs` compara la partida de un anfitrión en español y un invitado en inglés.
- Para ampliar la interfaz, añadir las etiquetas a `js/i18n.js`. Los textos del HTML inicial se enlazan antes de generar la lista. Para contenido dinámico, traducir al mostrarlo con `tr` y escapar los valores que se inserten en HTML. No traducir identificadores del catálogo, valores del protocolo ni texto libre.

## Seguimiento de una partida

- Se probó un arrastre de 12 a 24 cm y vuelta a 18 cm sin soltar una unidad de paso 20. El color volvió al verde antes de confirmar. El límite se aplica como aviso.
- El perfil de catálogo se conserva al renombrar la unidad. Se verifican el ataque, los impactos, la armadura y los puntos. La ficha de un rival se abre en modo consulta. Los atributos manuales viajan en la partida JSON.
- El cálculo de ruptura se comparte entre lista, mesa e informe. Se comprueban los tres perfiles de caballeros de Bretonia, la media baja, las exclusiones manuales y Nippon con dieciséis unidades.
- En dos clientes el informe local registra una tirada del otro jugador tras confirmarse. El HTML escapa las etiquetas escritas en nombres de piezas. La pausa y la recarga conservan la última versión. Un informe se guarda en el navegador, independiente de la partida. Debe descargarse antes de sustituirlo.
- Chromium comprueba la descarga de la captura, la reproducción y pausa de las dos pistas, el audio de dados y la recuperación de una pista desde la caché sin red. La prueba comprueba el avance del reproductor y el estado del contexto de audio. El nivel sonoro percibido depende del equipo y del navegador.

## Colección de batallas WM

Los cinco croquis se convierten en piezas y trazados del editor. La referencia de batalla se guarda aparte del nombre editable. Se valida en los archivos de escenario, de partida y en la copia de inicio del turno. Al volver a un mapa original se retiran las zonas de batalla específicas. La guía opcional conserva sus propias zonas.

El selector recuerda la batalla activa al abrirlo de nuevo. Si un archivo importado tiene el mismo nombre que la plantilla visible, el nombre no basta para decidir que ya se ha cargado. Durante la lectura se inhabilita **Aplicar escenario**. La prueba de importación espera el cambio efectivo de selección y verifica el estado de la rejilla.

Consulta los [criterios de adaptación de los cinco mapas](TUTORIAL.md#batallas-wm).

## Paisajes, trazados y partida compartida

Recorrido reproducible en [el tutorial](TUTORIAL.md). Las pruebas usan Chromium en escritorio, vistas móviles simuladas y dos clientes conectados al proceso de salas local.

| Caso adverso | Hallazgo y resolución |
| --- | --- |
| Crear un río de lado a lado | El tamaño máximo de un rectángulo era de 80 × 60 cm. Se mantiene para objetos normales. Un trazado guarda puntos relativos en cm y tiene un único identificador para mover, duplicar, girar y retirar el conjunto. |
| Pasar por el hueco de una curva | Una caja rectangular única produciría contactos falsos. Las comprobaciones de solapamiento, barrido y cruce evalúan tramos independientes. Las carreteras y puentes transitables no bloquean por sí solos la ayuda de carga. |
| Cancelar a mitad de una edición | Se conserva el trazado original. El borrador no se guarda ni se transmite. Un bloqueo o redimensionamiento remoto cancela el borrador. Una pieza sustituida por el rival se comprueba de nuevo al terminar. |
| Intentar cambiar un terreno bloqueado | El candado de interfaz impedía el arrastre, pero el servidor también debía validar cambios, bajas y sustituciones de terreno. Se añadieron comprobaciones y se conserva la opción de quitar la rejilla. |
| Importar datos inconsistentes | Se validan tipo, longitud, centrado, separación de puntos, grosor, color y límites de mesa. Se recalculan las dimensiones a partir del trazado. Los archivos antiguos usan la pradera original. |
| Revisar la biblioteca sin red | Una prueba aún esperaba cuatro escenarios. Ahora comprueba también la quinta vista previa y sus tres trazados sin conexión. |
| Confundir apariencia con estado compartido | La partida conserva el paisaje y el color. El nivel de detalle cenital es local. Se probaron un anfitrión en PC, un invitado en vista móvil, la solicitud de acceso, la aprobación de cambios, la reconexión y la sincronización de un camino y del paisaje. |

**Límites de la ayuda.** Los tramos usan rectángulos orientados con extremos conservadores frente a los remates redondeados del dibujo. Puede haber avisos de contacto de más junto a un extremo. La rotación se limita por la caja completa. Los puentes no recortan la superficie del río. El movimiento manual sigue disponible. El nivel de detalle de nieve, lava y demás fondos es decorativo.

**Alcance de las pruebas.** `tests/terrain.cjs` prueba el dibujo, la corrección, la cancelación, el desplazamiento, la exportación y la persistencia. `tests/archive.test.js` cubre el formato y la geometría. `server/test.cjs`, `tests/online.cjs` y `tests/lan.cjs` cubren el servicio local. Queda por comprobar en teléfonos físicos y con dos redes conectadas a un servidor WSS público.

## Miniaturas cenitales

Se comprobó en Chromium el espacio ocupado por los 335 trazados. Detectamos que la parte trasera de los carros rebasaba su marco y desplazamos el dibujo dentro del mismo espacio. Para los personajes se comprueban además los píxeles visibles respecto a la circunferencia. Cada salida se compara con su archivo SVG y se comprueba que las variantes tengan trazados distintos.

El recorrido abre la galería en PC y móvil simulado, descarga un SVG y comprueba que activar miniaturas mantiene intacto el autoguardado de la mesa. También prueba la recarga sin red, una unidad renombrada con formación en L y giro de 45°, los modos clásico y con nombre, la generación de PNG y la lectura del SVG completo sin referencias externas. La claridad a tamaño real en dispositivos físicos y la fidelidad visual de cada perfil quedan para la [revisión artística](MINIATURAS.md).

## Casos funcionales

Los casos se eligieron para detectar decisiones de juego erróneas, pérdida de trabajo y problemas al cambiar de dispositivo. El alcance es funcional.

| Caso | Riesgo observado | Cambio y comprobación |
| --- | --- | --- |
| Dos listas de igual coste con objetivos 750, 1500 y 2250 | Los límites de la plantilla original eran constantes. | Se calculan a partir del objetivo, con general único, cupos fijos y sustituciones. Las pruebas recorren los 25 ejércitos. |
| Intentar cambiar de ejército después de editar | Las tropas se mezclaban con la nueva facción. | Se pide confirmación si se descartan cambios. El nuevo catálogo parte de una lista vacía. |
| Cargar costes del catálogo anterior o importar cantidades no válidas | Una lista podía cambiar de ejército silenciosamente o generar demasiadas piezas. | Se conservan costes con avisos, se rechazan facciones desconocidas y se validan tipos, duplicados, enteros y tamaño antes de sustituir la lista. Tilea y Estalia sigue siendo legible como lista antigua. |
| Sin espacio para guardar | Se podía interrumpir la interfaz o aparentar que el guardado había funcionado. | Se informa del fallo de escritura. El editor permite seguir trabajando y exportar. |
| Dos despliegues en una mesa pequeña | Coordenadas fijas y sustitución del bando azul. | Elección del bando, filas calculadas por tamaño y aviso cuando no hay espacio. El giro y el arrastre mantienen la pieza en mesa. Reducir una mesa ocupada puede poner piezas en contacto. Se avisa para revisar el resultado. |
| Peanas casi sobre una diagonal | Un ángulo entre centros puede dar un flanco erróneo. | Comparación de áreas a ambos lados de la bisectriz, tolerancia numérica para empates y selección manual de la peana. Pruebas a ambos lados y sobre el límite. |
| Carga a 20 cm, con giro, obstáculo o personaje interpuesto | La distancia libre no incluye el giro y una línea por el borde de otra unidad puede aparentar visibilidad. | Se mide la esquina con mayor recorrido hasta el contacto central. Se muestrean visuales, se excluyen personajes y se señala el terreno. Una visual tangente a otra unidad se trata de forma conservadora. |
| Regla, ficha o plantilla encima de la mesa | Una ayuda podía bloquear una carga o alterar la escala. | Las ayudas no bloquean la geometría. Cada regla conserva su longitud al girar. Las plantillas son temporales y las reglas y fichas son persistentes. |
| Móvil en vertical y PC en una subcarpeta | Los menús exigían desplazarse debajo de la mesa y las rutas absolutas romperían Pages. | Barra fija con paneles superpuestos en móvil e inspector lateral en PC. Prueba local en Chromium con la ruta del repositorio y recarga sin red, incluidos los iconos y el catálogo. |

## Segunda revisión táctil

En Chromium con emulación táctil de 375 × 812, la cabecera y las barras dejaban solo 221 px de alto para la mesa al formar una brigada. Tras compactar la cabecera, la vista de brigada dispone de unos 420 px. En la primera prueba la fila inferior desaparecía al abrir las acciones. Ahora se mantiene el borde inferior visible si el jugador estaba allí. La prueba comprueba que las dos unidades agrupadas permanecen en pantalla.

En una mesa de 180 × 120 cm el encuadre del despliegue pasó del 100 % al 300 % en ese dispositivo simulado. Una tropa de 12 cm de frente ocupa unos 72 px en lugar de 24. La prueba mide 10 cm entre dos toques a esa escala y comprueba que encajar la vista deja intacto el estado de la partida. La tolerancia táctil de 10 px para apuntar a tropas queda fuera del cálculo de distancias, hechizos y cargas.

Se probaron anchos de 320, 375, 390 y 768 px en vertical y 568, 667 y 812 px en horizontal. Se verificó el acceso a la barra de paneles y la anchura de la pantalla. Las pantallas bajas permiten desplazar los controles de herramienta dentro de su zona. En vista completa puede ser necesario acercarse para distinguir unidades contiguas.

En **Escenarios** se probó aplicar la ciudadela con dos ejércitos, exportar su terreno, cambiar la mesa a 210 × 135 cm, recargar, recuperar el diseño y bloquear su sustitución. Los cuatro archivos se validan contra el lector de escenarios. El cambio de tamaño no calcula rutas ni garantiza que no se solapen tropas o terreno.

## Límites que requieren criterio del jugador

- El editor cuenta puntos y revisa cupos básicos. No certifica la legalidad completa. Quedan por automatizar todas las restricciones de portador, los cupos compartidos e incompatibilidades de mercenarios y otras excepciones por ejército.
- Los perfiles y costes proceden de tablas. Las traducciones españolas y los valores iniciales de frente o movimiento son ayudas de la app. Comprobar las unidades excepcionales y las máquinas. La Bestia del Pantano cuesta cero y se incorpora en mesa al invocarla.
- La visibilidad usa muestras en los bordes. Un hueco muy estrecho puede requerir la selección manual. El aviso de terreno usa su rectángulo envolvente. El apoyo de infantería tiene una propuesta de colocación. Quedan rutas alternativas y maximización del contacto.
- Los hechizos usan el punto elegido o el centro del lanzador. Las plantillas muestran geometría y candidatos. Hay que resolver manualmente línea de visión, elegibilidad, obstáculos, dispersión, duración y efecto. El alcance de un bosque elíptico se aproxima con 96 segmentos.
- Pruebas locales en Chromium y emulación táctil. Quedan por comprobar dispositivos físicos, instalación en Windows, Safari y el despliegue remoto. El servicio opcional y sus límites se describen en [Salas](SALAS.md).

## Comprobaciones de la partida local

- Intentar incluir un personaje, enemigos o una quinta unidad. Solo se admiten de dos a cuatro tropas aliadas. Las pruebas distinguen contacto de superposición y verifican giros, límites, cambios de tamaño, separación y órdenes sucesivas. Al pasar turno se descarta la posición inicial de las órdenes anteriores.
- Intentar arrastrar un bosque bloqueado, recargar y vaciar la pizarra. El terreno se conserva y vuelve a poder moverse tras desbloquearlo. Al activar el candado se descartan los gestos reversibles del terreno.

- Empezar con rojo y pasar cuatro veces. La ronda final es la tercera. Volver a abrir la app conserva la fase y el jugador.
- Probar objetivos a 20, 40 y 60 cm y justo fuera del límite. La distancia parte del borde de la peana redonda. Con dos unidades de brigada afectadas por un mismo modificador se aplica una sola penalización. El jugador verifica el terreno, la composición al inicio de fase, las reglas de facción y la tabla de pifias.
- Interrumpir la animación y activar movimiento reducido. Las caras coinciden con la tirada guardada. Un arrastre genera un solo movimiento reversible y no afecta a dados, impactos ni órdenes.
- Retirar un general, reducir una unidad de tres peanas a una y recuperar una baja. El marcador usa la regla general de ruptura y redondea la media puntuación hacia arriba al múltiplo de cinco. El umbral usa las tropas desplegadas y retiradas. Añadir o borrar piezas durante la partida puede cambiarlo. Usar «Dar de baja» para las pérdidas de juego.

## Intercambio de archivos

Se han probado la exportación, la cancelación en la vista previa, el rechazo de un JSON ajeno y la restauración completa antes de recargar sin conexión. El lector comprueba la versión, el tamaño de la mesa, los identificadores únicos, las coordenadas, las formas, los límites de las peanas, el turno y las caras de los dados. La copia recibe un identificador de guardado nuevo al pulsar Guardar. Un archivo importado puede haber sido editado por su autor. En sala se validan las acciones recibidas y las instantáneas resultantes.

## Auditoría de los cambios 1ef4437 y aff33cd

Resultados anteriores a la corrección, reproducidos en Chromium o con los módulos de geometría y archivo.

| Prioridad | Reproducción | Resultado observado | Criterio para cerrar |
| --- | --- | --- | --- |
| Alta | Arrastrar una pieza 50 px y cancelar el puntero antes de soltar. | Se guardó un desplazamiento de 9,67 cm. La pérdida de captura se interpretaba como confirmación. | Confirmar solo al soltar. Cancelar el gesto, incluso con Escape, debe restituir todas las posiciones de una brigada sin crear movimientos. |
| Alta | Nombrar «Pinar» a un bosque. | El tipo pasó a ser «Pinar». Se perdió el patrón de bosque y el hechizo que lo requiere dejó de identificarlo. | Separar nombre y tipo, conservar ambos al exportar y probar el hechizo. |
| Alta | Importar la ciudadela con una torre de 9 cm centrada en X = 0. | El lector aceptó la torre y al aplicarla su centro pasó a X = 4,5. | Rechazar la posición inválida antes de sustituir la mesa. |
| Alta | En una mesa de 90 × 75 cm colocar un rectángulo de 80 × 60 cm girado 45°. | Pese al ajuste de los centros, dos esquinas sobresalen casi 12 cm en vertical. | Evitar el giro, cambio de dimensiones o importación que deje terreno fuera. Comprobar que la mesa anterior sigue intacta. |
| Media | Elegir «Peana suelta» en una unidad de tres peanas. | Se dibuja una peana, pero la ficha y el marcador siguen contando tres. | Distinguir la formación de las bajas, poder separar y reunir peanas sin multiplicar unidades ni puntos. |

El plan de partida local también deja un hueco de puntuación. El Grifo del Imperio cuesta 80 puntos en la lista, pero el despliegue descarta la montura y el jugador debe volver a escribir su coste en mesa. La prueba de aceptación incluye dos personajes iguales, un único portador, la baja, su recuperación y la exportación de la partida.

### Resultado de las correcciones

- El arrastre ahora trabaja sobre copias de las coordenadas. La posición confirmada solo cambia al soltar. Tras cancelar el mismo gesto el desplazamiento medido es cero. El ensayo cubre la ruta de cancelación del navegador y el historial de movimientos de grupo se prueba aparte.
- «Pinar» conserva el tipo Bosque y sigue siendo un blanco de Furia del bosque. Se guardan el nombre y el tipo de manera independiente. La validación rechaza una torre desplazada fuera de la mesa y el rectángulo de 80 × 60 cm que no cabe tras girarlo. Se usa el rectángulo envolvente también en terreno irregular.
- El editor de peanas conserva una sola identidad de unidad. Se verifican una L con un hueco libre, casillas repetidas o desconectadas, cancelación, línea, columna, recarga y archivo de posiciones iniciales de la fase de mando. La cuadrícula admite cuatro peanas con un frente común. No modela una cadena de peanas con giros independientes.
- Dos héroes de 80 puntos, un Grifo de 80 y un objeto de 15 suman 255. Solo el segundo héroe lleva el equipo. Al retirarlo se conceden 175 PV. Añadir 20 PV de escenario y recuperar el héroe deja 20. La copia JSON conserva el portador, el equipo y los puntos.
- Se comprueban por separado ruptura, concesión de PV, objetivos, plazo de efectos y notas. La señal de terreno infranqueable usa las trayectorias rectas de los centros y el solapamiento final de las peanas. No certifica que una maniobra completa sea legal.

### Pruebas adversariales de colaboración

El servidor arranca en un puerto temporal de la interfaz local. Las pruebas usan directorios efímeros para simular persistencia. Los perfiles de navegador no utilizan las listas personales del usuario.

| Caso | Comprobación |
| --- | --- |
| Mismo evento dos veces o con salto de secuencia | El módulo de acciones rechaza repeticiones y huecos. Dos copias serializadas coinciden después de mover, puntuar, anotar, cambiar de fase y pasar turno. |
| Invitación caducada, revocada, reutilizada o tercera plaza | Rechazo antes de entregar la mesa. El anfitrión puede retirar al invitado y generar otro enlace. |
| Movimiento rival, turno ajeno y edición simultánea | No se admite mover la tropa enemiga ni pasar el turno del rival. Dos desplazamientos de piezas distintas con la misma revisión de origen se conservan. Se rechazan el segundo movimiento obsoleto de la misma pieza y el movimiento de una ficha reservada. |
| Repetición de una petición de dados o de turno | La operación conserva una tirada y una transición. Tras reiniciar el servidor, la credencial recupera la revisión persistida y se conserva la composición de la mesa. |
| PC y móvil simulado | Se comprueban invitación y aceptación, previsualización, tirada idéntica, reconexión por recarga, señal voluntaria, rotación privada, objetivo, bloqueo, relevo del invitado y cierre. |
| Dos despliegues independientes | El Imperio y Enanos se despliegan desde dos perfiles en una sala vacía. La segunda lista conserva los identificadores de la primera. Una orden deja una sola tirada compartida. La copia local se recupera tras recargar y en Archivo permanecen dos copias con identificadores distintos, la sala y la mesa anterior. |
| Interrupciones reales en localhost | Se detuvo y reinició el proceso de salas durante un arrastre, tras una tirada confirmada con la animación en curso y después del paso de turno. Ambos perfiles recuperaron las revisiones 0, 1 y 2 respectivamente en unos 1,5 s desde que el servicio volvió a estar disponible. Se descartó el arrastre y se mantuvieron una tirada y un cambio de turno. |
| Pérdida del servicio | El cliente estático se recarga sin red en una subruta como la de Pages. La sala necesita conexión. Sigue pendiente la validación en dispositivos físicos y redes externas. |

### Estabilidad durante 30 minutos reales

Ejecución del 23 de diciembre de 2026 con `WM_SOAK=1 npm test --prefix server`. Dos clientes WebSocket en localhost compartieron una mesa de 100 piezas con persistencia en disco. Se solicitó un movimiento cada diez segundos y se compararon los mensajes completos de ambos receptores tras cada confirmación.

| Medida | Resultado |
| --- | --- |
| Duración de la prueba de estabilidad | 1.802,7 segundos |
| Revisiones consecutivas e idénticas | 180 de 180 |
| Latencia de confirmación de ambos clientes, percentil 95 | 20,35 ms |
| Datos de estado recibidos por cliente | 4.071.694 bytes |

El volumen corresponde al JSON de las confirmaciones, sin cabeceras, establecimiento de la conexión ni previsualizaciones. La prueba mide el servidor en el equipo local. No incluye renderizado en el móvil ni latencia de Internet. Las pruebas de navegador y de recuperación se ejecutaron aparte.

## Movimiento, cargas e iniciativa

Revisión de la ayuda de juego frente al reglamento de Revolution. Una propuesta en verde indica que se encontró una colocación que supera los controles implementados. Cuando no aparece el botón, aún puede existir una ruta o una excepción válida. Para esos casos se puede medir, mover libremente y reformar por peanas.

| Regla contrastada | Qué comprueba la pizarra | Qué queda en manos de los jugadores |
| --- | --- | --- |
| [Secuencia e iniciativa](https://warmaster.info/en/revolution/rules/command#initiative-movement) | Bando activo, fase, ausencia de órdenes previas, enemigo visible más cercano a 20 cm o menos y empates. Se puede omitir infantería o artillería marcada como fortificada. | Barreras mutuamente infranqueables, efectos de hechizos y reglas particulares. Si se tira fuera de la aplicación, la mesa desconoce los fallos y órdenes previas sin registrar. |
| [Visión](https://warmaster.info/en/revolution/rules/game-values#visibility-on-the-battlefield) y [cargas](https://warmaster.info/en/revolution/rules/movement#the-charge) | La visión de 360° sirve para reaccionar. La carga exige una visual frontal. Se muestrean puntos de las peanas, se ignoran personajes y se comprueba la zona de la peana visible más próxima. | Visibilidad parcial, alturas y 2 cm de visibilidad en bosque o poblado. El terreno usa cajas orientadas conservadoras, incluso para una silueta irregular. |
| [Línea de batalla](https://warmaster.info/en/revolution/rules/movement#forming-a-battle-line) | Se propone automáticamente la primera peana, se prueban sus posiciones en una línea continua y se prioriza el frente en contacto con el objetivo. Se comprueban las esquinas de todas las peanas, los obstáculos y los límites de mesa. | El cálculo usa trayectos rectos y, con filas escalonadas, rodeos de dos tramos para entrar en un hueco. Revisar pivotes, orden de paso, huecos, apoyos, contactos secundarios, envolventes y [bordes bloqueados](https://warmaster.info/en/revolution/rules/movement#blocked-edges). La propuesta no agota todas las permutaciones posibles. |
| [Evasión](https://warmaster.info/en/revolution/rules/movement#the-evade) | Se traza la dirección desde los puntos más cercanos y se conserva la formación. Se comprueba el paso y la separación final de 5 cm. | Elegir otra dirección en empates, girar o reformar y revisar si procede activar el paso por aliados con confusión. |
| [Paso y formación](https://warmaster.info/en/revolution/rules/movement#movement-distances), [órdenes](https://warmaster.info/en/revolution/rules/command#orders) y [pifias](https://warmaster.info/en/revolution/rules/characters) | El indicador distingue el paso normal de la mitad por formación irregular, fortificación o primer fallo. Un fallo posterior o un doble seis anula el paso ordinario. La orden fallida impide cargar. Las maniobras se recuerdan hasta pasar turno. | Se acumulan los arrastres tras una orden. Contar aparte giros y reformas. Revisar la pifia sugerida, la fortificación y las órdenes excepcionales. El paso de carga terrestre es editable para las fichas especiales. |
| [Voladores](https://warmaster.info/en/revolution/rules/flying-units) y [artillería](https://warmaster.info/en/revolution/rules/artillery-and-machines) | En tropas identificadas por su paso de 100 cm, la carga se limita a 60 cm o 10 cm en formación irregular. Mando avisa por encima de 20 cm. Se excluye su evasión y la carga por iniciativa de la artillería. | Regreso al mando, monturas, ocupación del terreno y perfiles excepcionales. |
| [Confusión](https://warmaster.info/en/revolution/rules/confusion), [Reyes Funerarios](https://warmaster.info/en/revolution/armies/tomb-kings), [Condes Vampiro](https://warmaster.info/en/revolution/armies/vampire-counts) e [Imperio](https://warmaster.info/en/revolution/armies/empire) | Las tropas marcadas como confundidas o en combate no pueden ejecutar la maniobra. Al desplegar se distinguen los no muertos de los necrófagos y se avisa sobre los flagelantes imperiales. | Retirar la confusión al finalizar el mando. Verificar reglas de otros perfiles. Las partidas anteriores conservan sus datos y requieren revisar las particularidades de ejército. |

### Pruebas adversariales

- A 20 cm exactos se puede cargar en línea. En otra posición, la primera peana llega tras girar pero una esquina de otra supera 22 cm. Se rechaza esa propuesta. Una columna con recorrido suficiente pasa a línea y deshacer devuelve la columna.
- Un enemigo más próximo a retaguardia cambia el objetivo de iniciativa con visión de 360°. La carga sigue exigiendo visual frontal. Se comprueban también dos enemigos empatados y la pérdida de visión al interponer una unidad.
- En Chromium se comprueban 1366 × 900, 375 × 812, 320 × 568 y 568 × 320. La barra inferior tapaba el botón en la pantalla más estrecha. Ahora se desplaza el detalle de la maniobra. La prueba comprueba qué elemento recibe el toque.
- Una sala local sincroniza el cambio de rejilla y la carga desde dos clientes. El cambio de rejilla conserva las piezas con el terreno bloqueado y sobrevive a recarga, exportación e importación. La sala requiere la versión actualizada del servidor. Las maniobras viajan como ediciones de piezas y la ayuda reglamentaria se ejecuta en el cliente.

## Despliegue y arbitraje manual

- Se compararon el despliegue alterno, un ejército primero, mapas, pantallas y exploración con [Battlefields](https://warmaster.info/en/revolution/rules/battlefields). La tirada de despliegue y la del primer turno se distinguen según la [secuencia de juego](https://warmaster.info/en/revolution/rules/game-sequence). Los empates admiten repetir la tirada o acordar el resultado.
- La guía opera sobre las piezas visibles. Probar una separación de 80 cm en una mesa de 120 cm de fondo produce dos franjas de 20 cm. Se comprueba la peana completa, incluidos giro y bordes, y se avisa al salir de zona. Las marcas de progreso no cambian la posición, la formación, las bajas ni las órdenes.
- En móvil simulado se probó activar la guía al reunir ambos ejércitos, asignar exploración, marcar, reabrir, recargar, mover a mano fuera de zona y comenzar con el bando elegido. En sala se verificó que el resultado de los dados coincide en PC y móvil.
- En una sala normal, la guía de mapas presupone que los jugadores mantienen sus planes fuera de la pizarra hasta revelarlos. Tanto las posiciones como los puntos comprometidos se comparten. Las comprobaciones de permisos del rival y el candado voluntario de escenografía son independientes de las ayudas de movimiento.


## Partida con aliados · 25 de diciembre de 2026

Revisión adversarial del commit `8c02bec` (3 o 4 jugadores), corregida en `0052dcd`:

- `battle.eligible` solo aceptaba Azul y Rojo. Verde y Morado no podían dar órdenes en sala, cargar ni formar brigadas, y el servidor dejaba a cualquiera mover sus tropas. Ahora cada tropa la mueve solo su dueño.
- `maneuverIssue` comparaba el turno con el color y no con el equipo: los aliados nunca cargaban ni evadían.
- `scoringUnit` ocultaba la ficha, los puntos, **Dar orden**, **Reserva** y **Lista** de las tropas aliadas, y la guía de despliegue se atascaba.
- Bajar el número de jugadores dejaba plazas con acceso. Ahora se exige retirarlas antes. Al subirlo se abre una invitación.
- Sin rival sentado, un aliado invitado no necesitaba aprobación (podía sustituir la mesa). Ahora aprueba el anfitrión.
- Un invitado podía cambiar el número de jugadores sustituyendo la mesa.
- El despliegue secreto se revelaba sin esperar a las plazas aún vacías.
- Interfaz: zonas de despliegue divididas por aliado, botones de color, aspecto de fichas de Verde y Morado, y nombres de equipo en Partida.

Pendientes en [pendings.md](../pendings.md#5-partida-con-aliados-3-o-4-jugadores).
