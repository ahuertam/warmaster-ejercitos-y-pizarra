# Miniaturas cenitales para la pizarra

El objetivo es reconocer desde arriba el bando, el frente y la clase de tropa incluso cuando hay varias unidades juntas. El dibujo pertenece a cada peana. El juego conserva el tamaño físico, las distancias, los contactos, la selección y la libertad de mover las piezas.

![Muestra de miniaturas a escala de galería](../assets/unidades/muestra.svg)

## Primera colección

[Inventario verificado por ejército](COBERTURA.md) con los perfiles de las listas, las dos series de miniaturas y los casos especiales de despliegue.

La [biblioteca por ejército](../assets/unidades/) contiene **768 ilustraciones SVG**: 335 perfiles con peana y 49 monturas o carros de mando, cada uno con su versión alternativa. Una pieza se identifica con una clave como `empire/halberdiers`. El [inventario](../assets/unidades/catalogo.json) recoge el nombre en español, el ejército, el tipo, la familia de dibujo y el formato. Hay 42 modelos y variantes con equipo, siluetas y paletas por facción. Comparten componentes. La primera pasada admite mejoras artísticas por regimiento.

| Formato de peana | Cantidad | Lienzo SVG | Ejemplo |
| --- | ---: | --- | --- |
| 4 × 2 cm | 129 | 200 × 100 | [Alabarderos](../assets/unidades/empire/halberdiers.svg) |
| 2 × 4 cm | 122 | 100 × 200 | [Esfinge](../assets/unidades/tomb-kings/sphinx.svg) |
| Ø 2,5 cm | 84 | 100 × 100, dibujo dentro del círculo | [General](../assets/unidades/bretonnia/general.svg) |

Se incluyen 311 perfiles con peana de los 25 ejércitos y 24 de Renombre. El inventario incluye los cuatro apoyos y la Bestia del Pantano, aunque tengan reglas especiales de colocación. Los objetos y las monturas sin peana propia siguen formando parte de la ficha del portador. Los apoyos se representan en la última peana mientras sigan presentes. Las unidades personalizadas sin perfil conocido mantienen el dibujo clásico hasta que se les asigna uno en **Pieza → Elegir miniatura**.

## Monturas y serie alternativa

Las 49 monturas y carros de mando tienen su dibujo redondo, con el personaje sobre la bestia o el carro. Hay dragones, voladores con plumas o con alas de murciélago, pegasos, bestias de monta, elefante, alfombra, caldero y carros. En la mesa, un personaje que lleva una montura entre sus mejoras se dibuja montado salvo que el jugador elija otro dibujo.

## Personajes por ejército

Los 80 perfiles de General, Héroe y Hechicero usan el modelo `hero` de `js/miniatures.js`. El tocado sale del nombre del perfil (`HEAD_BY_NAME`: goblins, slann, saurios, eslizones, reyes funerarios, liches, vampiros, nigromantes, videntes grises, minotauros, herreros rúnicos…) o, si no hay coincidencia, del ejército (`HEAD_BY_ARMY`). El papel añade capa, corona y estandarte (General), el arma del ejército (`HEAVY`, Héroe) o bastón con aura del color de su magia (`AURA`, Hechicero). Herreros rúnicos, shugenja y espectros arbóreos se dibujan como lanzadores. Ningún personaje comparte dibujo con otro.

Cada miniatura tiene una versión con la clave terminada en `-alt`. Lleva la tela del ejército oscurecida y ribete de metal claro. Además, la infantería forma en dos filas, los personajes se dibujan en espejo, la peana estrecha muestra tres figuras y el resto se dibuja en espejo. **Serie alternativa en mi vista**, en la galería, la aplica a todas las piezas sin dibujo propio. Es una preferencia local (`wm-art-set`). En la galería, cada pieza puede escoger cualquiera de las dos versiones.

## Estilos y dibujos

El estilo se resuelve en este orden de prioridad. Primero se usa el de la pieza, después el del bando y finalmente el general. **Mesa** permite mezclar estilos o volver al general para todos. El ajuste por bando se conserva al sustituir el ejército si se elige **Mantener mi vista** en el despliegue.

El dibujo se puede cambiar de forma independiente. La galería de **Pieza** ofrece figuras redondas para personajes y rectangulares para tropas. Al elegir un dibujo sobre una ficha clásica se activa la vista de miniaturas para esa pieza. El dibujo se centra en la peana existente, aunque el perfil de origen use otra orientación. **Original** retira el dibujo personalizado.

El navegador guarda el estilo general en `wm-unit-style` y las preferencias por bando e identificador de pieza en `wm-art-choices`. El rival conserva sus preferencias. La partida JSON conserva el perfil original y las exportaciones SVG y PNG reflejan la vista local.

## Cómo generar y guardar la colección

1. **Elegir la silueta.** En [js/miniatures.js](../js/miniatures.js), `modelFor` asocia el perfil a un modelo. El nombre inglés estable sirve de referencia para que editar el nombre en español no cambie el dibujo. Al añadir perfiles, comprobar que el arma y la unidad coincidan. Las coincidencias por nombre son orientativas.
2. **Componer el dibujo.** Crear contornos y piezas con `path`, `spot`, `pair` y `place`. Reutilizar el equipo de `warrior`, los animales de `mount`, las máquinas de `engine` o las criaturas de `beast`. Ajustar tela, metal y rasgos en `palettes` y `variants`. Para una criatura singular, crear una función propia y seleccionarla en `draw` por su clave completa. El frente apunta hacia arriba. El fondo es transparente.
3. **Ajustar el encaje.** Usar `format` para el marco. Centrar el volumen visual y dejar espacio para las armas, las alas y la sombra. Si se trabaja en un editor vectorial, dibujar en el mismo lienzo, convertir los elementos en trazados simples e incorporar las coordenadas al modelo correspondiente. Mantener el dibujo sin texto, imágenes incrustadas, scripts, fuentes ni enlaces remotos.
4. **Regenerar y comprobar** desde la raíz con Node, sin conexión ni dependencias de diseño.

```sh
node scripts/miniaturas.cjs
node scripts/miniaturas.cjs --check
node --test tests/*.test.js
```

El primer comando escribe los SVG, el inventario y la muestra. Sobrescribe los archivos generados. Los originales editables son las funciones vectoriales en `js/miniatures.js`. El segundo comando comprueba la coincidencia entre el código y los archivos sin modificar nada. La prueba de navegador se ejecuta con el procedimiento del [README](../README.md#mantenimiento-y-pruebas).

## Integración y nitidez

- [js/art.js](../js/art.js) coloca una copia por peana con las coordenadas de la geometría existente. En una formación irregular las casillas vacías quedan libres. La proporción se mantiene con `xMidYMid meet`. Se reserva un pequeño margen para ver el color de la base y sus divisiones.
- La mesa define una vez cada símbolo que utiliza y lo referencia desde todas sus peanas. Esto permite jugar con archivos locales, en Pages o sin conexión sin descargar 335 imágenes. Al cambiar los modelos en una publicación hay que actualizar la versión de `sw.js`.
- La preferencia gráfica es local. La partida conserva `artId` para identificar el modelo incluso si se renombra la ficha. Las partidas antiguas se resuelven por ejército y nombre cuando es posible. Una pieza desconocida sigue siendo jugable.
- El SVG de **Archivo** incorpora todos los símbolos usados y las dimensiones en centímetros. El PNG es una copia de resolución fija. A encuadre completo en un teléfono hay pocos píxeles por peana, incluso con vectores. Usar **Tropas**, el zoom o el modo con nombre para distinguir unidades próximas.

## Plan de mejora artística

| Etapa | Trabajo | Criterio para cerrar |
| --- | --- | --- |
| 1 · Base entregada | 335 SVG, galería, tres vistas, descarga y exportación. | Comprobar inventario, recarga sin red, ajuste rectangular y circular y conservación de las medidas. |
| 2 · Identificación | Revisar primero Imperio, Reyes Funerarios y Orcos. Diferenciar más las monturas, siluetas de monstruos y armas a distancia. | Comparar tropas vecinas en ambos bandos con zoom del 100 %, 300 % y 600 %. Verificar el frente y el tipo de tropa con nombres ocultos. |
| 3 · Perfiles especiales | Revisar las demás facciones por lotes, empezando por voladores y máquinas. Añadir variantes de portadores de mejoras (personajes montados ya entregados). | Cotejar cada figura con su ficha. Verificar los apoyos al retirar y recuperar peanas. |
| 4 · Lectura en partida | Probar en móviles físicos, con dos jugadores y mesas densas. Ajustar contrastes y la separación de rótulos. | Distinguir ambos bandos, marcadores y frentes sin invadir peanas colindantes. Comparar fluidez y tamaño de exportación con una mesa de 100 piezas. |
