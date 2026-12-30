# Servicio independiente de salas multijugador

**Siguiente propuesta** · [Salas públicas y privadas, espectadores, contraseñas y compatibilidad de escritorio](NewMultiplayer.md). La beta descrita aquí es el punto de partida.

**Propuesta para una beta privada · 28 de diciembre de 2026.** Es viable mantener la [pizarra en GitHub Pages](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/) y conectar dos, tres o cuatro jugadores desde redes distintas. Recomiendo una instancia de Node con un disco persistente y conexión WSS. El código de la sala ya existe en [server/rooms.cjs](server/rooms.cjs). Este documento no activa ningún proveedor ni genera cargos.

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
