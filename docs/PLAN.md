# Dos jugadores en una mesa

La versión actual permite llevar los bandos azul y rojo en el mismo dispositivo. Las listas, los dados y las pizarras se guardan en el navegador. El trabajo siguiente se organiza por entregas que se pueden probar por separado.

## 1. Completar la partida local

| Prioridad | Pendiente | Prueba de aceptación |
| --- | --- | --- |
| Alta | **Dados sobre la mesa**. Lanzar desde el panel, mostrar los dados rodando en una capa temporal, resaltar éxitos y conservar el resultado en el historial. Ofrecer movimiento reducido. | La animación termina con las mismas caras que muestra el historial. Se puede omitir sin cambiar la tirada. En red ambos ven el mismo resultado. |
| Alta | **Pasar turno**. Mostrar el botón al desplegar el segundo ejército. Elegir quién empieza, distinguir fase y jugador activo y confirmar el cambio. | Con un bando no aparece. Al pasar azul → rojo → azul solo se incrementa una ronda. Recargar conserva la fase y el jugador. |
| Alta | **Tiradas de mando**. Seleccionar una peana redonda de general, héroe o hechicero y una unidad o brigada. Mostrar distancia, Mando base, modificadores y valor final. Sumar 2D6 y registrar orden, fallo o pifia. Permitir correcciones por reglas de facción. | La comparación se hace con la suma y el valor modificado. Una tirada igual al valor final cumple el umbral. Identificar órdenes sucesivas y personajes con reglas especiales. Ver [Mando e iniciativa](https://warmaster.info/en/revolution/rules/command). |
| Alta | **Deshacer y repetir movimientos**. Guardar una acción al soltar una pieza y una instantánea al cambiar de turno. | Un arrastre de 200 eventos se deshace con un toque. Deshacer un movimiento no vuelve a tirar los dados. |
| Alta | **Bajas, ruptura y victoria**. Registrar peanas iniciales, retiradas y unidades destruidas, diferenciar una baja de borrar una ficha. Conservar puntos, mejoras asignadas y estado del general. | En el caso general, nueve unidades de tropa tienen umbral cinco. Una de tres peanas reducida a una suma media baja. Excluir personajes, contemplar excepciones de facción y avisar al perder al general. Ver [Final de la batalla](https://warmaster.info/en/revolution/rules/end-of-the-battle). |
| Media | **Brigadas y peanas sueltas**. Selección múltiple, agrupar, separar apoyos y ofrecer una silueta de la posición anterior al arrastre. | Poder reformar una columna en línea sin perder la unidad, ver el recorrido de cada peana y cancelar. |
| Media | **Escenario y arbitraje**. Bloquear terreno al terminar el despliegue. Añadir objetivos puntuables, zonas infranqueables, efectos con caducidad y notas por ronda. | Una medición no desplaza una colina. Al cambiar de fase se pueden revisar los efectos que terminan. |
| Media | **Guardar fuera del navegador**. Exportar e importar toda la batalla en JSON versionado con validación y vista previa. | Cambiar de equipo y restaurar mesa, bandos, bajas e historial. Conservar la partida previa si falla la lectura. |

## 2. Sesión por invitación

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
