# Inventario de evidencias — Fase 3

**Origen:** ejecución local de `node tests/browser-tests.cjs` mediante Chrome Headless 158.0.8127.88 y CDP.

**Resultado asociado:** [`../browser-test-results.json`](../browser-test-results.json), Chrome 158.0.8127.88, 78/78.

**Entorno:** servidor efímero de `tests/server.cjs`, `http://127.0.0.1:51344` en la última ejecución.

**Alcance:** evidencia nueva de la auditoría local; no corresponde a la web publicada ni a un dispositivo físico.

## Capturas generadas

| Evidencia | Archivos en esta carpeta | Verificación |
|---|---|---|
| Portada | `portada-dark-360.png`, `portada-light-360.png`, `portada-dark-1920.png`, `portada-light-1920.png` | Ambos temas, móvil 360 y escritorio 1920. |
| Blog y contacto | `blog-dark-1920.png`, `blog-light-1920.png`, `contacto-dark-1920.png`, `contacto-light-1920.png` | Dos temas por interfaz. El formulario se comprobó por separado mediante validación CDP. |
| Arcade | `arcade.png` | Catálogo, métricas y enlaces a juegos/experiencias. |
| Fútbol 2D | `futbol-menu.png`, `futbol-vs-ia.png`, `futbol-dos-jugadores.png` | Selector/menú, modo IA y dos jugadores local. |
| Pong 2D | `pong-menu.png`, `pong-partida.png` | Menú y partida en curso. |
| Space Race | `space-race-menu.png`, `space-race-flight.png`, `space-race-breach.png`, `space-race-mobile-flight.png` | Última ejecución CDP: menú y vuelo a 1280 px, brecha visible y viewport 390 px. Nombres estables para que los reruns reemplacen evidencia en vez de acumular duplicados. |
| Showroom A-Frame | `showroom-aframe.png`, `ar-experiencia-dark-1920.png`, `ar-experiencia-light-1920.png` | Escena cargada con cursor/raycaster y variación de tema. |
| Interfaz cámara AR | `interfaz-ar-camara.png`, `ar-camara-dark-1920.png`, `ar-camara-light-1920.png` | Página/escena AR.js y controles UI. No hay cámara autorizada en headless. |

El runner agrega automáticamente las capturas PNG existentes en esta carpeta a `screenshots` del JSON. Los PNG de la carpeta `tests/evidence/` (fuera de `fase-3/`) son registros anteriores y no están listados como evidencia nueva en el informe final de esta ejecución.

## Resultados de máquina

- `browser-test-results.json`: navegador, fecha/origen local, anchos probados, 78/78 resultados, errores de consola/red y lista de capturas de esta fase.
- Salida de `node tests/run-tests.cjs`: 12 pruebas estáticas; comprueba tema, favicon, contraste de muestras, referencias locales y sintaxis.
- Salida de `node tests/space-race-unit.cjs`: 15 pruebas del simulador aislado de Space Race.
- La prueba de pestaña oculta define temporalmente `document.hidden` y envía `visibilitychange` para comprobar el manejador; no es una ocultación física de Chrome.

## Evidencia humana pendiente

1. Abrir la URL de producción desde una red con DNS funcional; guardar captura actual de portada, Arcade y cada juego.
2. En un teléfono HTTPS, aceptar permiso de cámara, mostrar marcador Hiro y capturar reconocimiento real; verificar liberación de cámara al salir.
3. Probar toque físico, orientación, contraste/legibilidad en pantalla real y rendimiento prolongado.
4. Ejecutar Lighthouse móvil y validador W3C oficial cuando las herramientas estén disponibles; guardar reportes originales.
5. Verificar en los paneles de Vercel/GitHub el build, dominio, TLS y flujo de CI/CD.

Ninguna evidencia humana se inventa ni se sustituye por la captura del navegador headless. La autorización de cámara y una acción física deben ser realizadas por la persona que entrega el proyecto.
