"use strict";
// Ayuda de uso integrada. Cada sección tiene un identificador para abrirla desde los botones «?».
// El texto describe la interfaz actual; al cambiar un botón, actualiza aquí su nombre.
const HELP={
  es:[
    {id:"start",title:"Primeros pasos",body:[
      "La aplicación tiene tres pestañas. En <b>Solo</b> juegas contra la máquina. También tienes <b>Ejércitos</b>, para preparar la lista, y <b>Pizarra</b>, para jugar en una mesa a escala.",
      "Recorrido básico: elige el ejército y los puntos → añade unidades desde el catálogo → <b>Añadir mínimos</b> si faltan obligatorias → asigna monturas y objetos → <b>Guardar lista</b> → <b>Desplegar</b> en tu bando.",
      "Todo se guarda en este navegador. Exporta las listas y las partidas antes de cambiar de dispositivo o de dirección web.",
      "La bandera de arriba a la derecha cambia el idioma sin recargar. El botón ♪ pone o quita la música de batalla, que suena en bucle; la pista y el volumen, el sonido de los dados y la animación de las tiradas están en <b>⚙ Opciones</b>, que también da acceso a la ayuda, a <b>Mis listas</b> y a instalar la aplicación desde el móvil."]},
    {id:"armies",title:"Preparar la lista",body:[
      "Pulsa una unidad del catálogo para añadirla y usa − y + para ajustar la cantidad. El contador muestra los puntos libres y los avisos de mínimos, máximos y cupos compartidos.",
      "<b>Ruptura</b> indica cuántas unidades puedes perder antes de que el ejército se retire.",
      "Los apoyos (por ejemplo, hostigadores) se añaden como mejora y se asignan a una unidad que los admita."]},
    {id:"mounts",title:"Monturas y objetos mágicos",body:[
      "<b>Monturas</b>: debajo de la lista aparece cada General, Héroe o Hechicero con un selector de montura. Elige el grifo, el dragón, el carro, etc. La montura se añade a la lista con su coste y queda asignada a ese personaje. «Sin montura» la quita.",
      "Solo se ofrecen las monturas que ese personaje puede llevar según su ejército. Por ejemplo, en el Imperio, el Altar de guerra es solo para el Hechicero y necesita Flagelantes. Cada personaje lleva una montura.",
      "En la <b>Pizarra</b>, el panel <b>Pieza</b> de un personaje también tiene <b>Montura</b>. El personaje se dibuja montado y su coste se actualiza. En sala, cambiarla con la batalla empezada necesita la aprobación del rival. Las opciones agotadas (por ejemplo, un grifo por cada 1000 puntos) aparecen desactivadas.",
      "<b>Mejoras y objetos</b> asigna el resto: apoyos, objetos mágicos del reglamento (uno por unidad o personaje, uno de cada por ejército) y objetos personalizados con su coste."]},
    {id:"board",title:"Jugar en la pizarra",body:[
      "En la mesa usa la rueda del ratón o separa y junta dos dedos. El zoom sigue al cursor o al centro de los dedos. Pulsa el porcentaje para encajar la mesa.",
      "Herramientas de la barra: <b>Mover</b> (arrastra; muestra los centímetros y el saldo de la orden), <b>Medir</b>, <b>Cargas</b> (propone la línea de batalla y comprueba alcance, visión y terreno), <b>Brigada</b> y <b>Hechizos</b>.",
      "Toca una unidad para abrir su ficha: <b>Dar orden</b>, <b>Disparar</b>, <b>Magia</b>, perfil, <b>Dar de baja</b> o <b>Dejar en reserva</b>.",
      "Paneles: <b>Pieza</b> (datos, formación, montura, aspecto), <b>Mesa</b> (tamaño, terreno, rejilla, despliegue), <b>Dados</b> (tiradas, combate y sucesos) y <b>Archivo</b> (guardar, exportar, jugar en línea).",
      "↶ y ↷ deshacen y rehacen movimientos. <b>Partida</b> muestra puntos, bajas y notas. Si una ayuda automática no encaja con una situación, mueve a mano con <b>Mover</b>: la pizarra no bloquea el arbitraje de los jugadores."]},
    {id:"turn",title:"Turno, fases y órdenes",body:[
      "El selector de fase sigue el orden Mando e iniciativa → Disparo y magia → Combate. <b>Pasar turno</b> entrega la mesa al otro bando.",
      "<b>Dar orden</b> calcula el mando con la distancia, los enemigos cercanos y las órdenes repetidas, y tira 2D6. En brigada, selecciona las unidades con <b>Brigada</b> y pulsa <b>Dar orden</b>.",
      "<b>Disparar</b> cuenta las peanas que ven al blanco, aplica la cobertura y guía la armadura y el retroceso. <b>Magia</b> comprueba alcance y forma del hechizo, avisa de la dispersión y tira sus ataques.",
      "En <b>Dados → Combate asistido</b>, la ayuda suma impactos, apoyos y bonificaciones y propone el resultado."]},
    {id:"solo",title:"Solo contra la máquina",body:[
      "La pestaña <b>Solo</b> es una partida en este dispositivo contra la máquina, con su propia mesa: la de <b>Pizarra</b> no se toca.",
      "En <b>Nueva partida</b> eliges tu lista (o una al azar), el ejército y el nivel de la máquina, los jugadores, los puntos, las rondas, quién empieza, el escenario y la semilla de los dados.",
      "En <b>Despliegue manual</b> la máquina espera. Arrastra las tropas, pulsa <b>Crear brigada</b>, selecciona de dos a cuatro y pulsa <b>Agrupar → Formación</b>. Elige línea, filas o columna. Pulsa <b>Comenzar batalla</b> cuando hayas terminado. Con <b>Automático</b> se omite este paso.",
      "Niveles: <b>Recluta</b> sigue reglas sencillas y elige objetivos al azar; <b>Veterano</b> asigna misiones, forma brigadas y evita cargas desfavorables; <b>General</b> simula cada orden antes de darla.",
      "Toca el estado de la barra de Solo (▾) para plegarla en una línea o desplegar velocidad, deshacer, nueva partida y registro. En móvil empieza plegada y, en horizontal o a pantalla completa, flota sobre la esquina de la mesa.",
      "Tú juegas con las herramientas de siempre y pasas el turno. La máquina juega el suyo animado y explica cada jugada en el registro. Puedes pausar, avanzar paso a paso, cambiar la velocidad o <b>Deshacer turno de la máquina</b>.",
      "<b>Resolver combates</b> tira los combates de tu fase con los dados de ambos bandos. Si una retirada no cabe, la máquina te pide que la coloques a mano con <b>Mover</b>.",
      "Con <b>Tú y un aliado máquina</b>, el botón <b>Juega Verde</b> mueve a tu aliado en cada fase. Con <b>otro jugador aquí</b>, Verde lo mueve una persona en el mismo dispositivo.",
      "En <b>Desafío</b> hay batallas preparadas: escenario, ejército y lista del rival, nivel, puntos, rondas y quién empieza ya vienen fijados, y en los históricos (WM02, WM11) también tu ejército. Los desafíos ganados quedan marcados con ✓.",
      "Empieza la campaña por <b>I · El deshielo</b>. Una victoria abre la batalla siguiente. Puedes activar la guía de despliegue y las preguntas de evasión y dispersión al crear la partida.",
      "Los dados usan la semilla de la partida: con la misma semilla, la máquina repite tiradas y decisiones. Algunos objetos mágicos, hechizos y reglas especiales siguen necesitando tu intervención."]},
    {id:"allies",title:"Tres o cuatro jugadores",body:[
      "Por defecto juegan dos. En <b>Pizarra → Mesa → Jugadores</b> puedes elegir 3 (Azul y Verde contra Rojo) o 4 (además Morado con Rojo).",
      "Los aliados forman equipo: comparten turno, zona de despliegue, puntuación y punto de ruptura. Un equipo se retira cuando caen todos sus generales.",
      "Cada jugador mueve, da órdenes y forma brigadas solo con su ejército. Al desplegar, el jefe ocupa una mitad de la franja de su equipo y el aliado la otra.",
      "En sala hay un enlace por color libre. En <b>Opciones de aliados</b> puedes alternar el mando y autorizar a los generales a dar órdenes al aliado. Las acciones que piden acuerdo las aprueba un jugador del equipo rival (si aún no hay rival, el anfitrión). Para bajar el número de jugadores, retira antes la plaza del aliado."]},
    {id:"room",title:"Jugar en línea: qué necesitas",body:[
      "Una sala conecta dos dispositivos a la misma mesa. Para ello hace falta un <b>servidor de salas</b>: un pequeño programa que arranca uno de los jugadores en su ordenador. La web publicada no lo incluye, por eso el campo <b>Servidor de salas</b> sale vacío.",
      "<b>Misma wifi (lo más fácil).</b> 1. Instala <a href=\"https://nodejs.org/\" target=\"_blank\" rel=\"noopener\">Node.js ↗</a> (LTS) y descarga el proyecto de <a href=\"https://github.com/ahuertam/warmaster-ejercitos-y-pizarra\" target=\"_blank\" rel=\"noopener\">GitHub ↗</a> con <b>Code → Download ZIP</b>. 2. Abre una terminal en la carpeta y ejecuta una vez <code>npm ci --prefix server</code>. 3. Ejecuta <code>npm run lan --prefix server</code> y permite las conexiones en redes privadas si el sistema pregunta. 4. Abre la dirección que aparece (por ejemplo <code>http://192.168.1.20:8787</code>): el servidor ya viene rellenado.",
      "Esa dirección es otro sitio para el navegador: tus listas y partidas de la web publicada no aparecen. Pásalas con <b>Mis listas → Exportar/Importar</b> y <b>Archivo → Exportar/Importar JSON</b>.",
      "<b>Desde casas distintas.</b> Instalad los dos una VPN gratuita como <a href=\"https://tailscale.com/\" target=\"_blank\" rel=\"noopener\">Tailscale ↗</a>, comparte tu ordenador con el otro jugador y arranca <code>HOST=100.x.y.z npm run lan --prefix server</code> con tu dirección de la VPN (la consola la muestra). Otra opción es un servidor en Internet con dirección <code>wss://</code> (ver docs/SALAS.md).",
      "<b>Crear la sala.</b> 1. Prepara la mesa o marca <b>Crear con mesa vacía</b>. 2. En <b>Pizarra → Archivo → Jugar en línea</b> escribe tu alias y elige bando. 3. Pulsa <b>Crear sesión</b> y luego <b>Copiar enlace</b>, y envíalo en privado (WhatsApp, correo…). 4. Cuando el otro pida la plaza, pulsa <b>Aceptar</b>. 5. Cada uno despliega desde <b>Ejércitos → Desplegar</b>.",
      "La invitación sirve una vez y caduca en 15 minutos: <b>Renovar todos los enlaces</b> crea otra. Con 3 o 4 jugadores se genera un enlace por plaza. <b>Despliegue secreto</b> oculta las tropas de cada bando hasta que ambos pulsan <b>Confirmar plan</b>.",
      "<b>Si no conecta:</b> la terminal del servidor debe seguir abierta; los dos en la misma wifi (no la de invitados, que aísla los dispositivos) o en la misma VPN; el cortafuegos debe permitir Node; y la invitación debe ser reciente."]},
    {id:"room-guest",title:"Unirse a una sala (invitado)",body:[
      "No necesitas instalar nada: abre en el navegador el enlace que te envió el anfitrión, estando en su misma wifi (o en su VPN). El servidor viene dentro del enlace.",
      "Escribe tu alias y pulsa <b>Solicitar plaza</b>. Espera a que el anfitrión acepte. Después despliega tu ejército desde <b>Ejércitos → Desplegar</b>; si tus listas están en otra dirección, impórtalas antes con <b>Mis listas → Importar</b>.",
      "Si se corta la red, no cierres la pestaña: la aplicación recupera la plaza y la mesa al volver. Recargar también sirve; cerrar la pestaña puede hacerte perder la plaza."]},
    {id:"room-rules",title:"Reglas de la sala",body:[
      "Cada jugador mueve solo sus tropas. El bando activo controla la fase, el turno y las órdenes. <b>El servidor tira todos los dados</b> y ambos veis la misma tirada.",
      "Algunas acciones necesitan que el rival las acepte: mover terreno, mover tropas fuera de turno, cambiar monturas u objetos con la batalla empezada, sustituir la mesa, cambiar el paisaje o deshacer algo que ya vio el rival. Aparece un aviso con 30 segundos para <b>Aceptar</b> o <b>Rechazar</b> (Escape rechaza). Quien propone puede retirarlo.",
      "Deshacer tus propios movimientos antes de que el rival actúe no necesita aprobación.",
      "El defensor puede tirar su propia armadura cuando le disparan. Solo el bando activo lanza hechizos; el rival tira la dispersión si tiene herrero rúnico o shugenja.",
      "El botón con tu bando y la revisión, arriba, muestra los participantes y la última acción. <b>Mostrar plantilla o medida</b> enseña una guía al rival unos segundos. <b>Girar mi vista 180°</b> solo cambia tu cámara.",
      "<b>Continuar en local</b> guarda una copia independiente. <b>Salir</b> vuelve a tu mesa local. <b>Cerrar sala</b> la elimina para los dos. La sala caduca tras siete días sin jugadas."]},
    {id:"files",title:"Guardar, exportar y escenarios",body:[
      "<b>Archivo → Guardar</b> conserva la partida en este navegador. <b>Exportar JSON</b> crea un fichero para otro dispositivo; impórtalo desde el mismo panel.",
      "Exportar SVG o PNG guarda una imagen de la mesa. El informe de batalla resume tiradas, órdenes y bajas.",
      "<b>Mesa</b> tiene escenarios, terreno, paisajes y la <b>Guía de despliegue</b> opcional. Hay 16 escenarios propios (oasis, marisma, círculo de piedras, viñas, campamento, volcán, ciudad en ruinas, lago helado, caverna, molino, cementerio…) y 5 reconstrucciones WM.",
      "Escenografía: colinas y dunas tapan la visión y las cruzan todos; torres, molinos y tiendas son edificios. Bosques (también muertos), ruinas, huertos, viñedos, pantanos, cementerios y cráteres solo los cruza la infantería; bosques y ruinas dejan ver 2 cm dentro. Ríos vadeables, muros, setos y empalizadas los cruzan infantería, caballería y monstruos. Lagos, barrancos, monolitos y rocas no se cruzan. Ríos, caminos, muros, setos, empalizadas y barrancos se pueden trazar con varios tramos."]}
  ],
  en:[
    {id:"start",title:"Getting started",body:[
      "The app has three tabs. Use <b>Solo</b> to play the computer. You also have <b>Armies</b>, to build your list, and <b>Tabletop</b>, to play on a scaled table.",
      "Basic flow: choose the army and points → add units from the catalogue → <b>Add minimum units</b> if required units are missing → assign mounts and items → <b>Save list</b> → <b>Deploy</b> on your side.",
      "Everything is saved in this browser. Export lists and battles before switching device or web address.",
      "The flag in the top right switches language without reloading. The ♪ button turns the battle music on or off; it plays on a loop, and the track and volume, dice sound and roll animation are in <b>⚙ Options</b>, which also opens the help, <b>My lists</b> and app install on a phone."]},
    {id:"armies",title:"Building a list",body:[
      "Tap a catalogue unit to add it and use − and + to adjust. The counter shows the points left and warnings for minimums, maximums and shared allowances.",
      "<b>Break point</b> shows how many units you can lose before the army withdraws.",
      "Supports (for example skirmishers) are added as an upgrade and assigned to a unit that accepts them."]},
    {id:"mounts",title:"Mounts and magic items",body:[
      "<b>Mounts</b>: under the list each General, Hero or Wizard has a mount selector. Pick the griffon, dragon, chariot, etc. The mount is added to the list with its cost and assigned to that character. “No mount” removes it.",
      "Only the mounts that character may ride in its army are offered. For example, in the Empire the War Altar is for the Wizard only and needs Flagellants. Each character rides one mount.",
      "On the <b>Tabletop</b>, a character's <b>Piece</b> panel also has <b>Mount</b>. The character is drawn mounted and its cost is updated. In a room, changing it once the battle has started needs the opponent's agreement. Options already used up (for example, one griffon per 1000 points) are disabled.",
      "<b>Upgrades and items</b> assigns the rest: supports, rulebook magic items (one per unit or character, one of each per army) and custom items with their cost."]},
    {id:"board",title:"Playing on the board",body:[
      "Use the mouse wheel or pinch with two fingers over the board. Zoom follows the pointer or the midpoint of your fingers. Tap the percentage to fit the table.",
      "Toolbar: <b>Move</b> (drag; shows centimetres and the order allowance), <b>Measure</b>, <b>Charges</b> (proposes the battle line and checks range, sight and terrain), <b>Brigade</b> and <b>Spells</b>.",
      "Tap a unit to open its card: <b>Issue order</b>, <b>Shoot</b>, <b>Magic</b>, profile, <b>Remove as casualty</b> or <b>Place in reserve</b>.",
      "Panels: <b>Piece</b> (data, formation, mount, look), <b>Table</b> (size, terrain, grid, deployment), <b>Dice</b> (rolls, combat and events) and <b>Files</b> (save, export, play online).",
      "↶ and ↷ undo and redo moves. <b>Game</b> shows points, casualties and notes. If an automatic helper doesn't fit a situation, move by hand with <b>Move</b>: the board never blocks the players' judgement."]},
    {id:"turn",title:"Turn, phases and orders",body:[
      "The phase selector follows Command and initiative → Shooting and magic → Combat. <b>End turn</b> hands the table to the other side.",
      "<b>Issue order</b> works out Command with distance, nearby enemies and repeated orders, and rolls 2D6. For a brigade, select the units with <b>Brigade</b> and press <b>Issue order</b>.",
      "<b>Shoot</b> counts the stands that see the target, applies cover and guides armour and drive back. <b>Magic</b> checks the spell's range and shape, warns about dispels and rolls its attacks.",
      "In <b>Dice → Combat helper</b>, the helper adds hits, supports and bonuses and suggests the result."]},
    {id:"solo",title:"Solo against the computer",body:[
      "The <b>Solo</b> tab is a game on this device against the computer, with its own table: your <b>Tabletop</b> game is left untouched.",
      "In <b>New game</b> choose your list (or a random one), the computer's army and level, players, points, rounds, who starts, the scenario and the dice seed.",
      "With <b>Manual</b> deployment the computer waits. Move your troops, choose <b>Create brigade</b>, select two to four units and use <b>Group → Formation</b>. Choose a line, ranks or column. Press <b>Start battle</b> when ready. Automatic deployment skips this step.",
      "Levels: <b>Recruit</b> follows simple rules and picks random targets; <b>Veteran</b> assigns missions, forms brigades and avoids bad charges; <b>General</b> simulates each order before giving it.",
      "Tap the Solo bar's status (▾) to fold it into one line or unfold speed, undo, new game and the log. On a phone it starts folded and, in landscape or full screen, floats over the corner of the table.",
      "You play with the usual tools and pass the turn. The computer plays its turn animated and explains each move in the log. You can pause, step, change the speed or <b>Undo computer's turn</b>.",
      "<b>Resolve combats</b> rolls the combats of your phase with dice for both sides. If a retreat does not fit, the computer asks you to place it by hand with <b>Move</b>.",
      "With <b>You and a computer ally</b>, the <b>Play Green</b> button moves your ally in each phase. With <b>another player here</b>, Green is played by a person on the same device.",
      "<b>Challenge</b> offers prepared battles: scenario, the opponent's army and list, level, points, rounds and who starts are fixed, and in the historical ones (WM02, WM11) your army too. Challenges you win are marked with ✓.",
      "Start the campaign with <b>I · The thaw</b>. Winning unlocks the next battle. Choose guided deployment and optional evasion and dispel prompts when creating a game.",
      "Dice use the game's seed: with the same seed the computer repeats rolls and decisions. Some magic items, spells and special rules still need your intervention."]},
    {id:"allies",title:"Three or four players",body:[
      "Two players by default. In <b>Tabletop → Table → Players</b> choose 3 (Blue and Green vs Red) or 4 (Purple joins Red too).",
      "Allies form a team: they share the turn, deployment zone, score and break point. A team withdraws when all its generals fall.",
      "Each player moves, orders and brigades only their own army. When deploying, the leader takes one half of the team's strip and the ally the other.",
      "Rooms show one link per available colour. In <b>Ally options</b> you can take turns giving orders or allow generals to command allied troops. Actions that need agreement are approved by a player of the opposing team (the host while no rival is seated). To lower the number of players, remove the ally's seat first."]},
    {id:"room",title:"Playing online: what you need",body:[
      "A room links two devices to the same table. It needs a <b>room server</b>: a small program one of the players runs on their computer. The published website does not include one, which is why the <b>Room server</b> field is empty.",
      "<b>Same Wi-Fi (easiest).</b> 1. Install <a href=\"https://nodejs.org/\" target=\"_blank\" rel=\"noopener\">Node.js ↗</a> (LTS) and download the project from <a href=\"https://github.com/ahuertam/warmaster-ejercitos-y-pizarra\" target=\"_blank\" rel=\"noopener\">GitHub ↗</a> with <b>Code → Download ZIP</b>. 2. Open a terminal in the folder and run <code>npm ci --prefix server</code> once. 3. Run <code>npm run lan --prefix server</code> and allow private-network connections if the system asks. 4. Open the address it prints (for example <code>http://192.168.1.20:8787</code>): the server is already filled in.",
      "To the browser that address is a different site: your lists and games from the published website are not there. Move them with <b>My lists → Export/Import</b> and <b>Files → Export/Import JSON</b>.",
      "<b>From different homes.</b> Both install a free VPN such as <a href=\"https://tailscale.com/\" target=\"_blank\" rel=\"noopener\">Tailscale ↗</a>, share your computer with the other player and run <code>HOST=100.x.y.z npm run lan --prefix server</code> with your VPN address (the console shows it). Another option is a server on the Internet with a <code>wss://</code> address (see docs/SALAS.md).",
      "<b>Create the room.</b> 1. Prepare the table or tick <b>Start with an empty table</b>. 2. In <b>Tabletop → Files → Play online</b> type your nickname and choose a side. 3. Press <b>Create session</b>, then <b>Copy link</b>, and send it privately. 4. When the other player asks for the seat, press <b>Accept</b>. 5. Each player deploys from <b>Armies → Deploy</b>.",
      "The invitation works once and expires in 15 minutes: <b>Renew all links</b> makes a new one. With 3 or 4 players there is one link per seat. <b>Secret deployment</b> hides each side's troops until both press <b>Confirm plan</b>.",
      "<b>If it does not connect:</b> the server terminal must stay open; both on the same Wi-Fi (not a guest network, which isolates devices) or the same VPN; the firewall must allow Node; and the invitation must be recent."]},
    {id:"room-guest",title:"Joining a room (guest)",body:[
      "You don't need to install anything: open the link the host sent you in your browser, while on their Wi-Fi (or their VPN). The server comes inside the link.",
      "Type your nickname and press <b>Request seat</b>. Wait for the host to accept. Then deploy your army from <b>Armies → Deploy</b>; if your lists are at another address, import them first with <b>My lists → Import</b>.",
      "If the network drops, don't close the tab: the app recovers your seat and the table when it comes back. Reloading also works; closing the tab may lose your seat."]},
    {id:"room-rules",title:"Room rules",body:[
      "Each player moves only their own troops. The active side controls phase, turn and orders. <b>The server rolls every die</b> and both of you see the same roll.",
      "Some actions need the opponent's agreement: moving terrain, moving troops out of turn, changing mounts or items once the battle has started, replacing the table, changing the landscape or undoing something the opponent already saw. A notice gives 30 seconds to <b>Accept</b> or <b>Reject</b> (Escape rejects). The proposer can withdraw it.",
      "Undoing your own moves before the opponent acts needs no approval.",
      "The defender may roll their own armour when shot at. Only the active side casts spells; the opponent rolls the dispel if they have a Runesmith or Shugenja.",
      "The button with your side and revision, at the top, shows the participants and the last action. <b>Share template or measurement</b> shows a guide to the opponent for a few seconds. <b>Rotate my view 180°</b> only changes your camera.",
      "<b>Continue locally</b> saves an independent copy. <b>Leave</b> returns to your local table. <b>Close room</b> deletes it for both. The room expires after seven days without moves."]},
    {id:"files",title:"Saving, exporting and scenarios",body:[
      "<b>Files → Save</b> keeps the battle in this browser. <b>Export JSON</b> creates a file for another device; import it from the same panel.",
      "Exporting SVG or PNG saves a picture of the table. The battle report summarises rolls, orders and casualties.",
      "<b>Table</b> has scenarios, terrain, landscapes and the optional <b>Deployment guide</b>. There are 16 original scenarios (oasis, marsh, stone circle, vineyards, camp, volcano, ruined city, frozen lake, cavern, mill, graveyard…) and 5 WM reconstructions.",
      "Terrain: hills and dunes block sight and everyone can cross them; towers, mills and tents are buildings. Only infantry cross woods (dead ones too), ruins, orchards, vineyards, swamps, graveyards and craters; woods and ruins let you see 2 cm inside. Infantry, cavalry and monsters cross fordable rivers, walls, hedges and palisades. Lakes, ravines, monoliths and rocks cannot be crossed. Rivers, roads, walls, hedges, palisades and ravines can be traced in several segments."]}
  ]
};
if(typeof module!=="undefined")module.exports=HELP;
