# Pendientes de la pizarra

Actualizado el 23 de diciembre de 2026. Seguir en este orden. Mantener **Mover** disponible para resolver excepciones en mesa, conservar las medidas en centímetros y comprobar que el cliente estático funciona en una subruta de GitHub Pages sin servidor de salas.

## 1. Antes de publicar

- [ ] **Móvil físico.** Probar iPhone/Safari y Android/Chrome en vertical y horizontal, también con la aplicación instalada. En **Mover**, tocar una unidad pequeña junto a otra, abrir **Perfil**, volver, **Disparar**, elegir el blanco, tirar y resolver armadura. Repetir con **Magia**, cambiar de hechizo y cancelar. Revisar 320 px, teclado abierto, zoom, pantalla completa y vuelta tras suspender. Los controles han de seguir visibles y la ficha debe conservar la selección. Las pruebas actuales usan Chromium simulado.
- [ ] **Dos equipos.** Probar el recorrido anterior entre PC y móvil en redes distintas y comparar ambos historiales y el informe tras reconectar. La prueba automática `tests/duel.cjs` ya cubre dos jugadores en un mismo equipo: disparo con armadura y una tirada del rival intercalada, magia, salida de mesa, carga con apoyo de infantería y deshacer, y reconexión del móvil tras perder tres tiradas. Ambos historiales e informes coinciden. Esta prueba corrigió la pérdida del paso de armadura y las tiradas omitidas en el informe tras reconectar.
- [ ] **Publicación.** Publicar el cliente en Pages y actualizar el proceso Node al mismo código antes de crear salas con despliegue secreto. Seguir [SALAS](docs/SALAS.md). Verificar HTTPS/WSS, orígenes, almacenamiento persistente, invitación y reconexión. Comprobar la actualización de la caché desde la versión anterior, instalación en Windows y apertura sin red. No hay un servicio público de salas incluido con Pages.

## 2. Ayudas de juego

- [ ] **Movimiento por orden.** Hecho: los giros, la alineación, la formación de brigada y los cambios de formación descuentan del mismo saldo que el arrastre. Se mide la peana que más se desplaza, con arco al girar. Las reformas se pueden deshacer. Los diálogos de reforma y de formación de brigada muestran el recorrido por peana y el saldo restante. `tests/duel.cjs` comprueba el mismo saldo en ambos clientes tras deshacer, rehacer y recargar. Con **Mover**, la unidad seleccionada muestra el arco de la esquina más alejada de cada peana en su último giro y la medida de los huecos entre peanas consecutivas.
- [ ] **Cargas e iniciativa.** Hecho: el terreno por tipo de tropa sigue [Movimiento · Terreno](https://warmaster.info/en/revolution/rules/movement). Bosques y huertos solo admiten infantería. Ríos vadeables y muros admiten infantería, caballería y monstruos. Un río marcado como infranqueable equivale a uno profundo. Si una carga no es posible, la ayuda prueba las opciones del diálogo y sugiere las que la resolverían. Hay pruebas de empate con 1D6, borde bloqueado, filas escalonadas, evasión entre aliados con confusión y visibilidad de 2 cm en bosques. Las reglas generales no imponen reacciones obligatorias. Las excepciones por lista siguen en `reaction`. En la sala, el defensor recibe un aviso cuando una carga contacta con unidades suyas que disparan. Falta mover las peanas envolventes tras el contacto y admitir trayectorias no rectas al formar en un hueco estrecho. Rocas y Otro siguen bloqueando hasta que los jugadores decidan.
- [ ] **Disparo.** Hecho: alcances, 360°, armadura −1 o sin tirada, +1 al impactar, ballestas de repetición por distancia y ataques variables (D6 y 2D6 por peana, tirados en el servidor) contrastados con las fichas de los 23 ejércitos que disparan. Posición defendida (5+) y fortificada (6+) solo para infantería y artillería, con el cañón contra fortificada a 5+. Retroceso de 1D6 por impacto, con impactos ignorados por la posición, confusión con un 6 y desbandada por encima del paso completo. No hay retroceso contra una unidad que carga. La tirada intercalada del rival ya está resuelta. Avisos de rebote del cañón, ensarte del lanzavirotes y aliento de dragón, y lectura de fallos tras la tirada: Helblaster por unos, cañón de llamas por dobles, cohete de muerte (con su tabla en Incidencias) y cañón de disformidad. Falta: calcular las peanas que atraviesa el rebote o el ensarte, sumar el retroceso de varios tiradores en una sola tirada y resolver el blanco visible más cercano por peana. Steam Tank y Engendro no retroceden: aplicarlo a mano.
- [ ] **Magia y combate.** Hecho: efecto resumido de los 96 hechizos (`js/spells.js`) contrastado con las fichas, ataques del hechizo a 4+ tras un éxito, recordatorio en Partida con su duración y aviso de dispersión si el rival tiene herrero rúnico o shugenja. En combate, vencedor, diferencia con apoyos y retirada repartida, con recordatorios de persecución, retroceso y avance. Dispersión con 4+ desde el resultado del hechizo, también en la sala por el bando que dispersa. Efectos en inglés. Aviso si la unidad ya recibió el mismo hechizo en el turno. Falta: armadura y retroceso de los hechizos de daño desde la plantilla, lanzadores especiales (objetos mágicos, Teletransporte que permite un segundo hechizo) y calcular apoyos por contacto en la mesa. Los jugadores siguen aplicando daños y desplazamientos.
- [ ] **Reservas y exploración.** Hecho: la propuesta de puntos de exploración coincide con la tabla de [Campos de batalla](https://warmaster.info/en/revolution/rules/battlefields#scouting), monturas voladoras incluidas. La lista de exploración marca a los infiltradores (Rangers, Gutter Runners, Gorgers, Waywatchers y Ninja) y la emboscada opcional de gors y ungors, que no se colocan en esa fase. Las tablas de pifia y salida de mesa siguen el texto de las reglas. La salida avisa del general y de los personajes unidos. El regreso de voladores recuerda el contacto con el enemigo y las carroñas y murciélagos que regresan siempre. Tablas del gigante descontrolado, la avería del tanque de vapor y el fallo del cohete de muerte en Incidencias. Al desplegar desde Reservas, infiltrados y emboscados muestran su regla. Falta tirar la orden de infiltración desde el diálogo de mando. Los jugadores resuelven los efectos en mesa.

## 3. Colaboración, idioma y acabado

- [ ] **Despliegue secreto.** Probar una pérdida de conexión justo al confirmar, la retirada del invitado y persistencia tras reiniciar el servicio. Verificar que la sustitución del invitado empieza con un plan vacío y que ninguna exportación, vista previa ni informe del rival muestra las unidades antes de la revelación.
- [ ] **Estabilidad.** Ejecutar la prueba de 100 piezas durante 30 minutos entre redes reales. Medir latencia y reconexión al interrumpir arrastre, tirada, aprobación y turno. Objetivos y condiciones de apertura en [PLAN, apartado 4](docs/PLAN.md#4-criterios-para-abrir-la-beta-pública).
- [ ] **Inglés.** Revisar con jugadores anglófonos la terminología del tutorial, órdenes antiguas e informes de partidas mixtas. Comprobar textos largos y avisos nuevos en ambas orientaciones.
- [ ] **Arte opcional.** Continuar las pasadas de ilustración por ejército descritas en [MINIATURAS](docs/MINIATURAS.md). Mantener el modo sencillo, las dimensiones y la legibilidad al alejar la cámara.

## 4. Mejoras de la revisión del 23 de diciembre

Detalle en la [revisión adversarial](docs/REVISION.md#partida-entre-dos-jugadores--23-de-diciembre-de-2026).

- [x] **Armadura tras otro disparo.** Mantener la armadura pendiente aunque el rival dispare con otra unidad. Cerrar la secuencia solo con un nuevo disparo de la misma unidad o al cambiar de blanco.
- [x] **Armadura del defensor.** Permitir que el dueño del blanco tire su salvación desde su cliente. El servidor debe aceptar la tirada del bando del blanco y comprobar el número de impactos pendientes.
- [x] **Informe tras recargar.** Recordar si se estaba grabando y reanudar al abrir la página. Si no se reanuda, mostrar un aviso visible.
- [x] **Propuestas sin `confirm`.** Mostrar las propuestas del rival en un aviso no bloqueante con **Aceptar**, **Rechazar** y la cuenta atrás. No interrumpir un arrastre.
- [x] **Armadura al reabrir el disparo.** Recuperar la armadura pendiente de la unidad al volver a abrir **Disparar**.
- [x] **Solicitud de plaza sin `confirm`.** Usar el mismo aviso para admitir al invitado y traducir el motivo al cambiar de idioma.
- [x] **Deshacer tras un rechazo.** Conservar el historial de deshacer de quien propuso el cambio si el rival lo rechaza, para poder repetir la propuesta.
- [x] **Espera visible para quien propone.** Mostrar la cuenta atrás también a quien propone y permitirle retirar la propuesta.
- [x] **Aviso accesible.** Anunciar la propuesta a los lectores de pantalla, permitir responder con el teclado y usar Escape para rechazar sin quitar el foco de la mesa.
- [x] **Informe en partidas largas.** Cada anotación lee y compara el informe completo para unir pestañas. Usar identificadores por entrada o sincronizar con el evento `storage`.
- [x] **Deshacer sin aprobación.** Valorar que deshacer la última jugada propia, si el rival no ha actuado después, no requiera aprobación.
- [x] **Hechizos en español.** La plantilla, el historial y el informe usan el nombre traducido con el original entre paréntesis en la plantilla.
- [x] **Marca de disparo.** Cada tirada lleva un número creciente (`n`) que sobrevive al vaciado del historial. Disparos y hechizos comparan ese número.
- [x] **Entorno de pruebas.** Declarar Playwright en un `package.json` de desarrollo y un script que lance todas las pruebas. Añadir una prueba que compare la versión de `sw.js` con un resumen de los recursos.

## Cómo retomar

Revisar primero `git status -sb` y la [revisión adversarial](docs/REVISION.md). Ejecutar desde la raíz con las dependencias del servidor instaladas y Playwright/Chromium disponibles.

```sh
npm install        # Playwright y las dependencias del servidor
npm test           # unitarias, servidor y navegador
npm run sw         # tras cambiar recursos: sube la versión de la caché
```

`tests/sw.test.js` falla si cambian los recursos sin ejecutar `npm run sw`. Si Playwright no está instalado en el proyecto, definir `NODE_PATH` con la carpeta `node_modules` que lo contenga y `CHROMIUM_PATH` con el ejecutable de Chromium descargado. Para reproducir el caso móvil usar `tests/shooting.cjs`. La partida completa entre dos jugadores está en `tests/duel.cjs`. Los escenarios de brigadas, magia, caminos y despliegue privado están en `tests/milestones.cjs`. Ambos los ejecuta `tests/browser.cjs`. Registrar los fallos con navegador, tamaño, pasos y resultado esperado antes de marcar una tarea como terminada.
