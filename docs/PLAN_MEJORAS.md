# Plan de mejoras para Warmaster

Propuesta del 1 de enero de 2027 sobre [f1fa3f3](https://github.com/ahuertam/warmaster-ejercitos-y-pizarra/tree/f1fa3f3). La primera versión de las siete entregas ya está integrada. La [guía de uso](TUTORIAL.md#asistente-de-partida) y la [guía de espectadores](SALAS.md#invitar-a-mirar) describen las funciones disponibles. Los criterios de pruebas en dispositivos físicos, clientes en redes distintas y beta pública siguen pendientes. [Pendientes](../pendings.md) conserva el inventario de reglas y pruebas pendientes.

## Propuesta original

**Recomendación.** Empezar por recuperar las tiradas que quedan a medias. Después, permitir que quien acaba de aprender una maniobra la repita en una mesa de práctica. Ambas mejoras aprovechan la pizarra actual y se pueden publicar en GitHub Pages sin desplegar el servidor de salas.

## Por qué empezar aquí

Hice una prueba local con la misión *La colina bajo fuego*. Registré dos impactos con armadura a 5+, vacié el historial y exporté e importé la posición. Repetí el ensayo a 6+. En ambos casos quedó el mismo registro de fase, con dos impactos y la armadura pendiente. **Ya no se podía distinguir qué dificultad se había utilizado.**

[El seguimiento del disparo](../js/assist.js) conserva impactos por origen y blanco. [El archivo](../js/archive.js) guarda ese registro. Para recuperar la armadura, [la interfaz](../js/shooting.js) y [el servidor](../server/game.cjs) consultan tiradas que pueden desaparecer al limpiar el historial o superar las 50 entradas. Añadir un aviso sin conservar el dato original dejaría el problema a medias.

En las [ocho misiones](TUTORIAL.md#misiones-de-aprendizaje), practicar libremente implica descargar un JSON, guardar la partida actual y abrir la copia. Es especialmente incómodo en un teléfono. El proyecto ya dispone de las posiciones iniciales y de las herramientas necesarias para practicarlas.

## Orden propuesto

El impacto estima a cuántas partidas afecta y qué se pierde si falla. El esfuerzo incluye desarrollo, traducciones y pruebas automáticas por una persona familiarizada con el proyecto. Son estimaciones de planificación, sin contar pruebas físicas ni alojamiento. Cada fila puede entregarse por separado.

| Orden | Resultado para el jugador | Impacto | Esfuerzo estimado | Dependencia |
|---|---|---|---|---|
| 1 | Retomar armaduras y retrocesos pendientes desde Partida | Muy alto | 4–7 días | Guardar la dificultad y distinguir cada ataque |
| 2 | Practicar una misión directamente en la pizarra | Alto | 3–5 días | Aislar el guardado y el informe de práctica |
| 3 | Recuperar la mesa anterior después de sustituirla por error | Muy alto | 2–4 días | Comprobar espacio y validar la copia antes del cambio |
| 4 | Entender qué limita una carga o una maniobra de brigada | Alto | 4–7 días | Mostrar los cálculos disponibles por peana |
| 5 | Jugar un escenario con puntuación acumulada y revisable | Alto | 4–7 días | Registrar cada concesión de puntos una sola vez |
| 6 | Entender las decisiones de Solo y comparar niveles | Medio | 3–5 días | Conservar el motivo de la decisión y la semilla |
| 7 | Probar una sala de club con enlace de solo lectura | Alto para clubes | 8–15 días | Servidor de pruebas, permisos y vista pública separada |

Si solo hay una semana disponible, limitarla a la primera entrega. Si el objetivo inmediato es enseñar en un club, la segunda puede desarrollarse de forma independiente. La sala pública tiene su propio calendario y sus pruebas de apertura.

## 1. Retomar una fase sin perder tiradas

**Recorrido propuesto en móvil y PC.** Aprovechar el indicador existente de **Partida**. Al tocarlo, mostrar primero los asuntos de la fase agrupados por unidad. En móvil se abre una hoja que puede recogerse para seguir viendo el tablero. En escritorio se usa el panel actual. Con cero pendientes desaparece el contador. Mantener el acceso desde la interfaz clásica.

> **Disparo · 2 pendientes**
>
> - **Guerreros orcos** · Disparo de los ballesteros azules · 2 dados a 5+ · **Localizar** · **Tirar armadura**
> - **Goblins** · Retroceso pendiente · 1 dado · **Localizar** · **Revisar retroceso**

1. **Conservar el ataque.** Asignar un identificador estable a cada salva y guardar la dificultad aplicada, los impactos, el origen, el blanco y el estado de resolución. Mantener el historial de dados como consulta. Cubrir dos salvas idénticas del mismo origen al mismo blanco.
2. **Recuperar la acción.** Abrir la armadura correspondiente aunque haya tiradas intercaladas. Agrupar el retroceso por blanco una vez resueltas sus armaduras. Dejar que el jugador elija el orden. Reutilizar las ayudas de disparo actuales.
3. **Permitir arbitraje.** Ofrecer **Resuelto en mesa** con anotación y confirmación. Al cambiar de fase, mostrar lo que queda y permitir continuar. Ninguna sugerencia mueve piezas ni descuenta bajas por sí sola. En archivos antiguos, si falta la dificultad y no hay una tirada inequívoca, pedir al jugador que la indique o resuelva a mano.
4. **Sincronizar.** En sala, el servidor valida el identificador, quién puede tirar y si ya se resolvió. Una reconexión o dos pulsaciones simultáneas solo producen una resolución. Si el servidor es anterior, conservar el flujo compatible e indicar la limitación.

**Primera tarea de desarrollo.** Añadir una prueba que guarde dos salvas idénticas salvo por la armadura a 5+ y 6+. Vaciar el historial y abrir el JSON. La prueba debe exigir que se recuperen ambas dificultades por separado. Fallaba en la versión inicial.

**Prueba de aceptación.** Intercalar dos atacantes, un hechizo y 51 tiradas ajenas. Recargar, abrir una copia y reconectar dos clientes. Comprobar la dificultad original, el total tras las salvaciones, un único retroceso por grupo resuelto y una sola anotación por acción en el informe. Repetir con historial vacío, un blanco retirado y un archivo anterior. Ampliar [disparo](../tests/shooting.cjs), [archivo](../tests/archive.test.js), [duelo](../tests/duel.cjs) y [servidor](../server/test.cjs).

## 2. De la explicación a la práctica

Añadir **Practicar en mesa** al acabar un ejercicio, junto al acceso actual al JSON. Empezar con *El costado expuesto*. Un toque abre la posición inicial con los caballeros seleccionados y una consigna breve. **Repetir** repone las piezas y **Volver a la misión** devuelve al paso anterior. El jugador puede ensayar cualquier movimiento manual y comparar con la solución cuando quiera.

- Usar [las posiciones de las misiones](../js/missions.js) y los controles reales de la pizarra. Identificar la copia con una banda de **Práctica**. Guardar aparte o mantenerla en memoria indicando que es temporal.
- Aislar la práctica del autoguardado de Pizarra y Solo, deshacer, informes y conexión. En sala activa, abrir una práctica local independiente sin copiar la sala ni sus enlaces. Si no se puede aislar, conservar la descarga actual.
- **Criterio para extenderlo a las ocho misiones.** Desde una partida con registro activo, practicar una carga, deshacer, repetir y salir. Verificar que la partida, el informe, la selección y la cámara originales siguen intactos. Probar también cierre inesperado y modo sin red. La primera práctica se debe poder abrir sin pasar por el gestor de archivos.

## 3. Recuperar la mesa anterior

Antes de importar una partida, vaciar la mesa o reemplazar un escenario que vaya a retirar tropas, conservar una copia local validada por modo. Mostrar **Recuperar mesa anterior** en Archivo con fecha, ronda, bandos y número de piezas. Abrir una vista previa antes de restaurar. Distinguir esta copia del deshacer de movimientos del turno.

Si no cabe la copia, avisar antes del cambio y ofrecer exportar, cancelar o continuar expresamente. No guardar datos privados de una sala ni incluir credenciales. Explicar qué ocurre con el informe local para que no se mezclen dos batallas.

**Aceptación.** Una importación inválida conserva ambas mesas. Después de una válida, cerrar el navegador y recuperar la anterior con sus bajas y órdenes. Probar almacenamiento lleno, modo Solo y una segunda sustitución. No cambiar el límite ni el formato portátil de 2 MB para añadir esta copia.

## 4. Explicar la maniobra sobre el mapa

Al revisar una carga, ofrecer **Ver recorrido por peana**. Resaltar la peana de referencia y, al tocar cada peana atacante, mostrar distancia recorrida, margen y obstáculo detectado. Si falta información, indicar **Revisar en mesa**. Reutilizar [geometría](../js/geometry.js) y [brigadas](../js/brigades.js). Reservar las líneas detalladas para cuando el jugador las solicite.

**Aceptación.** Probar contacto frontal, flanco, empate de sectores, giro, paso estrecho y envolvente. Una unidad de la brigada agota su movimiento antes que las demás. Se identifica cuál y por cuánto. Cambiar zoom o girar la vista conserva los centímetros. **Mover** sigue disponible aunque la ayuda desaconseje el recorrido.

## 5. Puntuar un escenario de principio a fin

Empezar por *A toda costa*, de la [lista de escenarios pendientes](../pendings.md). Sus dos objetivos permiten probar la diferencia entre controlar un punto ahora y haber ganado puntos en turnos anteriores. Revisar la ficha y su referencia antes de programarla.

Proponer la puntuación al cierre del turno correspondiente. Mostrar en **Partida** una línea por concesión con ronda, bando, objetivos y motivo. Permitir correcciones visibles. Guardar en la partida el historial y en el escenario solo la configuración inicial.

**Aceptación.** Cambiar de propietario, disputar un objetivo, recargar, volver a cerrar el mismo turno y reconectar. El total histórico debe coincidir entre ambos jugadores y con el informe, sin duplicados. Después, reutilizar esta base para *Tomar y mantener* y *Batalla por la torre*. Dejar *Sangre y gloria* para cuando se resuelvan los personajes unidos.

## 6. Solo que también enseñe

Añadir **¿Por qué esta acción?** al avance paso a paso. Empezar con una orden de brigada y una carga. Mostrar el objetivo escogido, el dato que influyó y, cuando el motor la haya evaluado, una alternativa descartada. Guardar la explicación de la decisión real en [Solo](../js/solo.js), sin volver a tirar dados ni recalcularla desde la posición final.

**Aceptación.** Misma semilla, listas y mapa producen las mismas acciones con la explicación activada o desactivada. Comparar después General y Veterano a 1.000 y 2.000 puntos intercambiando bandos con el [simulador existente](../scripts/solo-balance.cjs). Registrar victorias, empates, órdenes fallidas y tiempo de cálculo antes de ajustar la dificultad.

## 7. Sala de club por etapas

Reutilizar [la propuesta multijugador](../NewMultiplayer.md) y [el plan de alojamiento](../serversPlan.md). Primero comprobar una partida privada entre dos redes. Después ensayar dos jugadores y un espectador invitado dentro del aforo configurado. El espectador recibe solo la posición pública y controla su propia cámara. La contraseña y el directorio de partidas abiertas se pueden evaluar por separado.

**Aceptación previa a abrir la demo.** Comprobar permisos de solo lectura en servidor, despliegue secreto, capturas e informes antes de revelar, expulsión y reconexión. Aplicar los [objetivos de la beta](PLAN.md#4-criterios-para-abrir-la-beta-pública) con 100 piezas durante 30 minutos entre redes reales. Medir el tiempo de confirmación por debajo de 300 ms en el percentil 95 dentro de una región y recuperación en menos de 5 s tras volver la red. Son objetivos pendientes de validar. La app local debe seguir funcionando con el servidor apagado.

## Cómo comprobar que las mejoras aportan valor

| Prueba propuesta | Señal de éxito |
|---|---|
| Dos jugadores dejan un disparo a medias durante una pausa | Ambos encuentran la misma acción al volver. Ninguna tirada se pierde o se repite |
| Cinco personas nuevas terminan la misión de flanco | Al menos cuatro repiten la carga en práctica sin instrucciones externas |
| Una persona abre el archivo equivocado en el teléfono | Recupera la mesa previa desde Archivo sin una copia preparada a mano |
| Una partida cambia de PC a móvil | Coinciden órdenes, impactos, ruptura y puntuación después de abrir la copia |

Anotar los resultados en [Revisión](REVISION.md) indicando dispositivo y versión. No hace falta recopilar telemetría de las partidas. Probar español, inglés y portugués, ambas interfaces y las dos orientaciones. Para cambios de aplicación, actualizar la caché con `npm run sw`, ejecutar `npm test` y comprobar la subruta de Pages sin conexión. Mantener separadas las pruebas de navegador y las realizadas en iPhone y Android físicos.

**Trabajo posterior.** Los [asedios](ASEDIOS.md) ya cuentan con compras y mapas. El siguiente paso útil sería vincular una compra a su sección o portador y comprobar que una pieza no consume dos veces el presupuesto. Pospondría la campaña de conquista y la reproducción animada de informes hasta validar la recuperación de partidas y el historial de puntuación.
