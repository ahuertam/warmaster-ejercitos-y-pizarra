# Tu primera partida en Warmaster

[English](TUTORIAL.en.md) · [Disparo y magia](#disparar-y-lanzar-magia) · [Preparar la mesa](#preparar-la-mesa) · [Dibujar un río](#dibujar-un-río-o-un-camino) · [Desplegar en Solo](#desplegar-en-solo) · [Conectar a dos jugadores](#conectar-a-dos-jugadores) · [Jugar un turno](#jugar-un-turno) · [Guardar y volver](#guardar-y-volver)

Puedes jugar en una sola pantalla desde [GitHub Pages](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/) o abriendo `index.html` en el PC. Si vais a jugar desde **dos dispositivos por wifi**, arrancad primero [el servidor local](#conectar-a-dos-jugadores) y preparad la partida en la dirección que aparece en el terminal. Cada dirección web tiene su propio almacenamiento.

## Ver el tutorial
En **Ayuda → Ver vídeo** puedes saltar directamente al capítulo que te interesa. Con **Guía paso a paso** pasarás a la captura y al texto del mismo capítulo. **Ver este capítulo** vuelve a la demostración. Las descargas de vídeo y de subtítulos corresponden al idioma de la bandera.

- [Castellano](../assets/tutorial/warmaster.mp4) · [Subtítulos](../assets/tutorial/warmaster.srt)
- [English](../assets/tutorial/warmaster-en.mp4) · [Subtitles](../assets/tutorial/warmaster-en.srt)
- [Português de Portugal](../assets/tutorial/warmaster-pt.mp4) · [Legendas](../assets/tutorial/warmaster-pt.srt)

El capítulo 14 explica cómo invitar al rival. Comienza en 6:33 en español e inglés y en 6:37 en portugués. No aparecen direcciones ni códigos de invitación reales.

## Asistente de partida

Actívalo en **⚙ Opciones → Asistente de partida**. Empieza apagado y solo cambia en ese navegador. Puedes desactivarlo en plena batalla. El rival elige su propia configuración. Los movimientos manuales y las herramientas habituales siguen disponibles en ambos casos.

- El número sobre **Partida** cuenta las tiradas por resolver de la fase actual. Abre el panel, pulsa **Localizar** para ver el blanco o elige la armadura correspondiente. Si hay varias salvas sobre esa unidad, resuelve primero sus armaduras para revisar el retroceso conjunto.
- **Resuelto en mesa** cierra todas las acciones pendientes de ese blanco en la fase y añade una nota. Úsalo si ya tiraste los dados físicos. Las bajas y el desplazamiento quedan en tus manos. Al salir de la fase puedes continuar con asuntos pendientes. Pasar turno cierra la fase anterior.
- En **Cargas → Opciones**, cada número indica una peana, su recorrido y el margen que queda. Pulsa una fila para destacar el camino en la mesa. Al arrastrar una brigada con distintos márgenes aparece la unidad que limita el avance.
- En **Solo**, pausa la acción o abre **Registro de la máquina**. Despliega **¿Por qué esta acción?** en una orden o carga. La prioridad táctica compara opciones dentro de esa decisión. El porcentaje indica la probabilidad de superar la orden.

| Dos armaduras sobre la misma unidad | Recorridos de una carga |
| --- | --- |
| ![Armaduras a 5+ y 6+](capturas/asistente.png) | ![Márgenes por peana](capturas/margen-carga.png) |

**Recuperar mesa anterior.** En Archivo puedes revisar la fecha, la ronda y las piezas de la copia local antes de abrirla. Se conserva una copia por modo, Pizarra y Solo. Vaciar, importar o sustituir el escenario puede renovar esa copia. La recuperación pausa el informe actual. Para conservar varias versiones usa Guardar o Exportar JSON. La copia de recuperación no se crea en una sala.

**A toda costa.** En **Mesa → Escenarios** elige la partida pequeña si corresponde, pulsa **A toda costa** y aplica el escenario. Puedes recolocar los dos marcadores y añadir escenografía. A partir de la tercera ronda, al pasar cada turno se calcula el control de ambos bandos a 5 cm. Los voladores solo disputan. En **Partida → A toda costa**, toca una bandera del historial para cambiar su propietario entre neutral, azul y rojo. En sala corrige el anfitrión con la aprobación correspondiente. Los puntos anteriores se conservan al cambiar el control. Consulta [las condiciones del escenario](https://warmaster.info/en/revolution/rules/battlefields).

## Misiones de aprendizaje

Abre **Ayuda → Misiones de aprendizaje** desde cualquier pestaña. También puedes entrar por **Pizarra → Mesa → Escenarios** o al crear una partida en **Solo**. Elige la misión que te interese. Todas están disponibles desde el principio.

![Selector de las ocho misiones de aprendizaje](capturas/misiones.png)

1. Llevas el bando azul. El triángulo dorado señala el frente de cada unidad. Toca una letra en el mapa o pulsa el botón correspondiente. Si te atascas, pulsa **Ver pista**. Puedes volver a intentarlo sin perder el progreso.
2. Al acertar verás el resultado en el mapa y la explicación. Los dados de ejemplo están fijados para que puedas reproducir la misma jugada. **Siguiente paso** continúa la situación.
3. En cuatro ejercicios aparece un deslizador tras acertar. Arrástralo o usa las flechas del teclado para probar otra posición. **Volver a la solución** restablece el ejemplo. La siguiente decisión parte siempre de la solución original.
4. **Reiniciar** vuelve al primer paso de esa misión. **Misiones** abre el índice. El navegador recuerda las misiones superadas. Al cerrar el diálogo vuelves a la pantalla anterior, sin alterar la partida, el registro ni la sala.
5. Tras acertar, pulsa **Practicar en mesa** para ensayar la posición inicial con las herramientas reales. **Repetir** repone las piezas. **Volver a la misión** cierra la práctica temporal y recupera el ejercicio. En una sala, la partida compartida sigue en marcha mientras practicas.
6. Si quieres conservar la posición inicial para otro día, descarga **Posición inicial · JSON**. Guarda primero tu partida y abre el archivo desde **Pizarra → Archivo → Importar JSON**. La copia contiene el terreno y los perfiles del ejercicio. La guía y las respuestas se quedan en Misiones.

| Misión | Qué se practica | Reglas de referencia |
|---|---|---|
| Salva los cañones | Distinguir al enemigo más cercano del más cercano visible y decidir cómo evadir | [Iniciativa](https://warmaster.info/en/revolution/rules/command) y [movimiento](https://warmaster.info/en/revolution/rules/movement) |
| Una sola voz | Formar una brigada, medir desde el general y repetir una orden con Planes de batalla activado | [Mando](https://warmaster.info/en/revolution/rules/command) |
| El costado expuesto | Identificar la peana de referencia y comparar frente, flanco y retaguardia | [Cargas](https://warmaster.info/en/revolution/rules/movement) |
| Regreso a la cresta | Acercar las águilas a su general y volver a medir el alcance de mando | [Voladores](https://warmaster.info/en/revolution/rules/flying-units) |
| La colina bajo fuego | Elegir blanco y resolver retroceso y confusión contra infantería defendida | [Disparo](https://warmaster.info/en/revolution/rules/shooting) |
| Entre dos fuegos | Cambiar el ángulo de Bola de fuego y descubrir a quién alcanza | [Hechizos del Imperio](https://warmaster.info/en/revolution/armies/empire) |
| La segunda línea | Alinear apoyos y calcular cuánto se retira el perdedor | [Combate](https://warmaster.info/en/revolution/rules/combat) |
| La última bandera | Calcular la ruptura contando las unidades reducidas a una peana | [Fin de la batalla](https://warmaster.info/en/revolution/rules/end-of-the-battle) |

![Elige el borde que atacan los caballeros según su posición inicial](capturas/mision-flanco.png)

**Repite la carga en la pizarra.** Importa la posición inicial de *El costado expuesto*. En **Cargas**, selecciona primero los caballeros azules y después los orcos. Comprueba los 20 cm hasta el flanco, pulsa **Cargar** y usa **Deshacer** para repetir la maniobra. También puedes mover las unidades a mano.

**Lee las bajas.** En *La segunda línea*, la cruz señala la peana de alabarderos retirada. Cuenta los tres apoyos antes de retirar la baja. Azul gana 5 a 3, pero los orcos solo reciben dos impactos y retroceden 2 cm.

![La línea azul pierde una peana y gana el combate por dos puntos](capturas/mision-apoyos.png)

**Prueba de fuego amigo.** En Entre dos fuegos, resuelve el primer paso y mueve el deslizador hacia la izquierda. Observa qué peanas quedan resaltadas. A −37° el rayo cruza una unidad azul y otra roja. A 0° pasa entre ellas. A 37° atraviesa dos enemigas.

## Elegir la interfaz

Abre **⚙ Opciones → Interfaz de la pizarra**. La vista inicial es **Táctica · controles en los bordes**. Elige **Clásica · barras originales** para recuperar la distribución de las capturas antiguas de esta guía. El cambio es inmediato y conserva la selección y el objetivo. La preferencia se guarda en el navegador de cada jugador. En pantalla completa encontrarás el engranaje en la barra de la mesa.

### Seleccionar y mover en móvil

Toca una unidad para consultar sus valores. Pulsa su nombre para abrir el perfil completo o **⌃** para ampliar las acciones. En vertical la ficha está debajo del tablero. Al girar el móvil se desplaza a la derecha.

<img src="capturas/hud-movil.png" width="300" alt="Al seleccionar Ballesteros aparecen su perfil, puntos y los botones Disparar, Magia y Colocar.">

- **Unidades** permite buscar por nombre, color o brigada, por ejemplo `B1`. Toca la diana para centrar la cámara sin cambiar la selección. En **Mover**, si tocas el hueco entre dos peanas cercanas, las flechas de la lista indican en qué dirección queda cada una.
- Si estás trazando un río o una carretera, elegir una unidad desde **Unidades** centra la cámara y conserva los puntos. Con **Medir** puedes elegir dos unidades en la lista para medir de centro a centro.
- Arrastra con un dedo para mover. El aviso de distancia cambia de verde a rojo al superar el paso ordinario. La decisión sigue siendo tuya. Usa dos dedos para desplazar o ampliar la vista.
- Para un movimiento preciso, pulsa **Colocar**. Introduce los centímetros horizontales y verticales, o pulsa **Elegir destino en mesa** y toca el nuevo centro. Revisa la distancia y confirma con **Mover**. Por ejemplo, con 5 horizontal y −2 vertical la pieza se mueve 5 cm a tu derecha y 2 cm hacia arriba. Si pertenece a una brigada, se desplaza el grupo. Puedes cancelar antes de confirmar o deshacer después.

### Jugar en PC

Elige una herramienta a la izquierda y revisa sus opciones a la derecha. Por ejemplo, selecciona una unidad, pulsa **Cargas** y señala el objetivo. Revisa la distancia y el ángulo antes de pulsar **Cargar**. Para salir sin ejecutar la carga, vuelve a **Mover**.

![Vista táctica de PC con la dirección de la carga, la distancia y el botón Cargar](capturas/hud-pc.png)

En una sala, al completar una medida o preparar una plantilla de hechizo, pulsa **Compartir** para mostrar el trazado unos segundos a los demás. Durante la planificación secreta esa opción permanece oculta.

## Cambiar el idioma

La bandera muestra el idioma actual. Pulsa la bandera o abre **Opciones → Cambiar idioma** y elige **Español**, **English** o **Português (Portugal)**. En pantallas pequeñas aparece solo la bandera. En el teclado, llega hasta ella con Tab y pulsa Intro.

- Al abrir la app se elige el primer idioma compatible de la lista del navegador. Se admiten español, inglés y portugués de Portugal, también para variantes regionales como es-MX, en-GB y pt-BR. Si ninguno coincide, se usa español.
- La elección manual tiene prioridad y se recuerda en ese navegador y dirección si se pueden guardar preferencias. Para seguir otra vez los cambios del dispositivo elige **Usar idioma del navegador**. La detección funciona sin red.
- Puedes cambiar de idioma con una lista a medio hacer o con piezas desplegadas. El catálogo busca también en el idioma seleccionado. En portugués, **Alabardeiros**, **Alabarderos** y **Halberdiers** llevan al mismo perfil.
- En una partida compartida cada persona elige su idioma. **Pizarra → Archivo → Jugar en línea** se llama **Tabletop → Files → Play online**. Para invitar usa **Crear sesión → Copiar enlace** o **Create session → Copy link**.
- Cada informe mantiene el idioma con el que empezó. Para iniciar otro en un idioma distinto, descarga antes el anterior y pulsa **Nuevo registro** o **New log**. Las notas, los nombres personalizados y los textos ya registrados se conservan.

![Catálogo en inglés con el nombre de la lista intacto](capturas/idioma.png)

## Preparar la mesa

Apunta a una peana y gira la rueda para ampliar esa zona. En móvil, apoya dos dedos sobre la mesa, sepáralos para acercar y júntalos para alejar. Mueve los dos a la vez para desplazar la vista. El porcentaje de zoom (100–600 %) vuelve a encajar la mesa al pulsarlo. No cambia la distancia entre piezas ni la vista de tu rival.

1. En **Ejércitos** elige la facción y el límite de puntos. Para una prueba rápida, pulsa **Añadir mínimos** si aparece. Usa los botones de las unidades para completar la lista. Revisa los avisos y asigna las mejoras a sus portadores.
2. Pulsa **Desplegar**, elige el aspecto de las fichas y pulsa **Azul** o **Rojo**. Esto sustituye las unidades de ese bando. En una sola pantalla, repite el proceso para el otro. En sala, cada persona prepara su lista y despliega en su propio bando.
3. Puedes mover las tropas a mano desde el primer momento. Si queréis alternar el despliegue, activad la casilla de la guía o abrid después **Mesa → Guía de despliegue**.

![Lista del Imperio con los mínimos añadidos y el botón Desplegar](capturas/ejercito.png)

![Elección de miniaturas, bando y guía de despliegue](capturas/desplegar.png)

En **Pizarra**, el panel está a la derecha en PC. En móvil se abre tocando **Mesa**, **Pieza**, **Dados** o **Archivo**. Ciérralo con la cruz para volver a ver el tablero.

### Probar una mesa ya montada

Abre **Mesa**, activa **Escenografía cenital en mi vista** y entra en **Escenarios → La vega del puente → Aplicar escenario**. Verás dos granjas, un camino con un ramal, un puente y un río. Al aplicar un escenario se sustituyen el terreno y las dimensiones. Las unidades se conservan y se ajustan al espacio. Guarda antes cualquier diseño que quieras conservar.

![Vista previa y botones para importar, aplicar y exportar el escenario](capturas/escenario.png)

![La vega del puente en PC con miniaturas azules y la rejilla desactivada](capturas/mesa.png)

### Asedios

1. En **Ejércitos → Mi lista → Preparar asedio** selecciona el escenario y el rol. Usa **Cargar ejemplo** para empezar con 2.000 puntos o añade material a tus tropas. Toca una compra para cambiar su destino. El número de cada sección en la primera línea de AS01 corresponde al ejemplo defensor. Al retirar un portador, la compra se queda sin asignar.
2. En **La atalaya** selecciona cada integrante de la guarnición. **En la torre ×3** añade el doble del coste que ya figura en tropas. **A 20 cm** solo lo incluye en el límite del 25 %. El ejemplo gasta 495 de 500 incluyendo aceite. Los avisos de cupos y gasto permiten acordar excepciones.
3. Pulsa **Aplicar** y **Guardar lista**. Para duplicar una lista de asedio guardada elige **Aplicar en una copia** y guárdala con otro nombre. En móvil se recupera desde **Opciones → Mis listas**. Cerrar el diálogo sin aplicar descarta el borrador. El JSON de lista incluye las poternas secretas, evita compartirlo con el rival.
4. Abre **Pizarra → Mesa → Escenarios → Asedios** y aplica [A la brecha](../escenarios/as01-brecha.json) o [La atalaya](../escenarios/as02-atalaya.json). Despliega desde cada lista y coloca las tropas a mano. La plantilla propone ataque azul desde la izquierda y defensa roja. La guía campal, si se activa, sustituye las franjas. Si mueves los muros, comprueba las distancias con **Medir**.
5. Con **Mesa → ＋ Sección** añade tramos, gíralos o duplícalos y bloquea la escenografía. El mapa guarda las secciones públicas. Las compras no se colocan solas. La defensa de la brecha y la guarnición de la atalaya se excluyen del recuento de ruptura al desplegar sus listas. Para volver a una batalla normal, usa **Volver a lista campal**, cambia de mapa y vuelve a desplegar ambos bandos.
6. Resolved puertas, ocupación, daños, socorro y victoria a mano con la [hoja de compras](asedios/COMPRAS.md). El marcador muestra los PV de mesa y respeta la rendición. Usa las notas del informe para registrar el desenlace. No hay automatización de asedios en salas ni contra la máquina.

| Guarnición en móvil | Mapas de asedio |
| --- | --- |
| <img src="capturas/asedio-lista.png" width="240" alt="Guarnición de 495 puntos"> | <img src="capturas/asedio-mapas.png" width="240" alt="Vista previa de la brecha"> |

### Batallas WM

En **Pizarra → Mesa → Escenarios**, abre **Batallas WM**, toca un mapa y pulsa **Aplicar escenario**. Desbloquea el candado si está desactivado el botón. Para volver a los 18 mapas originales pulsa **Originales**. El desplegable con el nombre de la batalla, en **Mesa**, recuerda cómo preparar las fuerzas y resolver los objetivos.

Se han reconstruido los croquis en una mesa de **180 × 120 cm**. Las medidas y posiciones sin cota en los documentos son aproximaciones. Puedes mover, girar, duplicar o retirar el terreno. Guarda tus cambios con **Exportar mi terreno**. La partida y el escenario conservan la referencia WM aunque les cambies el nombre.

| Plano de referencia | Preparación |
| --- | --- |
| **WM02 · Cabaña Solitaria**, pág. 2 | La cabaña está en el centro, con Kislev al norte y Caos al sur. Acordad puntos y duración antes de empezar. Para decidir la victoria medid desde la peana más próxima hasta la cabaña. |
| **WM04 · Montfort**, pág. 1 | Las casas siguen el plano del escenario. Los orcos llegan por la izquierda y los bretonianos defienden la muralla a la derecha. Colocad a mano las guarniciones que queráis desplegar en las casas. |
| **WM06 · Bockenhof**, pág. 1 | Usamos el castillo Totsmann como torre del hechicero, según la nota del traductor de la pág. 4. El círculo de 20 cm orienta la colocación desde el centro del castillo. La atalaya está al noroeste. El escenario original es multijugador. En sala repartid los ejércitos entre los dos bandos y acordad el orden de entrada. |
| **WM10 · Schron Grabbern**, pág. 2 | Hay 60 cm entre las zonas, como muestra el plano. El texto da otra referencia, 50 cm entre la loma y el arroyo. Si usáis esta medida, ajustad por separado la posición del arroyo y la del puente. Colocad los cañones en el reducto. |
| **WM11 · Mittlenberg**, pág. 2 | Preparad el orden de marcha fuera de la mesa y acordad la entrada de refuerzos. Al terminar el primer día exportad la partida antes de aplicar las recuperaciones del segundo. |

| Selector móvil | Cabaña Solitaria |
| --- | --- |
| <img src="capturas/wm-mobile.png" width="180" alt="Selector de batallas en móvil"> | ![Mapa de Cabaña Solitaria](capturas/WM02.png) |
| **Montfort** | **Bockenhof** |
| ![Mapa de Montfort](capturas/WM04.png) | ![Mapa de Bockenhof](capturas/WM06.png) |
| **Schron Grabbern** | **Mittlenberg** |
| ![Mapa de Schron Grabbern](capturas/WM10.png) | ![Mapa de Mittlenberg](capturas/WM11.png) |

Para seguir el croquis, aplicad el escenario **antes de desplegar** y usad el movimiento manual. En Montfort y Schron Grabbern las nuevas tropas se orientan de izquierda a derecha o viceversa. Si ya hay tropas desplegadas, se conservan y podéis recolocarlas. La guía de despliegue genérica, si se activa, sustituye las zonas del croquis por franjas superior e inferior. Las listas, los refuerzos, los efectos especiales y la victoria se resuelven entre jugadores.

### Personalizar el aspecto

- **Rejilla** junto al zoom quita o recupera los cuadros de 10 cm. Las franjas de despliegue permanecen visibles.
- **Mesa → Aspecto de las fichas** permite combinar fichas clásicas, miniaturas y miniaturas con nombre. Para cambiar una sola, toca la unidad y abre **Pieza → Aspecto** o **Elegir miniatura**.
- Para distinguir los mandos, busca el estandarte del general o el aura del lanzador. Al equipar una montura, el jinete conserva sus rasgos. En **Mesa → Galería** puedes alternar las dos series de dibujo. [Comparar figuras por ejército](MINIATURAS.md#personajes-por-ejército).
- **Mesa → Paisaje** cambia el suelo. **Fondo** permite elegir otro color. La flecha contigua recupera el color del paisaje. Para volver al verde inicial elige **Pradera**.
- **Escenografía cenital en mi vista** añade texturas y detalles a los elementos. Desmárcala para volver al dibujo sencillo, conservando el color y todas las posiciones. Las miniaturas tienen su propio selector.

En sala se comparten el paisaje, el color, la rejilla y la posición de las piezas. Cada persona decide si quiere ver los detalles cenitales y las miniaturas. El anfitrión elige el paisaje con la escenografía desbloqueada.

| Vista sencilla | Caverna |
| --- | --- |
| ![Fichas de terreno con rótulos](capturas/sencillo.png) | ![Suelo de roca y cristales](capturas/caverna.png) |
| **Desierto** | **Volcánico** |
| ![Suelo de arena](capturas/desierto.png) | ![Suelo de roca volcánica](capturas/volcan.png) |

### Colocar casas, cultivos y puentes

Esta lámina muestra los 27 elementos específicos, la ficha genérica **Otro** y los seis trazados. Las piezas se han ampliado por separado para ver los detalles. En la mesa conservan sus medidas en centímetros.

![Escenografía cenital con ejemplos sobre fondos claros y oscuros](capturas/escenografia.png)

En **Mesa → Añadir piezas**, abre el selector de escenografía y elige **Casa**, **Granja**, **Huerto**, **Trigal**, **Puente** u otro elemento. Pulsa **＋ Escenografía**. Aparece en el centro. Arrástralo con **Mover** y abre **Pieza** para ajustar tamaño, forma, color y giro. Para construir un pueblo usa **Duplicar** y separa las copias.

Coloca un puente sobre el río y gíralo hasta alinearlo con el camino. El puente se dibuja por encima del agua. Acordad con el rival dónde se puede cruzar y cómo se resuelven los avisos de terreno. Un puente dibujado no abre automáticamente un paso en el cálculo de las cargas.

### Acordar cómo se juega un terreno

Con la escenografía desbloqueada, selecciona una pieza. En **Pieza → Reglas del terreno**, elige **Según el dibujo** para mantener la regla habitual o aplica otro tipo. Por ejemplo, una granja puede representar terreno abierto o un edificio aislado. Lee el resumen de acceso, visión y modificadores. La casilla **Terreno infranqueable** sigue teniendo prioridad para el acceso. El acuerdo se guarda con el escenario y con la batalla.

Para un pantano, elegid **Pantano** si seguís las [aclaraciones](https://warmaster.info/en/revolution/rules/questions-and-answers) o **Pantano (tabla)** para admitir también caballería y monstruos según la [tabla de movimiento](https://warmaster.info/en/revolution/rules/movement). Para un **Vado**, coloca una pieza sobre el cauce y dale ese tratamiento. Comprueba que cubre todo el ancho del cruce. Revisad a mano los pasos oblicuos y las curvas.

## Jugar una batalla legendaria

En **Pizarra → Mesa → Escenarios → Legendarias**, elige una de las [cuatro batallas](BATALLAS.md). Usa **Aplicar escenario** para conservar tus tropas. Si prefieres las listas preparadas, guarda antes la mesa, pulsa **Nueva partida con ejércitos** y confirma. Para compartirla, crea la sala después de preparar la batalla. También puedes buscar su código LF en **Solo → Desafío**.

Activa **Escenografía cenital en mi vista**. Desbloquea el terreno y selecciona, por ejemplo, un bosque. En **Pieza → Diseño cenital** elige **Pinar nevado**. El bosque mantiene sus medidas y sus reglas. Al desactivar la vista cenital vuelves al modo sencillo sin perder la elección.

![Puertas de Kislev con el cruce ante la puerta](capturas/LF03.png)

## Dibujar un río o un camino

1. Desbloquea el candado de la pizarra. En **Mesa → Añadir piezas** elige **Río**, **Carretera** o **Muro**. Para una sola pieza rectangular basta **＋ Tramo recto**.
2. Pulsa **Trazar en la mesa** y toca el inicio y cada cambio de dirección. Dos puntos bastan para un tramo. Los segmentos se unen en una sola pieza. Para ver mejor una curva, acerca el zoom y añade puntos más juntos.
3. La flecha **↶** retira el último punto. **✕** cancela la edición completa y deja intacto el trazado anterior. Pulsa **Terminar** para guardarlo.
4. Selecciona la línea y abre **Pieza**. Puedes cambiar el grosor entre 2 y 12 cm o pulsar **Continuar o corregir trazado** para prolongar el último extremo. Arrastra un punto para corregir una curva. Activa **Ajustar** para unir un extremo a un trazado próximo.
5. Con **Mover** arrastra la línea completa. Para retirarla usa **Pieza → Eliminar**. Cuando esté lista, activa **Bloquear escenografía**. Así podrás mover tropas encima sin desplazar el terreno.

| Seleccionar el tipo | Marcar puntos y terminar |
| --- | --- |
| ![Selector de río en Mesa](capturas/menu-movil.png) | ![Río con tres puntos y controles de confirmación en móvil](capturas/trazado-movil.png) |

![Trazado de carretera en paisaje de nieve con rejilla](capturas/trazado.png)

Cada trazado admite hasta 120 puntos, separados al menos 0,5 cm. Al tocar cerca de un borde se reserva espacio para el grosor. Los cambios se comparten al terminar. Si estás en una sala, espera la confirmación antes de seguir editando.

## Desplegar en Solo

1. Elige **Solo → Despliegue → Manual**. Verás una colocación inicial. La máquina espera aunque tenga el primer turno.
2. Acerca la vista y arrastra tus tropas con **Mover**. Para cambiar las peanas de una unidad toca la unidad y abre **Pieza**.
3. Pulsa **Crear brigada** y toca de dos a cuatro unidades del mismo color. Vuelve a tocar una si quieres quitarla de la selección. Pulsa **Agrupar → Formación**, elige **Línea**, **Filas** o **Columna** y revisa la vista previa. Si no cabe, desplaza la brigada o cambia el ancla.
4. Pulsa **Aplicar formación** y después **Comenzar batalla**. Se conservan las posiciones y brigadas sin gastar la primera orden.

En móvil la preparación manual amplía tus tropas. Pulsa el porcentaje para volver a la mesa completa. El rival y el aliado automáticos intentan formar sus propias brigadas. Una etiqueta B seguida de un número identifica cada grupo.

<img src="capturas/solo-despliegue.png" alt="Despliegue manual centrado en las tropas azules en móvil" width="270">

![Vista previa de dos unidades de alabarderos en columna](capturas/solo-columna.png)

Para explorar o revisar reservas, elige **Con guía** al crear la partida. Para jugar sin pausa previa, elige **Automático**.

## Conectar a dos jugadores

### Elegir dónde jugar

**Dos dispositivos en la misma wifi privada.** Una persona necesita el repositorio y Node.js con npm en su ordenador. Desde la carpeta raíz del proyecto instala las dependencias del servidor la primera vez.

```sh
npm ci --prefix server
```

Para cada sesión arranca el servidor y deja el terminal abierto.

```sh
npm run lan --prefix server
```

Abre en el PC la dirección completa que ha impreso, por ejemplo `http://192.168.1.34:8787/`. Usa tu dirección real. El móvil debe poder acceder a esa misma dirección. Si no abre, comprueba la red wifi, el cortafuegos del PC y si la red de invitados impide la comunicación entre dispositivos. Usa este modo solo en una red privada de confianza.

**Dos ventanas en un PC.** Usa `npm start --prefix server`, abre [la dirección local](http://127.0.0.1:8787/) y pega la invitación en una ventana privada. Las capturas siguientes se hicieron con dos navegadores simulados en un equipo y un puerto temporal. **127.0.0.1 solo sirve en el mismo equipo**.

**Dos redes distintas o GitHub Pages.** Necesitáis un servicio de salas WebSocket accesible con HTTPS y WSS. Pages aloja la interfaz estática. El anfitrión debe indicar en **Servidor de salas** la dirección real de su servicio, con la ruta `/rooms`. Para alojarlo, consulta la [configuración de servidor y orígenes](SALAS.md#github-pages-y-un-servicio-de-salas-en-otra-red). Si no tenéis servidor público, la opción por wifi funciona sin contratar uno.

### Crear e invitar

1. El anfitrión abre **Pizarra → Archivo → Jugar en línea**. En el servidor local la dirección aparece rellenada. Introduce el alias y elige bando.
2. Si ya hay un escenario preparado, deja **Crear con mesa vacía** sin marcar para compartir una copia. En este ejemplo Inés empieza desde cero y por eso está marcado. Pulsa **Crear sesión**.

![Inés elige Azul y crea la sala local](capturas/crear.png)

3. Pulsa **Copiar enlace** y envíalo en privado al rival. Si no se puede usar el portapapeles, copia el texto del campo. El enlace se usa una vez y caduca en 15 minutos. Si caduca, usa **Renovar todos los enlaces**. En la captura se ha ocultado el enlace.

![Controles de invitación del anfitrión con el enlace oculto](capturas/invitar.png)

4. El invitado abre el enlace, comprueba la dirección, escribe su alias y pulsa **Solicitar plaza**. El anfitrión debe aceptar el aviso con el nombre del invitado.

![Leo solicita la plaza desde una vista móvil](capturas/unirse.png)

5. El botón del bando en la pizarra abre la gestión de la sala. Comprobad que ambos aparecen **en línea**. Desplegad cada ejército y moved una pieza. El número junto al bando indica la última acción confirmada y debe coincidir en las dos pantallas.

![Ambos jugadores en línea y controles de vista y salida](capturas/conectados.png)

El bando activo controla el turno. Algunas ediciones, como mover escenografía, requieren que el rival acepte la propuesta. Hay 30 segundos para responder. El zoom, la selección y **Girar mi vista 180°** son locales. Para enseñar una medición o plantilla, dibújala y pulsa el botón de tu bando y **Mostrar plantilla o medida**.

Si se corta la conexión, conserva la pestaña y espera la reconexión. Comprueba el historial de tiradas y la última acción antes de repetirlas. Si un invitado pierde su plaza al cerrar la pestaña, el anfitrión puede retirar al invitado y generar otro enlace.

### Ocultar el despliegue

Al crear la sala marca **Despliegue secreto**. Prepara el terreno antes de entrar. Cada jugador despliega su propio ejército y pulsa **Confirmar plan**. Al confirmar los dos se revelan las tropas. Consulta [qué se conserva y cómo reabrir el plan](SALAS.md#despliegue-secreto).

### Invitar a tres o cuatro jugadores

En **Mesa → Jugadores** elige el total antes de crear la sesión. Puedes hospedar también con Verde o Morado si están disponibles. Comparte en privado cada enlace con la persona de ese color. Acepta cada solicitud por separado. Renovar los enlaces invalida los pendientes. En despliegue secreto esperad a que todos confirmen. [Sustituir a alguien o revelar si falta una plaza](SALAS.md#despliegue-secreto).

En **Mesa → Opciones de aliados** puedes activar el mando por turnos. El primer jugador pulsa **Dar paso al aliado** al terminar sus órdenes. Mover una tropa a mano sigue siendo posible. Si permitís órdenes compartidas, el general puede ordenar a su aliado y el propietario de las tropas las mueve.

## Perfiles y ruptura

El editor calcula el punto de ruptura de tu lista. Por ejemplo, con ocho unidades que cuentan para el cálculo, la retirada ordinaria se revisa al acumular cuatro bajas. En **Partida** verás las bajas actuales frente al umbral de cada bando. Usa **− Peana** para las pérdidas parciales y **Dar de baja** cuando desaparezca la unidad. Si la retiras por error, pulsa **Recuperar** en **Partida**. El [resumen de reglas y excepciones](../README.md#perfil-y-punto-de-ruptura) explica los casos de Bretonia y Nippon.

Toca una unidad y abre **Pieza** o pulsa **Perfil**. En una sala, tocar la unidad del rival con **Mover** abre su ficha de consulta. Si la pieza carece de perfil de catálogo, en **Pieza → Completar perfil manual** puedes anotar ataques, impactos y armadura. Los modificadores especiales de equipo y escenario se comprueban a mano.

![Perfil de una unidad del Imperio renombrada con atributos y coste](capturas/perfil.png)

Al arrastrar, sigue la distancia de la guía y las líneas. **Verde** indica que sigues dentro del paso ordinario. **Rojo** indica que lo has superado. Vuelve hacia el origen y verás el cambio en directo. Puedes soltar la unidad en cualquiera de los dos casos.

### Corregir una medida o fijar la ruptura

1. Selecciona la tropa y abre **Perfil**. Lee **Peana** como frente × fondo en centímetros. El mamut de guerra ocupa 4 × 6 y el gigante 2 × 4. Las [excepciones de peana](MINIATURAS.md#frente-y-fondo-de-las-peanas) se aplican al desplegar listas nuevas.
2. En una mesa guardada con anterioridad, cambia **Pieza → Tamaño de peana** si hace falta. Se mantiene el centro siempre que quepa en la mesa. Comprueba los vecinos después de ampliar la base.
3. Tras desplegar y contar las reservas, abre **Partida → Duración, ruptura y rendición**. Fija la ruptura si vas a añadir invocaciones o retirar piezas manualmente. Desmarca la casilla para recalcular y vuelve a marcarla para fijar el nuevo valor.
4. Indica el número de rondas o deja 0 para jugar sin límite. Si un bando concede, elige su nombre en **Rendición**. Vuelve a la raya para rectificar. Si el ejército se retira por ruptura o pérdida del general y lleva más PV, el resultado es empate. **Mover** sigue disponible.

## Disparar y lanzar magia

En el móvil pulsa **Mover** y toca una peana. La franja junto al tablero resume ataques, impactos, armadura, peanas y puntos. Pulsa el nombre para ampliar el perfil. Si cuesta seleccionar la unidad, usa **Tropas** y **+**. El botón ⛶ conserva las herramientas al ampliar la mesa.

| Selección | Objetivo a 26 cm |
| --- | --- |
| ![Perfil de los ballesteros con los dos accesos](capturas/profile-phone.png) | ![Tres peanas con alcance y visión](capturas/shot-phone.png) |

1. Pulsa **Disparar**. Toca al enemigo o búscalo en **Objetivo**. Si la lista está vacía, verifica que hay tropas desplegadas en el otro bando.
2. Revisa alcance y arco. Las líneas verdes indican peanas con alcance y visión estimada. Las rojas señalan las que requieren revisión. Aquí las tres peanas de ballesteros proponen 3D6.
3. Pulsa **Disparar** otra vez. Ajusta dados, dificultad y armadura según el arma y la cobertura. Pulsa **Tirar**. Si procede, pulsa **Armadura** antes de otra tirada. Aplica las bajas y el retroceso en la mesa.
4. Cierra con **✕** para recuperar la selección. Pulsa **Magia**, elige ejército y hechizo y sigue la indicación para dirigir el rayo o señalar el objetivo. **Volver** permite corregir la elección. **Lanzar** muestra la dificultad. Ajusta el modificador y pulsa **Tirar**. Comprobad que el origen elegido puede lanzar ese hechizo. Resolved la dispersión y los efectos por separado.

## Jugar un turno

El selector junto al bando activo desglosa el [mando](https://warmaster.info/en/revolution/rules/command). Si retrocedes, verás un aviso. Las tiradas y órdenes se conservan. Puedes usar **Mover** en cualquier paso.

1. **Iniciativa.** Elige cargar o evadir. Al cambiar una unidad se vuelve a calcular la visibilidad. En **Cargas → Opciones** puedes ignorar una barrera cuando la ayuda comprueba que es infranqueable para ambos y ninguno llega a rodearla en un paso. Ante una duda, deja el rival visible y revisa la ruta.
2. **Regreso de voladores.** Selecciona la unidad y pulsa **Pieza → Regreso de voladores → Tirar 1D6**. Cierra la animación, elige un personaje y revisa la distancia disponible, el recorrido y la separación que quedará. Pulsa **Regresar** o deja la unidad donde está. Puedes volver a abrir el panel sin repetir la tirada. En Solo la máquina intenta regresar hacia el personaje más cercano si está lejos.
3. **Órdenes.** Al entrar se guarda la posición inicial para comprobar las brigadas. Si saltas el selector, se guarda al dar la primera orden. Resuelve cada carga por separado. Antes de la siguiente orden, comprueba que las unidades de la brigada que no cargaron sigan en contacto. Puedes desagruparlas y colocarlas a mano.
4. **Mover personajes.** Mueve los personajes al final del mando. Después elige **Disparo y magia** o **Combate**. El selector sirve de recordatorio. La unión a tropas y el número de movimientos de cada personaje se controlan en mesa.

**Ejemplo de regreso.** Una unidad voladora empieza a 27 cm de su personaje más cercano. Con un 2 puede recorrer 20 cm hacia él y terminar a 7 cm si hay espacio. A 20 cm exactos al inicio no cumple la regla general. Los [Buitres](https://warmaster.info/en/revolution/armies/tomb-kings) tienen una excepción de distancia. Los [Murciélagos Vampiro](https://warmaster.info/en/revolution/armies/vampire-counts) aplican el límite normal. Una unidad [confundida puede regresar](https://warmaster.info/en/revolution/rules/flying-units), pero no recibir órdenes en ese mando. Revisad los hechizos que impidan mover y los aterrizajes que exijan recolocar peanas. En una pizarra libre, termina de desplegar antes de iniciar las maniobras. La primera traslación con ambos bandos presentes puede fijar la distancia de partida.

**Evasión.** Selecciona la unidad y el rival, ajusta los centímetros y abre **Opciones**. Si hay empate, **Peanas más cercanas** indica primero la propia y después la enemiga. Elige el giro y la formación final. La línea más gruesa sigue la peana elegida. El detalle muestra el recorrido por peana. Si una excede su paso o acaba demasiado cerca de un enemigo o combate, reduce la distancia, cambia la formación o resuelve la maniobra a mano.

### Planes de batalla

Activa **Mesa → Planes de batalla** si queréis usar esta [regla opcional de mando](https://warmaster.info/en/revolution/rules/command). En **Solo** también puedes marcarla antes de empezar. En una sala la propone el anfitrión. Está desactivada por defecto.

En la primera ronda, **cada personaje de ambos bandos** suma 1 a su Mando en su primera orden, hasta un máximo de 10 antes de las penalizaciones. Por ejemplo, un héroe de Mando 8 que ordena a una brigada a 25 cm necesita 8 o menos en 2D6 (+1 por el plan y −1 por la distancia). Verás el bono en el cálculo y en **Dados**. Se consume al tirar, incluso si fallas o cambias de objetivo después. Puedes cerrar la vista previa sin gastarlo.

| Quiero… | Acción |
| --- | --- |
| Colocar o girar una unidad | Usa **Mover**, arrastra y abre **Pieza** para los giros. Con zoom, arrastra un espacio libre para desplazar la cámara. **Tropas** centra los bandos y el porcentaje encaja la mesa. |
| Comprobar una distancia | Pulsa **Medir** y toca dos puntos. Para dejar una referencia sobre la mesa abre **Mesa → Reglas fijas**. |
| Mover varias unidades | Pulsa **Brigada**, toca de dos a cuatro tropas aliadas y pulsa **Agrupar**. Usa **Separar unidad** o **Desagrupar** cuando corresponda. |
| Dar una orden | Selecciona un personaje de peana redonda, pulsa **Mando**, selecciona las tropas y revisa los modificadores antes de **Tirar 2D6**. |
| Revisar una carga | En **Cargas** elige el modo, toca atacante y objetivo y revisa el ángulo, distancia y avisos. Si la ayuda encuentra un destino válido, pulsa **Cargar**. Para resolver una excepción vuelve a **Mover**. |
| Ver el alcance de un hechizo | En **Hechizos** elige ejército y perfil. Sigue la indicación para marcar origen y dirección u objetivo. Pulsa **Lanzar** y después **Tirar**. |
| Anotar el resultado | En **Dados** elige cantidad y objetivo y pulsa **Tirar**. En **Pieza** ajusta impactos y estado. Usa **Mesa → Fichas sueltas** para marcas independientes. |
| Terminar el turno | Revisa bajas y puntos en **Partida**. Con ambos bandos desplegados pulsa **Pasar turno** y confirma. |

En **Brigada → Formación**, elige línea, filas o columna y revisa la vista previa. En **Cargas → Opciones**, selecciona la primera peana, el apoyo o los ajustes de contacto. Para una evasión puedes permitir atravesar aliados con confusión. **Dados → Combate asistido** calcula ataques, pérdidas y retirada a partir de los datos que introduces. En el mismo panel hay una ayuda para el regreso de voladores, las pifias y las salidas.

Las ayudas no resuelven todas las excepciones del reglamento. Conservad el movimiento manual para los casos acordados entre jugadores.

### Resolver las excepciones

- **Mesa → Reglas opcionales** permite activar por separado caballería pesada, caballería ligera, infantería ligera, descenso cauteloso y avance impetuoso. En Solo se eligen al crear la partida. En sala las propone el anfitrión.
- Si un héroe o un hechicero obtiene doble seis, abre **Dados → Incidencias**, elige la pifia y selecciona una tropa de la orden. Un 1 suma una penalización permanente a esa tropa. Corrígela en **Pieza → Pifias acumuladas**. El doble seis del general termina las órdenes sin esta tirada.
- **Pieza → Confundida** puede coexistir con **En combate**. El marcador de confusión se recupera al salir de mando en el propio turno. Si la unidad se confunde después, durará hasta el final de su próximo mando.
- En **Cargas → Opciones**, un apoyo de infantería que comienza detrás puede acabar detrás o en un costado. Si activaste caballería ligera y tienes armadura 6+, elige **Evadir** e indica el rumbo en grados, con 0 hacia arriba y 90 a la derecha.
- Para aprovechar una carretera, da una orden y avanza recto en columna hasta agotar el paso, con todas las peanas dentro de la vía. Comprueba el medio paso adicional y el +1 en la orden siguiente. Resuelve curvas y vados a mano.
- En **Dados → Combate asistido**, cuenta apoyos antes de retirar bajas. Indica la maniobra y, en persecución del mismo rival, la distancia de retirada. Con 6 cm se suman tres ataques por peana. En empate, pulsa **Tirar repliegue** una vez por bando. El resultado es una distancia máxima compartida.
- En **Disparar**, revisa las peanas habilitadas y los avisos si ya han tirado. Los tiros repetidos se acumulan. En magia, una dispersión permite volver a afectar a la misma unidad con otro lanzador. Vaciar los dados conserva los usos del turno.

### Sonido y música

Pulsa **⚙ Opciones** en la cabecera (o **♪ Sonido, música y animación** en **Dados**) para marcar o desmarcar **Sonido de dados** y **Animar tiradas**. En **Música de batalla**, elige una de las dos versiones de *Fortis In Tenebris*, pulsa **Activar música** y ajusta el volumen. La pista elegida se repite en bucle. El botón **♪** de la cabecera la pone o la quita desde cualquier pantalla, también en el móvil. Al recargar se mantienen la pista, el volumen y la preferencia, y la música vuelve a sonar con tu primer toque en la página.

![Controles de dados, sonido, pista y volumen en móvil](capturas/sonido.png)

## Registrar y descargar la batalla

1. Abre o crea la mesa. Si vais a jugar en sala, entra primero en la sesión.
2. En **Archivo**, activa **Registrar partida**. Si ya hay otro informe, **Nuevo registro** inicia uno distinto tras confirmar. Descarga primero el anterior si lo quieres conservar.
3. Juega con normalidad. Se anotan cambios de turno y fase, movimientos confirmados, cargas, giros, órdenes, tiradas, impactos, bajas y variaciones del marcador. Usa **Partida → Notas y efectos** para explicar decisiones o excepciones. En sala el rival también puede leer esas notas.
4. Para guardar una imagen al terminar una maniobra, pulsa la **cámara** junto al candado. El PNG incluye toda la pizarra, aunque estés usando zoom. Las capturas son independientes del informe.
5. Pulsa **Archivo → Ver informe** para revisar las entradas por ronda, bando y fase. **Descargar HTML** guarda un documento que puedes abrir en el navegador e imprimir.
6. Desmarca la casilla para pausar. Puedes reanudarla en el mismo navegador. Una grabación activa reciente se reanuda al recargar durante las 12 horas siguientes a la última entrada. Al cambiar de partida comprueba el estado en Archivo. Las jugadas realizadas durante una pausa no se reconstruyen. En una sala se registra lo que confirma el servidor desde que activas el registro en tu navegador.

![Informe con el marcador y el registro de los movimientos y bajas](capturas/informe.png)

### Informe de batalla ilustrado

1. En **Pizarra** o **Solo**, abre **Archivo → Informe de batalla ilustrado**. Esta casilla activa también el registro de texto. Si ya tenías una crónica, el primer mapa corresponde a la posición actual. Para empezar otra batalla usa **Nuevo registro** después de descargar la anterior.
2. Deja **Por turnos** para guardar cada relevo de bando. Con **Por fases** se guarda también el final de mando, disparo y magia, y combate. Los pasos de mando y los relevos entre aliados mantienen la misma lámina. Puedes cambiar de frecuencia durante la partida.
3. Pulsa **★ Destacar momento** después de una jugada importante y escribe una frase si te apetece. La captura recoge las acciones desde la anterior. La cámara habitual sigue descargando un PNG aparte.
4. Abre **Ver informe → Ilustrado** para consultar las capturas guardadas. Si quieres incluir la última jugada sin esperar al relevo, destaca el momento. Para cerrar la crónica pulsa **Finalizar y revisar**. Puedes hacerlo con una batalla a medias. Si las condiciones de victoria siguen abiertas, verás el marcador y la ruptura.
5. Elige la lámina con las flechas o el desplegable. En el móvil pulsa **Ampliar mapa** y desplázate por él. En **Editar acción** puedes cambiar un movimiento manual a carga o retroceso, ocultar la marca, añadir una explicación o pulsar **Mover número** y tocar el punto deseado. Los cambios se guardan en la crónica y la mesa permanece intacta.
6. Añade el **Comentario del general** y pulsa **★ Portada** en la lámina que prefieras. **Descargar informe ilustrado** guarda el HTML completo con galería, mapas ampliables y registro de texto desplegable. Puedes abrirlo sin conexión y usar **Imprimir → Guardar como PDF** en A4. **Descargar mapa SVG** conserva únicamente la vista elegida con sus marcas.

![Ejemplo de uso en La vega del puente con brigada, giro, carga y disparo con salvación](capturas/informe-ilustrado.png)

Las flechas unen las posiciones confirmadas. La silueta discontinua señala el origen y la estrella indica la carga. El trazo de puntos representa disparos o magia según la leyenda. El informe agrupa cada descarga con su salvación y permite confirmar el efecto de un hechizo al editarlo. La cruz señala una baja registrada. Si hay más de cinco acciones, el selector ofrece varias vistas de la misma posición.

**En sala**, cada participante activa su propia copia. El despliegue secreto espera a la revelación común. Una interrupción con revisiones perdidas queda señalada en la crónica. Las flechas no intentan reconstruir el recorrido perdido. Para registrar también los deshacer de otros jugadores, usad la versión actual del servidor de salas.

**Conservación.** Solo y Pizarra mantienen informes separados. Los mapas se guardan en IndexedDB en ese navegador. Quedan fuera del JSON de partida y de las invitaciones. Espera a que aparezca la última captura antes de cerrar. Si el navegador no puede guardar más, descarga el informe, libera espacio y recarga. **Borrar capturas** conserva el texto. Haz una copia antes de limpiar los datos del sitio.

## Guardar y volver

- **Solo el terreno.** En **Mesa → Escenarios → Exportar**, escribe un nombre y pulsa **Exportar mi terreno**. Para abrirlo usa **Importar JSON**, revisa la vista previa y pulsa **Aplicar escenario**.
- **La partida jugable.** En **Archivo → Partida completa** usa **Exportar JSON**. Para seguir en otro dispositivo, usa **Importar JSON → Abrir copia**. Los archivos PNG y SVG sirven para ver o imprimir la mesa.
- **Al salir de una sala.** **Continuar en local** conserva la última mesa confirmada como copia independiente. **Salir** recupera tu mesa anterior. **Cerrar sala** elimina la sesión para ambos. Guarda primero lo que quieras conservar y detén el servidor local con Ctrl+C al terminar.
