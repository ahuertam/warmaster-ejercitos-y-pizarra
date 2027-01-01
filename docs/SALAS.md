# Compartir una partida

El cliente sigue siendo estático. Para jugar en la misma pantalla o usar el editor, la aplicación instalada y GitHub Pages funcionan sin servicio de salas. Para dos a cuatro dispositivos hay un proceso Node independiente en `server/` que también puede servir la interfaz. Usa una versión mantenida de Node, por ejemplo Node 22.

Puedes seguir el [tutorial con capturas de la conexión](TUTORIAL.md#conectar-a-dos-jugadores). Para compartir trazados y paisajes, actualiza el cliente y el proceso de salas a la misma versión. Reinicia el proceso después de guardar y cerrar las partidas activas.

## Invitar a mirar

1. Actualiza el cliente y el servidor. En la sala, el anfitrión pulsa **Crear enlace de espectador** y copia el enlace separado del de jugador. Compártelo solo con las personas que quieras invitar. Quien tenga el enlace podrá entrar mientras siga vigente y haya sitio.
2. El espectador revisa el nombre del servidor y pulsa **Ver partida**. Tiene su propio zoom y puede desplazar la cámara. Durante el despliegue secreto espera a la revelación. Solo recibe la mesa pública confirmada y la fase, sin reservas, notas, tiradas, órdenes ni credenciales de las plazas.
3. El enlace permite entrar durante 15 minutos con el anfitrión conectado. Las personas que ya están mirando pueden seguir. Renovarlo sustituye el enlace para nuevas entradas. **Cerrar acceso y expulsar espectadores** desconecta a todos los espectadores e invalida el enlace. Cerrar la sala también termina la vista.
4. El límite de esta prueba es de cuatro personas por sala contando las plazas de jugador reservadas. Con dos jugadores caben dos espectadores. Una nueva plaza de jugador tiene prioridad. Tras una desconexión, pulsa **Ver partida** con un enlace vigente. Reiniciar el servidor invalida los enlaces de espectador.

Esta función requiere el servidor de salas actualizado. GitHub Pages por sí solo sirve el cliente. La prueba local no implica que haya una sala pública disponible.

## Guía rápida

| Situación | Qué hacer |
| --- | --- |
| Probar en un PC con Docker | [Arranque, prueba de cuatro plazas y apagado con Compose](../serversPlan.md#preparar-el-pc-con-docker). Solo para el equipo local. |
| Misma wifi | En un ordenador: instalar Node.js, descargar el proyecto, `npm ci --prefix server` una vez y `npm run lan --prefix server`. Abrir la dirección que muestra, crear la sesión y enviar el enlace. El invitado solo abre el enlace. |
| Casas distintas, sin servidor propio | Instalad los dos [Tailscale](https://tailscale.com/) (o ZeroTier) y comparte el ordenador del anfitrión. Arrancar `HOST=100.x.y.z npm run lan --prefix server` con la dirección de la VPN; la consola lista las disponibles. |
| Casas distintas, con servidor en Internet | Servicio persistente con HTTPS y WSS, explicado más abajo en «GitHub Pages y un servicio de salas en otra red». |
| Probar en un ordenador | `npm start --prefix server` y dos ventanas (una privada) en `http://127.0.0.1:8787/`. |

Si no conecta: la terminal del servidor debe seguir abierta, los dos en la misma wifi (las redes de invitados aíslan los dispositivos) o en la misma VPN, el cortafuegos debe permitir Node y la invitación caduca en 15 minutos. Cada dirección tiene su propio almacenamiento: exporta e importa listas y partidas al cambiar de una a otra.

## Dos pestañas en un ordenador

Desde la raíz del proyecto ejecuta lo siguiente.

```sh
npm ci --prefix server
npm start --prefix server
```

Abre [la aplicación local](http://127.0.0.1:8787/) y usa otra ventana privada para el invitado. Si el puerto está ocupado, cambia la variable de entorno `PORT`. El proceso solo escucha en el equipo local por defecto. Ctrl+C lo detiene.

## Dos equipos por wifi

1. Conecta el PC y el móvil a la misma red privada de confianza. Tras instalar las dependencias, ejecuta `npm run lan --prefix server` en el PC. La consola muestra una dirección de la red local. Abre esa dirección en el equipo anfitrión para que la invitación sea accesible desde el otro dispositivo.
2. En caso de varias interfaces, elige la IPv4 privada del PC mediante `HOST`. También se admiten las direcciones 100.64.0.0/10 de una VPN como Tailscale. El cortafuegos del PC debe permitir la conexión entrante desde la red local. Una red de invitados con aislamiento entre clientes puede impedirla.
3. Usa **Pizarra → Archivo → Jugar en línea**. El servidor aparece rellenado. Elige alias, bando y si quieres copiar la mesa o empezar con una vacía. Pulsa **Crear sesión**. El enlace de invitación se genera en la sala.
4. Comparte en privado **Copiar enlace**. Si el navegador no permite acceder al portapapeles, copia el texto seleccionado. El invitado revisa la dirección del servidor, indica su alias y solicita la plaza. El anfitrión confirma la entrada.
5. Cada persona puede desplegar su lista en su bando. Un cambio de dirección o de puerto implica otro almacenamiento del navegador. Si has preparado tus listas o la partida en Pages, expórtalas allí e impórtalas en la nueva dirección antes de crear la sala.

Esta opción usa HTTP y WebSocket sin cifrado. Resérvala para una red privada de confianza, sin redirigir el puerto a Internet. Para conservar las ventajas de la aplicación instalada y conectar redes diferentes, usa HTTPS y WSS.

## Tres o cuatro jugadores

En **Mesa → Jugadores** elige el número de plazas antes de abrir la sala. Azul y Verde juegan juntos, al igual que Rojo y Morado. Cualquier color disponible puede crear la sesión. Cada enlace sirve para una plaza concreta y caduca a los 15 minutos. El anfitrión revisa las solicitudes una por una. **Renovar todos los enlaces** invalida los pendientes sin expulsar a los jugadores admitidos.

El equipo comparte turno y punto de ruptura. En **Mesa → Opciones de aliados** se puede alternar el mando y autorizar a un general a dar órdenes a su aliado. **Dar paso al aliado** cambia quién da las órdenes. El movimiento de cada ejército corresponde a su propietario. Las brigadas son de un solo color y las propuestas las aprueba el equipo contrario.

## GitHub Pages y un servicio de salas en otra red

Consulta el [plan de servidor independiente](../serversPlan.md) para elegir alojamiento y validar la recuperación antes de la beta.

Mantén la raíz de la rama `main` como fuente de Pages. La publicación del cliente no crea ni ejecuta un servicio Node. Para alojar las salas se necesita un proceso persistente con un dominio y un proxy HTTPS que admita WebSocket en `/rooms`. Esta versión usa una única instancia con almacenamiento en disco.

| Variable | Uso |
| --- | --- |
| `HOST` | Dirección de escucha. Por defecto es `127.0.0.1` para el proceso local. |
| `PORT` | Puerto del servicio. Por defecto es 8787. |
| `ORIGINS` | Orígenes web permitidos separados por comas. Para la publicación actual del repositorio usa `https://ahuertam.github.io`, sin barra final ni ruta de proyecto. Si sirves el cliente en otro dominio, añade su origen exacto. |
| `ROOM_DIR` | Directorio persistente de partidas. Por defecto es `server/.rooms`. Contiene también las credenciales de las plazas. Debe quedar fuera de cualquier carpeta publicada. |

El servidor se puede arrancar con las variables anteriores y `npm start --prefix server`. Se incluye una receta de contenedor opcional para usar desde la raíz.

```sh
docker build -f server/Dockerfile -t warmaster-rooms .
docker run --name warmaster-rooms -p 127.0.0.1:8787:8787 \
  -e ORIGINS=https://ahuertam.github.io \
  -v warmaster-data:/data warmaster-rooms
```

Configura el proxy para enviar la ruta `/rooms` al puerto local y preservar las cabeceras de actualización de WebSocket y el origen. En Pages escribe la dirección pública completa del servicio en **Servidor de salas**, por ejemplo `wss://salas.example.org/rooms`. El enlace de invitación incluye esa dirección y conserva la ruta de Pages. La conexión remota requiere un servicio real con certificado válido. No hay un dominio de producción preconfigurado.

## Despliegue secreto

1. Actualiza el cliente y el servidor. La opción usa la operación `createPrivate` para evitar que un servidor anterior cree una partida visible por error.
2. Prepara la escenografía y elige tu bando. Marca **Despliegue secreto** antes de crear la sesión. De la mesa actual se conservan el escenario, tus unidades y tus reservas. La sala comienza sin historial, bajas ni tropas del rival. Si eliges mesa vacía, ambos debéis desplegar.
3. Envía a cada invitado su enlace. Cada jugador coloca las tropas de su color en privado. Durante la preparación el escenario y el turno quedan fijos. Cada participante recibe solo su plan y el estado de preparación de los demás.
4. Pulsa **Confirmar plan** con al menos una unidad desplegada. Puedes **Reabrir plan** mientras la mesa no se haya revelado. Al confirmar todos, revisad los solapamientos con **Mover**.
5. Si alguien abandona, el anfitrión puede retirar su plaza. El enlace anterior pierde validez y el sustituto empieza con un plan vacío. Por defecto la sala espera al sustituto. Si quedan ambos equipos y todos los demás ya confirmaron, el anfitrión puede marcar **Revelar al retirar si los demás ya confirmaron** antes de retirar la plaza.

El servidor conoce los planes privados. Usa un servidor de confianza. Si se corta la red, mantén la pestaña para recuperar tu plaza. La guía de mapas de una sala ordinaria sigue siendo visible.

## Durante la partida

- El anfitrión elige el paisaje y el color con la escenografía desbloqueada. El otro jugador confirma el cambio. Los puntos de un trazado son privados hasta pulsar **Terminar**. Cada dispositivo decide si muestra miniaturas y escenografía cenital. La rejilla es común.
- Pulsa el botón de tu bando y número de revisión para ver los participantes y la última acción. Puedes revocar una invitación pendiente o sustituir al invitado. Las invitaciones caducan en 15 minutos. El enlace se retira de la barra de direcciones al entrar.
- Se comparte la mesa completa, incluidas las bajas, las notas, los costes y las tiradas. No se envían las listas privadas del editor. Las notas son visibles para el rival. Los datos de acceso a la plaza se guardan en la sesión de la pestaña. Recargar permite volver a entrar. Si cierras la pestaña puedes perder la plaza.
- Cada jugador edita sus propias tropas. El bando activo controla fase, turno y mando. El servidor resuelve dados y órdenes. Algunos cambios como sustituir la mesa, mover terreno, deshacer o mover fuera de turno requieren acuerdo con el otro jugador. Hay 30 segundos para responder. El servidor puede rechazar una acción si el estado cambió antes de recibirla.
- La previsualización del arrastre y las señales son temporales. En la sala, usa **Mostrar plantilla o medida** para compartir una guía durante unos segundos. **Girar mi vista 180°** solo modifica la cámara local. El porcentaje de zoom y la selección se conservan en el dispositivo.
- Si se corta la conexión, la aplicación vuelve a la última confirmación, intenta recuperar la plaza y recibe una instantánea completa. Espera la confirmación antes de encadenar acciones. Una petición sin confirmar no se repite a ciegas. Comprueba el historial de dados antes de volver a tirar.
- **Continuar en local** guarda la última versión confirmada como partida independiente y la abre. Si la mesa anterior tenía cambios sin guardar, se conserva en Archivo. **Salir** recupera la mesa local anterior. **Cerrar sala** elimina la sesión para ambos jugadores. La inactividad de siete días desde la última jugada también elimina la sesión. Guarda o exporta las copias que quieras mantener.

## Límites operativos

Versión para grupos de confianza. La invitación y la aceptación del anfitrión controlan las plazas. El servidor comprueba el origen de la conexión, el tamaño, la frecuencia, los identificadores, las revisiones y varios permisos de juego. El límite es de 100 salas y 300 conexiones por proceso. Las últimas 256 operaciones se recuerdan por sala y las instantáneas de juego están limitadas a unos 2 MB. No hay cuentas, facturación ni moderación. La creación de salas está abierta a clientes con acceso al servicio. Antes de abrirlo al público, añade autenticación, límites por origen de tráfico y supervisión en el despliegue. Consulta la [guía de WebSocket de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html).

Los ficheros de sala se escriben en disco y se sustituyen con un cambio de nombre. El estado en memoria se recupera al reiniciar. No uses varias réplicas sobre el mismo directorio. La lógica de juego sigue permitiendo arbitraje manual. Los jugadores deben acordar las excepciones y revisar los cambios globales que aprueban.
