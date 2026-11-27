# Resultados ejecutados — Fase 3

Fecha local de auditoría: 27-11-2026. Los resultados se obtuvieron en el árbol de trabajo local, antes de cualquier publicación.

## Comandos y resultado

```text
node tests/run-tests.cjs
12 pruebas superadas.
 22 archivos HTML, 278 referencias locales, 10 scripts JavaScript.

node tests/space-race-unit.cjs
Space Race: 15/15 pruebas unitarias superadas.

node tests/browser-tests.cjs
Chrome/CDP: 78 superadas, 0 fallidas.
Chrome/158.0.8127.88; localOrigin http://127.0.0.1:56961
Consola: 0 errores; red: 0 respuestas de error observadas.
Viewports solicitados: 360, 390, 768, 1024 y 1920 px.

node --check tests/browser-tests.cjs
node --check pinpon/game.js
node --check "futbol 2d atari/js/futbol.js"
git diff --check
Sin error de sintaxis ni de diff. Git emitió avisos LF/CRLF.
```

El total ejecutado con las suites actuales es **105** (12 estáticas + 15 unitarias + 78 Chrome/CDP). Las 90 pruebas que existían antes de esta auditoría se preservan: se añadió una comprobación estática del favicon y 14 verificaciones de navegador.

## Medidas observadas

- Contraste medido desde el estilo computado: cuerpo 17.48:1 oscuro y 14.83:1 claro; tarjeta Pong 14.63:1 oscuro y 16.27:1 claro; botón Pong 8.02:1 en ambos temas.
- El favicon respondió 200, `image/x-icon`, 1150 bytes.
- Space Race: 14.9 FPS en la ventana breve de esta ejecución; Chrome identificó SwiftShader/software fallback, escala 0.65, 14 draw calls, 6,894 triángulos. No es una medida de hardware físico.
- Los seis paths limpios esperados por Vercel resolvieron en el servidor local de pruebas. Fútbol (1 registro), Pong (1 registro/1 victoria), showroom e interfaz AR (1 interacción cada uno) persistieron en sus claves esperadas.
- El código AR.js, escena, marcador y controlador cargaron; no se dio permiso a una cámara, por eso no hubo stream/video ni reconocimiento real del patrón.
- Los eventos `visibilitychange` de Pong/Fútbol fueron disparados de manera determinista con estado `document.hidden` sustituido temporalmente; no se cambió a otra pestaña real.

El detalle por caso está en [`../browser-test-results.json`](../browser-test-results.json). La prueba de respuesta del formulario significa que la validación acepta datos válidos, no que exista un servicio receptor.
