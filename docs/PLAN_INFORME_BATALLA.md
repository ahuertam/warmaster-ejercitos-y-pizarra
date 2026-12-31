# Propuesta de informe de batalla ilustrado

**Estado** · Implementado el 31 de diciembre de 2026. Consulta la [guía de uso](TUTORIAL.md#informe-de-batalla-ilustrado), la [captura de la aplicación](capturas/informe-ilustrado.png) y la [revisión adversarial](REVISION.md#informe-ilustrado). Se conserva a continuación la propuesta original.

La entrega utiliza las mismas formas y miniaturas SVG que la pizarra. Guarda el mapa completo comprimido cuando el navegador lo permite y conserva las anotaciones en centímetros por separado. El HTML incorpora una ampliación de la carga o última acción visible de los momentos destacados. Para PDF se usa la impresión del navegador. La reproducción animada y el acceso de espectadores a salas siguen siendo ampliaciones independientes.

La idea es poder reconstruir la batalla de un vistazo. Cada turno tendrá un mapa de situación, unas pocas acciones numeradas y una breve crónica. El lector podrá ampliar los momentos destacados y ver todas las capturas que se hayan conservado.

![Ejemplo ficticio de una página con un avance de brigada, una descarga y una carga](PROPUESTA_INFORME.svg)

[Boceto ampliable](PROPUESTA_INFORME.svg) · Los movimientos, cifras y nombres de esta maqueta son ficticios. El mapa es esquemático. Las páginas de una partida real se generarían con su escenografía y sus peanas.

## Referencias y decisiones

- El [repaso de ¡Cargad! al número de septiembre de 1995](https://cargad.com/index.php/2025/09/23/la-maquina-del-tiempo-hace-30-anos-septiembre-del-95/) permite comparar una [página dedicada al plan inicial](https://cargad.com/wp-content/uploads/2025/09/WD012-05-16-40k-Informe-batalla.jpg) con un [turno que combina mapa, foto y narración](https://cargad.com/wp-content/uploads/2025/09/WD012-05-22-40k-Informe-batalla.jpg). Adaptaría esa alternancia con una vista completa y un detalle ampliado de la acción principal.
- El [informe de Khorne contra Altos Elfos](https://cargad.com/index.php/2019/02/11/warhammer-informe-de-batalla-khorne-vs-altos-elfos/) presenta el despliegue, las decisiones de los jugadores y el turno de cada ejército. De ahí salen las notas opcionales del general y la separación por bando.
- En su [análisis del cambio de formato de White Dwarf](https://cargad.com/index.php/2012/10/01/analisis-white-dwarf-octubre-2012-nuevo-formato/), ¡Cargad! señala cuánto se pierde sin mapas generales por turno. Mantendría orientación, escala y numeración estables aunque un jugador haga zoom o gire su vista.

El diseño, los símbolos y las ilustraciones de la app serían propios. Las páginas de la revista se enlazan únicamente como referencias.

## Cómo se usaría

1. En **Pizarra → Archivo → Registrar partida**, activar la casilla opcional **Informe de batalla ilustrado**. Quedaría desactivada de inicio. El registro de texto seguiría disponible por separado.
2. Elegir **Por turnos** como opción recomendada. La app conservaría el despliegue visible, cada final de turno de bando y el desenlace. La alternativa **Por fases** añadiría mando, disparo y magia, y combate. Una partida de seis rondas con dos bandos daría doce láminas de turno más la inicial. Si la última posición ya coincide con el cierre, se reutiliza.
3. Durante la partida, el icono de cámara mantendría su pulsación habitual para descargar un PNG. Una acción secundaria **Destacar momento** guardaría una captura adicional y permitiría escribir una frase. En móvil se encontraría también dentro de Archivo. Sin controles nuevos permanentes sobre el mapa.
4. En **Ver informe** aparecerían dos vistas, **Registro** e **Ilustrado**. Desde la segunda se podrían revisar las páginas, ocultar una flecha, separar dos acciones solapadas o añadir un comentario. Estas correcciones afectarían solo al informe.
5. Con **Finalizar y revisar** se prepararía un HTML autónomo con portada, despliegue, turnos, resultado, ruptura y galería completa. Se podría finalizar una batalla interrumpida sin declarar ganador. La primera versión permitiría imprimir o guardar como PDF desde el navegador y descargar los mapas individualmente.

## Cómo se leería cada mapa

| Acción | Marca | Cuándo se dibuja |
|---|---|---|
| Movimiento | Flecha continua y silueta inicial discontinua | Al soltar la unidad y quedar confirmado el desplazamiento |
| Giro | Arco corto con grados | Al aplicar el giro, respetando el paso de 359° a 1° |
| Brigada | Una flecha central y un contorno común | Solo si todas las unidades se mueven juntas. Si se separan, se ramifica el recorrido |
| Carga | Flecha gruesa y estrella numerada en el contacto | Al ejecutar Cargar o confirmar a mano la naturaleza de la acción |
| Disparo | Línea discontinua hacia el objetivo | Al resolver el disparo. Las salvaciones se asocian al mismo número |
| Magia | Trazo de color y contorno de la plantilla original | Tras la tirada. Diferenciar intento fallido, disipación y efecto aplicado |
| Retirada o evasión | Flecha hueca hacia atrás | Si la acción está identificada o el jugador la etiqueta |
| Bajas y ruptura | Contorno desvanecido y símbolo de pérdida | Según las bajas registradas. Eliminar una pieza del editor no equivale a destruirla |

Los símbolos y los números deben bastar sin distinguir colores. Propongo un máximo de cinco llamadas por vista. Si hay más, el informe divide el turno por fases o añade una ampliación. Las capturas restantes se mantienen en la galería. En PC, mapa y crónica quedan en paralelo. En móvil, mapa ampliable primero y lista numerada debajo.

## Qué habría que cambiar en el repositorio

### 1. Guardar acciones y posiciones

[El registro](../js/report.js) ya compara dos estados, sigue las bajas y las tiradas y exporta HTML. Hoy conserva gran parte de esa información como frases. Los registros antiguos mantendrán su formato. Solo se ilustrará la parte jugada desde la activación del nuevo modo.

- Guardar un estado inicial visible y cambios pequeños por acción confirmada. Cada acción tendría identificador, secuencia, ronda, fase, bando, unidades implicadas, poses antes y después, tipo y, si existe, identificador de tirada. Incluir dimensiones y cambios del terreno.
- Tomar los datos de las acciones y la geometría antes de construir el texto. Una pieza que acaba cerca de un enemigo no acredita una carga. Si solo se conocen dos posiciones, representar el desplazamiento neto y dejar que el jugador lo clasifique. Nunca inventar un recorrido alrededor de un obstáculo.
- Registrar al confirmar, no al arrastrar. Deshacer y rehacer deben afectar también a las marcas. Un movimiento dividido en tres órdenes debe seguir siendo tres acciones. No fusionarlas por cercanía en el tiempo.
- Cerrar la lámina del bando saliente antes de cambiar el encabezado. Identificar bien los turnos aliados y las interrupciones del contrario durante una salvación. Si una captura coincide con la anterior, reutilizar la imagen y conservar los eventos nuevos.

### 2. Capturar sin interrumpir la partida

[La exportación de imagen](../js/app.js) ya trabaja con el SVG de toda la mesa. Separaría la creación de la imagen de la descarga para obtener una base limpia y una capa SVG de anotaciones. Las coordenadas se guardarían en centímetros. El encuadre del dispositivo, el tamaño de pantalla y la cámara de Solo no influirían en las marcas.

Las capturas automáticas se generarían en una cola corta, desde un estado congelado. En la sala, [online.js](../js/online.js) notifica al registro antes de instalar la nueva vista. Copiar el SVG en ese instante podría guardar la jugada anterior. La imagen debe corresponder a la revisión confirmada, incluso si al terminar de procesarla ya se ha jugado el siguiente turno.

- Guardar imágenes comprimidas y versiones de las piezas en IndexedDB, vinculadas al identificador de la partida. Mantener el registro de texto ligero. La primera meta de prueba sería menos de 25 MB para una partida típica de seis rondas. Medirlo en móvil con miniaturas y escenografía activas.
- Si falta espacio, conservar lo grabado, pausar solo las capturas y ofrecer descargar o borrar el material. Un fallo de imagen nunca debe bloquear una orden o un movimiento manual.
- La exportación debe poder abrirse sin conexión, con textos escapados y sin vínculos a sesiones. Generar los textos en el idioma del registro. Las notas de los jugadores se conservan tal cual.

### 3. Multijugador y privacidad

Empezaría con generación local, compatible con GitHub Pages y con el servidor actual. No hace falta enviar capturas por la red. Cada jugador podrá elaborar su propia copia.

- En despliegue secreto, esperar a la revelación común para la primera lámina. Excluir listas privadas, planes ocultos, invitaciones, contraseñas y paneles personales.
- Aceptar solo revisiones confirmadas. Ante un rechazo, no dibujar la propuesta. Deduplicar por sesión y revisión al reconectar. Si se perdieron acciones, mostrar un corte y reanudar desde el siguiente estado conocido.
- En una partida de cuatro, distinguir el jugador que actuó del equipo al que pertenece. Un espectador solo podría generar informes de lo que ya se le permitió ver.
- Solo necesita su propia fuente de acciones. Aprovechar los pasos que ejecuta la máquina, incluso a velocidad instantánea, y mantener el registro separado del de Pizarra.

## Orden de entrega propuesto

| Hito | Resultado comprobable |
|---|---|
| 1. Prueba local en La vega del puente | Reproducir un turno con dos unidades, un giro, una carga y una corrección manual. Comparar el antes y el después con la vista real |
| 2. Informe completo en Pizarra | Capturas automáticas, momentos destacados, anotaciones, galería y exportación HTML sin conexión |
| 3. Salas y Solo | Confirmaciones, reconexión, turnos aliados, despliegue secreto y acciones instantáneas de la máquina |
| 4. Edición y acabado | Cambiar pies de foto, reubicar llamadas, seleccionar portada y ajustar la impresión a A4. Valorar después PDF directo y reproducción animada |

**Criterio para aprobar el primer hito.** Que un tercero entienda qué brigada avanzó, quién disparó y dónde terminó la carga sin consultar el registro. Repetir la prueba en móvil, con la mesa girada y con un deshacer. Si aparece una flecha fantasma, una pieza secreta o una acción atribuida al jugador equivocado, el hito no está cerrado.
