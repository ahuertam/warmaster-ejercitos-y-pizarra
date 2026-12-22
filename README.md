# Warmaster · Ejércitos y pizarra

Herramienta independiente para construir listas y jugar con dos bandos en una mesa a escala. Funciona con HTML, CSS y JavaScript, sin compilación. El estado se guarda en el navegador. La conexión entre dos dispositivos está en [el plan de mejora](docs/PLAN.md).

## Abrir e instalar

- **PC sin servidor**. Abre `index.html` con las carpetas `assets`, `css` y `js` en su sitio. El catálogo está incluido.
- **Web local**. Desde la raíz, ejecuta `python3 -m http.server 8000` y abre [localhost](http://localhost:8000/).
- **GitHub Pages**. El proyecto admite la publicación de la raíz de la rama `main` en [la ruta del repositorio](https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/). Los recursos, el manifiesto y el alcance del servicio de caché usan rutas relativas. No se necesita un servidor de aplicación.
- **Instalación en PC**. Abre la versión HTTPS o localhost con Chrome o Edge. Pulsa el icono del monitor o usa la opción de instalación del navegador. La primera carga completa guarda los archivos para el modo sin conexión. Para publicar cambios en estos archivos, actualiza el identificador de versión en `sw.js` y su lista de recursos. Cierra las ventanas de la versión anterior para activar la actualización.

## Preparar los ejércitos

Pulsa el nombre del ejército en la cabecera. Ajusta el objetivo, busca por nombre en español o inglés y usa **Añadir mínimos** o los botones **+**. La pestaña Renombre muestra los aliados admitidos por la tabla de la facción. Las fichas incluyen ataques, impactos, armadura, mando, peanas, límites ajustados y puntos. En móvil se despliegan con **Perfil**.

Los 25 ejércitos, 369 perfiles, 24 regimientos de renombre y los datos de magia se basan en [Warmaster Revolution Armies 2.26](https://warmaster.info/en/revolution/armies/). Las traducciones son propias. El editor ajusta los límites por millares completos, mantiene los cupos absolutos y requiere un general incluso en partidas pequeñas. Para menos de 1000 puntos se eliminan los restantes mínimos y se usan los máximos de 1000. El objetivo cero desactiva el aviso de presupuesto. Consulta [Selección de ejército](https://warmaster.info/en/revolution/armies/picking-the-army) y [contratación de aliados](https://warmaster.info/en/revolution/armies/regiments-of-renown) al revisar las reglas especiales.

**Guardar lista** crea o actualiza la lista abierta. **Nueva lista** permite empezar otra. El JSON conserva las unidades propias. La importación admite archivos de hasta 1 MB, 100 perfiles propios y 500 unidades en total. Las listas antiguas conservan los costes y señalan las diferencias. Los datos se guardan por navegador y origen. Exporta las listas antes de cambiar de dispositivo, de dirección o de borrar los datos del navegador.

## Jugar en la pizarra

1. Pulsa **Desplegar**, elige azul o rojo y repite con la segunda lista. Se sustituye únicamente la tropa del bando elegido. Los personajes se muestran sobre peanas de 25 mm de diámetro. Los apoyos, las monturas y las mejoras se gestionan manualmente.
2. En **Mesa** cambia el tamaño, añade terreno, fichas independientes o reglas de 1, 5, 10, 15, 20 y 30 cm. La cuadrícula representa 10 cm. Usa **Mover** para arrastrar. En **Pieza** puedes ajustar los grados, la formación, las peanas, los impactos y los marcadores. Para retirar una ficha o regla selecciónala y pulsa **Quitar**, Supr o Retroceso.
3. Acerca o aleja con **+** y **−**. Pulsa el porcentaje para volver al 100 %. Arrastra el fondo para recorrer la mesa ampliada. Usa **Medir** con dos toques para leer una distancia en centímetros.
4. En **Hechizos** selecciona el ejército y el hechizo. Toca al lanzador o el origen y luego el objetivo o dirección. Si seleccionas primero un personaje desplegado, se usa su ejército. Un círculo discontinuo delimita el alcance y uno relleno representa un área. Los rayos se prolongan hasta su alcance. Para Furia del bosque toca el bosque. Enanos y Nippon tienen antimagia y una habilidad de su mejora. Consulta [Magia](https://warmaster.info/en/revolution/rules/magic) y el enlace específico de cada plantilla.
5. En **Cargas** toca atacante y defensor. Ajusta paso, visión y, si procede, peana objetivo. El triángulo marca el frente. Las diagonales parten de las esquinas de la peana enemiga. La línea discontinua indica el desplazamiento al contacto central y la celeste una visual posible. El ángulo se mide desde el frente de la peana atacante hacia el centro de la defensora. La ayuda estima la primera peana. Comprueba los obstáculos, las excepciones y la formación final en [Movimiento](https://warmaster.info/en/revolution/rules/movement) y [Visibilidad](https://warmaster.info/en/revolution/rules/game-values).
6. Abre **Dados** para tirar y **Archivo** para guardar, cargar o exportar la mesa como PNG. En móvil los paneles se abren desde la barra superior. En PC están al lado de la mesa.

## Mantenimiento y pruebas

- `python3 -B scripts/catalogo.py` requiere Python 3.10 o posterior. Lee las tablas de la fuente y regenera `data/armies.json` y `js/data.js`. Admite como argumento una carpeta con las páginas descargadas en archivos como `empire.html`. Si cambia el orden de los perfiles, revisa `scripts/nombres.txt`. Al cambiar de edición revisa también las formas en `scripts/hechizos.py`, las excepciones y la versión.
- `node --test tests/*.test.js` ejecuta las pruebas de catálogo, listas y geometría sin dependencias externas.
- `node tests/browser.cjs` ejecuta la prueba opcional con Playwright y Chromium instalados. Admite `CHROMIUM_PATH` para indicar otro ejecutable de Chromium. Usa un servidor temporal en la interfaz local y un perfil efímero.
- [Revisión funcional y límites](docs/REVISION.md) · [Plan de partida y colaboración en tiempo real](docs/PLAN.md) · [Ilustración de cabecera](docs/arte.md).

Proyecto personal sin afiliación con los titulares del juego. La app incluye estadísticas, nombres y referencias. El reglamento completo se consulta en la fuente.
