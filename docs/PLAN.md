# Dos jugadores en una mesa

**Ampliación prevista.** [Asedios en la pizarra y colección de escenarios](ASEDIOS.md), con [presupuestos y listas de compra](asedios/COMPRAS.md). La propuesta tiene dos revisiones de diseño. El modo de juego sigue pendiente.

## 1. Partida local

Entregado en el cliente estático con almacenamiento local y modo sin conexión.

- Selector local español e inglés en la cabecera del catálogo y la mesa. Cada jugador puede usar su idioma en la misma sala. Los informes mantienen el idioma de inicio.
- Perfil de unidad, punto de ruptura en la lista y la batalla, captura PNG directa, registro local de la partida con descarga HTML, música opcional y líneas de arrastre según el paso disponible.
- Dados animados y registro de tiradas. Primer jugador, rondas, fases y paso de turno. Mando individual o de brigada con distancias y modificadores.
- Selección de dos a cuatro tropas, desplazamiento y giro de la brigada, separación y continuidad de las órdenes. Deshacer y rehacer movimientos, restaurar la mesa de inicio del turno y exportar o abrir la partida completa.
- Diez escenarios en dos colecciones, dimensiones personalizables, protección de terreno e intercambio de escenarios. Encuadre táctil y barra fija de paneles.
- **Excepciones y puntuación**. Asignación por copia de monturas, mejoras, apoyos y objetos. Bajas y recuperación, excepciones de ruptura y PV, puntos de objetivo y de escenario.
- **Peanas**. Formación por casillas, recorridos, posición anterior y cancelación del arrastre. La unidad sigue siendo una sola ficha a efectos de órdenes, costes y bajas.
- **Escenario y arbitraje**. Objetivos con control y valor, aviso de terreno infranqueable, notas por ronda y revisión de efectos al terminar fases o turnos.
- **Movimiento e iniciativa**. Rejilla opcional por escenario, paso orientativo al arrastrar, carga en línea y evasión recta con vista previa y deshacer. Véase la [revisión de reglas](REVISION.md#movimiento-cargas-e-iniciativa).
- **Despliegue opcional**. Inicio rápido o guía por unidades, por ejércitos, con exploración o con mapas externos. Las ayudas de reglas dejan disponible el movimiento manual y permiten acordar excepciones durante toda la batalla.
- **Miniaturas opcionales**. Biblioteca SVG de 335 perfiles con peana, galería por ejército, selector local y exportación vectorial de la mesa. El [plan de ilustración](MINIATURAS.md) detalla las siguientes pasadas de arte y sus criterios de aceptación.

## 2. Sesión por invitación

La implementación para pruebas privadas usa un servicio Node y WebSocket de una sola instancia. No requiere contratar una plataforma concreta. El cliente de Pages y la instalación local pueden arrancar sin el servidor. Consulta [cómo conectarse](SALAS.md) y el [plan de alojamiento del servicio independiente](../serversPlan.md).

| Componente | Alcance actual |
| --- | --- |
| Modelo | Archivo versionado y operaciones reproducibles en `js/actions.js`. Las ediciones que aún no son operaciones específicas viajan como cambios por pieza y metadatos o como sustitución propuesta de la mesa. |
| Acceso | De dos a cuatro plazas con enlace por color, alias, solicitud, aceptación explícita, credencial de reconexión por pestaña, invitación revocable de un uso y caducidad de 15 minutos. |
| Concurrencia | Identificador de operación, revisión de sala y control de cambios por pieza para movimientos. Reservas temporales para arrastrar. Acuerdo para cambios globales. Confirmación mediante instantánea completa. |
| Partida | Mando y dados en el servidor. Previsualizaciones de movimiento, medidas y plantillas voluntarias. Cámara, giro de vista, selección y listas privadas locales. |
| Recuperación | Reconexión con instantánea, copia independiente para jugar en local, cierre de sala y caducidad tras siete días sin acciones. Persistencia en disco. |

## 3. Estado de las ayudas de juego

El orden de trabajo, los casos de prueba y las tareas abiertas están en [pendings.md](../pendings.md). El [tutorial](TUTORIAL.md) y la [guía inglesa](TUTORIAL.en.md) describen el uso actual.

| Hito | Disponible | Pendiente |
| --- | --- | --- |
| 3.1 y 3.2. Disparo y magia | Perfil móvil, alcance y visión por peana, tirada de disparo y armadura, plantillas, objetivo, dificultad del catálogo, modificador y tirada compartida. | Excepciones por arma y lanzador, dispersión, efectos y retroceso. |
| 3.3. Pantalla completa | Botón con herramientas y alternativa dentro de la ventana. | Probar en móviles físicos al cambiar de orientación. |
| 3.4. Brigadas | Línea, filas y columna con primera unidad y ancla, recorridos, comprobación del destino y deshacer. | Integrar el coste de todas las reformas en la distancia por orden. |
| 3.5. Escenarios | Paisajes, color, rejilla y trazados con puntos editables y ajuste de extremos. | Verificar precisión táctil en dispositivos físicos. |
| 3.6. Maniobras | Arrastres acumulados por orden, selección de peana, empates, ajustes de contacto, apoyo, evasión con confusión y tiradas de incidencias. Ayuda para combate y retirada. | Recorridos con giros, contactos múltiples, envolventes y casos particulares de terreno y tropa. |
| 3.7. Despliegue | Planes privados en salas nuevas, revelación conjunta, exploración orientativa y reservas. | Ampliar pruebas de interrupciones y excepciones de listas. |
| 3.8. Idioma | Interfaz, mensajes de sala, desglose de órdenes nuevas, informes y guía en inglés. | Revisión de términos con jugadores anglófonos. Los archivos antiguos pueden contener textos en español. |

## 4. Criterios para abrir la beta pública

La [revisión adversarial](REVISION.md) recoge los casos comprobados. Las siguientes pruebas requieren un entorno remoto que no forma parte del repositorio.

1. Configurar HTTPS y WSS con almacenamiento persistente, orígenes permitidos, gestión de acceso y límites operativos. Verificar los costes y la limpieza tras siete días. Revisar la interfaz de aprobación de cambios globales y el registro de eventos antes de admitir partidas entre desconocidos.
2. Abrir la ruta publicada en Pages desde un PC y un móvil físico en redes distintas. Probar también Safari, instalación en Windows y regreso a la aplicación tras suspender el móvil. Confirmar que no se transmiten listas privadas ni vistas previas sin solicitarlo.
3. Interrumpir la red durante el arrastre, la tirada, la aprobación y el cambio de turno. Exigir una sola confirmación y recuperación en menos de cinco segundos tras restablecer la red. Una operación que quedó sin confirmar debe poder revisarse en la mesa recuperada.
4. Repetir la prueba de 100 piezas durante 30 minutos entre redes reales. Medir bytes, latencia y reconexiones. Objetivo de latencia de confirmación por debajo de 300 ms en el percentil 95 dentro de una región. La prueba local es una referencia de funcionamiento.
5. Cerrar la sala, retirar el servicio y comprobar la carga sin conexión de la versión publicada. Antes de escalar a varias instancias, sustituir el almacenamiento de proceso único y definir la coordinación de revisiones entre servidores.

## 5. Modo Solo

Despliegue manual con brigadas, guía opcional, inicio automático y campaña local de tres capítulos. [Estado y límites](SOLO.md#6-estado).
