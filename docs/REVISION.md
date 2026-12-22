# Revisión adversarial de uso

Los casos se eligieron para detectar decisiones de juego erróneas, pérdida de trabajo y problemas al cambiar de dispositivo. El alcance es funcional.

| Caso | Riesgo observado | Cambio y comprobación |
| --- | --- | --- |
| Dos listas de igual coste con objetivos 750, 1500 y 2250 | Los límites de la plantilla original eran constantes. | Se calculan a partir del objetivo, con general único, cupos fijos y sustituciones. Las pruebas recorren los 25 ejércitos. |
| Intentar cambiar de ejército después de editar | Las tropas se mezclaban con la nueva facción. | Se pide confirmación si se descartan cambios. El nuevo catálogo parte de una lista vacía. |
| Cargar costes del catálogo anterior o importar cantidades no válidas | Una lista podía cambiar de ejército silenciosamente o generar demasiadas piezas. | Se conservan costes con avisos, se rechazan facciones desconocidas y se validan tipos, duplicados, enteros y tamaño antes de sustituir la lista. Tilea y Estalia sigue siendo legible como lista antigua. |
| Sin espacio para guardar | Se podía interrumpir la interfaz o aparentar que el guardado había funcionado. | Se informa del fallo de escritura. El editor permite seguir trabajando y exportar. |
| Dos despliegues en una mesa pequeña | Coordenadas fijas y sustitución del bando azul. | Elección del bando, filas calculadas por tamaño y aviso cuando no hay espacio. El giro y el arrastre mantienen la pieza en mesa. Reducir una mesa ocupada puede poner piezas en contacto. Se avisa para revisar el resultado. |
| Peanas casi sobre una diagonal | Un ángulo entre centros puede dar un flanco erróneo. | Comparación de áreas a ambos lados de la bisectriz, tolerancia numérica para empates y selección manual de la peana. Pruebas a ambos lados y sobre el límite. |
| Carga a 20 cm, con giro, obstáculo o personaje interpuesto | La distancia libre no incluye el giro y una línea por el borde de otra unidad puede aparentar visibilidad. | Se mide la esquina con mayor recorrido hasta el contacto central. Se muestrean visuales, se excluyen personajes y se señala el terreno. Una visual tangente a otra unidad se trata de forma conservadora. |
| Regla, ficha o plantilla encima de la mesa | Una ayuda podía bloquear una carga o alterar la escala. | Las ayudas no bloquean la geometría. Cada regla conserva su longitud al girar. Las plantillas son temporales y las reglas y fichas son persistentes. |
| Móvil en vertical y PC en una subcarpeta | Los menús exigían desplazarse debajo de la mesa y las rutas absolutas romperían Pages. | Barra fija con paneles superpuestos en móvil e inspector lateral en PC. Prueba local en Chromium con la ruta del repositorio y recarga sin red, incluidos los iconos y el catálogo. |

## Segunda revisión táctil

En Chromium con emulación táctil de 375 × 812, la cabecera y las barras dejaban solo 221 px de alto para la mesa al formar una brigada. Tras compactar la cabecera, la vista de brigada dispone de unos 420 px. En la primera prueba la fila inferior desaparecía al abrir las acciones. Ahora se mantiene el borde inferior visible si el jugador estaba allí. La prueba comprueba que las dos unidades agrupadas permanecen en pantalla.

En una mesa de 180 × 120 cm el encuadre del despliegue pasó del 100 % al 300 % en ese dispositivo simulado. Una tropa de 12 cm de frente ocupa unos 72 px en lugar de 24. La prueba mide 10 cm entre dos toques a esa escala y comprueba que encajar la vista deja intacto el estado de la partida. La tolerancia táctil de 10 px para apuntar a tropas queda fuera del cálculo de distancias, hechizos y cargas.

Se probaron anchos de 320, 375, 390 y 768 px en vertical y 568, 667 y 812 px en horizontal. Se verificó el acceso a la barra de paneles y la anchura de la pantalla. Las pantallas bajas permiten desplazar los controles de herramienta dentro de su zona. En vista completa puede ser necesario acercarse para distinguir unidades contiguas.

En **Escenarios** se probó aplicar la ciudadela con dos ejércitos, exportar su terreno, cambiar la mesa a 210 × 135 cm, recargar, recuperar el diseño y bloquear su sustitución. Los cuatro archivos se validan contra el lector de escenarios. El cambio de tamaño no calcula rutas ni garantiza que no se solapen tropas o terreno.

## Límites que requieren criterio del jugador

- El editor cuenta puntos y revisa cupos básicos. No certifica la legalidad completa. Quedan por automatizar la asignación de mejoras y objetos, los cupos compartidos e incompatibilidades de mercenarios y otras excepciones por ejército.
- Los perfiles y costes proceden de tablas. Las traducciones españolas y los valores iniciales de frente o movimiento son ayudas de la app. Comprobar las unidades excepcionales y las máquinas. La Bestia del Pantano cuesta cero y se incorpora en mesa al invocarla.
- La visibilidad usa muestras en los bordes. Un hueco muy estrecho puede requerir la selección manual. El aviso de terreno usa su rectángulo envolvente. Faltan rutas alternativas, cargas de apoyo, maximización de contacto y comprobación del resto de peanas.
- Los hechizos usan el punto elegido o el centro del lanzador. Las plantillas muestran geometría y candidatos. Hay que resolver manualmente línea de visión, elegibilidad, obstáculos, tirada, duración y efecto. El alcance de un bosque elíptico se aproxima con 96 segmentos.
- Pruebas locales en Chromium y emulación táctil. Quedan por comprobar dispositivos físicos, instalación en Windows, Safari y el despliegue remoto. La sincronización entre dispositivos está en [el plan](PLAN.md).

## Comprobaciones de la partida local

- Intentar incluir un personaje, enemigos o una quinta unidad. Solo se admiten de dos a cuatro tropas aliadas. Las pruebas distinguen contacto de superposición y verifican giros, límites, cambios de tamaño, separación y órdenes sucesivas. Al pasar turno se descarta la posición inicial de las órdenes anteriores.
- Intentar arrastrar un bosque bloqueado, recargar y vaciar la pizarra. El terreno se conserva y vuelve a poder moverse tras desbloquearlo. Al activar el candado se descartan los gestos reversibles del terreno.

- Empezar con rojo y pasar cuatro veces. La ronda final es la tercera. Volver a abrir la app conserva la fase y el jugador.
- Probar objetivos a 20, 40 y 60 cm y justo fuera del límite. La distancia parte del borde de la peana redonda. Con dos unidades de brigada afectadas por un mismo modificador se aplica una sola penalización. El jugador verifica el terreno, la composición al inicio de fase, las reglas de facción y la tabla de pifias.
- Interrumpir la animación y activar movimiento reducido. Las caras coinciden con la tirada guardada. Un arrastre genera un solo movimiento reversible y no afecta a dados, impactos ni órdenes.
- Retirar un general, reducir una unidad de tres peanas a una y recuperar una baja. El marcador usa la regla general de ruptura y redondea la media puntuación hacia arriba al múltiplo de cinco. El umbral usa las tropas desplegadas y retiradas. Añadir o borrar piezas durante la partida puede cambiarlo. Usar «Dar de baja» para las pérdidas de juego.

## Intercambio de archivos

Se han probado la exportación, la cancelación en la vista previa, el rechazo de un JSON ajeno y la restauración completa antes de recargar sin conexión. El lector comprueba la versión, el tamaño de la mesa, los identificadores únicos, las coordenadas, las formas, los límites de las peanas, el turno y las caras de los dados. La copia recibe un identificador de guardado nuevo al pulsar Guardar. Un archivo importado puede haber sido editado por su autor. En una futura partida en red el servicio deberá validar cada operación.
