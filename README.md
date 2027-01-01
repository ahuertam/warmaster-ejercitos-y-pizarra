# Warmaster · Ejércitos y pizarra

Herramienta independiente para construir listas y jugar con dos bandos en una mesa a escala. Funciona con HTML, CSS y JavaScript, sin compilación. La partida local se guarda en el navegador. Para conectar dos dispositivos existe un [servidor opcional de salas](docs/SALAS.md).

**[Tutorial con capturas](docs/TUTORIAL.md)** · [English guide](docs/TUTORIAL.en.md) · [Plan de mejoras](docs/PLAN_MEJORAS.md) · [Pendientes por prioridad](pendings.md) · [Invitar a otro jugador](docs/TUTORIAL.md#conectar-a-dos-jugadores) · [Dibujar un río o una carretera](docs/TUTORIAL.md#dibujar-un-río-o-un-camino)

**Tu primera partida** · Abre **? Ayuda** o **⚙ → Ayuda de uso** en móvil. Elige **Ver vídeo** o **Guía paso a paso**. El selector permite saltar a cualquiera de los 16 capítulos y alternar entre la demostración y las instrucciones con capturas. La guía escrita funciona sin red tras instalar la aplicación. La voz, los textos en pantalla, las capturas y los subtítulos siguen el idioma de la bandera. Los tres vídeos duran 8 min 30 s. Cada uno tiene sus propios tiempos de capítulo. Las capturas y el vídeo requieren conexión o una copia local. Abrir la guía no descarga el vídeo.

| Idioma | Vídeo a 1080p | Subtítulos |
|---|---|---|
| Español | [Ver o descargar](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/assets/tutorial/warmaster.mp4) | [SRT](assets/tutorial/warmaster.srt) |
| English | [Watch or download](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/assets/tutorial/warmaster-en.mp4) | [SRT](assets/tutorial/warmaster-en.srt) |
| Português de Portugal | [Ver ou descarregar](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/assets/tutorial/warmaster-pt.mp4) | [SRT](assets/tutorial/warmaster-pt.srt) |


**Música** · El botón ♪ de la cabecera pone o quita la música de batalla, que suena en bucle; la pista, el volumen, el sonido de los dados y la animación de las tiradas están en **⚙ Opciones**, junto con la ayuda, **Mis listas** e instalar la aplicación (en el móvil, la cabecera solo muestra ♪, ⚙, la ayuda y el idioma).

**Ayuda** · El botón **? Ayuda** de la cabecera explica el uso por secciones: lista, monturas, pizarra, turno y, sobre todo, la partida en sala como anfitrión o invitado. Los botones «?» de la sala y de las mejoras abren su sección.

**Español / English / Português (Portugal)** · Al abrir la aplicación se usa el primer idioma compatible del navegador. Si no hay ninguno, se usa español. Desde la bandera puedes guardar una preferencia o volver a **Usar idioma del navegador**. **Open the flag menu and choose English.** Each player can choose their own language in the same room. Para jogar em português, selecione a bandeira e escolha Português (Portugal). Consulte **Ajuda → Guia passo a passo**. O vídeo tem narração, imagens e legendas em português. [Guía de idioma](docs/TUTORIAL.md#cambiar-el-idioma).

**Salas privadas** · [Invita a un espectador de solo lectura](docs/SALAS.md#invitar-a-mirar). Las contraseñas y el directorio de partidas abiertas siguen en el [plan multijugador](NewMultiplayer.md).

**Servidor en casa** · [Ensayo local con Docker Compose](serversPlan.md#ensayo-en-contenedor-en-casa) · [Aislamiento y plan de demo para cuatro personas](NewMultiplayer.md#7-servidor-casero-para-cuatro-personas). El ejemplo es de uso local. La demo pública queda pendiente de controles de admisión y aforo.

## Abrir e instalar

- **PC sin servidor**. Abre `index.html` con las carpetas `assets`, `css` y `js` en su sitio. El catálogo está incluido.
- **Web local**. Desde la raíz, ejecuta `python3 -m http.server 8000` y abre [localhost](http://localhost:8000/).
- **GitHub Pages**. El proyecto admite la publicación de la raíz de la rama `main` en [la ruta del repositorio](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/). Los recursos, el manifiesto y el alcance del servicio de caché usan rutas relativas. No se necesita un servidor de aplicación.
- **Instalación en PC**. Abre la versión HTTPS o localhost con Chrome o Edge. Pulsa el icono del monitor o usa la opción de instalación del navegador. La primera carga completa guarda los archivos para el modo sin conexión. Para publicar cambios en estos archivos, actualiza el identificador de versión en `sw.js` y su lista de recursos. Cierra las ventanas de la versión anterior para activar la actualización.

## Reglas y medidas de mesa

El [selector de mando](docs/TUTORIAL.md#jugar-un-turno) distingue iniciativa, regreso de voladores, órdenes y movimiento de personajes. En **Pieza** puedes asignar reglas al terreno sin cambiar su dibujo. **Cargas → Opciones** permite elegir la peana de evasión, el giro y la formación final.

El [tutorial de juego](docs/TUTORIAL.md#perfiles-y-ruptura) explica cómo comprobar el tamaño de una peana, fijar la ruptura, dar órdenes y resolver un combate. **Mover** permite arbitrar cualquier excepción. En **Mesa → Reglas opcionales** puedes activar las variantes por separado. Consulta las [medidas especiales](docs/MINIATURAS.md#frente-y-fondo-de-las-peanas) antes de corregir una partida antigua.

En **Ejércitos → Preparar asedio** puedes comprar material y cargar cuatro ejemplos de 2.000 puntos. En **Mesa → Escenarios → Asedios** hay dos mapas para [jugar a mano](docs/TUTORIAL.md#asedios). Consulta las [hojas de compra](docs/asedios/COMPRAS.md) y el [plan de automatización](docs/ASEDIOS.md).

## Asistente opcional

En **⚙ Opciones → Asistente de partida** puedes activar las [ayudas de turno y maniobra](docs/TUTORIAL.md#asistente-de-partida). Viene apagado. Cada dispositivo elige si quiere avisos de armadura y retroceso, márgenes por peana y explicaciones del modo Solo. **Mover** permanece disponible.

**Archivo → Recuperar mesa anterior** abre una vista previa de la última copia de seguridad local. En **Mesa → Escenarios → A toda costa** puedes practicar el control de dos objetivos con puntos acumulados y corregir el resultado en Partida.

## Misiones de aprendizaje

Abre **Ayuda → [Misiones de aprendizaje](docs/TUTORIAL.md#misiones-de-aprendizaje)**. También están disponibles desde **Mesa → Escenarios** y el diálogo de nueva partida de **Solo**. Son ocho mesas independientes con veinte decisiones guiadas, pistas y ejemplos de tiradas. Prueba a cambiar el ángulo de una carga o a desviar un rayo sobre tus propias tropas. Después de acertar, pulsa **Practicar en mesa**. Tu partida sigue intacta.

## Solo contra la máquina

**Solo** guarda su propia mesa. Puedes usar una lista del editor o generar una, elegir nivel, rival, puntos, escenario y semilla, y jugar 1 contra 1 o 2 contra 2 con un aliado humano o automático.

1. Deja **Despliegue → Manual** para colocar tus tropas antes del primer turno, incluso si abre la máquina. Arrastra las unidades a partir de la colocación propuesta.
2. Pulsa **Crear brigada**, toca de dos a cuatro unidades de tu color, pulsa **Agrupar** y abre **Formación** para elegir línea, filas o columna. Para una sola unidad usa **Pieza**.
3. Pulsa **Comenzar batalla**. Si prefieres las reglas de despliegue, elige **Con guía** al crear la partida. **Automático** salta la preparación.

Hay doce desafíos independientes y una campaña de tres capítulos que se desbloquean al ganar. Puedes activar las decisiones de evasión y dispersión, pausar, avanzar paso a paso o deshacer el turno de la máquina. [Funcionamiento, simulaciones y límites](docs/SOLO.md).

## Tres o cuatro jugadores

En **Pizarra → Mesa → Jugadores** elige 3 (Azul y Verde contra Rojo) o 4 (Azul y Verde contra Rojo y Morado). **Los pasos gemelos** y **Las cuatro atalayas** tienen cuatro zonas de despliegue. Si amplías una partida ya desplegada, usa **Opciones de aliados → Reajustar a la mitad de la franja**.

Los aliados comparten turno, puntuación y ruptura. Puedes alternar el mando dentro del equipo y permitir órdenes del general a tropas aliadas. Cada jugador sigue moviendo sus propias tropas. En **Partida** puedes atribuir una baja al jugador que la causó. El anfitrión elige cualquier color disponible y envía un enlace distinto por plaza.

## Dos jugadores en tiempo real

Para jugar entre redes distintas, consulta la [propuesta de servicio de salas](serversPlan.md) con alternativas de alojamiento, costes y pruebas previas a la apertura.

Jugar en línea necesita un **servidor de salas** que arranca uno de los jugadores; la web publicada no lo incluye. Lo más sencillo, en la misma wifi:

1. Instala [Node.js](https://nodejs.org/) (LTS) y descarga este proyecto (**Code → Download ZIP**).
2. En una terminal, dentro de la carpeta, ejecuta una vez `npm ci --prefix server`.
3. Ejecuta `npm run lan --prefix server` (permite las conexiones en redes privadas si el sistema pregunta) y abre la dirección que muestra, por ejemplo `http://192.168.1.20:8787`. Tus listas de otra dirección se pasan con **Mis listas → Exportar/Importar**.
4. En **Pizarra → Archivo → Jugar en línea**, escribe tu alias, elige bando, pulsa **Crear sesión** y envía el enlace con **Copiar enlace**.
5. El otro jugador, en la misma wifi, abre el enlace y pulsa **Solicitar plaza**; tú pulsas **Aceptar**. Cada uno despliega desde **Ejércitos → Desplegar**.

Desde casas distintas, usad una VPN como [Tailscale](https://tailscale.com/) y arranca `HOST=<tu IP 100.x> npm run lan --prefix server`, o monta un servidor `wss://` en Internet. Para probar en un solo equipo: `npm start --prefix server` y [localhost](http://127.0.0.1:8787/). El diálogo de la sala trae la misma guía paso a paso. Consulta la [puesta en marcha y límites](docs/SALAS.md).

## Preparar los ejércitos

Pulsa el nombre del ejército en la cabecera. Ajusta el objetivo, busca por nombre en español o inglés y usa **Añadir mínimos** o los botones **+**. La pestaña Renombre muestra los aliados admitidos por la tabla de la facción. Las fichas incluyen ataques, impactos, armadura, mando, peanas, límites ajustados y puntos. En móvil se despliegan con **Perfil**.

Los 25 ejércitos, 369 perfiles, 24 regimientos de renombre y los datos de magia se basan en [Warmaster Revolution Armies 2.26](https://warmaster.info/en/revolution/armies/). Las traducciones son propias. El editor ajusta los límites por millares completos, mantiene los cupos absolutos y requiere un general incluso en partidas pequeñas. Para menos de 1000 puntos se eliminan los restantes mínimos y se usan los máximos de 1000. El objetivo cero desactiva el aviso de presupuesto. Consulta [Selección de ejército](https://warmaster.info/en/revolution/armies/picking-the-army) y [contratación de aliados](https://warmaster.info/en/revolution/armies/regiments-of-renown) al revisar las reglas especiales.

**Guardar lista** crea o actualiza la lista abierta. **Nueva lista** permite empezar otra. El JSON conserva las unidades propias. La importación admite archivos de hasta 1 MB, 100 perfiles propios y 500 unidades en total. Las listas antiguas conservan los costes y señalan las diferencias. Los datos se guardan por navegador y origen. Exporta las listas antes de cambiar de dispositivo, de dirección o de borrar los datos del navegador.

### Monturas, apoyos y objetos

Las monturas se eligen en **Monturas de personajes**, bajo la lista: cada General, Héroe o Hechicero tiene un selector con las monturas que su ficha de ejército le permite (por ejemplo, el Altar de guerra del Imperio es solo para el Hechicero y pide Flagelantes). Las monturas agotadas para los puntos de la lista aparecen desactivadas, retirar un personaje retira también su montura y los personajes de renombre no reciben montura. En la pizarra, el panel **Pieza** de un personaje también permite cambiarla y el personaje se dibuja montado; en sala, cambiarla con la batalla empezada necesita la aprobación del rival. Las listas antiguas con una montura que ya no está permitida se abren sin esa asignación y con un aviso. Para apoyos y otras mejoras, añade la mejora desde el catálogo y pulsa **Mejoras y objetos**. Elige el portador por nombre y número de copia. Los objetos mágicos del reglamento aparecen agrupados en estandartes, armas y artefactos. Solo se ofrecen a los portadores válidos, con el coste que les corresponde según ataques, armadura o impactos. Cada unidad o personaje lleva uno y cada objeto aparece una vez por ejército. Los objetos personalizados se añaden con nombre y coste desde ese mismo panel. Los puntos de una mejora ya incluida en la lista se cuentan una sola vez. Al desplegar se avisa de las mejoras sin portador. Las restricciones particulares de cada ejército requieren revisión del jugador.

La partida conserva el nombre y coste del equipo. Las peanas de apoyo compatibles se incorporan a la formación del portador. Si la baja de un apoyo está exenta de penalización de mando, marca la excepción en **Pieza** después de restar la peana. Consulta como ejemplo los [hostigadores del Imperio](https://warmaster.info/en/revolution/armies/empire).

## Jugar en la pizarra

La interfaz **Táctica** coloca las herramientas en los bordes. Selecciona una unidad para ver su perfil y acciones. En móvil vertical, pulsa **⌃** para ampliar la ficha. Para recuperar las barras originales abre **⚙ Opciones → Interfaz de la pizarra → Clásica**. Puedes alternar durante la partida, incluso en pantalla completa. Cada navegador recuerda su elección por separado. [Ver las dos distribuciones de la vista táctica](docs/TUTORIAL.md#elegir-la-interfaz).

Con el cursor sobre la mesa, gira la rueda para acercar o alejar. En móvil separa o junta dos dedos, o desliza ambos para desplazar la vista. El zoom local va del 100 al 600 %. Pulsa el porcentaje para encajar. Las medidas siguen en centímetros.

1. Pulsa **Desplegar**, elige azul o rojo y repite con la segunda lista. Se sustituye únicamente la tropa del bando elegido. Los personajes se muestran sobre peanas de 25 mm de diámetro. El equipo asignado aparece en la ficha de su portador.
2. En **Mesa** cambia el tamaño, añade terreno, fichas independientes o reglas de 1, 5, 10, 15, 20 y 30 cm. La cuadrícula representa 10 cm. Usa **Mover** para arrastrar. En **Pieza** puedes ajustar los grados, la formación, las peanas, los impactos y los marcadores. Para retirar una ficha o regla selecciónala y pulsa **Quitar**, Supr o Retroceso.
3. En móvil, al desplegar, se amplía la zona de tus unidades. Pulsa **Tropas** para centrar la vista y alternar entre bandos. Acerca o aleja con **+** y **−**. Pulsa el porcentaje para volver al 100 %. Arrastra el fondo para recorrer la mesa ampliada. Usa **Medir** con dos toques para leer una distancia en centímetros.
4. En **Hechizos** selecciona el ejército y el hechizo. Toca al lanzador o el origen y luego el objetivo o dirección. Si seleccionas primero un personaje desplegado, se usa su ejército. Un círculo discontinuo delimita el alcance y uno relleno representa un área. Los rayos se prolongan hasta su alcance. Para Furia del bosque toca el bosque. Enanos y Nippon tienen antimagia y una habilidad de su mejora. Consulta [Magia](https://warmaster.info/en/revolution/rules/magic) y el enlace específico de cada plantilla.
5. En **Cargas** elige **Carga por orden**, **Carga por iniciativa** o **Evasión por iniciativa**. Toca tu unidad y luego el enemigo. Comprueba el recorrido y pulsa **Cargar** o **Evadir** para mover. **Reiniciar** borra la selección de la herramienta.
6. Abre **Dados** para tirar y **Archivo** para guardar, cargar o exportar la mesa como PNG. En móvil la barra de paneles permanece al pie de la pantalla en vertical y a la derecha en horizontal. Toca otra vez el panel para cerrarlo. En PC están al lado de la mesa.

### Acciones desde la unidad

Con **Mover**, toca una peana. En móvil aparece una franja con el perfil, los puntos y los accesos **Disparar** y **Magia**. Toca el nombre para ampliar los atributos. El botón ⛶ amplía la pizarra con sus herramientas.

- **Disparar** permite elegir al enemigo en la mesa o en la lista, revisar alcance, visión por peana, dados, dificultad y armadura y tirar. Los alcances, la visión de 360°, la armadura −1 o sin tirada, el +1 de los arqueros élficos, las ballestas de repetición y los ataques variables siguen las fichas de cada ejército. Marca **En posición defendida** o **fortificada** en **Pieza** para la infantería y la artillería. Tras la armadura, **Retroceso** tira 1D6 por impacto, descuenta los que ignora la posición y avisa de confusión o desbandada. El retroceso suma los impactos de todos los tiradores de la fase contra ese blanco. El cañón y el lanzavirotes dibujan su rebote o ensarte y suman las peanas atravesadas. Desplaza la unidad a mano. Ajusta las excepciones según [Disparo](https://warmaster.info/en/revolution/rules/shooting).
- **Magia** parte de la unidad elegida. Elige el hechizo, marca el objetivo si se pide y pulsa **Lanzar** para revisar el ajuste y tirar. Se permite usar cualquier origen para representar excepciones. Los hechizos aparecen en español con el nombre original, y la plantilla resume su efecto. Tras un lanzamiento con éxito, **Ataques** tira los ataques del hechizo a 4+ contra cada unidad enemiga alcanzada, con armadura y retroceso como un disparo, y **Anotar efecto** deja en **Partida** un recordatorio que vence al terminar el turno o el turno rival. Si el rival tiene un herrero rúnico o un shugenja, el diálogo recuerda la dispersión con 4+. Comprobad quién puede lanzar y aplicad la armadura y el retroceso aparte.
- **Dados** incluye ayudas para combate, regreso de voladores, pifias y salidas. En el combate asistido, los impactos causados y recibidos más los apoyos de cada bando dan el vencedor, la diferencia y la retirada repartida entre las unidades derrotadas, con recordatorios de persecución, retroceso y avance. **Contar apoyos en la mesa** cuenta las peanas de infantería que apoyan a cada bando. Tras una carga por el flanco o la retaguardia, **Envolver** en **Pieza** gira las peanas que no tocan al enemigo para apoyarlas en el lado contiguo. **Deshacer** recupera la línea. Con **Filas escalonadas**, la carga admite rodeos para entrar en un hueco estrecho y los dibuja en dos tramos. Un infiltrado desplegado desde **Reservas** recibe su orden desde cualquier personaje en **Mando**. Si falla, vuelve a **Reservas**. Las bajas y movimientos quedan en manos de los jugadores. Véase el [ejemplo en móvil](docs/TUTORIAL.md#disparar-y-lanzar-magia).

## Miniaturas cenitales

[Ver el bestiario y las monturas](docs/capturas/bestiario.png) · [Diseño y medidas de cada peana](docs/MINIATURAS.md)

Consulta la [cobertura por ejército](docs/COBERTURA.md) para localizar una unidad, montura o apoyo. La [lámina de escenografía](docs/capturas/escenografia.png) muestra los 28 tipos de pieza y los seis trazados.

En **Pizarra → Mesa → Aspecto de las fichas** elige **Clásicas** (opción inicial), **Miniaturas** o **Miniaturas con nombre**.

- **General** fija la vista predeterminada. **Azul** y **Rojo** permiten elegir un estilo distinto para cada bando. También puedes elegirlo al desplegar el ejército.
- Para una unidad, tócala y abre **Pieza → Aspecto**. La elección de la pieza tiene prioridad sobre la del bando. La primera opción del selector recupera el estilo heredado.
- En **Pieza → Elegir miniatura** toca un dibujo para asignarlo, incluso en una ficha creada a mano. **Original** recupera su dibujo inicial. En **Mesa → Galería**, tocar un dibujo descarga su SVG.
- **Usar el estilo general para todos** elimina las excepciones de estilo de los dos bandos y de las piezas de la mesa. Conserva los dibujos elegidos.

Los mandos y las tropas comparten los rasgos de su facción. El estandarte identifica al general y el aura al lanzador. Al montar un personaje se conserva su figura. [Comparar mandos y tropas de los 25 ejércitos](docs/MINIATURAS.md#personajes-por-ejército).

Cada dispositivo recuerda su vista. Puedes jugar con miniaturas mientras tu rival usa fichas clásicas. El triángulo indica el frente y la base conserva el color del bando. Las medidas y reglas de la unidad se mantienen.

![Muestra de ocho peanas del catálogo](assets/unidades/muestra.svg)

**Archivo → Exportar SVG** guarda una vista vectorial de la mesa con sus miniaturas. Usa **Partida completa** para seguir jugando. Hay 768 SVG descargables organizados por ejército, con monturas y una serie alternativa, en la [biblioteca](assets/unidades/). Consulta el [plan de producción y las instrucciones de generación](docs/MINIATURAS.md).

## Despliegue opcional

El despliegue rápido sigue disponible por defecto. Marca **Abrir la guía cuando estén ambos bandos** al desplegar una lista o abre **Mesa → Guía de despliegue** o **Partida → Guía de despliegue**. Las piezas ya están en la pizarra y conservan sus posiciones. Para empezar directamente, elige **Seguir sin guía**.

La separación inicial propuesta es de 80 cm entre franjas. En una mesa de 180 × 120 cm quedan 20 cm por bando. Puedes cambiar la separación según el escenario. Elegir el borde inferior solo cambia las franjas. Las alternativas siguen [Campos de batalla](https://warmaster.info/en/revolution/rules/battlefields) y la [secuencia de juego](https://warmaster.info/en/revolution/rules/game-sequence).

| Procedimiento | Ayuda |
| --- | --- |
| Una unidad por bando | Empieza quien tiene más unidades, con 1D6 por bando para el empate. Se alternan tropas, después personajes. Puedes tirar por separado para el primer turno. |
| Un ejército primero | El mejor 1D6 decide qué ejército se coloca primero. Quien despliega primero elige el primer turno. |
| Exploración | Antes de tirar, asignad juntos los puntos por pieza según la [tabla de exploración](https://warmaster.info/en/revolution/rules/battlefields#scouting). Se suman 2D6 por bando. El ganador elige borde y coloca sus exploradores. Después va el ejército rival y finalmente el resto del ganador. El rival juega primero. Revisad aparte las emboscadas, infiltraciones y mejoras que se colocan con su portador. |
| Mapas o pantallas | Preparad los planes en privado fuera de la aplicación y trasladadlos tras revelarlos. En salas normales se ven todas las posiciones. Para ocultarlas al rival al crear una sesión, elige [Despliegue secreto](docs/SALAS.md#despliegue-secreto). |

El contorno dorado señala las piezas sugeridas. Usa **Localizar** o toca una pieza, muévela y pulsa **Lista**. **Reabrir** desmarca la pieza. Toca **Guía** para revisar el progreso y elegir el primer turno. Puedes saltar pasos o **Quitar guía y conservar la mesa** en cualquier momento. Las recomendaciones no impiden mover, cambiar el orden ni colocar piezas fuera de zona.

En sala el servidor tira los dados del despliegue y ambos jugadores ven el mismo resultado. Acordad las opciones de la guía entre los dos. La apertura y el inicio de la batalla requieren la aceptación del rival conectado. Durante la preparación inicial cualquiera puede mover sus propias tropas. La partida completa conserva los resultados y las marcas de la guía activa.

## Mover, cargar y evadir

Al arrastrar una tropa se ve la distancia del gesto frente al paso ordinario. La brigada usa el menor paso de sus integrantes. Marca **Pieza → En posición fortificada** cuando corresponda y desmárcalo al salir. El arrastre sigue siendo libre para desplegar y resolver excepciones. Tras una orden registrada, el indicador descuenta los arrastres sucesivos hasta otra orden o el cambio de turno. Cuenta aparte giros y reformas.

- **Antes de la primera orden**, usa iniciativa para reaccionar a la unidad visible más próxima a 20 cm o menos. La pizarra resalta las opciones y vuelve a calcularlas tras cada movimiento. En un empate puedes elegir. Selecciona visión de 360° solo si lo permite la ficha. Para cargar se exige una visual frontal. Consulta [Mando e iniciativa](https://warmaster.info/en/revolution/rules/command#initiative-movement).
- **Evadir** aleja la formación en línea recta. Ajusta la distancia para detenerte antes de un obstáculo. La vista previa comprueba el espacio disponible y los 5 cm de separación final de enemigos y combates. En **Opciones** puedes permitir atravesar aliados y marcar confusión.
- **Cargar** coloca a la unidad en la línea de batalla prevista. Las diagonales dividen las zonas del defensor. La línea celeste indica una visual y la discontinua une la primera peana con su destino. La distancia indicada es la mayor entre esquinas correspondientes de las peanas. Comprueba el paso y las excepciones con [Movimiento](https://warmaster.info/en/revolution/rules/movement#the-charge). El botón aparece solo si la propuesta pasa las comprobaciones. Una orden registrada como fallida impide cargar. Si tiras los dados físicamente, confirma la orden en mesa antes de pulsar el botón.
- **Después de la maniobra**, la unidad se separa de la brigada. Deshacer recupera su posición, formación y agrupación si siguen siendo compatibles. La ficha recuerda la maniobra hasta pasar turno y Mando avisa si intentas darle otra orden. Los jugadores resuelven los disparos de respuesta y el combate.

Pulsa **Mover** durante una consulta de carga para conservar al atacante seleccionado y moverlo a mano, incluso si falta una orden o la ayuda no encuentra un recorrido. Consulta la [revisión de reglas y límites](docs/REVISION.md#movimiento-cargas-e-iniciativa) cuando la carga requiera cambiar el contacto o rodear un obstáculo.

## Preparar y compartir escenarios

En **Mesa → Escenarios → Legendarias** puedes cargar solo el mapa o empezar con dos ejércitos de 1.000 puntos. [Las cuatro fichas de batalla](docs/BATALLAS.md) incluyen mapas, fuentes y desempates opcionales para el Paso del Fuego Negro, Hel Fenn, las Puertas de Kislev y la Llanura de Finuval. En **Solo → Desafío** puedes jugar al sur contra la máquina.

Con la escenografía cenital activa, selecciona una pieza desbloqueada y abre **Diseño cenital** para elegir entre el dibujo original y [14 variantes](docs/capturas/variantes.png) según el tipo. El diseño se guarda en la pieza y la visibilidad es local.

En **Mesa → Paisaje** elige pradera, nieve, tierra, caverna, volcánico, desierto o pantano. Puedes personalizar el fondo. Activa **Escenografía cenital en mi vista** para ver texturas y detalles vectoriales. La vista sencilla sigue siendo la inicial. Los nuevos elementos incluyen casas, granjas, trigales, huertos, rocas, puentes y carreteras.

Además de bosques, colinas, edificios y cultivos, hay **Seto**, **Empalizada**, **Ruinas**, **Viñedo**, **Pantano**, **Lago**, **Duna**, **Monolito**, **Torre**, **Molino**, **Tienda**, **Bosque muerto**, **Cementerio**, **Cráter** y **Barranco**. Torres, molinos y tiendas son edificios; bosques muertos, cementerios y cráteres solo los cruza la infantería; los barrancos no se cruzan. Las colinas y dunas tapan la visión; bosques, ruinas, huertos, viñedos y pantanos solo los cruza la infantería; ríos, muros, setos y empalizadas los cruzan infantería, caballería y monstruos; lagos, monolitos y rocas no se cruzan. Las reglas de cada tipo están en una tabla única de `js/geometry.js`.

En **Añadir piezas**, elige **Río**, **Carretera**, **Muro**, **Seto**, **Empalizada** o **Barranco** y pulsa **Trazar en la mesa**. Toca los puntos del recorrido y pulsa **Terminar**. En **Pieza** puedes ajustar el grosor, continuar desde el final o retirar los últimos puntos. Con **Mover** arrastra la línea completa. Para dibujar un tramo rectangular sigue disponible **＋ Tramo recto**.

![La vega del puente con miniaturas y escenografía cenital](docs/capturas/mesa.png)

Pulsa **Rejilla** junto al zoom o marca y desmarca **Mesa → Mostrar rejilla (10 cm)** para cambiar la visibilidad de las líneas, incluso con el terreno bloqueado. Se mantienen las dimensiones y las franjas de despliegue. El ajuste se comparte en sala y se conserva en la partida, el escenario y la imagen PNG. Los archivos antiguos se abren con rejilla.

En **Mesa → Tamaño** puedes elegir de 90 a 360 cm de ancho y de 75 a 240 cm de fondo, en centímetros enteros. Al cambiar las dimensiones se recolocan los centros de las piezas y las brigadas. Las peanas y las reglas mantienen su tamaño. Conviene hacerlo antes de desplegar para evitar solapamientos.

Abre **Mesa → Escenarios**, elige una vista previa y pulsa **Aplicar escenario**. La aplicación sustituye el terreno y las dimensiones, conserva los dos ejércitos, las fichas, el turno y las tiradas, y vacía el historial de deshacer. Revisa las posiciones. Con el candado activo puedes ver y exportar el terreno. Para modificarlo, desbloquéalo, toca el elemento y abre **Pieza** para ajustar forma, color, dimensiones y giro.

| Escenario incluido | Mesa | Disposición |
| --- | --- | --- |
| [Los dos vados](escenarios/dos-vados.json) | 180 × 120 cm | Un río con dos pasos y edificios junto a los cruces. |
| [Paso del Cuervo](escenarios/paso-del-cuervo.json) | 120 × 90 cm | Colinas enfrentadas y un paso central estrecho. |
| [La ciudadela rota](escenarios/ciudadela.json) | 150 × 110 cm | Torres y muros alrededor de una plaza abierta. |
| [La vega del puente](escenarios/vega.json) | 180 × 120 cm | Río continuo, puente, dos carreteras, granjas, huertos y trigales. |
| [Bosque de Ámbar](escenarios/bosque-de-ambar.json) | 240 × 120 cm | Claros entre bosques y colinas para maniobras de flanco. |
| [El oasis de las dunas](escenarios/oasis.json) | 180 × 120 cm | Desierto: oasis central, palmerales, dunas, ruinas y obeliscos. |
| [La marisma de los ahogados](escenarios/marisma.json) | 180 × 120 cm | Pantano: arroyo, dos calzadas con puente, marismas solo para infantería y ermitas. |
| [El círculo de piedras](escenarios/circulo-de-piedras.json) | 180 × 120 cm | Siete menhires sobre un altozano, setos y bosques; punto por controlar el círculo. |
| [Las viñas del valle](escenarios/vinas-del-valle.json) | 180 × 120 cm | Viñedos, setos, granja, huertos, río y puente. |
| [El campamento fortificado](escenarios/campamento.json) | 180 × 120 cm | Escenario asimétrico: empalizada, tiendas y pabellón contra un asalto desde el sur. |
| [La forja del volcán](escenarios/forja-del-volcan.json) | 180 × 120 cm | Volcánico: lava infranqueable, conos de ceniza, forja y altares en ruinas. |
| [Ruinas de la ciudad vieja](escenarios/ciudad-vieja.json) | 180 × 120 cm | Ruinas densas, calles en cruz para los carros y una estatua central. |
| [El lago helado](escenarios/lago-helado.json) | 180 × 120 cm | Nieve: lago helado central (por defecto infranqueable), bosques y cabaña. |
| [La caverna de las setas](escenarios/caverna.json) | 180 × 120 cm | Caverna: estalagmitas, charcas y bosques de setas gigantes. |
| [El molino de la loma](escenarios/molino.json) | 180 × 120 cm | Molino en un altozano, dos torres y barrancos en los flancos. |
| [El cementerio maldito](escenarios/cementerio.json) | 180 × 120 cm | Tumbas, capilla en ruinas, bosques muertos y cráteres. |

La pestaña **Batallas WM** añade cinco [adaptaciones de los planos de batalla](docs/TUTORIAL.md#batallas-wm) a escala de mesa de 180 × 120 cm. Cada elemento es editable. Las notas de despliegue y victoria se consultan en **Mesa** pulsando el nombre de la batalla.

| Batalla | Elementos principales |
| --- | --- |
| [WM02 · Cabaña Solitaria](escenarios/wm02-cabana-solitaria.json) | Nieve, bosques, cabaña central y franjas a 40 cm del centro. |
| [WM04 · Montfort](escenarios/wm04-montfort.json) | Paso entre montañas, dos casas fortificables, muralla y puerta del castillo. |
| [WM06 · Bockenhof](escenarios/wm06-bockenhof.json) | Cuatro accesos, castillo Totsmann, atalaya, terraplenes, iglesia y granja. |
| [WM10 · Schron Grabbern](escenarios/wm10-schron-grabbern.json) | Loma, reducto, carretera, arroyo y puente. |
| [WM11 · Mittlenberg](escenarios/wm11-mittlenberg.json) | Cruce de caminos, aldea, colinas y bosques. |

Para compartir tu diseño, abre **Escenarios → Exportar**, escribe un nombre y pulsa **Exportar mi terreno**. Se descarga el terreno que está en la mesa, aunque estés viendo otra plantilla. **Importar JSON** muestra el diseño antes de aplicarlo. El archivo `.escenario.json` admite hasta 2 MB. Solo guarda el nombre, las notas del escenario, las medidas, el paisaje, el color, la rejilla y la escenografía. Para llevarte también los ejércitos y el turno usa **Archivo → Partida completa**.

## Bloquear el terreno y mover brigadas

El candado de la pizarra o **Mesa → Bloquear escenografía** fija el terreno. Puedes medir y seleccionar bosques para hechizos. Vaciar la mesa conserva el terreno bloqueado. Desbloquéalo para editarlo o cambiar el tamaño de una mesa con terreno.

1. Pulsa **Brigada** y toca de dos a cuatro tropas del mismo bando. Repite el toque para quitar una. También puedes usar Mayús + clic o **Mesa → Localizar pieza**. La selección deja fuera personajes y accesorios.
2. **Agrupar** conserva la posición de las tropas. Si están separadas, **En línea** las coloca en contacto para preparar el despliegue. Comprueba el espacio disponible. Arrastrar o girar una integrante mueve a todas. Deshacer revierte el gesto completo.
3. Pulsa **Dar orden** y elige un personaje aliado. También puedes empezar con el personaje y marcar las tropas en **Mando**. Una tirada cubre todo el grupo. La app toma las posiciones de la primera tirada como referencia del inicio de las órdenes. Si las tropas se juntan más tarde, avisa al intentar darles una orden conjunta.
4. Con una orden recibida, **Separar unidad** aparta la seleccionada de un grupo de tres o cuatro. **Desagrupar** libera a todas. Las cargas se resuelven individualmente y las que no carguen deben acabar en contacto. Para un movimiento posterior, da otra orden a cada unidad o subgrupo y termina con uno antes de pasar al siguiente. Se conserva la penalización por órdenes previas. La mesa permite mover libremente. Comprueba el recorrido de cada peana y las excepciones en [Órdenes de brigada](https://warmaster.info/en/revolution/rules/command#brigade-orders).

El bloqueo y las brigadas se guardan en la partida y en su JSON. La selección sin confirmar es temporal.

En una brigada, **Formación** propone línea, filas o columna. Elige la primera unidad y la que fija el frente. Revisa las distancias antes de aplicar el cambio. **Deshacer** restaura el grupo completo.

## Reformar unidades

En **Pieza → Reformar por peanas** puedes partir de una línea o una columna, elegir una peana numerada y tocar otra casilla. Las posiciones deben quedar conectadas por los lados. La vista previa muestra el cambio y el recorrido recto de cada peana en centímetros. **Cancelar** deja la mesa intacta. **Aplicar formación** mantiene una sola unidad con sus puntos, impactos, órdenes y pertenencia a la brigada. Al cambiar el número de peanas en una formación personalizada se vuelve a línea. Para representar una unidad de una sola peana, elige 1 en el selector de cantidad.

Durante un arrastre se dibuja la posición inicial. Soltar confirma el cambio. Escape o una cancelación del gesto lo descartan.

## Perfil y punto de ruptura

Toca una unidad con **Mover** y pulsa **Perfil** o abre **Pieza**. El perfil muestra ataques, impactos por peana, armadura, mando, peanas restantes, paso ordinario y coste con equipo. Se mantienen los valores del catálogo al renombrar o cambiar de miniatura. Los impactos recibidos se muestran aparte. Para fichas propias sin perfil utiliza **Completar perfil manual**.

El editor indica las unidades que cuentan y el umbral. **Partida** compara las bajas con ese umbral. Se excluyen los personajes y se redondea la mitad de las unidades hacia arriba. Una tropa reducida de tres peanas a una aporta media baja. La pérdida del general genera un aviso independiente. Consulta el [final de la batalla](https://warmaster.info/en/revolution/rules/end-of-the-battle).

- [Bretonia](https://warmaster.info/en/revolution/armies/bretonnia) cuenta caballeros, caballeros del Grial y caballeros de pegaso.
- [Nippon](https://warmaster.info/en/revolution/armies/nippon) añade una unidad al umbral de retirada.
- Las mejoras asignadas no suman unidades independientes. Usa **Excluir de la ruptura** para excepciones y tropas invocadas. Las piezas manuales sin ejército requieren que revises su inclusión. Durante la batalla usa **Dar de baja** para conservar el recuento inicial. **Eliminar** corrige el montaje y cambia la base del cálculo.

## Llevar una partida local

Durante el arrastre las líneas se muestran verdes dentro del paso ordinario y rojas al superarlo. Una brigada toma el paso de su miembro más lento. Puedes completar el movimiento en ambos casos.

- **Cámara** descarga la mesa completa en PNG con fecha y hora y con las ayudas visibles. En pantallas horizontales estrechas puedes usar **Archivo → Exportar PNG**.
- **Archivo → Registrar partida** guarda la crónica local. Activa **[Informe de batalla ilustrado](docs/TUTORIAL.md#informe-de-batalla-ilustrado)** para añadir mapas por turno o fase, destacar momentos, editar flechas y descargar el informe en HTML o cada mapa en SVG. Disponible en Pizarra, Solo y salas.
- **Dados → Música de batalla** permite activar, pausar, cambiar de pista y ajustar el volumen. Las dos versiones de *Fortis In Tenebris* proceden de los archivos aportados por el usuario. En la web se solicitan al reproducirlas y se almacenan en caché si hay espacio. El sonido de los dados se crea localmente y se puede desactivar por separado.

- **Partida** permite elegir el primer bando antes de emitir órdenes. Con unidades de ambos colores aparece el turno junto al selector de fase. El paso de turno pide confirmación, reinicia las órdenes y vuelve a la fase de mando. La ronda avanza cuando vuelve a jugar el primer bando. Reiniciar turnos conserva la mesa, los dados y las bajas.
- **Dados** muestra las caras sobre la mesa y destaca en dorado los éxitos. La tirada se calcula una sola vez. Puedes omitir la animación o desactivarla. También se respeta la preferencia del sistema para reducir el movimiento. Se guardan 50 tiradas por pizarra y se muestran las últimas 20. Borrar el historial mantiene las órdenes del turno.
- **Mando** se activa al seleccionar un personaje de un bando. Elige de una a cuatro unidades aliadas por su posición. La app calcula la distancia entre bordes, la cercanía enemiga, las bajas y las órdenes sucesivas. En brigada usa el objetivo más alejado y la mayor penalización de bajas. Marca terreno denso si corresponde, introduce los ajustes y tira 2D6. Para excepciones, revisa los avisos y confirma que se deben ignorar. Un personaje sin valor de mando numérico requiere introducirlo manualmente. Ver [Mando e iniciativa](https://warmaster.info/en/revolution/rules/command) y [Personajes y pifias](https://warmaster.info/en/revolution/rules/characters).
- **Deshacer y rehacer** actúan sobre hasta 100 movimientos del turno, incluidas cargas y evasiones. También puedes usar Ctrl o Cmd + Z y añadir Mayús para rehacer. El historial de gestos se vacía al recargar, cambiar de turno, redimensionar o cargar otra mesa. Después de pasar turno, Partida permite restaurar las piezas y las bajas del inicio de ese turno sin borrar tiradas ni órdenes.
- **Peanas y bajas**. Al preparar la mesa, el selector de peanas fija el número inicial y actual. Durante la partida usa − Peana y + Peana. En **Otros puntos** añade solo costes que no estuvieran asignados en la lista. **Dar de baja** retira la pieza y la cuenta en el marcador. **Eliminar** solo corrige el montaje. Partida muestra las bajas, la ruptura, los puntos de victoria obtenidos del contrario y la opción de recuperar una pieza. Ver [Final de la batalla](https://warmaster.info/en/revolution/rules/end-of-the-battle).

### Escenario, excepciones y recordatorios

- **Pieza** permite excluir una tropa de la ruptura o de los PV por separado. Por ejemplo, las [tropas levantadas por los Reyes Funerarios](https://warmaster.info/en/revolution/armies/tomb-kings) pueden necesitar ambas exclusiones.
- Añade una ficha **Objetivo**, abre **Pieza** y asigna bando y valor. Al cambiar el control, los puntos pasan al nuevo bando. **Neutral** retira el premio. **Partida** desglosa bajas, objetivos y ajustes de escenario. Evita anotar el mismo objetivo también como ajuste manual.
- Marca **Terreno infranqueable** para recibir avisos al cruzar el elemento con una tropa. El aviso es orientativo. El jugador decide si deshace el movimiento. Los objetivos puntuables, sus propietarios y los ajustes de PV se guardan en la partida completa. El JSON de escenario conserva las marcas de terreno infranqueable.
- **Partida → Notas y efectos** permite anotar algo de la ronda o fijar un recordatorio al final de la fase, del turno o del turno siguiente. El aviso permanece hasta pulsar **Resolver**. La aplicación no quita estados de las tropas automáticamente.

## Pasar una batalla de PC a móvil

En **Pizarra → Archivo → Partida completa**, pulsa **Exportar JSON**. En el otro dispositivo abre **Importar JSON**, revisa el resumen y elige **Abrir copia**. Usa **Guardar** para conservar la copia como partida independiente. La apertura sustituye el autoguardado actual. Antes de abrir otra partida, guarda la que quieras conservar.

El archivo `.warmaster.json` admite hasta 2 MB. Incluye la mesa, la escenografía, las tropas, las fichas, las reglas, las bajas, el turno, las órdenes, las últimas 50 tiradas y, si existe, la copia del inicio de turno. El zoom, la selección, las plantillas temporales, los gestos reversibles y las listas privadas se quedan en el dispositivo. Para enviar solo un ejército, sigue usando **Ejércitos → Exportar**.

## Mantenimiento y pruebas

- `node scripts/escenarios.cjs` regenera los diez JSON y el catálogo local `js/scenarios.js`. Incluye cinco diseños propios y cinco adaptaciones de los planos WM. Los jugadores acuerdan los efectos de cada tipo de terreno.

- `python3 -B scripts/catalogo.py` requiere Python 3.10 o posterior. Lee las tablas de la fuente y regenera `data/armies.json` y `js/data.js`. Admite como argumento una carpeta con las páginas descargadas en archivos como `empire.html`. Si cambia el orden de los perfiles, revisa `scripts/nombres.txt`. Al cambiar de edición revisa también las formas en `scripts/hechizos.py`, las excepciones y la versión.
- `node --test tests/*.test.js` ejecuta las pruebas de catálogo, listas, geometría, órdenes, bajas y archivos de partida sin dependencias externas.
- `npm test --prefix server` prueba el servicio con WebSocket tras instalar sus dependencias. Usa `WM_SOAK=1 npm test --prefix server` para ejecutar la prueba de 30 minutos con reloj real.
- `node tests/browser.cjs` ejecuta la prueba opcional con Playwright, Chromium y las dependencias de servidor instaladas. Admite `CHROMIUM_PATH` para indicar otro ejecutable de Chromium. Usa un servidor temporal en la interfaz local y un perfil efímero. Para guardar capturas, define `WM_PREVIEW` con una carpeta existente y su separador final. Para regenerar las capturas del tutorial ejecuta la misma prueba con `WM_GUIDE=1`. La captura de la invitación oculta el enlace.
- [Revisión funcional y límites](docs/REVISION.md) · [Plan de partida y colaboración en tiempo real](docs/PLAN.md) · [Ilustración de cabecera](docs/arte.md).

Proyecto personal sin afiliación con los titulares del juego. La app incluye estadísticas, nombres y referencias. El reglamento completo se consulta en la fuente.
