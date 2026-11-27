# PetPixel Indie Game Studio — Resumen de entrega

**Auditoría local:** 27 de noviembre de 2026

**Remoto configurado:** `https://github.com/juansebas-gif/petpixel-arcade.git`

**Versión desplegada citada por el proyecto:** `https://petpixel-arcade.vercel.app/` (no accesible desde el entorno de esta auditoría)

Este archivo reúne arquitectura y evidencia para preparar luego el manual técnico horizontal y las infografías. Los datos marcados como automatizados son de la copia local y no afirman estado actual de producción.

## 1. Arquitectura

PetPixel es un sitio estático multipágina. Las páginas HTML enlazan hojas CSS y scripts vanilla. Las vistas Arcade integran juegos Canvas en iframes; Space Race usa un módulo JavaScript ES y Three.js para WebGL. Las experiencias AR usan A-Frame y, en la página de cámara, AR.js y un marcador Hiro. Vercel entrega los archivos estáticos con URLs limpias; no hay backend de formulario ni API propia identificada en esta revisión.

```mermaid
flowchart TD
  Home[index.html · Portada] --> Blog[blog.html · Blog]
  Home --> Contact[contacto.html · Contacto]
  Home --> Arcade[arcade.html · Arcade y perfil]
  Home --> Showroom[ar-experiencia.html · A-Frame]
  Arcade --> Pong[juegos/pong.html · Runner → pinpon/index.html]
  Arcade --> Football[juegos/futbol.html · Runner → futbol 2d atari/futbol.html]
  Arcade --> Race[juegos/space-race.html · Three.js]
  Arcade --> Showroom
  Showroom --> Camera[ar-camara.html · AR.js + Hiro]
  Camera --> Showroom
  Showroom --> Arcade
```

La navegación principal también ofrece `sobre.html`, `areas.html`, `proceso.html`, `audio.html` y `creador.html`. Otras páginas fuente son `juegos/pong/index.html`, `juegos/futbol/index.html` y `futbol 2d atari/backup/futbol.html`. La carpeta `assets/imagenes/` incluye portadas SVG, fotografía y el marcador `marcador-hiro.png`. Las rutas con espacios se preservan y el runner usa `../futbol%202d%20atari/futbol.html`.

## 2. Inventario de páginas y tecnologías

| Área | Archivos principales | Tecnologías |
|---|---|---|
| Portafolio | `index.html`, `blog.html`, `contacto.html`, `arcade.html` | HTML5, CSS3, JavaScript vanilla |
| Tema compartido | `theme.css`, `theme.js` | Custom properties, DOM, `localStorage`, evento `storage` |
| Contacto | `contacto.html` | Bootstrap 5.3.3 (CDN), validación nativa HTML, JS |
| Persistencia Arcade | `storage.js` | JavaScript, `localStorage`, mensajes same-origin `postMessage` |
| Pong 2D | `juegos/pong.html`, `pinpon/index.html`, `pinpon/game.js` | Canvas 2D, Web Audio API, JavaScript |
| Fútbol Atari | `juegos/futbol.html`, `futbol 2d atari/futbol.html`, `futbol 2d atari/js/futbol.js` | Canvas 2D, IA local, teclado |
| Aviones 3D | `juegos/space-race.html`, `juegos/space-race/{engine.js,app.mjs,persistence.js}` | Three.js 0.170.0 por jsDelivr, WebGL, ES modules |
| Showroom | `ar-experiencia.html`, `js/ar-app.js`, `css/ar-experiencia.css` | A-Frame 1.5.0, raycaster, WebGL |
| AR con cámara | `ar-camara.html`, `js/ar-camara.js`, `css/ar-camara.css` | A-Frame 1.3.0, AR.js 3.4.5, cámara, marcador Hiro |
| Infraestructura | `vercel.json`, Git | Sitio estático, Vercel, HTTPS previsto por dominio del proveedor |

**Dependencias externas observadas:** Google Fonts (Outfit y Press Start 2P); Bootstrap CDN en contacto; A-Frame 1.5.0/1.3.0; AR.js 3.4.5; Three.js 0.170.0. Su disponibilidad requiere conectividad. Esta revisión no comprobó políticas SRI de las etiquetas CDN ni el estado de disponibilidad de los proveedores.

## 3. Funciones JavaScript y componentes

| Módulo | Funciones / responsabilidades |
|---|---|
| `theme.js` | Lee y guarda `petpixel_theme_preference`, cambia `data-theme`, actualiza etiqueta/estado del botón y escucha cambios entre pestañas. Se carga en el `<head>` antes del primer pintado. |
| `storage.js` | `getDefaultData`, `getData`, `saveData`, `getPlayerAlias`, `setPlayerAlias`, `recordMatch`, borrado controlado de historial y puente de mensajes para partidas embebidas. |
| `main.js` | Espera `DOMContentLoaded`, enlaza el botón de destacados del Arcade y actualiza el estado visual. |
| `pinpon/game.js` | Un único RAF, `update`, `render`, `startMatch`, `endMatch`, entrada de teclado, audio y puntuaciones. Ahora pausa al ocultar la pestaña. |
| `futbol 2d atari/js/futbol.js` | `startMatch`, `update`, `gameLoop`, `draw`, `updateAI`, movimiento, colisiones y `finishMatch`; modos IA y 2P. Se pausa al ocultar la pestaña. |
| `juegos/space-race/engine.js` | Simulación sin DOM: balance, progresión, obstáculos, delta, colisiones barridas, portal, Near Miss y puntuación. |
| `juegos/space-race/app.mjs` | `makeShip`, `updateWorld`, `renderFrame`, `startOrResume`, `togglePause`, controles, escena Three.js y cleanup. |
| `juegos/space-race/persistence.js` | Récords/historial local independiente, máximo 30 partidas. |
| `js/ar-app.js` | Registra `spin-control`, inicializa escena, escucha eventos del raycaster, cambia color/escala/rotación y guarda métricas. |
| `js/ar-camara.js` | Interacciones de escena/cámara AR, eventos `markerFound`/`markerLost`, controles HUD y liberación de tracks al salir. |

**Componentes A-Frame:** entidad-producto compuesta por primitivas; cámara con `look-controls`/`wasd-controls`; cursor/cámara con `raycaster` en el showroom; componente personalizado `spin-control` para rotación por `tick(time, timeDelta)`; escena AR con `<a-marker preset="hiro">`, entidad de artefacto y cámara. Los HUD de control son HTML superpuesto para que no dependan de estar dentro del canvas WebGL.

## 4. Arquitectura de los juegos

- **Pong:** Canvas 2D en iframe, un loop y una simulación de jugador contra bot. Teclas W/S y flechas; LocalStorage con estadísticas heredadas. El runner integra el perfil e historial a través de `storage.js` y `postMessage`.
- **Fútbol:** Canvas 2D; selección de personajes y modo antes del partido; el estado `1P` implementa rival IA, `2P` dos participantes locales. Delta acotado, controles de teclado, finalización/guardado compartido. La propiedad de observación `isOver` refleja `isMatchOver`.
- **Space Race: Overdrive:** motor puro separado del renderer Three.js; pool de obstáculos y mallas instanciadas, velocidad/Overdrive/energía, portal con entrada alineada, rutas alcanzables, Near Miss, combo y pausa. Juego y registro aislados de otros datos.
- **Showroom A-Frame:** una escena 3D interactiva con raycaster/cursor, entidad manipulable y HUD para color, escala, rotación y reset.
- **AR.js Hiro:** escena con cámara real y marcador Hiro; interfaz HTML para controles y ayuda. La automatización local valida la estructura, pero no simula permiso de cámara ni reconocimiento óptico.

## 5. Esquema de LocalStorage

| Clave | Contenido / dueño |
|---|---|
| `petpixel_theme_preference` | `"dark"` o `"light"`, tema compartido por páginas del mismo origen. |
| `petpixel_arcade_data` | Objeto versión 2.0 con perfil del jugador y agregados/historial de Fútbol y Pong. |
| `pong_impossible_highscore`, `pong_impossible_wins`, `pong_impossible_losses`, `pong_impossible_cheats`, `pong_impossible_lastmatch` | Claves de compatibilidad heredada de Pong sincronizadas por `storage.js`/juego. |
| `petpixel_space_race_records` | Récords de Space Race, velocidades/distancias máximas e historial de 30 partidas. |
| `petpixel_ar_showroom` | Preferencias y métricas de color, escala, rotación e interacciones del showroom. |
| `petpixel_ar_camara` | Preferencias/métricas independientes de la experiencia AR con cámara. |

Los namespaces son separados para evitar borrar datos de otros juegos al actualizar un módulo. Los prefijos `petpixel_*` se refieren a datos propios; AR/showroom y juegos manejan lectura/escritura local desde sus módulos.

## 6. Infraestructura de publicación

`vercel.json` configura `cleanUrls: true`, `trailingSlash: false`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy` para fullscreen, autoplay y cámara dentro del mismo origen. `assets/*` recibe cache de un día con stale-while-revalidate de siete días. El repositorio local apunta al remoto GitHub indicado arriba y el árbol comprobado tenía `main` en `c12fcda`; no se publicaron cambios en esta auditoría.

El dominio publicado se esperaba en Vercel con HTTPS y capacidad de cámara del mismo origen; la sesión **no pudo resolver DNS** para `petpixel-arcade.vercel.app`, por lo que no verificó certificado, cabeceras de respuesta, rutas de producción, configuración del proyecto remoto ni pipelines CI/CD. El archivo de Vercel no demuestra por sí mismo que GitHub esté conectado o que el último build haya pasado.

## 7. Resultados de la auditoría local

| Prueba | Resultado actual | Alcance |
|---|---:|---|
| `node tests/run-tests.cjs` | 12/12 | Tema, integración, favicon ICO, referencias locales (22 HTML y 278 referencias) y sintaxis de 10 scripts. |
| `node tests/space-race-unit.cjs` | 15/15 | Física, delta, velocidad, Overdrive, rutas, portal, Near Miss, combo, colisión y persistencia. |
| `node tests/browser-tests.cjs` | 78/78 | Chrome 158 Headless/CDP, cinco anchos, temas, formulario, persistencia de resultados/métricas, rutas limpias, pausas y escenas/juegos. |
| Contraste calculado en navegador | AA en muestras probadas | Cuerpo, tarjeta y botón Pong; blanco sobre botón 8.02:1 en ambos temas. No constituye una auditoría completa de todos los nodos WCAG. |
| W3C oficial / Lighthouse móvil | No ejecutado | No estaban disponibles localmente y no se instalaron herramientas. |
| Producción / HTTPS / DNS | No verificado | Fallo de resolución DNS desde el entorno; el fetch directo de la herramienta web tampoco fue accesible. |

El total ejecutado con las suites actuales es **105 casos** (12 estáticos + 15 unitarios + 78 Chrome/CDP). Se conservan los 90 casos preexistentes y se suman 15 casos de esta auditoría.

El reporte reproducible completo y la fecha de ejecución están en [`tests/evidence/browser-test-results.json`](tests/evidence/browser-test-results.json). El inventario de imágenes de esta auditoría está en [`tests/evidence/fase-3/INVENTARIO.md`](tests/evidence/fase-3/INVENTARIO.md). La medición breve SwiftShader fue 15.9 FPS (software), por debajo del objetivo académico de 60; no se extrapola a GPU física y no se cambió la calidad que el estudiante ya probó fluida en hardware.

## 8. Limitaciones y pruebas humanas pendientes

1. Probar HTTPS, DNS, certificado, cabeceras efectivas, enlaces y redireccionamiento/rutas limpias sobre producción cuando la URL sea accesible.
2. Ejecutar validador oficial Nu HTML Checker/W3C y Lighthouse móvil, guardando informe completo y versión del reporte.
3. Probar cámara AR desde teléfono en HTTPS, aceptar permiso y reconocer el marcador Hiro físico; validar fin del stream al cerrar/cambiar de vista.
4. Probar teclado/mando y gestos táctiles en dispositivos, además de sesiones prolongadas de los juegos para inspeccionar memoria/FPS real.
5. En contacto, verificar la entrega real del mensaje: el formulario actualmente valida campos, pero el `action="#"` no conecta con un receptor y no se confirmó que el contenido llegue a una bandeja.
6. Confirmar en la consola de Vercel que el remoto, rama de producción, variables y último build coincidan con GitHub. No se revisaron credenciales ni panel remoto.

No se hizo commit, push, despliegue, ZIP final ni PDF académico. La implementación de mecánicas de Space Race queda cerrada conforme a la aprobación manual del estudiante.

## 9. Fase 4 — Publicación y auditoría de producción

El remoto confirmado es `https://github.com/juansebas-gif/petpixel-arcade.git`, rama `main`. Se publicaron `5a79b0e` (funcionalidades, pruebas y documentos) y `fcdeb6d` (arreglo de rutas de Pong encontrado por CDP). El push de ambos se confirmó. La URL definitiva sigue siendo https://petpixel-arcade.vercel.app/.

Chrome Headless/CDP comprobó nueve rutas públicas con HTTP 200, tema oscuro inicial, alternancia y persistencia clara tras recargar y navegar, juegos en iframes, canvas de Space Race, escena A-Frame, estructura AR.js/marcador Hiro, favicon y consola/red sin errores después de `fcdeb6d`. Evidencias fechadas: `tests/evidence/fase-4/production-smoke-results.json`, cuatro PNG de ambos temas en 1440 y 390, y `production-smoke-before-fix.json` que conserva el defecto original de Pong.

Nu oficial validó inicialmente seis páginas publicadas: cinco sin errores ni advertencias y Arcade con tres errores semánticos. La corrección local de Arcade ya quedó a 0 errores/0 advertencias; la revalidación Nu del HTML desplegado tras el commit correctivo queda pendiente. Los resultados iniciales constan en `tests/evidence/fase-4/w3c-production-results.json`.

DNS observado: `64.29.17.195`, `216.198.79.195`; TLS 1.3 autorizado, certificado `*.vercel.app` de Google Trust Services WR1 (31-10-2026 a 29-01-2027). Respuestas de Vercel expusieron HSTS, Permissions-Policy con cámara same-origin, Referrer-Policy, X-Content-Type-Options y X-Frame-Options. No se halló deployment metadata en la API pública de GitHub, por lo que no se obtuvo el build ID/SHA desde Vercel; el cambio del dominio después de cada push se verificó por respuesta y contenido.

PageSpeed/Lighthouse no entregó puntuaciones: API 429 y la interfaz web devolvió el shell sin el reporte. No se afirma un resultado académico de rendimiento. Pendientes: PageSpeed con cuota disponible, cámara/Hiro física, gestos/teléfono, prueba manual del receptor del formulario y confirmación del deployment desde el panel Vercel. No generar aún ZIP/PDF.
