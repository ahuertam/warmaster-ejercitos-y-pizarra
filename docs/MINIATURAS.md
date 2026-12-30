# Miniaturas cenitales para la pizarra

El objetivo es reconocer desde arriba el bando, el frente y la clase de tropa incluso cuando hay varias unidades juntas. El dibujo pertenece a cada peana. El juego conserva el tamaño físico, las distancias, los contactos, la selección y la libertad de mover las piezas.

![Muestra de miniaturas a escala de galería](../assets/unidades/muestra.svg)

## Bestiario y monturas

![Dieciséis miniaturas de la serie principal](capturas/bestiario.png)

La lámina amplía cada figura para comparar las siluetas. En la mesa se mantiene la escala física. En **Mesa → Aspecto de las fichas → Galería** puedes revisar cada ejército y alternar las dos series. El aspecto es local y opcional. **Clásicas** sigue siendo la opción inicial.

Esta revisión cambia 32 perfiles en las dos series, 64 SVG. El [bestiario vectorial](../js/bestiary.js) dibuja las criaturas, mientras que [miniatures.js](../js/miniatures.js) elige el perfil, aporta la librea y coloca al jinete correspondiente.

| Grupo | Rasgos para identificarlo en la mesa |
| --- | --- |
| Mamut de guerra | Manto lanudo, defensas marfileñas curvadas hacia dentro, trompa anillada y plataforma de madera con escudos. Mantiene 4 × 6 cm. |
| Albión | La Bestia del Pantano lleva raíces, juncos y restos de huesos. El gigante empuña una maza y lleva pintura azul y tela de cuadros. |
| Águilas y halcones | Pico curvo, cuello corto y plumas separadas. Las alas se recogen en picado en la base larga y se abren alrededor del jinete en la redonda. |
| Grifo e hipogrifo | El grifo tiene garras delanteras, patas de león y cola con mechón. El hipogrifo se distingue por los cascos y la cola de caballo. |
| Arabia | Cenefa, medallón y flecos en ambos extremos de la alfombra. La tropa lleva un arquero y la montura conserva al personaje. |
| Enanos del Caos | El Gran Tauro tiene alas de membrana, cuernos abiertos y argolla nasal. El lammasu lleva cuernos en espiral, colmillos y melena rizada. |
| Mastines y engendros | Los mastines corren con las extremidades desfasadas, fauces y púas en el lomo. La boca del engendro está rodeada de ojos, pinzas y tentáculos. |
| Dragones y otras monturas aladas | El dragón del Caos tiene dos cabezas. El celestial y el Tatsu tienen cuerpo serpentino. La mantícora lleva melena y aguijón, y la serpiente alada tiene dos patas y cola con púa. |

## Primera colección

[Inventario verificado por ejército](COBERTURA.md) con los perfiles de las listas, las dos series de miniaturas y los casos especiales de despliegue.

La [biblioteca por ejército](../assets/unidades/) contiene **768 ilustraciones SVG**: 335 perfiles con peana y 49 monturas o carros de mando, cada uno con su versión alternativa. Una pieza se identifica con una clave como `empire/halberdiers`. El [inventario](../assets/unidades/catalogo.json) recoge el nombre en español, el ejército, el tipo, la familia de dibujo y el formato. El generador combina 68 familias de modelos con el cuerpo, el equipo y los colores de cada regimiento. Los perfiles se distinguen por su silueta y detalles, aunque compartan elementos como el arma o la montura.

| Formato de peana | Cantidad | Lienzo SVG | Ejemplo |
| --- | ---: | --- | --- |
| 4 × 2 cm | 128 | 200 × 100 | [Alabarderos](../assets/unidades/empire/halberdiers.svg) |
| 2 × 4 cm | 119 | 100 × 200 | [Esfinge](../assets/unidades/tomb-kings/sphinx.svg) |
| 4 × 6 cm | 4 | 136 × 204 | [Mamut de guerra](../assets/unidades/norse/war-mammoth.svg) |
| Ø 2,5 cm | 84 | 100 × 100, dibujo dentro del círculo | [General](../assets/unidades/bretonnia/general.svg) |

Se incluyen 311 perfiles con peana de los 25 ejércitos y 24 de Renombre. El inventario incluye los cuatro apoyos y la Bestia del Pantano, aunque tengan reglas especiales de colocación. Los objetos y las monturas sin peana propia siguen formando parte de la ficha del portador. Los apoyos se representan en la última peana mientras sigan presentes. Las unidades personalizadas sin perfil conocido mantienen el dibujo clásico hasta que se les asigna uno en **Pieza → Elegir miniatura**.

### Frente y fondo de las peanas

Las medidas se indican en centímetros, con el frente primero. Los [valores de juego](https://warmaster.info/en/revolution/rules/game-values) orientan los monstruos por el lado corto. Los gigantes ordinarios, de hueso, esclavos y de tormenta conservan 2 × 4 cm. Los [nórdicos](https://warmaster.info/en/revolution/armies/norse) especifican 4 × 6 para el mamut y frente corto para los Ulfwerener. También usan 4 × 6 el [estegadón](https://warmaster.info/en/revolution/armies/lizardmen), la [campana gritona](https://warmaster.info/en/revolution/armies/skaven) y el [trabuquete bretoniano](https://warmaster.info/en/revolution/armies/bretonnia).

La clave de ilustración nunca cambia el tamaño de juego. El perfil determina la peana al desplegar y la mesa conserva ese valor en su archivo. Para corregir una partida anterior elige **Pieza → Tamaño de peana** y revisa el espacio libre. El fondo especial se guarda como `depth: 6`. Los archivos sin ese dato mantienen sus medidas.

## Monturas y serie alternativa

Las 49 monturas y carros de mando tienen su dibujo redondo, con el personaje sobre la bestia o el carro. Hay dragones, voladores con plumas o con alas de murciélago, pegasos, bestias de monta, elefante, alfombra, caldero y carros. En la mesa, un personaje que lleva una montura entre sus mejoras se dibuja montado salvo que el jugador elija otro dibujo.

## Personajes por ejército

Los 80 mandos que usan el modelo `hero` se componen con el cuerpo y el equipo de su facción. Los cuatro personajes restantes tienen composiciones especiales, un árbol anciano, un jinete de dragón y dos parejas. El estandarte y la capa identifican al general. El aura identifica al lanzador, incluidos los herreros rúnicos y los shugenja. Algunos personajes, como el vidente gris, llevan las dos señales.

![Seis ejércitos y un grifo con tres jinetes distintos](capturas/comparativa.png)

De izquierda a derecha se muestran el general, un héroe, un lanzador y dos ejemplos de tropas. Los Reyes Funerarios no tienen una entrada independiente de héroe. La última fila muestra cómo cambia el jinete sobre el mismo grifo. Las imágenes se amplían para comparar detalles.

| Listas | Mandos y ejemplos de tropas | Tropas, máquinas y monturas |
| --- | --- | --- |
| Del Imperio a los Condes Vampiro | [Ver mandos](capturas/mandos-1.png) | [Ver tropas](capturas/tropas-1.png) |
| De Arabia a Nippon y Renombre | [Ver mandos](capturas/mandos-2.png) | [Ver tropas](capturas/tropas-2.png) |

### Identificación en mesa

- Los enanos llevan armadura ancha, barba trenzada y escudos redondos. Los esqueletos tienen cráneo, costillas y extremidades de hueso. Los humanos cambian el tocado y la heráldica según la facción.
- Los hocicos y las colas distinguen a los skaven y a los saurios. Las orejas, colmillos y proporciones separan a goblins, orcos y ogros. La tropa auxiliar conserva estos rasgos cuando combate en un ejército mixto.
- Los osos, camellos, jabalíes, lobos y reptiles tienen siluetas propias. Las alas de membrana, las plumas y los planeadores distinguen los tipos de vuelo.
- En **Mesa → Galería**, la **Serie alternativa en mi vista** cambia colores, orientación y composición. Las excepciones elegidas en **Pieza** siguen teniendo prioridad. La vista se guarda en `wm-art-set`.

Las 117 combinaciones autorizadas de jinete y montura se componen en la pizarra en ambas series. La galería enseña una montura con un jinete de ejemplo. Para ver la combinación concreta asigna la mejora al portador antes de desplegar y usa **Archivo → Exportar SVG** para guardar la vista de la mesa.

## Estilos y dibujos

El estilo se resuelve en este orden de prioridad. Primero se usa el de la pieza, después el del bando y finalmente el general. **Mesa** permite mezclar estilos o volver al general para todos. El ajuste por bando se conserva al sustituir el ejército si se elige **Mantener mi vista** en el despliegue.

El dibujo se puede cambiar de forma independiente. La galería de **Pieza** ofrece figuras redondas para personajes y rectangulares para tropas. Al elegir un dibujo sobre una ficha clásica se activa la vista de miniaturas para esa pieza. El dibujo se centra en la peana existente, aunque el perfil de origen use otra orientación. **Original** retira el dibujo personalizado.

El navegador guarda el estilo general en `wm-unit-style` y las preferencias por bando e identificador de pieza en `wm-art-choices`. El rival conserva sus preferencias. La partida JSON conserva el perfil original y las exportaciones SVG y PNG reflejan la vista local.

## Cómo generar y guardar la colección

1. **Elegir la silueta.** En [js/miniatures.js](../js/miniatures.js), `modelFor` asocia el perfil a un modelo. El nombre inglés estable sirve de referencia para que editar el nombre en español no cambie el dibujo. Al añadir perfiles, comprobar que el arma y la unidad coincidan. Las coincidencias por nombre son orientativas.
2. **Componer el dibujo.** Crear contornos y piezas con `path`, `spot`, `pair` y `place`. Reutilizar el equipo de `warrior`, los animales de `mount`, las máquinas de `engine` o las criaturas de `beast`. Ajustar los colores en `palettes` y `variants`. En `appearance`, las excepciones de `peoples` se resuelven antes de recurrir al tocado de `HEAD_BY_ARMY`. Para una criatura singular, crear una función propia y seleccionarla en `draw` por su clave completa. El frente apunta hacia arriba. El fondo es transparente.
3. **Ajustar el encaje.** Usar `format` para el marco. Centrar el volumen visual y dejar espacio para las armas, las alas y la sombra. Si se trabaja en un editor vectorial, dibujar en el mismo lienzo, convertir los elementos en trazados simples e incorporar las coordenadas al modelo correspondiente. Mantener el dibujo sin texto, imágenes incrustadas, scripts, fuentes ni enlaces remotos.
4. **Regenerar y comprobar** desde la raíz con Node, sin conexión ni dependencias de diseño.

```sh
node scripts/miniaturas.cjs
node scripts/miniaturas.cjs --check
npm run sw
node --test tests/*.test.js
```

El primer comando escribe los SVG, el inventario y la muestra. Sobrescribe los archivos generados. Los originales editables son las funciones vectoriales en `js/miniatures.js` y `js/bestiary.js`. El segundo comando comprueba la coincidencia entre el código y los archivos sin modificar nada. La prueba de navegador se ejecuta con el procedimiento del [README](../README.md#mantenimiento-y-pruebas).

## Integración y nitidez

- [js/art.js](../js/art.js) coloca una copia por peana con las coordenadas de la geometría existente. En una formación irregular las casillas vacías quedan libres. La proporción se mantiene con `xMidYMid meet`. Se reserva un pequeño margen para ver el color de la base y sus divisiones.
- La mesa define una vez cada símbolo que utiliza y lo referencia desde todas sus peanas. Esto permite jugar con archivos locales, en Pages o sin conexión sin descargar la biblioteca de SVG. Al cambiar los modelos en una publicación hay que actualizar la versión de `sw.js`.
- La preferencia gráfica es local. La partida conserva `artId` para identificar el modelo incluso si se renombra la ficha. Las partidas antiguas se resuelven por ejército y nombre cuando es posible. Una pieza desconocida sigue siendo jugable.
- El SVG de **Archivo** incorpora todos los símbolos usados y las dimensiones en centímetros. El PNG es una copia de resolución fija. A encuadre completo en un teléfono hay pocos píxeles por peana, incluso con vectores. Usar **Tropas**, el zoom o el modo con nombre para distinguir unidades próximas.

## Plan de mejora artística

| Etapa | Trabajo | Criterio para cerrar |
| --- | --- | --- |
| 1 · Biblioteca completa | 768 SVG, galería, tres vistas, descarga y exportación. | Comprobar inventario, recarga sin red, ajuste rectangular y circular y conservación de las medidas. |
| 2 · Identificación revisada | Los 25 ejércitos y Renombre comparten una regla de anatomía por regimiento. | Revisar las láminas y comprobar que las formas de los 80 mandos estándar siguen siendo distintas al eliminar el color. |
| 3 · Perfiles especiales revisados | Máquinas, voladores, bestias, apoyos y 117 combinaciones montadas por serie. | Comprobar los límites de cada dibujo y el cambio de jinete dentro de la misma vista. |
| 4 · Lectura en partida | Probar en móviles físicos, con dos jugadores y mesas densas. Ajustar contrastes y la separación de rótulos. | Distinguir ambos bandos, marcadores y frentes sin invadir peanas colindantes. Comparar fluidez y tamaño de exportación con una mesa de 100 piezas. |
