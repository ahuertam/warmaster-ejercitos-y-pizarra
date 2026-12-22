# Dos jugadores en una mesa

La versión actual permite llevar los bandos azul y rojo en el mismo dispositivo. Las listas, los dados y las pizarras se guardan en el navegador. El trabajo siguiente se organiza por entregas que se pueden probar por separado.

## 1. Completar la partida local

### Entregado en la versión local

- Bloqueo de escenografía y selección de dos a cuatro tropas aliadas. Las brigadas comparten movimiento, giro y tirada. Cada unidad conserva su historial de mando después de separarse.
- Cuatro escenarios con vista previa, dimensiones personalizables e intercambio de terreno por JSON. Encuadre táctil de las tropas y barra de paneles fija en móvil.

- Dados animados sobre la mesa, opción para omitir la animación y registro por partida.
- Primer jugador, rondas, fases y paso de turno persistentes. Se activan los turnos con dos bandos.
- Tiradas de mando de 2D6 para una unidad o brigada, con distancias, modificadores y avisos. Las excepciones se resuelven manualmente.
- Deshacer y rehacer arrastres y rotaciones. Al cambiar de turno se conserva una copia de la mesa para recuperarla.
- Bajas por peana o unidad, retorno de bajas, retirada del general, umbral de ruptura y cálculo básico de puntos de victoria. Las mejoras se anotan por coste.
- Archivo de batalla JSON con versión de formato, vista previa e importación como copia independiente. Se conserva el estado de juego, incluido el punto de recuperación del turno cuando está disponible.

### Próximas entregas

| Prioridad | Pendiente | Prueba de aceptación |
| --- | --- | --- |
| Alta | **Excepciones y puntuación**. Asignar mejoras y objetos a la unidad concreta desde la lista, identificar tropas que no computan y registrar puntos de escenario. | Retirar una montura junto a su personaje contabiliza el coste solo una vez. Ajustar el escenario permite recalcular los puntos sin alterar el registro de bajas. |
| Media | **Peanas sueltas**. Separar apoyos y ofrecer una silueta de la posición anterior al arrastre. | Poder reformar una columna en línea sin perder la unidad, ver el recorrido de cada peana y cancelar. |
| Media | **Escenario y arbitraje**. Añadir objetivos puntuables, zonas infranqueables, efectos con caducidad y notas por ronda. | Al cambiar de fase se pueden revisar los efectos que terminan. |

## 2. Sesión por invitación

**Punto de partida técnico.** El esquema `warmaster-battle` versión 1 de `js/archive.js` permite intercambiar una instantánea completa sin identificadores locales de guardado. La lógica de mando, puntuación y rondas está en `js/battle.js`. El siguiente paso para la conexión es separar de la interfaz las acciones de partida y probar que, al aplicar la misma secuencia a dos copias, ambas llegan al mismo estado. El formato de archivo por sí solo no resuelve la concurrencia.

**Experiencia propuesta.** En Archivo, el anfitrión elige «Crear sesión» con una copia de la mesa o una mesa vacía. Se asigna un bando y copia el enlace. El invitado lo abre en el navegador, escribe un alias, solicita la plaza restante y el anfitrión acepta. Ambos ven quién está conectado y la última acción confirmada. El anfitrión puede revocar una invitación, cerrar la mesa o conservar una copia local.

**Arquitectura propuesta.** Mantener el cliente estático en GitHub Pages y la PWA. Añadir un servicio opcional HTTPS y WebSocket seguro, con una instancia lógica por partida y almacenamiento persistente. Una implementación posible usa un Worker y un Durable Object por sala. La partida local debe arrancar aunque el servicio no esté configurado. Evitar cualquier clave privada en el repositorio o en el navegador. Antes de contratar infraestructura, medir coste con dos jugadores durante una partida completa.

1. Extraer de los manejadores de la pizarra las operaciones que modifican el estado. Crear un modelo con versión de esquema, revisión, mesa en centímetros, piezas por identificador estable, bando, turno, tiradas y registro de eventos. Mantener la selección, el zoom, la orientación de la cámara y los borradores fuera del estado compartido.
2. Crear y aceptar invitaciones de un solo uso, con caducidad y máximo de dos plazas. Usar un enlace con fragmento en la misma ruta de Pages para evitar un error 404 al recargar. Retirar el fragmento tras el canje y volver a entrar con la identidad de la plaza. No transmitir las listas privadas del navegador.
3. Enviar acciones pequeñas con identificador de operación, revisión de la pieza y parámetros. El servicio comprueba identidad, turno, permisos, límites de mesa y formato. Asigna un número de secuencia y difunde cada confirmación. Permitir mover las tropas propias y pedir acuerdo para vaciar la mesa, modificar terreno bloqueado o deshacer movimientos compartidos.
4. Mientras se arrastra una pieza, reservarla de forma temporal y transmitir solo una previsualización limitada a 10–15 actualizaciones por segundo. Confirmar una posición al soltar. Una reserva caduca al desconectar. Dos movimientos de piezas distintas pueden confirmarse sin sobrescribir el resto del tablero.
5. Mostrar las reglas y plantillas en privado hasta pulsar «Mostrar al rival». Diferenciar un puntero temporal de una ficha persistente. Cada jugador puede girar su vista 180° sin girar las peanas del otro. Al solicitar dados, el servidor publica una única tirada identificada que ambos animan.
6. Si se pierde la red, conservar la última instantánea confirmada y mostrar el estado de reconexión. Suspender cambios compartidos. Al volver, recuperar los eventos posteriores o una copia completa si hay un salto. Ofrecer «Continuar en local» como partida separada. Una propuesta inicial es borrar las salas tras siete días de inactividad, avisando antes del cierre.

## 3. Prueba para abrir la beta

- Abrir una mesa en PC y entrar desde móvil en otra red. Verificar invitación usada, caducada y revocada, una tercera persona y el retorno del invitado.
- Desplegar dos ejércitos distintos y comprobar que el segundo conserva el primero. Mover piezas diferentes al mismo tiempo y después intentar mover la misma. Comparar identificadores, orientación, posiciones y revisión final.
- Cortar la conexión durante el arrastre, el lanzamiento de dados y el cambio de turno. Simular respuestas repetidas y fuera de orden. Exigir una sola tirada y una sola transición por acción.
- Probar una mesa con 100 piezas durante 30 minutos. Medir latencia de confirmación, uso de datos y reconexión. Objetivos iniciales de menos de 300 ms para el percentil 95 en la misma región y recuperación en menos de cinco segundos tras restablecer la conexión.
- Cerrar la sesión compartida, retirar el servicio y comprobar que siguen funcionando el modo local, la instalación y la carga sin conexión desde la subruta de Pages.
