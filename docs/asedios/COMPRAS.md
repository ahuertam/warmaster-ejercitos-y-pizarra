# Asedios · listas de compra

[Plan y escenarios](../ASEDIOS.md) · [Catálogo en JSON](../../data/asedios.json) · [Asignaciones de ejemplo](compras.json)

Usa **Ejércitos → Preparar asedio**, elige escenario y rol, pulsa **Cargar ejemplo** y **Aplicar**. Los cuatro ejemplos integrados incluyen compras y asignaciones. Los JSON de tropas de abajo permiten partir del ejército sin material. Para personalizarlo abre el editor de asedios y añade las compras. El [tutorial](../TUTORIAL.md#asedios) explica cómo llevarlo a la mesa. El JSON completo de la lista incluye los destinos de las poternas. Guárdalo en privado.

La referencia de precios, perfiles y restricciones es [Siege & Fortresses, listas y reglas particulares](https://warmaster.info/en/revolution/rules/siege-and-fortresses). Se usa el [sistema de mínimos y máximos por millar](https://warmaster.info/en/revolution/armies/picking-the-army) con las excepciones del asedio. Todas las medidas están en centímetros.

## Cómo hacer la compra

1. Acordad escenario y tamaño. El defensor prepara primero su lista completa. Comunicad el total invertido y el frente visible, guardando en secreto la posición de las poternas. El atacante dispone de ese mismo importe. Si no cuadra con el tamaño acordado, mostrad ambas cifras y acordad el ajuste antes del despliegue.
2. Sumad tropas y mejoras normales una vez. Añadid fortificaciones de pago, equipos por unidad o sección, artillería especial y suplementos del escenario. Las piezas gratuitas y decorativas valen cero. El gasto en tropas ya incluye las destinadas al interior de la atalaya, por eso solo se añaden dos veces más.
3. Aplicad el escenario antes que los permisos generales. A la brecha admite las tres listas según el bando. En La atalaya el atacante solo compra cobertizos y manteletes como material adicional. La defensa usa la torre gratuita y puede equiparla con aceite. Es la lectura conservadora propuesta para el equipo especial del defensor.
4. Revisad cupos, asignaciones y ubicación por copia. Una brigada con tres unidades que necesitan escalas paga 15. Tres peanas de la misma unidad pagan 5. Conservar la factura aunque una pieza se abandone o quede destruida durante la batalla.

## 1 · Fortificaciones

| Elemento | Pts | Resistencia | Medida y compra |
|---|---:|---:|---|
| Portón | 40 | 12 | Frente 4. Mínimo 1 en la lista de fortificaciones |
| Torre con portón | 150 | 25 y 12 | Frente 4. Cuerpo y puerta se atacan por separado |
| Muralla | 55 | 20 | Frente 4 por tramo |
| Poterna secreta | +10 | Del muro | Abertura 2, asignada a un tramo. Máximo 1 en la tabla |
| Torre | 200 | 30 | Planta 4 × 4. Para torre ampliada aplicar doble coste y capacidad específica |
| Torre de empalizada | 165 | 25 | Frente 4 |
| Empalizada | 45 | 15 | Frente 4 por tramo |
| Terraplén | 15 | Especial | 4 × 1. Ambos bandos |

Solo el defensor compra las siete primeras opciones. Un hueco de poterna ocupa parte del muro comprado. Una torre con portón cuesta 150 en total. Si cae el cuerpo, también cae su puerta. En el catálogo, `min` y `max` reflejan la columna original. El plan identifica las dudas sobre su multiplicación y las deja visibles para el árbitro.

## 2 · Equipo

| Compra | Pts | Asignación y uso |
|---|---:|---|
| Aceite hirviendo o piedras | 5 | Defensa por sección. Se elige esta reacción o las armas de proyectiles de la unidad |
| Ariete de tronco | 5 | Infantería atacante, sin protección. Un impacto automático al batir |
| Escalas | 5 | Unidad completa de infantería atacante. Excluir las basadas como caballería |
| Cobertizo móvil (Sow) | 5 | Infantería atacante. Protege sin batir |
| Manteletes | 10 | Infantería atacante. Posición defendida, con condiciones de abandono |
| Torre de asedio | 20 | Infantería atacante en columna. Permite subir a la muralla |
| Ariete cubierto | 10 | Infantería atacante en columna. Un impacto automático al batir |

Torre móvil, cobertizo y ariete cubierto tienen 3 impactos, armadura 3+ y paso de 15. La torre se puede combinar con el ariete. Se propone cobrar ambos (30) y elegir una sola acción por ataque. El ariete de tronco figura como móvil en la tabla general. Conviene mostrar esa referencia junto a sus reglas específicas de terreno.

## 3 · Artillería de asedio

| Compra | Pts | Combate / disparo | Impactos | Alcance | Ancho de tiro |
|---|---:|---:|---:|---:|---:|
| Bombarda | 130 | 0 / 4 y rebote | 3 | Hasta 90 | 2 |
| Mangana (Mangonel) | 80 | 0 / 4 | 3 | 20–90 | 2 |
| Trabuquete pesado (Tribock) | 120 | 1 / 6 | 4 | 20–120 | 4 |

Ambos bandos cuando lo permita el escenario. Máximo de tabla 1 por tipo. Cada compra representa una pieza. Sin armadura, sin salvación contra sus disparos, sin fuego de reacción. El Tribock ocupa 4 × 6. La bombarda excluye a altos elfos, elfos oscuros, elfos silvanos y Bretonia. Sus disparos mejoran un grado contra objetivos defendidos o fortificados. No rebotan en murallas ni torres.

**Cupo conjunto de artillería capaz de abrir brechas.** Dos por cada 1.000 puntos. Contar también los cañones de Imperio, Enanos y Cazadores de Brujas, lanzapiedros orcos, lanzacráneos de los Reyes Funerarios, trabuquetes bretonianos y cañones estremecedores de los Enanos del Caos. La ficha de ejército y el material especial comparten el cupo. Usar el perfil original, incluso si se renombra. No deducirlo de la palabra «cañón». Los siete vínculos a los perfiles actuales están en el catálogo.

## Cuatro listas para probar a 2.000 puntos

| Escenario y lista importable | Tropas | Fortificaciones | Equipo | Artillería especial | Suplemento interior | Total |
|---|---:|---:|---:|---:|---:|---:|
| [Brecha · Imperio defensor](brecha-defensa.json) | 1.000 | 975 | 25 | 0 | 0 | **2.000** |
| [Brecha · Orcos atacantes](brecha-ataque.json) | 1.685 | 0 | 115 | 200 | 0 | **2.000** |
| [Atalaya · Imperio defensor](atalaya-defensa.json) | 1.885 | 0 | 5 | 0 | 110 | **2.000** |
| [Atalaya · Orcos atacantes](atalaya-ataque.json) | 1.960 | 0 | 40 | 0 | 0 | **2.000** |

### A la brecha

- **Imperio.** El frente mide 52. De izquierda a derecha mirando desde el atacante, colocar una torre, dos muros, un portón, cinco muros, otro portón, dos muros y una torre. Son 2 × 200 + 9 × 55 + 2 × 40. Equipar con aceite los tramos 3, 4, 7, 10 y 11, numerados desde 1. Los laterales delimitan la salida y son gratuitos.
- **Orcos.** Dos torres de asedio, dos arietes cubiertos, un cobertizo, dos juegos de manteletes, cinco de escalas y un tronco. Añadir una mangana y un Tribock. Los dos lanzapiedros del ejército completan el cupo de cuatro. Una bombarda adicional lo excedería. Ver en [compras.json](compras.json) qué lleva cada copia, en orden desde la primera.

### La atalaya

- **Imperio.** Una unidad de ballesteros dentro vale 3 × 55 = 165. Fuera, a 20 o menos, un héroe (80), tres unidades de alabarderos (135) y otras dos de ballesteros (110). Con el aceite (5) son **495 de 500**. Las demás tropas forman el socorro de 1.505. La torre es gratuita. Se ha contado el aceite contra el cuarto disponible como criterio prudente.
- **Orcos.** Tres unidades de goblins con manteletes y dos de guerreros orcos con cobertizo, por 30 + 10. Los lanzapiedros proceden de la lista ordinaria. La limitación se aplica a las compras especiales.

Los ejemplos comprueban precios y asignaciones, sin prometer equilibrio táctico. Para verificarlos desde la raíz, ejecutar `node --test tests/asedios.test.js`.
