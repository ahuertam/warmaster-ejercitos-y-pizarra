# Dos jugadores en una mesa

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

La implementación para pruebas privadas usa un servicio Node y WebSocket de una sola instancia. No requiere contratar una plataforma concreta. El cliente de Pages y la instalación local pueden arrancar sin el servidor. Consulta [cómo conectarse](SALAS.md).

| Componente | Alcance actual |
| --- | --- |
| Modelo | Archivo versionado y operaciones reproducibles en `js/actions.js`. Las ediciones que aún no son operaciones específicas viajan como cambios por pieza y metadatos o como sustitución propuesta de la mesa. |
| Acceso | Dos plazas con alias, solicitud, aceptación explícita, credencial de reconexión por pestaña, invitación revocable de un uso y caducidad de 15 minutos. |
| Concurrencia | Identificador de operación, revisión de sala y control de cambios por pieza para movimientos. Reservas temporales para arrastrar. Acuerdo para cambios globales. Confirmación mediante instantánea completa. |
| Partida | Mando y dados en el servidor. Previsualizaciones de movimiento, medidas y plantillas voluntarias. Cámara, giro de vista, selección y listas privadas locales. |
| Recuperación | Reconexión con instantánea, copia independiente para jugar en local, cierre de sala y caducidad tras siete días sin acciones. Persistencia en disco. |

## 3. Próximas mejoras de la pizarra

Pendientes de implementación. El orden propuesto da prioridad a poder completar un lanzamiento de principio a fin sin abandonar la pizarra.

### 3.1. Hechizos guiados

- [ ] Mostrar un paso activo cada vez. **Elige al lanzador → Elige el hechizo → Señala el objetivo o dirección → Revisa la plantilla**. Al tocar un hechicero desplegado, filtrar por su ejército. Permitir consultar plantillas sin lanzar.
- [ ] Mantener visibles el nombre del hechizo, la dificultad, el alcance en cm y el radio o longitud del efecto. Distinguir visualmente el límite de alcance del área afectada. Explicar qué falta, ofrecer **Volver** y **Cancelar** y permitir cambiar el objetivo sin perder al lanzador.

**Prueba de aceptación.** En móvil vertical y en PC, una persona que abre **Hechizos** por primera vez puede orientar un rayo, colocar un área y elegir un bosque, corregir el objetivo y reconocer si está fuera de alcance sin acudir al manual de la aplicación.

### 3.2. Tirar desde el hechizo elegido

- [ ] Añadir **Lanzar · 1D6 · 5+** junto a la plantilla. La dificultad se lee del campo `tirada` del hechizo seleccionado y se actualiza al cambiarlo. El catálogo actual tiene 96 entradas con tiradas comprendidas entre 2+ y 6+. Permitir revisar los modificadores antes de tirar y mostrar la cara del dado, el resultado y si queda pendiente la dispersión. Distinguir lanzamiento, antimagia y tiradas posteriores de efecto.
- [ ] Registrar lanzador, hechizo, objetivo o dirección, dificultad, ajustes y resultado. En sala el servidor genera una única tirada y ambos jugadores ven la misma animación.

**Prueba de aceptación.** Cambiar de un hechizo de 5+ a otro de 4+ actualiza el botón. Un 4 sin ajustes falla en el primero y supera el segundo. Probar también el fallo con 1 natural, el éxito con 6 natural y la reconexión sin repetir la tirada. Véanse las [reglas de magia](https://warmaster.info/en/revolution/rules/magic).

### 3.3. Pantalla completa con las herramientas disponibles

- [ ] Añadir un botón visible para entrar y salir de pantalla completa. El área ampliada incluye la mesa, los menús de opciones, el turno, el zoom, los dados, los diálogos y los controles de sala. En navegadores sin pantalla completa nativa, ofrecer una vista ampliada dentro de la ventana.

**Prueba de aceptación.** Poder abrir **Mesa**, **Pieza**, **Dados** y **Archivo**, medir una carga y lanzar un hechizo sin salir de la vista ampliada. Girar el móvil y salir mediante el botón o Escape conserva la selección, el encuadre, las distancias y la sesión. La cámara del rival permanece igual.

### 3.4. Formaciones de brigada

- [ ] Permitir reorganizar las dos a cuatro unidades completas conservando la formación interna de cada una. Ofrecer **Línea** (unidades en paralelo), **Filas** (por ejemplo, dos delante y dos detrás) y **Columna** (una detrás de otra). Permitir elegir qué unidad va delante y cuál fija la posición y el frente.
- [ ] Previsualizar el destino y el recorrido en cm. Revisar contacto, espacio, solapamientos, límites y terreno. Confirmar o deshacer como un único cambio. Conservar el historial de órdenes, las bajas y las mejoras.

**Prueba de aceptación.** Pasar cuatro unidades de línea a dos filas de dos y después a columna. Probar también una brigada de tres unidades con frentes distintos junto al borde. Cancelar o rechazar una formación imposible deja intacta la mesa. El rival ve la formación confirmada.

### 3.5. Color de fondo de la mesa

- [x] **Mesa → Paisaje** ofrece siete entornos, color personalizado y restauración del color de cada paisaje. La rejilla se aclara u oscurece según el fondo. Pradera recupera el verde inicial.
- [x] Escenografía cenital opcional y trazados continuos de río, carretera y muro con grosor editable. Véase el [tutorial](TUTORIAL.md).
- [ ] Permitir arrastrar un punto intermedio sin rehacer el resto del trazado y añadir un modo de ajuste de extremos para cruces.
- [x] Guardar el color en el escenario, la partida y el PNG. Compartirlo al crear una sesión y reservar al anfitrión el cambio en sala. Las partidas antiguas conservan el fondo actual.

**Prueba de aceptación.** Crear una mesa de arena clara y otra de piedra oscura. Exportar, volver a importar y abrir con un segundo jugador. Coinciden los fondos y una regla de 10 cm sigue midiendo 10 cm en ambas.

### 3.6. Maniobras que aún requieren arbitraje

- [ ] Incorporar el apoyo de una unidad de infantería, la envolvente y los contactos adicionales. Mostrar qué enemigos pueden disparar antes de resolver el combate.
- [ ] Permitir elegir la primera peana atacante, resolver con 1D6 un empate de zonas y comprobar contactos desplazados con al menos 1 cm de borde disponible. Contemplar el siguiente borde accesible en la misma zona, el objetivo fijado y las líneas escalonadas.
- [ ] Trazar recorridos por peana con giros, huecos, terreno por tipo de tropa y visibilidad a 2 cm. Añadir la excepción de barrera infranqueable para ambos bandos.
- [ ] Resolver evasión a través de aliados con confusión, regreso de voladores al mando antes de las órdenes, pifias, salidas de mesa y reacciones obligatorias por perfil. Separar el paso disponible por orden del desplazamiento de cada gesto.

**Prueba de aceptación.** En sala, simular una carga apoyada contra un frente parcialmente cubierto y una evasión a través de aliados. Mostrar las opciones antes de mover. Ambos jugadores deben recuperar el mismo estado tras deshacer o reconectar.

### 3.7. Despliegue secreto

- [ ] Guardar por separado los planes de cada bando y revelar los dos tras la confirmación de ambos jugadores. Hasta entonces, el servidor solo debe enviar al rival el estado de preparación. Probar también la reconexión antes de revelar los mapas.
- [ ] Proponer puntos de exploración según perfil, armadura, apoyos y montura. Mantener el ajuste manual. Permitir dejar unidades en reserva para infiltración o emboscada.

### 3.8. Idiomas

- [x] Interfaz en español e inglés, nombres de catálogo, ayudas de juego, escenarios incluidos e informes nuevos. Preferencia por navegador, disponible sin conexión y sin modificar el formato de las partidas.
- [ ] Enviar códigos y parámetros para los avisos del servidor y el detalle histórico de órdenes. Mantener la lectura de partidas anteriores, que pueden traer esos textos en español.
- [ ] Preparar una versión inglesa del tutorial con capturas y revisar términos del reglamento con jugadores anglófonos.

## 4. Criterios para abrir la beta pública

La [revisión adversarial](REVISION.md) recoge los casos comprobados. Las siguientes pruebas requieren un entorno remoto que no forma parte del repositorio.

1. Configurar HTTPS y WSS con almacenamiento persistente, orígenes permitidos, gestión de acceso y límites operativos. Verificar los costes y la limpieza tras siete días. Revisar la interfaz de aprobación de cambios globales y el registro de eventos antes de admitir partidas entre desconocidos.
2. Abrir la ruta publicada en Pages desde un PC y un móvil físico en redes distintas. Probar también Safari, instalación en Windows y regreso a la aplicación tras suspender el móvil. Confirmar que no se transmiten listas privadas ni vistas previas sin solicitarlo.
3. Interrumpir la red durante el arrastre, la tirada, la aprobación y el cambio de turno. Exigir una sola confirmación y recuperación en menos de cinco segundos tras restablecer la red. Una operación que quedó sin confirmar debe poder revisarse en la mesa recuperada.
4. Repetir la prueba de 100 piezas durante 30 minutos entre redes reales. Medir bytes, latencia y reconexiones. Objetivo de latencia de confirmación por debajo de 300 ms en el percentil 95 dentro de una región. La prueba local es una referencia de funcionamiento.
5. Cerrar la sala, retirar el servicio y comprobar la carga sin conexión de la versión publicada. Antes de escalar a varias instancias, sustituir el almacenamiento de proceso único y definir la coordinación de revisiones entre servidores.
