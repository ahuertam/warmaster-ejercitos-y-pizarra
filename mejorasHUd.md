# Más mesa y menos menús en Warmaster

**Estudio del 28 de diciembre de 2026 · Implementación del 29 de diciembre de 2026**

Versión estudiada [a716093](https://github.com/ahuertam/warmaster-ejercitos-y-pizarra/commit/a716093). El HUD es el conjunto de controles e indicadores que vemos durante la partida. Los esquemas, las puntuaciones y las medidas de partida corresponden al estudio original.

## Implementación de la vista táctica

La opción A es ahora la vista inicial. Conserva el panel de acciones en los bordes, incorpora tarjetas de unidades y permite volver a **⚙ Opciones → Interfaz de la pizarra → Clásica**. Cada jugador elige en su navegador. La elección se guarda en `wm-hud` y queda fuera de las partidas exportadas y del estado de la sala. [Tutorial y capturas actuales](docs/TUTORIAL.md#elegir-la-interfaz).

- **Móvil vertical.** Herramientas y ficha ampliable al pie de la pizarra. Los ajustes secundarios se pueden desplazar sin perder el botón **Cargar**.
- **Horizontal y PC.** Herramientas a la izquierda y acciones a la derecha. Se conservan los accesos directos a zoom, rejilla y captura. **Unidades** abre el buscador y **Tropas** sigue centrando un ejército.
- **Movimiento.** El jugador puede arrastrar, introducir desplazamientos en cm o tocar el destino y confirmar. Las advertencias de paso ordinario permiten continuar. Al tocar entre peanas cercanas, una lista con flechas ayuda a distinguirlas.

[El controlador](js/hud.js) mueve los mismos controles entre las dos distribuciones. [Los estilos](css/hud.css) reservan espacio para cada zona. [Las pruebas](tests/hud.cjs) comparan posición y tamaño del tablero antes y después de seleccionar, apuntar, preparar magia y cargar. Los nueve formatos probados mantienen las cuatro medidas dentro de 1 px.

| Pantalla | Altura anterior en disparo / magia | Altura del marco táctico en ambas acciones |
| --- | ---: | ---: |
| 375 × 812 | 325 / 252 px | 452 px |
| 390 × 844 | 357 / 284 px | 484 px |
| 844 × 390 | 137 / 135 px | 265 px |
| 1366 × 768 | 377 / 290 px | 646 px |

Reservar el espacio de las acciones reduce algo la altura en reposo en móvil vertical. En 390 × 844 se pasa de 515 a 484 px. El marco incluye los márgenes de encaje. Todavía queda por alcanzar el objetivo de superficie del apartado 7 en algunos tamaños con la navegación visible y comprobar el uso en teléfonos físicos.

## Mi recomendación

**Probar primero la opción A, con controles fijos en los bordes y una ficha que cambia según la selección.** Puntúa 8,80 sobre 10. En el campo colocaría información junto a la acción, como la distancia de carga o las peanas que pueden disparar. Los botones que confirman una acción permanecerían siempre en un lugar predecible, fuera de la trayectoria del dedo.

Imagina que tocas unos ballesteros. Aparecen su perfil breve y **Disparar** en la banda inferior. Al pulsarlo, esa misma banda pide un objetivo. Tocas al enemigo, ves las líneas de tiro y aparece **Tirar 3D6** con el alcance y la dificultad. La unidad sigue en el mismo sitio de la pantalla. Puedes cancelar o volver a **Mover** sin tirar nada.

La decisión que más merece probarse es **qué ocurre al tocar la unidad número 18 en una batalla muy poblada**. Propongo añadir a A el buscador de tropas de la opción B si resulta difícil acertar con las peanas. Reservaría la rueda de órdenes para una prueba posterior en tableta.

[Mediciones](#1-dónde-se-pierde-la-mesa) · [Referencias](#2-qué-aprovechar-de-otros-juegos) · [Puntuaciones](#3-cinco-opciones-puntuadas) · [Esquemas](#4-cómo-quedaría-la-opción-a) · [Partida](#5-qué-ocurre-en-cada-jugada) · [Plan](#7-plan-antes-de-cambiar-la-aplicación)

## 1. Dónde se pierde la mesa

En la versión actual conviven la navegación de la web, el estado del turno, las herramientas, la cámara, la ficha, las opciones de la acción y los paneles de Mesa, Pieza, Dados y Archivo. Varias filas cambian de altura a la vez. En Solo hay además una cabecera propia.

**La dificultad principal es conservar a la vista el origen y el destino.** En móvil vertical el perfil se abre abajo y la preparación del disparo aparece arriba. En horizontal ya existen columnas laterales y, aun así, se añaden filas por debajo. En PC el panel de escenario puede permanecer abierto mientras el jugador necesita ver al defensor.

| Móvil con una unidad seleccionada | Móvil al disparar |
| --- | --- |
| <img src="docs/capturas/profile-phone.png" alt="La ficha y Disparar aparecen bajo el mapa" width="270"> | <img src="docs/capturas/shot-phone.png" alt="Los controles de disparo aparecen encima del mapa" width="270"> |

### Medición de la versión de partida

Medí el marco útil de la pizarra en Chromium 151, con navegación normal, idioma español, escala de aplicación al 100 %, partida local de 180 × 120 cm y dos unidades. Las cifras indican **altura visible en píxeles CSS**. La última columna indica la superficie del marco sobre la pantalla completa. El marco incluye bandas vacías cuando se encaja la mesa.

| Pantalla | Reposo | Selección | Disparo | Magia | Carga | Superficie en reposo → disparo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 320 × 568 | 239 | 142 | 115 | 98 | 95 | 40 % → 19 % |
| 375 × 812 | 483 | 386 | 325 | 252 | 305 | 57 % → 38 % |
| 390 × 844 | 515 | 418 | 357 | 284 | 337 | 59 % → 41 % |
| 844 × 390 | 263 | 205 | 137 | 135 | 139 | 50 % → 26 % |
| 768 × 1024 | 695 | 640 | 538 | 524 | 561 | 67 % → 52 % |
| 1366 × 768 | 501 | 478 | 377 | 290 | 352 | 45 % → 34 % |
| 1920 × 1080 | 793 | 790 | 689 | 621 | 664 | 45 % → 39 % |

- **En horizontal se encoge la unidad.** A 844 × 390 el tablero pasa de 392 a 203 px de ancho entre reposo y disparo. Una unidad de 12 cm pasa de unos 26 a 14 px. Ampliar una vez sirve de poco si cambia la escala base.
- **En vertical se desplaza el objetivo.** A 390 × 844, el ancho del tablero sigue en 374 px pero el centro de los ballesteros pasa de la coordenada vertical 462 a 588 al preparar el disparo. Con zoom al 300 % el salto medido fue de 156 px.
- **En portátil se pierde parte de la batalla.** A 1366 × 768, la altura visible baja a 290 px al preparar magia. El centro de la unidad de prueba queda a 838 px del borde superior de la ventana si no se desplaza la página.
- **Hay que medir escala y campo visible por separado.** El indicador puede seguir marcando 100 % mientras cambia el tamaño de las peanas. En el móvil vertical, ganar altura sin aprovechar los márgenes tampoco garantiza que crezcan.

<details>
<summary>Cómo repetir la medición y qué queda fuera</summary>

Abrir la versión indicada en un contexto limpio, cargar la pizarra y colocar tres peanas de Ballesteros del Imperio en (90, 70) y tres de Alabarderos rivales en (90, 54), con giro de 180° para el rival. Sin desplazar la página, medir en reposo, seleccionar los Ballesteros, abrir Disparar y elegir al rival. Cerrar, abrir Magia desde la ficha y apuntar al mismo rival. Volver a Mover y probar Cargas con ambos.

Se activaron los controles mediante eventos programados en el navegador. Tras dos fotogramas de cada estado se intersectaron los rectángulos de `#board-wrap`, `.battlefield` y la ventana. Se midió aparte el SVG con `getBoundingClientRect()`. Para la escala se dividió su ancho por 180. Las cifras se redondean. Las capturas del tutorial ilustran los controles y usan otra mesa. La tabla describe geometría en emulación, sin teclado virtual, diálogos, recortes físicos ni mediciones de tiempo de personas.

</details>

**Incidencia independiente de la propuesta.** Se reprodujo el salto al mantener pulsada una unidad en horizontal. El borde izquierdo del SVG pasó de 250,75 a 294,25 px antes de mover el dedo. Al abrir la ficha se reducía el marco y el observador de tamaño modificaba la escala. La corrección táctil muestra la ficha al soltar. En [la prueba de regresión](tests/zoom.cjs) se comprueban posición y tamaño del SVG al mantener el dedo y durante dos desplazamientos consecutivos, también con una brigada. El rediseño propuesto también mantendría estable la cámara *después* de soltar y al cambiar de herramienta.

## 2. Qué aprovechar de otros juegos

Se contrastaron manuales, guías e información de los desarrolladores. Cada fila separa el comportamiento documentado de la adaptación propuesta. Las referencias aportan ideas de interacción. Las puntuaciones posteriores son una valoración propia para esta pizarra.

| Referencia y evidencia | Aplicación práctica | Precaución |
| --- | --- | --- |
| [Total War: ROME II · interfaz de batalla](https://r2enc.totalwar.com/en/manual/single-player/0092_enc_page_battle_play_interface/) y [control de unidades](https://r2enc.totalwar.com/en/manual/single-player/0078_enc_page_battle_play_phase_conflict/index.html). Las tarjetas inferiores permiten consultar bajas, seleccionar, centrar y crear grupos. | **Tropas** abre el ejército ordenado por brigadas. Una entrada selecciona, una diana centra. La pieza y su entrada comparten número. | Una hilera permanente de veinte tarjetas consumiría demasiado espacio en el teléfono. Tampoco asignaría una carga al doble toque. |
| [ROME: Total War en iPhone](https://www.feralinteractive.com/en/news/managing-the-battle-ui-in-rome-total-war-for-iphone/?platform=android). La interfaz se retira al trazar y seleccionar. | Mientras se arrastra o se dibuja un río, atenuar controles secundarios sin cambiar las dimensiones de la mesa. | El gesto de dos dedos ya gobierna nuestra cámara. Conservar visible la distancia y una salida de la herramienta. |
| [Company of Heroes en iPad](https://www.feralinteractive.com/en/news/company-of-heroes-for-ipad-the-command-wheel/?platform=ios). Ofrece una rueda contextual mediante pulsación prolongada junto al control convencional. | Probar una rueda voluntaria para girar, medir, consultar perfil y marcar estado. | Mantener el dedo pulsado es parte del movimiento de precisión. Abrir la rueda mediante un botón propio. |
| [Company of Heroes para teléfonos](https://www.feralinteractive.com/en/news/feature-highlight-button-overlay-in-company-of-heroes-for-iphone-and-android/). La asistencia amplía un grupo de botones para elegir con precisión. | Si un toque coincide con varias peanas, ofrecer una lista breve ampliada con nombre, color y brigada. Resaltar la candidata antes de confirmar. | Esta adaptación a peanas es una propuesta nuestra. Activarla solo en toques ambiguos, nunca durante un arrastre directo. |
| [Foundry VTT · Token HUD](https://foundryvtt.com/article/player-orientation/). El menú contextual de una ficha propia reúne estados y acciones sobre la pieza. | Junto a la peana, mostrar identidad, heridas y estado. Desde la ficha se aplican o retiran marcadores. | Respetar propiedad y visibilidad en sala. Dejar despejados frente, esquinas y unidades contiguas. |
| [Roll20 · medición](https://help.roll20.net/hc/en-us/articles/360039674913-Measure-Tool). Distingue la medición al mover, formas geométricas y visibilidad para otros jugadores. | Mostrar **Solo yo / Compartir** junto a la regla o plantilla, con forma y centímetros. Mantener el cálculo del desplazamiento al arrastrar. | Distinguir las plantillas privadas de la previsualización de arrastre que una sala puede compartir. Durante planes secretos se desactiva compartir. |
| [Tabletop Simulator · Line Tool](https://kb.tabletopsimulator.com/game-tools/line-tool/). Permite medir temporalmente mientras se usa la herramienta de manipulación y señalar un punto. | **Medir** desde la unidad y regresar a la selección inicial. Una señal breve muestra al rival qué esquina se está discutiendo. | Mantener el acceso con botón. En web, Tab debe seguir permitiendo navegar entre controles. |
| [Tabletopia · objetos](https://help.tabletopia.com/knowledge-base/actions-with-game-objects/). Las opciones de la rueda dependen del objeto seleccionado. | Una regla ofrece girar y retirar. Una granja ofrece girar y bloquear. Un general ofrece Mando. | No cambiar de sitio la acción de cancelar cuando cambie el objeto. |
| [VASSAL · Movement Trail](https://vassalengine.org/doc/latest/ReferenceManual/MovementTrail.html). Permite mostrar y ocultar la trayectoria previa de una pieza. | **Último movimiento** al seleccionar una tropa para resolver dudas sobre giros y recorrido. | Dibujar solo el trayecto elegido y distinguirlo de una propuesta futura. |
| [Universal Battle 2](https://universalbattle2.com/). Mesa multijugador flexible con arbitraje en manos de los jugadores. | Mantener **Mover** como salida de cualquier ayuda, también con una carga dudosa o un efecto especial. | El arbitraje manual respeta permisos de sala, privacidad y bloqueo del terreno. |

La combinación que mejor encaja es la selección por tarjeta de ROME II, la retirada temporal de la interfaz de ROME para móvil y la medición explícita de Roll20. El detalle decisivo en Warmaster es que **una esquina de la peana puede ser el punto que queremos medir**. Por eso resulta arriesgado rodear la unidad de botones permanentes.

## 3. Cinco opciones puntuadas

Escala de 1 a 10. **Vista** valora cuánto campo queda libre y si se mueve la cámara. **Tacto** valora precisión, alcance del pulgar y conflictos de gestos. **Rapidez** considera las acciones repetidas con ratón y dedo. **Aprendizaje** estima si se pueden encontrar perfil, disparo, magia y cancelación sin instrucciones. **Viabilidad** favorece reutilizar los controles actuales y limitar regresiones. Una nota alta siempre es favorable.

| Diseño | Vista 30 % | Tacto 25 % | Rapidez 20 % | Aprendizaje 15 % | Viabilidad 10 % | Total / 10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Actual, referencia | 5 | 6 | 6 | 7 | 10 | 6,25 |
| **A. Bordes fijos y ficha contextual** | 9 | 9 | 9 | 9 | 7 | **8,80** |
| B. Tarjetas de ejército y panel lateral | 8 | 6 | 9 | 8 | 6 | 7,50 |
| C. Rueda junto a la unidad | 9 | 7 | 6 | 5 | 5 | 6,90 |
| D. Barras actuales plegables | 6 | 8 | 8 | 9 | 9 | 7,65 |
| E. Paletas flotantes personalizables | 8 | 7 | 7 | 7 | 4 | 7,00 |

El total suma cada nota multiplicada por su peso. Es una priorización para elegir qué prototipar. No son resultados de pruebas de usabilidad. A modo de contraste, si la viabilidad pesara el 40 % y el resto de pesos se redujera proporcionalmente, A obtendría 8,20 y D 8,10. Si solo hay tiempo para una intervención pequeña, elegiría D.

| Opción | Cuándo la elegiría | Principal coste o fallo previsible |
| --- | --- | --- |
| A | Una interfaz común para PC, móvil y pantalla completa. | Hay que conservar selección, foco y permisos al cambiar el contenido de la ficha. |
| B | PC con muchas unidades, mandos alejados y tropas idénticas. | Las tarjetas se comprimen en móvil. Adaptaría solo la lista de tropas a A. |
| C | Usuarios habituados a accesos rápidos en tableta. | El dedo puede ocultar la opción y el borde recorta la rueda. Necesita una alternativa visible. |
| D | Mejora incremental rápida. Una fila de acciones abierta cada vez, ajustes secundarios plegados. | Sigue existiendo riesgo de que se recalcule el encuadre al desplegar filas. |
| E | PC ultrapanorámico y jugadores que quieran ordenar sus herramientas. | Una paleta puede tapar el objetivo o quedar fuera al girar el móvil. Requiere restaurar posiciones y ofrecer un restablecimiento. |

## 4. Cómo quedaría la opción A

La pizarra sigue extendiéndose bajo los controles de borde. La zona central queda libre de botones. El espacio de interacción se reserva antes de encajar la vista. Los controles cambian de contenido sin alterar el tamaño del SVG. **Los dibujos son esquemas de distribución** del estudio original. Consulta el tutorial para ver la versión implementada.

### Móvil vertical · ejemplo de 390 × 844

```text
┌─────────────────────────────────────┐
│ R2 · Azul   Disparo ▾   Sala 2/2  ☰ │
│                                     │
│ [↶]                        [Vista]  │
│              Alabarderos            │
│                 ╱│╲                 │
│                26 cm                │
│               ╱  │  ╲               │
│              Ballesteros            │
│                                     │
│ [Mover]      [Medir]        [Dados] │
├─────────────────────────────────────┤
│ Ballesteros · 3/3 · 26 de 30 cm     │
│ [Cancelar] [Opciones] [Tirar 3D6]   │
└─────────────────────────────────────┘
```

- **Cabecera** de 48 px con ronda, equipo, fase y menú. El indicador de sala aparece al conectar. A 320 px combinar ronda y fase en un solo botón. La navegación global puede conservar su fila fuera de pantalla completa.
- **Banda inferior** de unos 104 px con resumen y un máximo de cuatro botones rotulados. Sin selección ofrece **Tropas · Brigada · Marcador · Mesa**. Al seleccionar se reutiliza el mismo espacio. El nombre abre el perfil completo.
- **Accesos sobre la mesa** en los bordes. Mover, Medir y Dados mantienen su lugar y dejan libre el centro. Vista abre **− / encajar / +**, **Rejilla**, **Centrar**, giro y pantalla completa. Si la peana cae bajo un control, permitir desplazarla visualmente hacia el centro moviendo la cámara más allá del borde del escenario.
- **Presupuesto de espacio.** Con 46 px de navegación, 48 de cabecera, 104 de ficha y 48 de accesos quedan 598 px de altura central antes de márgenes y áreas seguras. Es una estimación de diseño. A 320 × 568 quedarían 322 px. Si falta espacio, compactar textos y plegar los accesos secundarios antes de reducir el área táctil.

### Móvil horizontal · ejemplo de 844 × 390

```text
┌──────────────────────────────────────────────────────────┐
│ R2 · Azul · Mando ▾       Sala 2/2         Vista    Menú  │
├─────────┬───────────────────────────────────┬────────────┤
│ Mover   │              Defensor             │ B1 · 3 uds │
│ Medir   │                 ▲                 │ Frente     │
│ Dados   │          18,5 / 20 cm             │ Opciones   │
│ Tropas  │           Atacante                │ Cargar     │
│ Deshacer│                                   │ Cancelar   │
└─────────┴───────────────────────────────────┴────────────┘
```

Aprovechar las columnas ya existentes. Herramientas a la izquierda y ficha de acción a la derecha, de unos 144–168 px. Sustituir su contenido al preparar una carga. Evitar una cuarta fila bajo la mesa. Con 37 px de navegación y 48 de turno quedarían 305 px de altura antes de márgenes. En 568 × 320 reducir los accesos laterales a los tres más usados y abrir el resto con **Más**.

### PC o tableta ancha

```text
┌────────────────────────────────────────────────────────────────────┐
│ Partida    R2 · Azul    Mando ▾    Ruptura 3/8    Sala 4/4   Turno │
├──────────┬───────────────────────────────────────────┬─────────────┤
│ Mover    │                                           │ B2 · Azul   │
│ Medir    │        ┌─────┐  ┌─────┐  ┌─────┐         │ 3 unidades  │
│ Brigada  │        └─────┘  └─────┘  └─────┘         │ Dar orden   │
│ Marcas   │                                           │ Formación   │
│ Dados    │                                           │ Separar     │
│ Mesa     │ [↶] [↷]                [−] [200 %] [+]    │ Perfiles    │
├──────────┴───────────────────────────────────────────┴─────────────┤
│ Tropas ▸   B1 · Lanceros    B2 · Arqueros    General    Reservas    │
└────────────────────────────────────────────────────────────────────┘
```

Usar la columna derecha ya disponible para la ficha, en lugar de sumar un formulario sobre el mapa. El escenario, la música, la exportación y la conexión quedan en paneles secundarios. La banda de tropas es opcional, plegada al iniciar. Con teclado, Escape vuelve un nivel, la tecla Enter activa el botón enfocado y Tab recorre los controles. Los atajos de juego solo funcionan con foco en la mesa, fuera de campos de texto.

### Dónde encontrar cada función

| Siempre a mano | Con una pieza o un modo activo | Bajo demanda |
| --- | --- | --- |
| Mover, Medir, Dados, Deshacer, fase y conexión | Perfil, Mando, Disparar, Magia, Carga, Formación, estado, cancelar | **Vista** incluye zoom, rejilla, captura y pantalla completa. |
| Ronda y equipo activo | Avisos de ruptura, orden pendiente, reacción del rival | **Partida** incluye bajas, objetivos, registro, informe y pasar turno con confirmación. |
| Acceso al menú principal | En preparación, Crear brigada, guía y Comenzar batalla. Durante el turno de la máquina, Pausa y Paso. | **Mesa** incluye terreno, bloqueo, reglas fijas, paisaje y escenario. **Archivo** incluye sesión, guardar e importar. |

En pantalla completa se oculta la navegación exterior y se conservan los mismos accesos de juego, la salida de pantalla completa y los avisos de sala. Al cerrar un panel se recupera el foco anterior.

## 5. Qué ocurre en cada jugada

| Situación | Lo que se ve y se hace | Protección ante errores |
| --- | --- | --- |
| Mover una tropa | Arrastrar directamente. Sobre la línea aparece «21 / 20 cm · excedido». Al soltar se muestra la ficha. | Verde y rojo se acompañan de texto y estilos de línea. La ayuda avisa y permite resolver la jugada a mano. |
| Seleccionar una unidad | Nombre, ataque, impactos, armadura, peanas y puntos. Tocar el nombre abre el resto del perfil. | Cuando no quepa, usar dos líneas. En brigada mostrar «B2 · 3 unidades» y el nombre de la unidad tocada. |
| Disparar | Unidad → Disparar → objetivo → Tirar. Mostrar alcance, cobertura, peanas y dados antes de lanzar. Ofrecer armadura al defensor. | Permitir cambiar de blanco antes de tirar. La tirada confirmada se conserva. Deshacer movimiento no vuelve a tirar. |
| Magia | Lanzador → Magia → hechizo → objetivo → Lanzar. Mostrar dificultad, alcance, forma y duración. Dibujar origen y dirección en un rayo, centro y radio en un área. | No repetir el selector de ejército si ya se conoce. Mantener acceso a excepciones manuales desde **Más**. Dispersión y daño aparecen como pasos separados. |
| Carga o iniciativa | Unidad → Carga → objetivo. Frente, ángulo, distancia y contacto propuesto en el mapa. **Cargar** ejecuta la propuesta válida. | Si falla, mostrar una razón concreta, **Opciones** y **Mover**. Avisar antes de separar una unidad de su brigada. Distinguir orden, iniciativa y evasión. |
| Brigada | Brigada → tocar 2–4 tropas → Agrupar. Contador 2/4 y contornos. Después, Dar orden, Formación, Separar y Más. | Formación ofrece línea, filas y columna con vista previa. Distinguir separar una tropa de disolver todo el grupo. |
| Medida, marcador o terreno | Regla y plantilla con centímetros. Las fichas de estado permiten girar o retirar. Candado visible al editar el terreno. | No mover una granja bloqueada al intentar desplazar la cámara. Ofrecer deshacer o confirmar si la eliminación es permanente. |
| Sala, planes y turno | Un aviso compacto muestra «Rojo debe tirar armadura» o «Esperando confirmación». El propietario recibe la acción. | No cambiar la cámara del otro jugador. **Dar paso al aliado** y **Pasar turno** tendrán textos y confirmaciones distintos. Ocultar planes ajenos también en Tropas y capturas. |
| Solo | Durante el despliegue, atajos a brigada y formación. Al empezar, sustituirlos por controles del turno y acceso al registro. | Mantener ocultos los controles innecesarios de la máquina durante la preparación. El jugador decide cuándo empieza el primer turno. |

**Regla de interacción.** Un toque selecciona. Un arrastre mueve. Un segundo dedo cancela la intención de movimiento y controla la cámara. Elegir un objetivo prepara la acción. Solo el botón rotulado ejecuta una carga, tirada o cambio de turno. Al perder la conexión, mantener la última acción confirmada a la vista antes de ofrecer repetir.

## 6. Legibilidad, tacto y accesibilidad

- Usar las superficies oscuras y el dorado actuales. Reservar el dorado intenso para la acción principal y marcar la herramienta activa con borde y texto. Una placa de fondo opaco mantiene legibles las cifras sobre nieve, bosque y lava.
- Probar objetivos táctiles de **48 × 48 píxeles CSS**, con separación de 8 px cuando quepa. A 320 px se pueden repartir cuatro botones de 68 px con tres huecos de 8 y márgenes de 12. Usar etiquetas breves en ambos idiomas. La [guía de Android](https://support.google.com/accessibility/android/answer/7101858?hl=en-GB) recomienda 48 dp en su plataforma. Los 48 px CSS son una decisión de este proyecto, con unidades distintas.
- Comprobar el criterio AA de [WCAG 2.2 sobre tamaño de objetivo, alternativas al arrastre y foco visible](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/). El criterio de tamaño establece 24 × 24 px CSS con excepciones. Ofrecer selección desde **Tropas**, movimiento por origen y destino, y ajuste numérico de distancia y giro. No depender de acertar en una peana de 14 px.
- Mantener botones de zoom además de la rueda y la pinza, siguiendo la [guía de gestos de puntero del W3C](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html). Probar con una mano y con los controles a izquierda y derecha.
- Respetar indicadores de inicio, bordes redondeados y cámaras frontales, especialmente en horizontal. [Apple muestra cómo distribuir controles de juego sin cubrir la zona jugable](https://developer.apple.com/videos/play/wwdc2026/358/). Probar con teclado virtual abierto y con texto ampliado.
- Al apuntar, el dibujo de distancia se aparta de la punta del dedo. Los adornos y etiquetas dejan pasar el toque al tablero. El menú se abre con un botón identificable. Ninguna acción esencial dependerá de pulsación larga, doble toque o pasar el ratón por encima.

## 7. Plan original y validación pendiente

**Actualización del plan.** Se ha implementado A y se conserva la interfaz clásica como alternativa. D sigue como propuesta. Para la prueba con personas, comparar Táctica con Clásica usando la misma partida.

| Hito propuesto | Entrega | Criterio para avanzar |
| --- | --- | --- |
| 1. Comparar | Dos prototipos aislados de selección, disparo, magia y carga para móvil vertical, horizontal y portátil. Misma partida, mismos textos y unidades. | Elegir el diseño con menos errores y mejor visibilidad. Si empatan, preferir D por coste. |
| 2. Validar la cámara | En el diseño elegido, mantener fijo el marco de referencia. Reciclar los controles existentes en los bordes. | Cambiar de selección o herramienta no mueve el punto de referencia más de 1 px ni cambia los píxeles por centímetro. Solo una acción explícita de cámara puede cambiar el encuadre durante una jugada. |
| 3. Completar la partida | Añadir brigadas, marcador, terreno, perfiles, Solo, reacciones, estados de sala y traducción. | Terminar un turno completo y repetir en sala sin perder funciones, revelar planes ni duplicar tiradas. |
| 4. Probar y decidir publicación | Preferencia local para alternar interfaz actual y nueva durante la evaluación. Revisión en dispositivos reales y caché sin red. | Aceptar resultados antes de cambiar el valor por defecto. Poder volver a la interfaz anterior conservando la partida. |

### Prueba práctica sugerida

Probar con seis personas, tres que conozcan Warmaster y tres que apenas hayan usado la pizarra. Alternar el orden de Táctica y Clásica. Usar una partida con dos brigadas, unidades iguales en contacto, un mago, un general, un bosque y un objetivo cerca de un borde. Repetir un caso sobre nieve y otro en inglés. Es una prueba para detectar problemas, sin pretensión de significación estadística.

1. Localizar un tirador entre dos unidades iguales, consultar su armadura y disparar al enemigo señalado.
2. Formar una brigada de tres, ponerla en columna, dar una orden, separar la primera unidad y deshacer un movimiento.
3. Revisar una carga por el flanco, cancelarla y resolver una excepción con movimiento manual.
4. Cambiar de rayo a área, medir sin compartir, mostrar la plantilla al rival y resolver una dispersión.
5. Con el tablero ampliado, tocar una unidad junto a cada esquina, moverla y añadir un segundo dedo antes de soltar. Repetir con vista girada y con el terreno bloqueado.
6. En sala, distinguir quién actúa, responder a una tirada y dar paso al aliado sin pasar el turno del equipo. En Solo, desplegar antes de que abra la máquina.

| Métrica propuesta | Umbral inicial |
| --- | --- |
| Superficie libre para interactuar, descontando controles superpuestos | Al menos 60 % en 390 × 844 y 1366 × 768, y 50 % en 320 × 568 y 844 × 390, durante selección, puntería y movimiento. Registrar aparte cuánto ocupa el terreno dibujado. |
| Estabilidad al elegir una acción | Variación máxima de 1 px en el punto de referencia. Medir también al 300 % y 600 %. |
| Encontrar el perfil y la acción del tirador | Al menos 5 de 6 participantes sin instrucciones. Disparo ordinario en cuatro pulsaciones desde reposo, sin contar ajustes opcionales ni la defensa rival. |
| Errores críticos | Cero movimientos al hacer pinza, turnos pasados por error, dados duplicados y planes revelados antes de tiempo. |
| Comodidad | Registrar tiempo, toques fallidos y retrocesos por tarea. Pedir una nota del 1 al 5 y anotar qué tapaba la jugada. Objetivo de mediana igual o superior a 4. |

### Impacto técnico previsto

- En [index.html](index.html) y [css/styles.css](css/styles.css), reorganizar `#matchbar`, `#unit-strip`, `#brigade-bar`, opciones y `#dock` en espacios estables. Una sola instancia de cada control evita duplicar eventos, identificadores y diálogos.
- En [js/app.js](js/app.js) y [js/tools.js](js/tools.js), separar la geometría de cámara de la altura de los formularios. Mantener el tablero en cm. La selección temporal y la cámara siguen siendo locales. Una rotación física de pantalla o un cambio de tamaño de ventana requiere recalcular y conservar el centro.
- Reutilizar [js/match.js](js/match.js), [js/brigades.js](js/brigades.js), [js/solo-ui.js](js/solo-ui.js) y [js/online.js](js/online.js) para las acciones y permisos. La propuesta no requiere servidor nuevo, cambios del protocolo o migrar partidas.
- Ampliar las pruebas de [zoom](tests/zoom.cjs), [disparo y magia](tests/shooting.cjs), [brigadas](tests/brigades.cjs), [Solo](tests/solo.cjs), [duelo](tests/duel.cjs) y [aliados](tests/allies.cjs). Verificar Safari en iPhone, Chrome en Android, ratón, teclado, pantalla completa, vistas giradas, PNG sin controles, actualización de caché y GitHub Pages.

**Qué dejaría para después.** Minimapa permanente, paletas arrastrables, rueda configurable y animaciones de apertura. Primero merece la pena demostrar que se puede seleccionar, apuntar, cancelar y volver a mover sin perder de vista las peanas.
