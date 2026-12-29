# Cobertura de unidades y miniaturas · Revolution 2.26

Revisión del 29 de diciembre de 2026. La comparación con [Warmaster Revolution Armies](https://warmaster.info/en/revolution/armies/) encontró los 369 perfiles de las 25 listas y los 24 Regimientos de Renombre. Coinciden los valores de las tablas que importa la aplicación y las asociaciones entre regimientos y ejércitos. Esta comprobación cubre los perfiles, no todas las excepciones de reglas especiales.

## Cómo leer el inventario

- **Con peana** incluye tropas, personajes, apoyos y la Bestia del Pantano. Los 24 regimientos se cuentan una vez en la última fila aunque varias listas puedan contratarlos.
- **Monturas** incluye carros de mando. Su ilustración se aplica al personaje que los lleva.
- **Otras mejoras** son opciones de la lista sin peana independiente. Su nombre y coste figuran en la ficha del portador.
- **SVG** cuenta los dos dibujos de cada perfil con peana y de cada montura. En total hay 768 archivos. Los enlaces de la primera columna abren las tablas de referencia.

| Lista | Perfiles | Con peana | Monturas | Otras mejoras | SVG | Ausentes |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| [Imperio](https://warmaster.info/en/revolution/armies/empire) | 15 | 13 | 2 | — | 30 | 0 |
| [Reyes Funerarios](https://warmaster.info/en/revolution/armies/tomb-kings) | 13 | 11 | 2 | — | 26 | 0 |
| [Guerreros del Caos](https://warmaster.info/en/revolution/armies/chaos) | 16 | 14 | 2 | — | 32 | 0 |
| [Orcos y Goblins](https://warmaster.info/en/revolution/armies/orcs) | 17 | 15 | 2 | — | 34 | 0 |
| [Altos Elfos](https://warmaster.info/en/revolution/armies/high-elves) | 14 | 11 | 3 | — | 28 | 0 |
| [Enanos](https://warmaster.info/en/revolution/armies/dwarfs) | 12 | 11 | 0 | Yunque | 22 | 0 |
| [Skaven](https://warmaster.info/en/revolution/armies/skaven) | 14 | 13 | 1 | — | 28 | 0 |
| [Hombres Lagarto](https://warmaster.info/en/revolution/armies/lizardmen) | 14 | 12 | 2 | — | 28 | 0 |
| [Bretonia](https://warmaster.info/en/revolution/armies/bretonnia) | 15 | 11 | 3 | Relicario del Grial | 28 | 0 |
| [Kislev](https://warmaster.info/en/revolution/armies/kislev) | 14 | 11 | 2 | Zarina | 26 | 0 |
| [Elfos Oscuros](https://warmaster.info/en/revolution/armies/dark-elves) | 14 | 11 | 3 | — | 28 | 0 |
| [Demonios del Caos](https://warmaster.info/en/revolution/armies/daemons) | 15 | 11 | 1 | Alas demoníacas, Favor de los dioses, Poderes mágicos | 24 | 0 |
| [Condes Vampiro](https://warmaster.info/en/revolution/armies/vampire-counts) | 13 | 11 | 2 | — | 26 | 0 |
| [Arabia](https://warmaster.info/en/revolution/armies/araby) | 14 | 11 | 3 | — | 28 | 0 |
| [Mercenarios](https://warmaster.info/en/revolution/armies/dogs-of-war) | 18 | 16 | 2 | — | 36 | 0 |
| [Reinos Ogros](https://warmaster.info/en/revolution/armies/ogre-kingdoms) | 14 | 13 | 1 | — | 28 | 0 |
| [Albión](https://warmaster.info/en/revolution/armies/albion) | 14 | 12 | 2 | — | 28 | 0 |
| [Goblins](https://warmaster.info/en/revolution/armies/goblins) | 14 | 12 | 2 | — | 28 | 0 |
| [Cazadores de Brujas](https://warmaster.info/en/revolution/armies/witch-hunters) | 13 | 12 | 1 | — | 26 | 0 |
| [Enanos del Caos](https://warmaster.info/en/revolution/armies/chaos-dwarfs) | 16 | 13 | 2 | Señor hechicero | 30 | 0 |
| [Elfos Silvanos](https://warmaster.info/en/revolution/armies/wood-elves) | 19 | 15 | 4 | — | 38 | 0 |
| [Hombres Bestia](https://warmaster.info/en/revolution/armies/beastmen) | 15 | 14 | 1 | — | 30 | 0 |
| [Norsca](https://warmaster.info/en/revolution/armies/norse) | 14 | 12 | 1 | Licántropo | 26 | 0 |
| [Catai](https://warmaster.info/en/revolution/armies/cathay) | 17 | 13 | 4 | — | 34 | 0 |
| [Nippon](https://warmaster.info/en/revolution/armies/nippon) | 15 | 13 | 1 | Santuario | 28 | 0 |
| [Regimientos de Renombre](https://warmaster.info/en/revolution/armies/regiments-of-renown) | 24 | 24 | 0 | — | 48 | 0 |
| **Total** | **393** | **335** | **49** | **9** | **768** | **0** |

## Si una unidad parece faltar

- Los Hostigadores del Imperio, las Salamandras de los Hombres Lagarto, los Mastines de los Cazadores de Brujas y los Bailarines guerreros de los Elfos Silvanos se asignan desde **Mejoras y objetos**. Se representan en la última peana del portador, también con la serie alternativa. Al perder el apoyo desaparece su dibujo.
- La Bestia del Pantano de Albión se invoca durante la batalla. Se puede colocar a mano y asignar su miniatura desde **Pieza**. El despliegue inicial la omite.
- Los Regimientos de Renombre aparecen para las listas que los admiten. La galería de **Pieza** filtra dibujos por el formato de la peana. Para revisar toda la colección entra por **Mesa → Galería**.

## Repetir la verificación

Con Python 3.10 o posterior, `python3 -B scripts/catalogo.py --check` consulta las tablas y compara los dos archivos del catálogo sin escribirlos. Para trabajar sin red se puede añadir al final el directorio de los 26 HTML guardados con los nombres de las listas.

`node scripts/miniaturas.cjs --check` compara la biblioteca en disco con el generador. [La prueba de navegador](../tests/art.cjs) recorre las unidades, personajes y monturas de la serie alternativa, comprueba los cuatro apoyos y verifica que los dibujos caben dentro de las peanas.
