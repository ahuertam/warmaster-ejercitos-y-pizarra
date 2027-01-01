# Modo Solo · jugar contra la máquina

Plan inicial del 25 de diciembre de 2026. Consulta el [estado actualizado](#6-estado) del 28 de diciembre y el [tutorial de despliegue](TUTORIAL.md#desplegar-en-solo). Sigue la misma regla que el resto de la pizarra: las ayudas proponen y la mesa manda. **Mover** sigue disponible para que el jugador corrija o resuelva a mano cualquier excepción.

## 1. Objetivo

En **Solo**, una persona juega en su dispositivo, sin servidor de salas, contra uno o varios bandos controlados por la aplicación («la máquina»). La máquina despliega, da órdenes, carga, dispara, lanza hechizos y resuelve combates con las mismas reglas y ayudas que usa un jugador. Cada jugada suya queda en el historial, en el informe y en deshacer, igual que una jugada humana.

Fuera de alcance en la primera versión:
- Jugar contra la máquina dentro de una sala en línea.
- Excepciones que hoy ya se aplican a mano: efectos de objetos mágicos en partida, Steam Tank y Engendro sin retroceso, y parte de los efectos de hechizo.

## 2. Qué existe y se puede reutilizar

La mayor parte de las reglas ya está en módulos que funcionan igual en navegador y en Node, sin interfaz. Es la base adecuada para un jugador automático y para probarlo sin navegador.

| Necesidad | Pieza existente |
| --- | --- |
| Estado y jugadas reproducibles | `js/actions.js` (move, phase, pass, objective, note), `battle.moves` (deshacer) y `archive.read` (validación). |
| Turno, mando y fases | `battle.firstTurn`, `nextTurn`, `order` (calcula la tirada objetivo con distancia, enemigo cercano, terreno denso y bajas), `resolve`, `paces`, `maneuverIssue` y `orderStart`. |
| Brigadas y formación | `battle.group`/`detach`, `geometry.fitGroup`, `lineUp`, `rotateGroup`, `constrain`, `fits` y `js/formation.js`. |
| Carga, iniciativa y evasión | `geometry.charge`, `chargePlan`, `initiativeTargets`, `evadePlan` y `sweeps`, con terreno por tipo de tropa (`TERRAIN`, `routeIssue`). |
| Disparo | `geometry.sight`, `assist.shooting`, `volley`, `trajectory` (rebote y ensarte), `driveBack` y `variableAttacks`. |
| Magia | `js/spells.js` (96 hechizos con alcance y forma) y `assist.cast`; dispersión con `canDispel`. |
| Combate | `assist.combat`, `supports` (apoyos contados en mesa), `outcome` (vencedor, diferencia y retirada repartida). |
| Despliegue | `armies.js` `deploy` (franja por equipo, con aliados), `deployment.js` (guía, exploración y reservas) y los escenarios con zonas. |
| Puntuación y ruptura | `battle.score` y `objectives`, por equipo. |
| Varios bandos | `team`/`allied` y `board.players` (2–4) de la partida con aliados. |

## 3. Qué falta

### 3.1 Motor (sin interfaz)
1. **Controlador por bando.** Guardar en la partida `board.solo = {seats:{b:"cpu"}, level, seed}`, y validarlo en `archive.js`. Con aliados, la máquina puede llevar cualquier plaza: el rival, los dos rivales o el aliado del jugador.
2. **Dados con semilla.** Hoy `match.js` usa `Math.random`. Hace falta un generador con semilla (por ejemplo mulberry32) para repetir una partida, depurar y comparar niveles. La semilla se guarda en la partida.
3. **Jugada como dato.** Cada decisión de la máquina debe ser una lista de eventos que aplique el mismo `dispatch`/`actions` que usa la interfaz. Así funcionan sin código aparte el deshacer, el informe y la restauración del turno. Las acciones que hoy solo existen en la interfaz se pasan a funciones puras: orden con su tirada, carga, disparo con armadura y retroceso, y hechizo.
4. **Colocación tras el combate.** Es lo que más falta. `assist.outcome` calcula cuántos centímetros se retira el perdedor, pero no hay geometría que coloque la retirada, la persecución ni el avance; hoy lo hacen los jugadores con **Mover**. Hacen falta funciones `retreatPlan`, `pursuePlan` y `advancePlan` en `geometry.js`, con terreno, bordes de mesa, unidades que bloquean y desbandada. Si no hay colocación válida, la máquina pide al jugador que la coloque y le muestra la medida.
5. **Selección de objetivos.** Una evaluación de la mesa que puntúe, para cada tropa, la amenaza, los objetivos del escenario, las unidades enemigas débiles o aisladas, la línea de visión y la distancia a la ruptura propia y rival.

### 3.2 La máquina («IA»)
Se avanza por niveles. Cada nivel reutiliza el anterior.

| Nivel | Comportamiento |
| --- | --- |
| **Recluta** | Reglas fijas: avanzar hacia el enemigo o el objetivo más cercano, cargar si `chargePlan` es válido, disparar al blanco obligatorio y retirarse con lo mínimo. Órdenes una a una, por cercanía al personaje. |
| **Veterano** | Táctica por pasos. (1) Asigna a cada tropa una misión: atacar, mantener, cubrir un flanco u ocupar un objetivo. (2) Agrupa en brigadas las tropas contiguas con la misma misión. (3) Ordena las órdenes por importancia y probabilidad de éxito (2D6 ≤ total, calculado con `battle.order`), sabiendo que un fallo del general corta el turno. (4) Escoge destino dentro del paso con `constrain` y terreno. (5) Evita el alcance de las cargas enemigas si no gana nada. |
| **General** | Además: anticipa una jugada. Simula varios órdenes posibles con el motor y dados con semilla (Monte Carlo corto) y se queda con el de mejor valor esperado. Elige el hechizo por efecto esperado, guarda tropas en reserva y explota la ruptura rival. |

La máquina también tiene que **responder a decisiones del jugador**:
- evadir o aguantar una carga;
- intentar una dispersión;
- tirar la armadura de sus unidades;
- elegir la dirección de retirada y si persigue;
- aprobar una incidencia de las tablas (pifia, salida de mesa).

### 3.3 Interfaz
1. **Entrada.** **Pizarra → Mesa → Jugadores** gana la opción **Solo contra la máquina** (o un botón en el Archivo), con estos ajustes: bando de la máquina, nivel, lista de ejército de la máquina y semilla opcional.
2. **Lista de la máquina.** Se elige entre «Mis listas», o la genera un **generador de listas** por ejército y puntos que respete mínimos, máximos y personajes (`rules.roster`). El generador sirve también fuera del modo Solo.
3. **Turno de la máquina.** Un aviso fijo «Turno de la máquina» y la jugada animada pieza a pieza con su explicación («Caballeros: orden de carga a Ballesteros · necesita 8 · sale 6»). Controles de pausa, paso a paso, velocidad (lenta, normal o instantánea) y **Deshacer turno de la máquina**, que restaura el checkpoint del inicio de su turno.
4. **Peticiones al jugador.** Un aviso no bloqueante, como el de las propuestas en sala, para que el jugador decida sus reacciones (evadir, dispersar, armadura). Si no hay respuesta, se usa el valor por defecto que fija la regla.
5. **Bloqueos.** Durante el turno de la máquina el jugador no mueve tropas, salvo que pause. **Jugar en línea** se desactiva en Solo.
6. **Informe y ayuda.** El informe marca las jugadas de la máquina. Hay una sección de Ayuda propia y textos en inglés.

### 3.4 Rendimiento y pruebas
- Una decisión debe tardar menos de 200 ms en un móvil medio. Los niveles Veterano y General van en un **Web Worker**, para no congelar la mesa. El motor es el mismo módulo que se carga en Node.
- **Máquina contra máquina en Node** (`tests/solo.test.js`): partidas completas con semilla y estas invariantes:
  - ninguna jugada viola `maneuverIssue`, `constrain`, el terreno ni la mesa;
  - el turno siempre termina;
  - la partida acaba por ruptura o por rondas;
  - `archive.read` acepta el estado tras cada jugada.
- **Equilibrio.** Más de 100 partidas por pareja de niveles, con tasa de victoria esperada: General > Veterano > Recluta.
- **Navegador** (`tests/solo.cjs`): abrir Solo, desplegar, jugar dos turnos, deshacer el turno de la máquina, guardar y volver a abrir.

## 4. Fases

| Fase | Entrega | Criterio de aceptación |
| --- | --- | --- |
| **0. Base** | Dados con semilla, `board.solo` en archivo y controlador por bando. Las acciones de la interfaz (orden, carga, disparo, combate) pasan a funciones puras reutilizables. | Las pruebas actuales pasan sin cambios de comportamiento. Una partida con semilla se repite idéntica. |
| **1. Recluta jugable** | Despliegue automático, órdenes simples, avance, disparo obligatorio y combate con colocación pedida al jugador. Turno animado, pausa y deshacer turno. | Una partida completa contra Recluta en móvil y escritorio. Máquina contra máquina en Node sin jugadas ilegales. |
| **2. Movimiento completo** | `retreatPlan`/`pursuePlan`/`advancePlan`, iniciativa y evasión, brigadas y reacciones del jugador. | La máquina coloca sola la mayoría de las retiradas (meta: más del 90 % en las pruebas) y pide ayuda en el resto. |
| **3. Veterano** | Misiones, objetivos del escenario, magia con elección de hechizo, reservas, exploración y generador de listas. | Veterano gana a Recluta en más del 75 % de 100 partidas con semilla. |
| **4. General** | Simulación de una jugada en un Web Worker y control del tiempo por decisión. | General gana a Veterano en más del 60 %; menos de 200 ms por decisión en móvil. |
| **5. Aliados y equipos** | La máquina en cualquier plaza de 3 o 4 jugadores, incluido el aliado del jugador. | 2 contra 2 con un humano y tres máquinas, y 1 humano + 1 máquina contra 2 máquinas. |

## 5. Riesgos

- **Excepciones a mano.** Las reglas que hoy aplica el jugador (objetos, algunos hechizos, tanques) no las conocerá la máquina. Se avisa en el informe y se deja al jugador corregir con **Mover**.
- **Geometría de combate.** La colocación tras el combate es el trabajo más largo y con más casos (esquinas, varias unidades, terreno). La salida de emergencia es pedir la colocación al jugador.
- **Rendimiento en móvil** del nivel General. Se limita por tiempo y no por número de simulaciones.
- **Sensación de trampa.** Los dados con semilla son visibles y reproducibles, y cada decisión explica su motivo. La máquina nunca ve información que el jugador no podría ver: en despliegue secreto, la máquina despliega antes de ver el plan rival.

## 6. Estado

Entregado el 25 de diciembre de 2026. Pestaña propia **Solo** junto a Ejércitos y Pizarra, con su mesa guardada aparte (`wm-board-solo`).

| Fase | Hecho |
| --- | --- |
| **0. Base** | Dados con semilla (mulberry32) en `board.solo.state`, también para las tiradas del jugador en Solo. `board.solo` validado en `archive.js` (`solo.read`). Motor sin interfaz en `js/solo.js`, cargado igual en navegador, Web Worker y Node. |
| **1. Recluta** | Despliegue en la franja del equipo, apartando la escenografía (`place`, `settle`), órdenes con la misma tirada de `battle.order`, avance, disparo obligatorio al más cercano con armadura y retroceso, combate con apoyos (`assist.supports`) y retirada. Turno animado con pausa, paso a paso, velocidad y deshacer turno. |
| **2. Movimiento completo** | `retreatPlan`: recto por el eje de la unidad, desvíos de hasta 60°, atravesando tropas propias que no combaten (quedan confundidas); rodeada, se destruye; sin hueco, pide al jugador que la coloque. `pursuePlan`: la caballería y los carros persiguen. Cargas por iniciativa y por orden con `chargePlan` (también deslizando y escalonando). Brigadas de tropas contiguas. |
| **3. Veterano** | Misiones por tropa (proyectiles a su alcance, caballería contra la presa más débil, objetivos del escenario), brigadas, zona de peligro (no se queda a tiro de una carga desfavorable), magia de daño con dispersión, generador de listas (`generateList`) y despliegue con flancos y frente de proyectiles. |
| **4. General** | Simula cada orden candidata sobre una copia de la mesa y la puntúa con `evaluate`. El turno se calcula en `js/solo-worker.js`, con vuelta al hilo principal si el navegador no admite el Worker. |
| **Desafíos** | Doce batallas independientes en `js/challenges.js`: escenario, rival con lista fija, nivel, puntos, rondas, quién empieza y semilla; en WM02 y WM11, también tu ejército. Los ganados se guardan en `wm-solo-won` y se marcan con ✓. |
| **5. Aliados** | Partidas 2 contra 2: tú y un aliado máquina contra dos máquinas, o tú y otro jugador en el mismo dispositivo contra dos máquinas. El aliado máquina juega su parte de cada fase con **Juega Verde**. |

**Resultados históricos previos a los ajustes del 28 de diciembre** (`npm run solo-balance`, 40 partidas con semilla a 1000 puntos y 8 rondas, alternando bandos y cinco parejas de ejércitos):

- Veterano contra Recluta: 30 victorias, 8 derrotas y 2 empates (75 %).
- General contra Veterano: 19 victorias, 20 derrotas y 1 empate (48 %): en esa muestra no hubo una ventaja clara.
- Retiradas colocadas por la máquina: 95–96 %.
- Tiempo medio por turno completo en Node: unos 150 ms con Veterano y 250 ms con General.

### Despliegue y campaña

- **Manual** es el valor inicial. Los dos ejércitos aparecen sobre la mesa. La máquina espera hasta **Comenzar batalla** aunque le corresponda abrir. Arrastra, gira, reforma y usa **Crear brigada → Agrupar → Formación**. Puedes volver de Pizarra sin perder la colocación. Empezar limpia el historial de movimiento de la preparación y conserva brigadas y formaciones.
- En móvil la vista manual se centra en las tropas azules. Los rivales y aliados automáticos intentan formar brigadas desde el despliegue en los tres niveles. Agrupan entre dos y cuatro tropas del mismo color en contacto, de tipo, paso y función compatibles. Dejan fuera personajes y reservas. Si hay cinco tropas contiguas intentan formar un grupo de tres y otro de dos. Las órdenes pueden cambiar el grupo según la misión y el espacio disponible.
- **Con guía** abre los modos de despliegue. Los exploradores se suman por equipo. La máquina reserva infiltradores, intenta su entrada con una orden y devuelve a reservas los que fallan. Puedes revisar tus reservas manualmente. **Automático** empieza en cuanto se colocan las listas.
- Hay doce desafíos independientes. La campaña enlaza **I · El deshielo**, **II · Los puentes** y **III · La última guardia**. Al ganar se abre el capítulo siguiente en este navegador. Los dos últimos son batallas con aliado.
- La opción de reacciones propone revisar evasiones al comenzar tu mando. Si puedes dispersar, la máquina espera tu decisión y conserva la tirada de lanzamiento. El cálculo se repite desde la misma semilla con tus respuestas.

### Por qué actúa la máquina

Activa **Asistente de partida** en Opciones y abre el registro de Solo. Cada orden nueva conserva la probabilidad calculada, la cantidad de unidades y la prioridad asignada por el motor. Cuando existe una segunda candidata también se conserva su nombre y prioridad. Las cargas indican sector y recorrido máximo. El desglose se genera al tomar la decisión y se guarda en la partida.

Para comparar niveles intercambiando bandos con la misma semilla de partida, usa `npm run solo-balance -- general veterano 4 1000 --paired` y repite con 2000. El recuento de órdenes observa el historial disponible al final de cada turno, limitado a 50 tiradas.

### Motor y límites

El General valora amenazas de carga, flancos y apoyos. El combate reparte ataques por contactos de peana y puede proponer un avance tras destruir al enemigo. El motor incluye terror en algunos perfiles, Marchitar, Escalofrío y tres hechizos de terror, dos espadas, algunas pifias y excepciones al retroceso. Al jugar fases por separado, los modificadores de magia se conservan hasta el combate. Referencias de [mando](https://warmaster.info/en/revolution/rules/command) y [combate](https://warmaster.info/en/revolution/rules/combat).

Revisa manualmente los rayos que atraviesan varias unidades, personajes unidos, cargas conjuntas, emboscadas especiales, el mando en terreno denso y los efectos de objetos, pifias o hechizos sin automatizar. Un nuevo contacto al perseguir o avanzar puede exigir resolver la respuesta y el combate a mano. El despliegue local es visible. La privacidad por planes corresponde a las salas.

Para repetir la comparación usa `npm run solo-balance -- general veterano 40 2000`. Admite 1000 o 2000 puntos y alterna los dos niveles sobre diez parejas de ejércitos. En la prueba final del 28 de diciembre, Veterano ganó las cuatro partidas a 2000 puntos contra General (semillas 1000 a 1003). La media fue de 1828 ms por turno en Node. La muestra cubre solo dos emparejamientos. Para evaluar el equilibrio hacen falta más partidas y comparar ambos bandos por emparejamiento.
