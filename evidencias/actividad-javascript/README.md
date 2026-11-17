# 📸 GUÍA DE EVIDENCIAS: ACTIVIDAD «JAVASCRIPT: EL MOTOR DE LA INTERACCIÓN»

Este documento detalla las capturas de pantalla manuales que debes tomar para sustentar la entrega académica de la actividad en **PetPixel Indie Game Studio**.

> **Nota:** Las capturas deben ser tomadas directamente desde tu navegador web (Google Chrome o Edge) para reflejar la interacción real en el entorno local.

---

## 📋 Lista de Capturas Requeridas

Guarda tus archivos de imagen en esta misma carpeta (`evidencias/actividad-javascript/`) con los nombres sugeridos:

### 1. `01-estado-inicial.png`
- **Página:** `index.html` (abierta directamente o en servidor local).
- **Elemento a encuadrar:** Sección **Zona Arcade PetPixel** (`#arcade-destacado`).
- **Qué debe evidenciarse:**
  - Título original: `Zona Arcade PetPixel`.
  - Botón interactivo con su texto inicial: `⭐ Destacar Juegos` (estilo `.btn.btn-secondary`).
  - Ambas tarjetas (`Fútbol 2D Atari` y `Pong: Impossible`) con su fondo y bordes estándar, sin clases de resaltado.

### 2. `02-destacar-juegos.png`
- **Acción previa:** Hacer **un clic** sobre el botón `⭐ Destacar Juegos`.
- **Elemento a encuadrar:** Misma sección `#arcade-destacado`.
- **Qué debe evidenciarse:**
  - El título de la sección ha cambiado dinámicamente a: `¡Explora nuestros videojuegos!`.
  - El fondo de la sección `#arcade-destacado` se oscurece sutilmente y muestra una sombra perimetral (clase `.arcade-highlighted`).
  - Las dos tarjetas de juegos se elevan ligeramente (`translateY(-4px)`) y muestran sus bordes y resplandores luminosos neón (borde cian `#38bdf8` en Fútbol y rosa `#fb7185` en Pong mediante la clase `.card-highlight`).
  - El texto del botón ha cambiado a: `Restablecer vista`.

### 3. `03-restablecer-vista.png`
- **Acción previa:** Hacer un **segundo clic** sobre el botón `Restablecer vista`.
- **Elemento a encuadrar:** Sección `#arcade-destacado`.
- **Qué debe evidenciarse:**
  - El título vuelve a ser: `Zona Arcade PetPixel`.
  - El fondo de la sección recupera su color original (clase `.arcade-highlighted` removida).
  - Las tarjetas pierden los bordes brillantes y regresan a su posición base (clase `.card-highlight` removida).
  - El botón vuelve a mostrar su texto original: `⭐ Destacar Juegos`.

### 4. `04-consola-chrome-sin-errores.png`
- **Acción:** Abrir las **Herramientas de Desarrollador** de Chrome pulsando `F12` (o `Ctrl + Shift + I`).
- **Pestaña:** Seleccionar la pestaña **Console**.
- **Qué debe evidenciarse:**
  - Realizar la interacción de clic en el botón mientras la consola está abierta.
  - La consola debe verse completamente limpia, sin errores en color rojo (`Uncaught TypeError`, referencias nulas, etc.) ni advertencias de scripts rotos.

---

## 🛠️ Procedimiento Rápido para Tomar las Capturas

1. Abre [`index.html`](../../index.html) en Google Chrome.
2. Desplázate hasta la sección **Zona Arcade PetPixel**.
3. Pulsa `Windows + Shift + S` (en Windows) para activar el recorte de pantalla.
4. Selecciona el área de la sección Arcade para las capturas 1, 2 y 3.
5. Pulsa `F12`, dirígete a la pestaña **Console**, realiza los clics y toma la captura 4.
6. Pega y guarda cada imagen en esta carpeta con formato `.png`.
