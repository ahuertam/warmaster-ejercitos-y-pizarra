# Servicio independiente de salas multijugador

**Siguiente propuesta** · [Salas públicas y privadas, espectadores, contraseñas y compatibilidad de escritorio](NewMultiplayer.md). La beta descrita aquí es el punto de partida.

**Propuesta para una beta privada · 28 de diciembre de 2026.** Es viable mantener la [pizarra en GitHub Pages](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/) y conectar dos, tres o cuatro jugadores desde redes distintas. Recomiendo una instancia de Node con un disco persistente y conexión WSS. El código de la sala ya existe en [server/rooms.cjs](server/rooms.cjs). Este documento no activa ningún proveedor ni genera cargos.

## Ensayo en contenedor en casa

Para instalar en casa, seguir el [plan de una mesa para cuatro personas](NewMultiplayer.md#7-servidor-casero-para-cuatro-personas). El [ejemplo de Compose](docs/compose.casa.yaml) es para probar con datos ficticios en un equipo de confianza. **No ponerlo detrás de un túnel público en su estado actual.** El Compose limita el contenedor. La autenticación de creación, el cupo de una sala, la limpieza entre grupos y el acceso sin anfitrión todavía requieren cambios en la aplicación.

### Arranque local de prueba

Usar Docker Engine actualizado, versión 28 o posterior, y Compose v2 en un entorno de contenedores Linux. Docker documenta que [versiones antiguas podían exponer al segmento local puertos ligados a localhost](https://docs.docker.com/engine/network/port-publishing/). En Linux, comprobar también las [reglas de red de Docker y UFW](https://docs.docker.com/engine/network/packet-filtering-firewalls/). Hacer el ensayo en la VM dedicada si el ordenador contiene información sensible.

Usar una copia limpia del repositorio sin archivos de claves, certificados ni credenciales del túnel. La raíz es el contexto de construcción. El ejemplo se ha validado contra el [esquema oficial de Compose](https://github.com/compose-spec/compose-spec/blob/main/schema/compose-spec.json). La construcción, los límites del motor y el arranque en el servidor doméstico siguen pendientes de prueba.

#### Preparar el PC con Docker

En Windows o macOS, abre Docker Desktop y espera a que el motor esté en marcha. En Windows usa contenedores Linux. En Linux inicia Docker Engine. Ejecuta los comandos en PowerShell o en una terminal del mismo PC. El contenedor ya incluye Node.

Si es la primera vez, descarga y descomprime el [ZIP de la rama principal](https://github.com/ahuertam/warmaster-ejercitos-y-pizarra/archive/refs/heads/main.zip) y abre la terminal en la carpeta que contiene `README.md`, `docs` y `server`. Si prefieres Git, puedes obtener esa carpeta así.

```sh
git clone https://github.com/ahuertam/warmaster-ejercitos-y-pizarra.git
cd warmaster-ejercitos-y-pizarra
```

Si ya tienes el repositorio, abre su carpeta y usa `git pull --ff-only origin main` solo si estás en `main` y tienes el árbol limpio.

#### Arrancar y comprobar la mesa

Comprueba que `docker version` muestra tanto el cliente como el servidor y que el contexto activo apunta al motor local. La primera construcción necesita Internet para descargar la imagen y las dependencias.

```sh
docker context show
docker version
docker compose version
docker compose -f docs/compose.casa.yaml config --quiet
docker compose -f docs/compose.casa.yaml up --build -d
docker compose -f docs/compose.casa.yaml ps
docker compose -f docs/compose.casa.yaml port salas 8787
```

1. Comprobar que el servicio pasa a `healthy` y que la dirección publicada es únicamente `127.0.0.1:8787`. Dentro del contenedor Node escucha en `0.0.0.0`. La dirección publicada en el anfitrión es la que limita el acceso directo al puerto.
2. En un navegador del mismo equipo abrir [la pizarra de prueba](http://127.0.0.1:8787/). Elegir cuatro jugadores en **Pizarra → Mesa**. En **Archivo → Jugar en línea**, comprobar que figura `ws://127.0.0.1:8787/rooms` y pulsar **Crear sesión** como Azul. Abrir las invitaciones para Rojo, Verde y Morado en perfiles de navegador independientes del mismo PC y admitirlos. Mover una unidad y verificar que aparece en su nueva posición en los cuatro perfiles. Seleccionar cuatro jugadores en la mesa no limita el número de salas del servicio.
3. Guardar una jugada, reiniciar con `docker compose -f docs/compose.casa.yaml restart salas` y comprobar que las pestañas recuperan la misma revisión. Verificar que una tirada ya confirmada aparece una sola vez. Probar también el cierre voluntario y la caducidad de enlaces. [Guía de la sala actual](docs/SALAS.md).

#### Si algo falla

Desde la misma carpeta, consulta el estado y los últimos mensajes.

```sh
docker compose -f docs/compose.casa.yaml ps -a
docker compose -f docs/compose.casa.yaml logs --tail 80 salas
```

| Síntoma | Qué revisar |
| --- | --- |
| No encuentra el archivo de Compose | Comprueba que estás en la raíz y existe `docs/compose.casa.yaml`. |
| El puerto 8787 ya está ocupado | Comprueba si dejaste en marcha otra prueba de Warmaster. Detén esa prueba antes de volver a arrancar. |
| Sigue en `starting` | Espera un minuto y repite `ps`. Si pasa a `unhealthy`, revisa los registros y los permisos de escritura del volumen en `/data`. |
| Abre la pizarra pero no conecta | Comprueba la URL local de la barra del navegador y la de la sala del paso 2. Una invitación a `127.0.0.1` solo funciona en el propio PC. |

#### Apagar la mesa

Cerrar la terminal deja el servicio activo. Con la [política de reinicio](https://docs.docker.com/engine/containers/start-containers-automatically/) `unless-stopped` volverá a arrancar al reiniciar el motor si se había dejado en marcha. Para terminar el ensayo conservando el volumen de partidas, ejecuta el siguiente comando. Evita añadir `-v`, que eliminaría el volumen.

```sh
docker compose -f docs/compose.casa.yaml down
```

### Controles del ejemplo y límites

| Incluido | Qué comprobar además |
| --- | --- |
| Usuario `node`, raíz de solo lectura, capacidades retiradas y `no-new-privileges` | Mantener el aislamiento de la VM, del almacenamiento y de la red. La configuración no instala un cortafuegos de salida. |
| [Volumen privado de Docker](https://docs.docker.com/engine/storage/volumes/) en `/data` | Comprobar que `node` puede crear y renombrar un archivo de partida. Si falla, corregir la propiedad del volumen. Evitar permisos universales o ejecutar la app como administrador. Cifrar y poner cuota en el anfitrión. |
| [Límites de recursos](https://docs.docker.com/engine/containers/resource_constraints/) de ensayo de 0,75 CPU, 512 MiB de memoria y 96 procesos, con [rotación de registros](https://docs.docker.com/engine/logging/drivers/local/) | Verificar que el motor aplica los límites. Medir carga y subida. El límite de registros no limita el volumen de partidas. |
| Comprobación HTTP de la portada y de permiso de escritura en `/data` | Establecer alertas. Un estado saludable no garantiza espacio libre, persistencia correcta ni una sesión WebSocket operativa. Probar jugada y recuperación. |
| `ORIGINS` vacío y escucha local | El código admite de forma predeterminada los orígenes HTTP locales del puerto configurado. No se habilita el acceso de Pages ni se instala VPN o túnel. |

### Siguiente ensayo entre cuatro equipos de confianza

Configurar la red privada de la VM **antes** de invitar. Servir la aplicación y `/rooms` mediante el mismo proxy HTTPS privado con soporte WebSocket, que reenvía a `127.0.0.1:8787` desde la propia VM. Establecer en una copia del ejemplo `ORIGINS` al origen HTTPS exacto de la aplicación privada, sin ruta ni barra final. Recrear el servicio y probar `wss://nombre-privado/rooms` con el nombre real del certificado. El servidor privado debe permitir al grupo únicamente el acceso al juego. Si se usa la web de Pages, su origen es distinto y conviene probar las restricciones del navegador sobre acceso a redes privadas. Mantener el servicio de Pages independiente.

Antes de habilitar una demo de Internet, completar las [condiciones de apertura y cierre de emergencia](NewMultiplayer.md#condiciones-de-apertura-y-cierre-de-emergencia). La guía de beta de las secciones siguientes parte de un alojamiento gestionado o un VPS.

## Qué verá quien juega

1. El anfitrión entra en **Pizarra → Mesa**, elige el número de jugadores y prepara el escenario.
2. En **Archivo → Jugar en línea** introduce la URL del servicio una vez por sesión. Como siguiente mejora, ofrecer un selector **Servidor del club** y **Servidor propio** cuando exista un servidor verificado. Mantener el modo local independiente.
3. Crea la sala, elige su color y, si quiere, activa el despliegue secreto. Comparte en privado un enlace por color. Cada invitación caduca a los 15 minutos. El anfitrión revisa el nombre y la plaza antes de admitir.
4. Si alguien pierde conexión, mantiene la pestaña para recuperar su plaza. Si se pierde la credencial, el anfitrión sustituye al invitado. La cámara, el idioma y las listas sin desplegar siguen siendo locales.

## Arquitectura mínima

```text
GitHub Pages ── HTTPS ──► PC / móvil / aplicación instalada
                                  │
                       WSS /rooms │
                                  ▼
                   TLS del proveedor o proxy
                                  │
                     Node 22 + ws, 1 instancia
                        │                  │
                reglas compartidas   ROOM_DIR privado
                                     un JSON por sala
```

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) sirve el cliente estático. El servicio independiente valida acciones, genera las tiradas, conserva la revisión y envía a cada jugador su vista de la mesa. Durante el despliegue secreto el servidor conoce todos los planes. Las salas actuales viven en memoria y se guardan en disco. Dos procesos atendiendo la misma sala podrían divergir.

## Dónde alojarlo y presupuesto

| Alternativa | Coste orientativo | Uso propuesto |
| --- | --- | --- |
| PC del anfitrión con red privada o VPN | Sin alquiler adicional si ya se dispone del equipo y de la red | Probar ahora con la [guía local](docs/SALAS.md). El equipo tiene que permanecer encendido. |
| Servicio web de Render con disco | Referencia de 7 USD al mes para 0,5 CPU y 512 MB más 0,25 USD por 1 GB de disco al mes. Total orientativo de 7,25 USD antes de impuestos, tráfico extra o plan de equipo. | Primera beta con un grupo reducido. Verificar la tarifa y la disponibilidad de la región antes del alta. |
| VPS ya administrado por el club | Coste incremental según el contrato | Contenedor detrás del proxy HTTPS del club. El operador gestiona actualizaciones, copias, certificados y alertas. |

Fuentes de la estimación de Render en su [tabla de cómputo](https://render.com/articles/set-up-self-hosted-github-actions-runners-on-render) y [tarifas de almacenamiento y tráfico](https://render.com/pricing). Admite [WebSocket público por WSS](https://render.com/docs/websocket). El [servicio gratuito](https://render.com/docs/free) se suspende tras 15 minutos sin tráfico entrante y el [disco persistente](https://render.com/docs/disks) requiere un servicio de pago. Una partida larga con pausas requiere comprobar recuperación y persistencia.

## Fases de puesta en marcha

### 1. Prueba cerrada

- Ejecutar `npm ci --prefix server` y `npm test --prefix server`. Desde la raíz, construir con `docker build -f server/Dockerfile -t warmaster-rooms .`. Usar el mismo commit que el cliente. Guardar la imagen anterior para volver atrás.
- Crear un servicio web de una instancia con el contexto en la raíz y el Dockerfile de `server/`. Elegir una región cercana a los jugadores. Montar el volumen en `/data` y comprobar que el usuario `node` puede escribir tras montarlo. Probar escritura y restauración en una sala de ensayo.
- Usar las variables de la tabla. El proveedor termina TLS y reenvía la actualización de conexión a `/rooms`. En VPS publicar solo HTTPS y enlazar el puerto interno a la interfaz local.
- Usar la URL real del proveedor en el formulario. Por ejemplo, `wss://salas.example.org/rooms` es un marcador de posición. Validar primero en dos pestañas y después entre móvil con datos y PC con wifi.

| Variable | Configuración |
| --- | --- |
| `HOST` | `0.0.0.0` dentro del contenedor |
| `PORT` | El asignado por la plataforma o `8787` en la prueba local |
| `ORIGINS` | `https://ahuertam.github.io` sin ruta ni barra final. Añadir únicamente orígenes propios necesarios. |
| `ROOM_DIR` | `/data`, fuera de Pages y del repositorio |

### 2. Antes de abrirlo en Internet

- Limitar la creación de salas a miembros del grupo mediante autenticación del anfitrión o pases de creación de un uso emitidos por el servicio. No incrustar credenciales en el cliente. El filtro de origen por sí solo no identifica al jugador. La versión actual carece de cuentas y cuotas por usuario.
- Establecer cuotas de creación y conexión, límites de tamaño y alertas de consumo. Los topes actuales de 100 salas y 300 conexiones no son una medida de capacidad. Empezar con pocas mesas simultáneas y medir.
- Excluir de los registros las invitaciones, mensajes de juego, alias y credenciales de plaza. Las partidas se eliminan al cerrar la sala o tras siete días sin jugadas. Definir el plazo de conservación de las copias y explicar a los jugadores qué persiste. Cifrar y probar restauraciones de copias privadas.
- Añadir comprobación de salud del proceso y del volumen, avisos de disco lleno, memoria, errores de guardado y desconexiones. Versionar el protocolo y rechazar clientes incompatibles con un mensaje para actualizar.

### 3. Aceptación y reversión

- [ ] En dos redes, conectar cuatro plazas y comprobar invitaciones simultáneas, reutilización rechazada, sustitución y aislamiento de planes. Comparar ambos equipos tras revelar.
- [ ] Reiniciar el proceso al confirmar, al tirar y al pasar turno. Los dados confirmados no se repiten y se recupera la misma revisión. Ante una operación dudosa comprobar primero el historial.
- [ ] Jugar 30 minutos con 100 piezas. Medir bytes por cliente, memoria, latencia y reconexión. Objetivos del proyecto de menos de 300 ms de confirmación en el percentil 95 y menos de cinco segundos de recuperación tras restablecer la red.
- [ ] Interrumpir el servicio y comprobar que el cliente de Pages sigue abriendo partidas locales. Verificar que la restauración de la imagen anterior con una copia compatible recupera la sala de ensayo.
- [ ] Si se necesita más de una instancia, separar el estado de sala del proceso, coordinar revisiones y acciones repetidas y distribuir notificaciones entre procesos antes de habilitar réplicas.

**Decisión previa al alta.** Acordar operador, presupuesto máximo, dominio y política de acceso. Para jugar en privado mientras tanto, usar la [guía de salas](docs/SALAS.md).
