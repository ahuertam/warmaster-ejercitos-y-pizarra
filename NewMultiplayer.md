# Nuevo multijugador para Warmaster

**Propuesta de producto y plan técnico · 30 de diciembre de 2026**

Base revisada en [c53b6b0](https://github.com/ahuertam/warmaster-ejercitos-y-pizarra/tree/c53b6b0). Este documento propone trabajo futuro. El servicio público, las contraseñas y la vista de espectador siguen pendientes de implementación.

## 1. Qué construiría primero

Un botón **En línea** en la cabecera de la pizarra abre tres acciones grandes. **Crear mesa**, **Buscar partida** y **Entrar con enlace**. Quien tenga una sesión recuperable verá primero **Continuar partida**. Las partidas locales, el editor de ejércitos y Solo siguen disponibles cuando falle Internet.

Recomiendo conservar la web de GitHub Pages y mejorar el servidor Node que ya tiene el proyecto. El club puede ofrecer un servidor predeterminado. Cualquier grupo podrá elegir su propio servidor en **Opciones avanzadas**. La persona anfitriona administra su mesa desde el navegador en Windows, Linux o macOS. El ordenador que ejecuta el servicio puede ser otro.

La **primera entrega para el club** incluiría dos a cuatro jugadores, cámara independiente para quien mira, enlace separado de espectador, contraseña opcional, despliegue secreto y reconexión. Después abriría el directorio de partidas y las solicitudes de plaza. La emisión con retraso sería el siguiente paso para torneos.

## 2. Cómo se vería al jugar

### Crear una mesa

Ofrecer cuatro preajustes. Mostrar siempre un resumen antes de publicar, por ejemplo «Cualquiera puede mirar. Para jugar se necesita invitación y contraseña».

| Preajuste | Aparece en Buscar | Quién juega | Quién mira |
| --- | --- | --- | --- |
| Entre amigos · por defecto | No | Invitación por color y aprobación | Nadie |
| Club | No | Invitación, contraseña y aprobación | Enlace de espectador y clave propia |
| Busco rival | Sí | Solicitud de plaza y aprobación | Nadie hasta que se habilite |
| Exhibición | Sí | Invitación y aprobación | Cualquiera hasta completar aforo |

Los preajustes se pueden editar. Separar **Visibilidad**, **Entrada de jugadores** y **Público**. Si se activa la contraseña de jugadores, se exige tanto con invitación como por solicitud. La contraseña del público es independiente. Una partida listada puede estar protegida. Una partida sin listar puede admitir espectadores por enlace. Retirar la ficha del directorio cuando no se pueda solicitar plaza ni acceder como público.

- **Antes de publicar** mostrar a los participantes qué será visible y pedir conformidad para abrir al público una partida ya iniciada. Quien se incorpore después acepta la visibilidad vigente. Cualquier jugador puede pedir una pausa inmediata de la emisión. Reanudarla requiere acuerdo.
- **Al invitar** usar botones distintos para «Invitar a Rojo» y «Compartir para mirar», cada uno con enlace y QR. Los enlaces de jugador conservan el uso único y los 15 minutos actuales. El anfitrión puede renovar el enlace de público y revocar el anterior. El QR nunca contiene contraseñas.
- **Al solicitar plaza** indicar alias, color libre y, si procede, contraseña. El anfitrión acepta o rechaza. Si hay dos solicitudes simultáneas para la misma plaza, solo la primera aceptada recibe la credencial. Una desconexión reserva el asiento.
- **Al volver** recuperar la última revisión confirmada. Mostrar «Reconectando» y bloquear temporalmente el envío de jugadas dudosas. Ofrecer al jugador la copia local que ya existe. Al espectador solo se le ofrece volver al listado. La recuperación de anfitrión en otro equipo requiere un código independiente de un uso, revocable y entregado al crear la mesa.

### Buscar partida

```text
En línea                          [Crear mesa]
[Con plazas] [Para mirar] [Idioma] [Puntos]

El paso del norte                 ES · 1500 pt
2/2 jugadores · 6/12 mirando · En juego
[Ver partida]                     Solo mirar

Batalla en el valle               EN · 1000 pt
1/2 jugadores · Preparando · Con contraseña
[Solicitar plaza]                 Público cerrado
```

En móvil, tarjetas de una columna y filtros plegables. En escritorio, listado y detalle lateral. Etiquetas legibles además de iconos, navegación por teclado y textos ES/EN. Al pulsar una tarjeta, mostrar las condiciones antes de conectar. El filtro **Para mirar** incluye partidas llenas de jugadores que aún admiten público.

El directorio inicial es **por servidor**. Se consulta al abrir y se renueva cada 20 segundos mientras esté visible. Nombre público optativo y moderable, idioma, puntos, plazas libres, aforo y tipo de acceso. Ocultar por defecto alias, listas, nombres de archivo, direcciones y detalles tácticos. Mostrar «En preparación» durante el despliegue. Una mesa sin anfitrión conectado deja de aceptar nuevas plazas. Retirar del listado las salas abandonadas sin borrar la partida guardada.

### Mirar sin tocar

Una banda fija indica **Espectador · En directo** o **Espectador · 90 s de retraso**. En móvil se ven la ronda pública, el bando activo y las opciones de cámara y salida. Tocar una unidad abre su perfil público. Arrastrar y pellizcar solo mueven la cámara local. Añadir «Seguir la última acción» y «Volver a mi cámara». El jugador nunca recibe la posición del puntero del espectador.

| Acción | Anfitrión | Jugador | Espectador |
| --- | --- | --- | --- |
| Mover a mano, dar órdenes y tirar dados | Sus tropas | Sus tropas | Nunca |
| Aprobar cambios de juego | Según bando y reglas actuales | Según bando y reglas actuales | Nunca |
| Admitir, expulsar, gestionar claves y aforo | Sí | No | Nunca |
| Cámara, zoom, idioma, sonido y perfil público | Local | Local | Local |
| Medir con una regla temporal | Sí | Sí | Local, sin emitir eventos |
| Guardar la partida completa, proponer cambios, señalar o publicar mensajes | Según permisos actuales | Según permisos actuales | Nunca |

La pizarra sigue permitiendo movimientos manuales y las ayudas siguen siendo opcionales. El espectador no participa en votaciones, despliegue ni recuento de plazas. Para jugar debe salir de la vista pública y efectuar un ingreso nuevo. Desactivar la descarga completa evita distribuir el archivo privado. Cualquiera puede capturar lo que ve en su pantalla. Avisarlo al abrir la emisión.

## 3. Qué aportan otros juegos

| Referencia consultada | Aplicación en Warmaster |
| --- | --- |
| [Tabletopia, búsqueda de oponentes](https://help.tabletopia.com/knowledge-base/how-to-find-opponents/) y [roles](https://help.tabletopia.com/knowledge-base/user-roles/) | Visibilidad elegida por el anfitrión, cámara libre y espectadores sin asiento. Aquí la moderación y el chat quedan fuera del rol de espectador. |
| [Tabletop Simulator, roles de jugador](https://kb.tabletopsimulator.com/getting-started/player-roles/) | Estado de espectador inequívoco sin manipular piezas. Reservar los cuatro colores para quienes juegan. |
| [Foundry VTT, usuarios y permisos](https://foundryvtt.com/article/users/) | Separar permisos de administración, juego y observación. En la primera versión basta con credenciales por sesión para invitados. |
| [Lichess, retransmisiones](https://lichess.org/broadcast/help) | Retardo configurable de las jugadas. En torneo propondría 90 segundos de retraso inicial, ajustables antes de abrir. El organizador puede exigir un retraso mayor. |

## 4. Alternativas de alojamiento

Puntuación de diseño de 1 a 5, donde 5 es más favorable. Ponderación de facilidad para jugadores 30 %, público y privacidad 30 %, continuidad 20 %, facilidad de operación 10 % y coste recurrente 10 %. Las cifras son una valoración del proyecto, no mediciones de proveedores.

| Opción | Uso | Público | Continuidad | Operación | Coste | Total sobre 5 |
| --- | --: | --: | --: | --: | --: | --: |
| A. Pages y servicio Node gestionado por el club | 5 | 5 | 5 | 3 | 3 | **4,6** |
| B. Mismo servidor en un equipo propio o VPS | 4 | 4 | 3 | 2 | 4 | **3,6** |
| C. Servidor local y red privada o VPN | 3 | 2 | 2 | 4 | 5 | **2,8** |
| D. Conexión directa entre jugadores con WebRTC | 3 | 2 | 2 | 2 | 3 | **2,4** |

**A como acceso principal y B como alternativa compatible.** Comparten protocolo, pruebas y ejecutable. A permite que el club mantenga la partida aunque se cierre el navegador del anfitrión. B requiere mantener encendido el servidor y administrar HTTPS, acceso y copias. C sigue siendo útil en jornadas presenciales. D exigiría resolver descubrimiento, señalización, retransmisión, recuperación y autoridad de juego. Para esta aplicación supondría rehacer funciones que ya presta el servidor.

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) aloja el cliente estático. El servicio de salas necesita alojamiento independiente. Antes de contratar, medir tráfico, almacenamiento y reinicios con carga real. El [plan de servidor](serversPlan.md) detalla la beta privada y la reversión. No se ha contratado infraestructura.

### Compatibilidad propuesta

| Plataforma | Jugar o mirar | Alojar por cuenta propia |
| --- | --- | --- |
| Windows | Edge, Chrome o Firefox | Node LTS con lanzador PowerShell o Docker Desktop |
| Linux | Firefox o Chromium | Node LTS con servicio de usuario o contenedor |
| macOS | Safari, Chrome o Firefox | Node LTS con lanzador de terminal o Docker Desktop |
| Android e iOS | Chrome o Safari con controles táctiles | Priorizar el cliente móvil |

La web y [WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket) son el mínimo común. La [instalación como aplicación](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing) será opcional según navegador. Probar los tres escritorios físicamente o en CI antes de anunciar compatibilidad certificada. Para alojar, distribuir la misma versión de [Node con soporte LTS](https://nodejs.org/en/about/previous-releases) y probar el [Dockerfile](server/Dockerfile) en x64 y ARM64. [Docker Desktop](https://docs.docker.com/desktop/) ofrece distribución para los tres sistemas.

La [guía LAN actual](docs/SALAS.md) permite ensayar en una red privada de confianza. El modo HTTP local no debe solicitar contraseñas. Para una sala protegida, usar HTTPS y WSS con certificado válido. Un cliente de Pages se conecta al servicio seguro. El directorio nunca pide al equipo del jugador abrir puertos.

## 5. Qué cambiaría en el repositorio

### Auditoría de la versión actual

- [server/rooms.cjs](server/rooms.cjs) ya maneja hasta cuatro plazas, invitaciones por color, aprobación, reanudación, planes secretos, confirmación y persistencia. El transporte actual usa `/rooms`. En el protocolo actual `createPrivate` significa despliegue secreto. Añadir campos separados de acceso y visibilidad para evitar que una sala publicada revele el despliegue.
- Las funciones `all`, `others`, `status`, `state` y `seat` suponen que los clientes tienen plaza. La vista ordinaria entrega el tablero completo. El manejador de errores vuelve a invocar `state`. Añadir un quinto color o reutilizar esa ruta para observadores mezclaría permisos y datos.
- [server/game.cjs](server/game.cjs) valida jugadas y tiradas. [js/online.js](js/online.js) administra la sesión, el enlace y la recuperación de la mesa local. Reutilizar estas piezas para jugadores y abrir una vista separada en memoria para espectadores. Al salir, restaurar la cámara y la partida previa. Evitar que una emisión sobrescriba Pizarra, Solo, el informe o el autoguardado.
- Una sala conserva su estado en memoria y, con `ROOM_DIR`, en disco. Hoy caduca tras siete días de inactividad. Listarla, verla o reconectar como observador nunca debe prolongar ese plazo. Las claves actuales de plaza se guardan en el archivo de la sala. Proteger volumen y copias, y migrar las credenciales de reanudación a verificadores revocables antes de abrir el servicio.

### Flujo propuesto

```text
Web de Pages o cliente instalado
  ├─ HTTPS GET /v2/lobby      → solo fichas públicas del servidor elegido
  ├─ WSS /v2/play             → jugador autenticado → reglas → guardado y revisión
  └─ WSS /v2/watch            ← vista pública ← cola de retardo ← jugadas confirmadas
```

1. **Descubrimiento.** Añadir `GET /v2/capabilities` para conocer versión y funciones. El listado devuelve fichas paginadas con identificadores públicos independientes de las credenciales. Configurar CORS solo para orígenes permitidos, respuesta `Cache-Control: no-store` y exclusión del service worker. Ninguna clave de servicio en la web. Un servidor antiguo conserva el acceso por invitación. Una sala protegida rechaza cualquier ruta antigua que ignore su política.
2. **Admisión.** El servidor asocia cada conexión con sala, rol y, solo si juega, plaza. Un pase de creación o cuenta del club habilita a crear salas públicas. El anfitrión puede bloquear nuevas entradas, retirar a alguien, cerrar el público y transferir la administración a otro jugador que acepte. Desconectar al anfitrión pausa admisiones y deja las plazas reservadas. Nunca se eleva automáticamente al primer visitante.
3. **Solo lectura efectiva.** Mantener espectadores en una colección separada. Admitir en el canal de observación únicamente alta, reanudación, resincronización y salida. Rechazar cualquier otro mensaje antes de llegar al motor o a las propuestas. También deben ser independientes los errores, los cierres, la caducidad y los latidos. Los espectadores no cuentan para revelar planes, bloquear un arrastre, confirmar acciones o mantener viva la sala.
4. **Vista pública de salida.** Crear una función pura `publicView` que construya un modelo nuevo con campos admitidos. Durante el despliegue secreto enviar solo una pantalla de espera común. Al revelar, empezar con la posición pública confirmada. Mostrar geometría, terreno, fichas visibles, perfiles de catálogo, ronda, bando y resultados públicos de dados. Usar identificadores de emisión y etiquetas de catálogo. Omitir planes, reservas ocultas, notas, texto libre, archivos de ejército, enlaces, alias privados, historial previo, propuestas, cursores, posiciones provisionales y copias de recuperación. Un campo nuevo queda fuera hasta revisarlo.
5. **Directo y torneo.** Generar la vista solo después de confirmar el guardado. Para el retardo, cada actualización pública lleva una secuencia y hora de publicación del servidor. Aplicar el mismo corte temporal al primer acceso, reconexión, marcador, dados, ronda, directorio y resultado. Si se reinicia el proceso y se pierde la cola, esperar el retardo completo. Nunca enviar por adelantado una vista que el navegador deba esconder. Cerrar el público revoca sesiones y descarta la cola inmediatamente.
6. **Continuidad.** Reutilizar revisiones y deduplicación de operaciones de jugadores. Para espectadores, una instantánea inicial y cambios posteriores con resincronización ante saltos. Una conexión lenta recibe la última vista pública permitida cuando recupere margen. Acotar las colas por cliente y desconectar al observador lento antes de afectar al juego. La partida sigue siendo autoritativa en una sola instancia. Antes de replicar, definir un único escritor por sala y coordinar revisiones persistentes.

### Contraseñas, privacidad y abuso

- Confirmar el dominio del servidor elegido antes de pedir secretos, especialmente desde invitaciones externas. Enviar la contraseña dentro del canal WSS autenticado por TLS. Excluirla de URL, QR, registros, métricas, almacenamiento del navegador, archivos exportados y estado enviado a otros clientes.
- Guardar un verificador por política mediante una biblioteca mantenida de Argon2id con sal individual, siguiendo la [guía de almacenamiento de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Medir el coste en el equipo más pequeño, limitar verificaciones concurrentes y usar ejecución asíncrona. Tras la admisión, emitir una credencial revocable limitada a rol y sala. Conocer la contraseña no recupera una plaza ocupada.
- Rotar la clave de espectadores invalida accesos de público existentes. Cambiar la de jugadores invalida solicitudes e invitaciones pendientes y ofrece revocar sesiones por separado. Retirar a un jugador revoca su reanudación. En una exhibición abierta sin identidad, expulsar una sesión no garantiza impedir su regreso. Para un bloqueo persistente, restringir el acceso o cerrar el público.
- Aplicar [autorización por acción, validación de origen y límites de WebSocket](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html). Añadir cuotas de creación, solicitudes y conexiones por usuario, sala y red. Espaciar intentos fallidos y usar errores genéricos según [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html). Registrar conteos y motivos técnicos sin guardar secretos ni el contenido de la partida. Incluir un canal de denuncia y retirada de fichas públicas.

## 6. Entregas y pruebas de aceptación

| Prioridad | Entrega | Criterio para avanzar |
| --- | --- | --- |
| P0 | Protocolo versionado, políticas, contraseñas y almacenamiento privado | Abrir una sala antigua como no listada, sin público. Rotar claves, recuperar plaza y probar que el protocolo anterior no admite entradas protegidas. |
| P1 | Mirar por enlace, sin directorio | Una partida con 4 jugadores y 12 observadores mantiene sus cuatro plazas. En los mensajes de espectadores y errores no aparecen datos privados ni antes ni después de revelar. |
| P2 | Directorio público y solicitudes | Listar solo lo permitido, retirar una ficha al cerrar, resolver dos solicitudes para el mismo color y comprobar que revocar el público corta sesiones activas. |
| P3 | Torneos, retardo y continuidad | Probar con reloj controlado que ninguna vista adelanta resultados al entrar, recargar, desconectar o reiniciar. Transferir el anfitrión y recuperar una partida sin repetir dados. |
| P4 | Distribución y pruebas cruzadas | Jugar entre Windows, Linux y macOS con un móvil mirando. Repetir con servidor del club y propio. Publicar instrucciones y resultados por navegador y arquitectura. |

**Pruebas negativas obligatorias.** Automatizar con el servidor local de pruebas que un espectador no puede mover, tirar, lanzar magia, señalar, editar, deshacer, votar, pedir un bloqueo, sustituir el tablero, pasar turno ni actuar como anfitrión. La revisión, el historial y las piezas deben permanecer iguales. Comprobar también que el cierre de un observador no desconecta jugadores. Verificar los mensajes recibidos, no solo el aspecto de la pantalla.

**Aforo inicial de ensayo.** Probar 0, 4, 12 y 24 observadores durante 30 minutos, con 100 y 300 piezas. Comparar confirmación de jugadas, bytes, CPU, memoria, espacio de disco y recuperación en dos redes. Objetivos del proyecto para jugadores en condiciones normales de menos de 300 ms en el percentil 95 y reconexión en menos de cinco segundos tras recuperar la red. Empezar con un máximo de 12 observadores por mesa solo si las mediciones lo permiten. Los topes actuales de 100 salas y 300 conexiones son límites de software. La capacidad real se determinará con estas pruebas.

**Estimación de tráfico.** Si la vista pública ocupa 10 KiB por actualización y se envía una vez por segundo a 12 personas, la emisión suma unos 422 MiB por hora antes de sobrecargas. Medir el tamaño real antes de fijar aforos o tarifas. Para una final con mucho público, una cámara de observador puede alimentar una retransmisión externa con consentimiento.

**Publicación reversible.** Activar primero en un servidor de ensayo. Usar indicadores independientes para salas protegidas, espectadores y listado. Ante una incidencia, cortar el público y retirar el listado conservando el acceso de jugadores autorizados. Si la versión anterior desconoce una política de acceso, mantener cerrada esa sala hasta restaurar una versión compatible. GitHub Pages debe seguir permitiendo jugar localmente durante toda la intervención.

**Primer piloto del club.** Completar P0 y P1 con cinco personas, cuatro jugando y una mirando desde otra red. Abrir la búsqueda pública después de verificar permisos y carga. Dejar para una entrega posterior las repeticiones descargables con consentimiento, emparejamiento por puntos, reservas de mesa y un reloj opcional por bando.
