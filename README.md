# Warmaster — Ejércitos y pizarra

App web autónoma (HTML/CSS/JavaScript, **sin dependencias ni build**) con solo dos cosas:

1. **Creador de ejércitos/listas**: elige ejército, añade unidades con puntos, avisos de mínimos/máximos y de puntos objetivo, guarda listas en el navegador (`localStorage`) y exporta/importa listas en JSON. Puedes añadir unidades personalizadas y desplegar una lista directamente en la pizarra.
2. **Pizarra de batalla a escala**: mesa de 180×120 cm (y otros tamaños), rejilla de 10 cm, zonas de despliegue, unidades como rectángulos proporcionales a peanas de 40×20 mm (línea de 3 peanas, columna o peana suelta) que se arrastran y giran con dedo o ratón, escenografía (bosque, colina, edificio, río, muro u otro) con **forma** (elipse, rectángulo o irregular), **tamaño en cm** (deslizadores y botones +/−) y **color** (paleta o color personalizado) editables al tocarla, marcadores de estado (desordenada, huyendo, confundida, en combate, objetivo) y contador de impactos, regla para medir en cm tocando dos puntos, tirador de dados d6 con objetivo de éxito, historial y botón para limpiarlo, guardado de pizarras en `localStorage` y exportación a PNG. Pensada para móvil.

> Es código nuevo y equivalente en funcionalidad, escrito para poder leerlo, copiarlo y seguirlo por tu cuenta. No es una copia del código interno de ningún espacio de Muse, y no tiene afiliación con los titulares de Warmaster/Warhammer.

## Ejecutarlo

- **Local, sin servidor**: abre `index.html` en el navegador. Funciona porque el catálogo va también en `js/data.js` (los navegadores bloquean `fetch` de JSON desde `file://`).
- **Con servidor local** (opcional): `python3 -m http.server 8000` y abre `http://localhost:8000`.
- **GitHub Pages**: en el repo, *Settings → Pages → Build and deployment → Deploy from a branch*, rama `main`, carpeta `/ (root)`. La app quedará en `https://ahuertam.github.io/warmaster-ejercitos-y-pizarra/`.

## Estructura

```
index.html        Estructura y pantallas (Ejércitos / Pizarra)
css/styles.css    Estilos, tema oscuro, táctil (botones ≥44 px)
js/data.js        Catálogo de ejércitos (espejo de data/armies.json)
js/app.js         Toda la lógica: listas, pizarra SVG, dados, PNG
data/armies.json  Catálogo editable en JSON
README.md         Este archivo
```

## Cómo está montado

- **Sin framework**: dos secciones en `index.html` que se muestran/ocultan con las pestañas; `js/app.js` renderiza listas y pizarra reescribiendo el HTML/SVG en cada cambio (suficiente para este tamaño y muy fácil de seguir).
- **Pizarra en SVG con unidades = centímetros**: el `viewBox` es `0 0 ancho alto` de la mesa, así que una peana de 40×20 mm mide literalmente `4×2` unidades. Arrastrar usa *Pointer Events* (mismo código para ratón y dedo) convirtiendo píxeles a cm según el tamaño en pantalla; girar es `rotate(grados)` sobre el grupo SVG. Medir guarda dos puntos y usa `Math.hypot` para la distancia en cm.
- **Exportar PNG sin librerías**: se redibuja el mismo estado en un `<canvas>` (escala 8 px/cm) y se descarga con `toDataURL`.
- **Persistencia**: `localStorage` con claves `wm-lists` (listas), `wm-boards` (pizarras guardadas), `wm-board-current` (autoguardado de la pizarra abierta) y `wm-dice` (historial). Ojo: es por navegador/dispositivo; para mover listas entre aparatos usa exportar/importar JSON.

## Modelo de datos

Catálogo (`data/armies.json` y su espejo `js/data.js`):

```json
{ "ejercitos": [ { "nombre": "Imperio", "unidades": [
  { "nombre": "Infantería", "tipo": "Infantería", "puntos": 60, "min": 2, "max": 0 }
]}]}
```

`min`/`max` a `0` = sin límite. Lista guardada: `{id, nombre, ejercito, objetivo, unidades:[{nombre,tipo,puntos,cantidad}]}`.
Pieza de pizarra: `{id, kind:"unit"|"terrain", label, side:"a"|"b"|"n", x, y, rot, formation:"line"|"column"|"single", status, hits, w, h, terrain, shape:"ellipse"|"rect"|"blob", color:"#rrggbb"|null, blob:[radios]|null}` con `x/y` en cm desde la esquina superior izquierda de la mesa. En escenografía, `w/h` son su ancho/alto en cm, `color:null` usa el color por defecto del tipo y `blob` guarda los radios relativos del contorno irregular para que no cambie al redibujar. Las pizarras guardadas antes de estos campos se completan con valores por defecto al cargarlas.

## Ampliar el catálogo

El catálogo incluido trae los 23 ejércitos con una plantilla inicial de unidades y **puntos de ejemplo, no oficiales**. Para poner los valores de tu reglamento («Warmaster 2.0 Beta ESP»): edita `data/armies.json` **y** refleja el mismo contenido en `js/data.js` (es el mismo JSON asignado a `window.WARMASTER_DATA`), o cambia `app.js` para cargar el JSON con `fetch` si solo lo vas a usar con servidor/Pages. Añade o quita unidades libremente; la interfaz se genera desde los datos.

## Ideas para seguir

- Instantáneas por turno, flechas de movimiento, zoom de la mesa.
- Cargar el catálogo completo desde `data/armies.json` con `fetch` y un editor de catálogo en la propia app.
- Compartir listas/pizarras por enlace codificando el JSON en la URL.
