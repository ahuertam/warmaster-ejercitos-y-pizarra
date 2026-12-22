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
| Móvil en vertical y PC en una subcarpeta | Los menús exigían desplazarse debajo de la mesa y las rutas absolutas romperían Pages. | Cajón superior táctil y panel lateral. Prueba local en Chromium con la ruta del repositorio y recarga sin red, incluidos los iconos y el catálogo. |

## Límites que requieren criterio del jugador

- El editor cuenta puntos y revisa cupos básicos. No certifica la legalidad completa. Quedan por automatizar la asignación de mejoras y objetos, los cupos compartidos e incompatibilidades de mercenarios y otras excepciones por ejército.
- Los perfiles y costes proceden de tablas. Las traducciones españolas y los valores iniciales de frente o movimiento son ayudas de la app. Comprobar las unidades excepcionales y las máquinas. La Bestia del Pantano cuesta cero y se incorpora en mesa al invocarla.
- La visibilidad usa muestras en los bordes. Un hueco muy estrecho puede requerir la selección manual. El aviso de terreno usa su rectángulo envolvente. Faltan rutas alternativas, cargas de apoyo, maximización de contacto y comprobación del resto de peanas.
- Los hechizos usan el punto elegido o el centro del lanzador. Las plantillas muestran geometría y candidatos. Hay que resolver manualmente línea de visión, elegibilidad, obstáculos, tirada, duración y efecto. El alcance de un bosque elíptico se aproxima con 96 segmentos.
- Pruebas locales en Chromium y emulación táctil. Quedan por comprobar dispositivos físicos, instalación en Windows, Safari y el despliegue remoto. La sincronización entre dispositivos está en [el plan](PLAN.md).
