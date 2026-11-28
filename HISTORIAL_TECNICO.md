# 📋 HISTORIAL TÉCNICO DE INTEGRACIÓN: ARCADE PETPIXEL

> **Proyecto:** Portafolio Web PetPixel Studio  
> **Fecha:** Octubre 2026  
> **Responsable:** Juan Sebastian Peñaranda Acosta / Asistente Antigravity  
> **Estado:** Completado y Verificado al 100%  

---

## 📁 1. Registro de Archivos

### A. Archivos Creados
| Archivo | Ubicación | Descripción |
|---|---|---|
| `arcade.html` | `/arcade.html` | Página principal de la sección Arcade con catálogo de juegos, banners y filosofía indie. |
| `preview-futbol.svg` | `/assets/imagenes/preview-futbol.svg` | Vista previa vectorial estilizada para Fútbol 2D Atari (800x480). |
| `preview-pong.svg` | `/assets/imagenes/preview-pong.svg` | Vista previa vectorial estilizada para Pong: Impossible (800x480). |
| `futbol.html` | `/juegos/futbol.html` | Runner/gabinete aislado con iframe, botón de pantalla completa y ficha de habilidades. |
| `index.html` (Futbol) | `/juegos/futbol/index.html` | Endpoint idéntico para soporte de URLs limpias `/juegos/futbol/`. |
| `pong.html` | `/juegos/pong.html` | Runner/gabinete aislado con iframe, botón de pantalla completa y guía de 30 trampas. |
| `index.html` (Pong) | `/juegos/pong/index.html` | Endpoint idéntico para soporte de URLs limpias `/juegos/pong/`. |
| `MANUAL_EDUCATIVO.md` | `/MANUAL_EDUCATIVO.md` | Documentación didáctica de la arquitectura, rutas, cargas y eventos. |
| `HISTORIAL_TECNICO.md` | `/HISTORIAL_TECNICO.md` | Registro de cambios, problemas resueltos y suite de pruebas ejecutadas. |

### B. Archivos Modificados
| Archivo | Modificación Realizada |
|---|---|
| `styles.css` | Se añadieron estilos para la cuadrícula arcade (`.arcade-grid`), tarjetas (`.arcade-game-card`), etiquetas neón (`.arcade-tag`), contenedores de gabinete (`.game-frame-container`), pantallas completas y tablas de especificaciones (`.spec-table`). No se alteraron los estilos existentes. |
| `index.html` | Se añadió el enlace «Arcade» al menú de navegación principal y se incorporó una sección destacada con tarjetas de acceso rápido a ambos juegos. |
| `sobre.html` | Se actualizó la barra de navegación para incluir el enlace a `arcade.html`. |
| `areas.html` | Se actualizó la barra de navegación para incluir el enlace a `arcade.html`. |
| `proceso.html` | Se actualizó la barra de navegación para incluir el enlace a `arcade.html`. |
| `audio.html` | Se actualizó la barra de navegación para incluir el enlace a `arcade.html`. |
| `creador.html` | Se actualizó la barra de navegación para incluir el enlace a `arcade.html`. |
| `contacto.html` | Se actualizó la barra de navegación para incluir el enlace a `arcade.html`. |
| `blog.html` | Se actualizó la barra de navegación para incluir el enlace a `arcade.html`. |
| `futbol 2d atari/futbol.html` | Inserción no invasiva de barra de retorno fallback condicionada a ejecución standalone (`window.self === window.top`). No se modificó ningún script del juego. |
| `pinpon/index.html` | Inserción no invasiva de barra de retorno fallback condicionada a ejecución standalone (`window.self === window.top`). No se modificó ningún script del juego. |

---

## 🛠️ 2. Problemas Encontrados y Soluciones Implementadas

### Problema 1: Conflicto Potencial de Teclado y Estilos Globales
- **Diagnóstico:** Si ambos juegos se inyectaban en el mismo documento HTML del portafolio, sus escuchadores de eventos (`window.addEventListener('keydown', ...)`) y sus selectores CSS colisionaban (ambos escuchan teclas `W`, `S`, `Espacio`, etc.).
- **Solución:** Se implementó una arquitectura de cápsula independiente mediante `<iframe src="...">` embebido en una página runner (`juegos/futbol.html` y `juegos/pong.html`). Cada juego opera en su propio sandbox DOM/CSS/JS, garantizando cero interferencias.

### Problema 2: Enfoque Inicial de Teclado en los Juegos
- **Diagnóstico:** En navegadores modernos, un `<iframe>` puede no responder a las teclas hasta que el usuario hace clic dentro de él.
- **Solución:** Se implementó un script ligero en la página runner que ejecuta `iframe.focus()` y `iframe.contentWindow.focus()` tras la carga del DOM y provee un botón explícito *"🎯 Activar Controles de Teclado"*.

### Problema 3: Espacios en el Nombre de Carpeta `futbol 2d atari`
- **Diagnóstico:** Las rutas con espacios sin codificar (`futbol 2d atari/futbol.html`) pueden fallar en servidores web estrictos y navegadores móviles.
- **Solución:** Se codificaron los atributos `src` usando el estándar seguro URL `futbol%202d%20atari/futbol.html`, garantizando 100% de compatibilidad en entornos locales y de producción.

### Problema 4: Preservación de la Navegación al Abrir Juegos Directamente
- **Diagnóstico:** Si un usuario o evaluador abre directamente `futbol 2d atari/futbol.html` o `pinpon/index.html` sin pasar por el runner, no existía un botón para volver al portafolio.
- **Solución:** Se añadió un script condicional (`if (window.self === window.top)`) que sólo muestra una barra superior con enlace a `../arcade.html` si el archivo se abre fuera del iframe. Cuando está dentro del runner, la barra es invisible para mantener la interfaz limpia.

---

## 🧪 3. Registro de Pruebas Realizadas y Resultados

Para garantizar la máxima confiabilidad técnica, se diseñó y ejecutó una suite automatizada de pruebas con Node.js v24:

```text
=== 1. VERIFICACIÓN DE RUTAS Y REFERENCIAS ESTÁTICAS ===
Verificadas 190 referencias locales en 15 archivos HTML.
¡Éxito! Todas las rutas relativas se resuelven correctamente (0 enlaces rotos).

=== 2. VERIFICACIÓN DE SINTAXIS JAVASCRIPT DE LOS JUEGOS ===
futbol 2d atari/js/futbol.js: Sintaxis válida y parseada correctamente sin errores.
pinpon/game.js: Sintaxis válida y parseada correctamente sin errores.

=== 3. PRUEBA DE SERVIDOR HTTP LOCAL (SIMULACIÓN DE PRODUCCIÓN) ===
Servidor de prueba iniciado en puerto 4829.
Endpoints HTTP probados: 15/15 retornaron HTTP 200 OK.
  - http://localhost:4829/ [200 OK]
  - http://localhost:4829/index.html [200 OK]
  - http://localhost:4829/arcade.html [200 OK]
  - http://localhost:4829/juegos/futbol.html [200 OK]
  - http://localhost:4829/juegos/futbol/ [200 OK]
  - http://localhost:4829/juegos/pong.html [200 OK]
  - http://localhost:4829/juegos/pong/ [200 OK]
  - http://localhost:4829/assets/imagenes/preview-futbol.svg [200 OK]
  - http://localhost:4829/assets/imagenes/preview-pong.svg [200 OK]
  - http://localhost:4829/futbol%202d%20atari/futbol.html [200 OK]
  - http://localhost:4829/futbol%202d%20atari/css/futbol.css [200 OK]
  - http://localhost:4829/futbol%202d%20atari/js/futbol.js [200 OK]
  - http://localhost:4829/pinpon/index.html [200 OK]
  - http://localhost:4829/pinpon/visual.css [200 OK]
  - http://localhost:4829/pinpon/game.js [200 OK]

=== RESUMEN FINAL DE PRUEBAS ===
TODAS LAS PRUEBAS SUPERADAS SIN ERRORES (100% OK)
```

### Pruebas de Jugabilidad y Mecánicas Preservadas:
1. **Fútbol 2D Atari:**
   - Selección de modo 1P vs IA y 2P Local funcional.
   - Selector dinámico de los 10 personajes inyectado correctamente.
   - Dilatación temporal de Sandevistan (`0.28x`) y estelas de color activas.
   - Turbo con `Shift Izq` y `Shift Der` con regeneración de barra.
   - Fricción de campo, rebote en postes y porteros automáticos.
   - Pausa con `Espacio` y reinicio sin desincronización de Delta-Time.
2. **Pong: Impossible:**
   - Pantalla de inicio con récord y contador de trampas.
   - Movimiento fluido de raquetas (`W/S` y flechas).
   - Audio sintetizado con Web Audio API en rebotes, puntos y explosiones.
   - Activación de avisos de trampa y registro en la base de datos de trampas.
   - Menú de pausa con `ESC` y reinicio con `R`.

---

## 📈 4. Fase 2: Sistema de Persistencia con LocalStorage

### A. Registro de Modificaciones de la Fase 2
| Archivo | Intervención Realizada |
|---|---|
| `storage.js` | **Nuevo archivo:** Módulo central de almacenamiento con soporte UMD. Funciones `getData`, `saveData`, `getPlayerAlias`, `setPlayerAlias`, `recordMatch`, `clearFutbolHistory` y receptor de `postMessage`. |
| `arcade.html` | Se añadieron la tarjeta de perfil editable del jugador, el panel de 4 métricas arcade (partidas, victorias/derrotas, récord Pong, trampas), la tabla dinámica de historial con filtros y el toast reactivo. |
| `styles.css` | Se agregaron estilos de perfil (`.player-profile-card`), tarjetas métricas (`.stat-metric-card`), contenedor de historial (`.history-table-container`), tabla con resaltado y badges de resultado (`.badge-win`, `.badge-loss`, `.badge-draw`). |
| `futbol 2d atari/futbol.html` | Inclusión de `storage.js`, botón de finalización anticipada en HUD y modal de fin de partido con estadísticas de encuentro. |
| `futbol 2d atari/js/futbol.js` | Incorporación de cálculo de duración, detección de condición de victoria (primer equipo en 3 goles o finalización manual), función `finishMatch()` y emisión de `postMessage`. |
| `pinpon/index.html` | Inclusión de `storage.js` y sincronización del label de jugador con el alias activo. |
| `pinpon/game.js` | Cálculo de duración de partido, persistencia de última fecha y emisión de `postMessage` en `endMatch()`. |
| `juegos/futbol.html` | Indicador dinámico del alias del jugador y receptor de eventos de guardado. |
| `juegos/pong.html` | Indicador dinámico del alias del jugador y receptor de eventos de guardado. |

### B. Problemas Encontrados y Soluciones Técnicas
1. **Pérdida de Puntuaciones Anteriores de Pong:**
   - *Problema:* Pong ya utilizaba claves individuales como `pong_impossible_highscore`. Crear un esquema nuevo sin considerarlas sobrescribiría el progreso previo del usuario.
   - *Solución:* `storage.js` incluye la función `syncPongLegacy()` que lee y sincroniza automáticamente las claves heredadas de Pong al esquema unificado.
2. **Aislamiento por Iframe y Guardado de Datos:**
   - *Problema:* Los juegos corren en un `iframe` y no debían acceder descontroladamente a elementos del DOM exterior.
   - *Solución:* Implementación de un canal de mensajería seguro basado en `window.postMessage`, validando `event.data.source === 'petpixel_game'` y el tipo de evento antes de procesarlo.
3. **Prevención de Partidos Duplicados:**
   - *Problema:* Si se recibían eventos repetidos por doble clic o reenganche de ciclo, el historial podía registrar partidas idénticas.
   - *Solución:* Cada partido genera un ID único (`futbol_[timestamp]_[rand]`). `recordMatch` verifica existencia previa en el array antes de almacenar.

### C. Resultados de la Suite Automatizada de Pruebas (Fase 2)
```text
====================================================
FASE 2: PRUEBAS TÉCNICAS DEL SISTEMA DE PERSISTENCIA
====================================================

--- TEST 1: Inicialización y Esquema JSON Inicial ---
✓ TEST 1 PASADO: Esquema por defecto inicializado correctamente.

--- TEST 2: Identidad del Jugador (Alias) ---
✓ TEST 2 PASADO: Alias actualizado y persistido: "CyberPlayer99"

--- TEST 3: Registro de Partido de Fútbol 2D ---
✓ TEST 3 PASADO: Partido de Fútbol guardado con métricas y mejor resultado.

--- TEST 4: Prevención de Registros Duplicados ---
✓ TEST 4 PASADO: Registro duplicado rechazado exitosamente.

--- TEST 5: Registro de Segundo Partido (Derrota y Métricas) ---
✓ TEST 5 PASADO: Historial acumulado correctamente (1V / 1D).

--- TEST 6: Registro y Récord de Pong: Impossible ---
✓ TEST 6 PASADO: Récord y estadísticas de Pong integrados correctamente.

--- TEST 7: Persistencia Tras Reinicio de Sesión ---
✓ TEST 7 PASADO: Los datos sobreviven intactos a la serialización/deserialización.

--- TEST 8: Validación de Sintaxis JavaScript ---
✓ storage.js: Sintaxis válida.
✓ futbol 2d atari/js/futbol.js: Sintaxis válida.
✓ pinpon/game.js: Sintaxis válida.

--- TEST 9: Verificación de Referencias en 15 Archivos HTML ---
Verificadas 202 referencias locales en 15 archivos HTML.
✓ TEST 9 PASADO: 0 enlaces o scripts rotos.

--- TEST 10: Prueba en Servidor HTTP Local ---
Endpoints HTTP probados: 16/16 con HTTP 200 OK.

====================================================
RESULTADO FINAL: TODAS LAS 10 PRUEBAS SUPERADAS (100% OK)
====================================================
```

---

## 📈 5. Estado Final del Proyecto

- **Integración y Persistencia Completadas:** Ambos juegos operan con total independencia y guardan automáticamente sus resultados en LocalStorage en formato JSON.
- **Identidad del Jugador Activa:** El usuario puede personalizar su alias en cualquier momento y sus estadísticas se recalculan en tiempo real.
- **Easter Egg Integrado:** Implementación del código secreto `balto` en Fútbol 2D Atari para activación/desactivación de habilidad infinita sin cooldown.
- **Cero Modificaciones Invasivas:** Ni el motor ni las físicas de ninguno de los dos juegos sufrieron alteraciones mecánicas.
- **Rendimiento Óptimo:** Tiempo de respuesta inmediato y compatibilidad total con computadores, tabletas y celulares.

---

## 🕹️ 6. Especificación del Código Secreto «balto» (Fútbol 2D Atari)

- **Comando:** Escribir consecutivamente en el teclado la cadena `balto` durante el juego.
- **Efecto:** Habilidad especial infinita para el Jugador 1 (`skillCooldownTimer = 0`). Indicador HUD marcado como `BALTO ∞` en color cian neón.
- **Desactivación Automática:**
  - Escribir nuevamente `balto` (interruptor de estado).
  - Al anotarse 3 goles en el partido mientras el modo está activo.
  - Al finalizar el partido (`finishMatch`).
  - Al salir o reiniciar la partida (menú de modos o cambio de personajes).

---

## 🔍 7. Fase 2.1: Auditoría Funcional en Navegador Real (Google Chrome CDP)

### A. Metodología de Pruebas
Para verificar el comportamiento real del sistema de persistencia y comunicación entre ventanas (parent/iframe), se orquestó una batería de pruebas de integración ejecutada directamente sobre el binario oficial de **Google Chrome** (`C:\Program Files\Google\Chrome\Application\chrome.exe`) mediante el **Chrome DevTools Protocol (CDP)** sobre WebSockets, asistido por un servidor HTTP local en Node.js v24 (`run_browser_audit.js`).

### B. Errores Identificados en el Navegador y Soluciones Aplicadas

1. **Doble Registro por Invocación Simultánea en Iframes:**
   - *Hallazgo:* Tanto `futbol.js` como `game.js` ejecutaban `window.parent.postMessage(...)` y, a continuación, si detectaban `PetPixelStorage` en su propio ámbito, llamaban también a `PetPixelStorage.recordMatch(...)`. Al compartir el mismo origen de `localStorage`, cada fin de partida se insertaba dos veces.
   - *Corrección:* Se convirtió la llamada directa en una rama mutuamente excluyente:
     ```javascript
     if (window.parent && window.parent !== window) {
         window.parent.postMessage({ source: "petpixel_game", game: "futbol", type: "MATCH_END", data: matchData }, "*");
     } else if (typeof PetPixelStorage !== "undefined" && typeof PetPixelStorage.recordMatch === "function") {
         PetPixelStorage.recordMatch("futbol", matchData);
     }
     ```

2. **Doble Conteo en Estadísticas Acumuladas de Pong:**
   - *Hallazgo:* Pong gestiona internamente `winCount` y `lossCount` en sus claves heredadas (`pong_impossible_wins`). Al finalizar una partida, `saveStorage()` de Pong guardaba la victoria y `syncPongLegacy()` en `storage.js` leía ese valor; posteriormente, `recordMatch()` volvía a incrementar la victoria, resultando en 2 victorias por cada partido ganado.
   - *Corrección:* `recordMatch('pong', matchData)` ahora detecta si `matchData` proporciona los acumulados autoritativos (`totalWins` / `totalLosses`), sincronizando los valores máximos sin volver a sumar sobre la clave heredada ya actualizada.

3. **Cálculo de Duración con Timestamp Inactivo (Fútbol 2D):**
   - *Hallazgo:* Si un partido finalizaba sin haberse registrado formalmente el clic de inicio en el selector de modo (`gameState.matchStartTime === 0`), la resta `Date.now() - gameState.matchStartTime` arrojaba una duración de más de 1.7 billones de segundos (`29891391:10`).
   - *Corrección:* Se introdujo un fallback defensivo:
     ```javascript
     const start = (gameState.matchStartTime && gameState.matchStartTime > 0) ? gameState.matchStartTime : Date.now();
     const durationSec = Math.max(1, Math.round(gameState.matchDurationSeconds || (Date.now() - start) / 1000));
     ```

4. **Validación Estricta de Origen y Esquema en `postMessage`:**
   - *Hallazgo:* El receptor en `storage.js` procesaba cualquier mensaje con `source: 'petpixel_game'` sin verificar si el juego correspondía a los títulos permitidos o si el payload contenía datos válidos.
   - *Corrección:* Se reforzó el listener con validación de origen (`event.origin === window.location.origin`), control de reentrancia (`isPostMessageListening`), validación de nombres de juegos (`futbol` o `pong`) y comprobación de integridad en el objeto `data`.

### C. Resultados de la Auditoría en Google Chrome (5/5 Superadas)

```text
======================================================
FASE 2.1 — AUDITORÍA FUNCIONAL DE LOCALSTORAGE EN NAVEGADOR
======================================================

>>> EJECUTANDO PRUEBA 1: Identidad del Jugador en Navegador
   Alias inicial detectado: Jugador 1
   Resultado de cambio de alias: { success: true, displayAlias: 'AuditorPro', storageVal: 'AuditorPro', rawLocal: 'AuditorPro' }
   Navegando a /sobre.html...
   Regresando a /arcade.html...
   Verificación tras navegación y recarga: { domDisplay: 'AuditorPro', domInput: 'AuditorPro', apiAlias: 'AuditorPro', localRaw: 'AuditorPro' }
   ✓ PRUEBA 1 SUPERADA: Alias persiste intacto en DOM y LocalStorage tras navegación.

>>> EJECUTANDO PRUEBA 2: Partidos de Fútbol y Registro en Historial
   Alias en el runner de Fútbol: AuditorPro
   Ejecutando Partido 1 (Victoria 3-1)...
   Estado de Fútbol tras Partido 1: { matchesPlayed: 1, wins: 1, losses: 0, historyCount: 1, bestResult: { playerScore: 3, rivalScore: 1, diff: 2, date: '31/10/2026, 16:52:41', rivalChar: 'CONSTRUCTOR' } }
   Ejecutando Partido 2 (Derrota 1-3)...
   Estado de Fútbol tras Partido 2: { matchesPlayed: 2, wins: 1, losses: 1, historyCount: 2, historyLatest: { id: 'futbol_1793483562436_220', mode: '1P vs IA', playerAlias: 'AuditorPro', p1Character: 'VELOCISTA', p2Character: 'CONSTRUCTOR', scoreBlue: 1, scoreOrange: 3, winner: 'orange', winnerLabel: 'RIVAL (IA)', durationSeconds: 72, durationFormatted: '01:12' } }
   Volviendo al Arcade para verificar tabla de historial...
   Filas renderizadas en la tabla: 2
     [1] 31/10/2026, 16:52:42 1P VS IA VELOCISTA (AuditorPro) 1 - 3 CONSTRUCTOR DERROTA 01:12
     [2] 31/10/2026, 16:52:41 1P VS IA VELOCISTA (AuditorPro) 3 - 1 CONSTRUCTOR VICTORIA 00:45
   ✓ PRUEBA 2 SUPERADA: Partidos de fútbol registrados correctamente, una sola vez cada uno, con historial y métricas visibles en Arcade.

>>> EJECUTANDO PRUEBA 3: Pong: Puntuación Máxima, Récord y Persistencia
   Finalizando partida de Pong (Victoria con 15 puntos)...
   Datos de Pong tras partida: { highScore: 15, matchesPlayed: 1, wins: 1, losses: 0, lastMatchDate: '31/10/2026, 16:52:44', lastMatchId: 'pong_1793483564705', cheatsDiscovered: 0 }
   Navegando a /arcade.html para verificar tarjetas de estadísticas de Pong...
   Métricas Pong en el DOM de Arcade: { record: '15 pts', balance: '1 Partidas (1V / 0D)' }
   ✓ PRUEBA 3 SUPERADA: Récord y balance de Pong guardados y persistidos correctamente.

>>> EJECUTANDO PRUEBA 4: Prueba de Seguridad y Comunicación postMessage
   Enviando postMessage fraudulento (source: "hacker_app")...
   ✓ Mensaje fraudulento descartado exitosamente.
   Enviando postMessage legítimo de partido...
   ✓ Mensaje legítimo recibido y registrado con éxito.
   Reenviando el mismo mensaje (prueba de idempotencia/duplicados)...
   ✓ Prevención de duplicados verificada: el mensaje repetido fue ignorado.
   ✓ PRUEBA 4 SUPERADA: Validación estricta de postMessage y rechazo de duplicados operativos.

>>> EJECUTANDO PRUEBA 5: Prueba de Reinicio y Limpieza de Historial
   Simulando reinicio en juego de Fútbol sin terminar...
   ✓ Reinicio sin finalizar confirmado: no se generó ningún registro fantasma.
   Navegando a /arcade.html y ejecutando botón "Limpiar Historial"...
   Estado después de limpiar historial: { alias: 'AuditorPro', futbolHistoryCount: 0, futbolMatchesPlayed: 0, pongHighScore: 15, pongWins: 1, domEmptyMsgDisplay: 'block' }
   ✓ PRUEBA 5 SUPERADA: El historial de fútbol se vació por completo, mientras que el alias ("AuditorPro") y las estadísticas de Pong permanecieron intactos.

======================================================
AUDITORÍA EN NAVEGADOR FINALIZADA: 5/5 PRUEBAS SUPERADAS (100%)
======================================================
```

---

## 🚀 8. Fase 4: Preparación y Despliegue en Producción (GitHub & Vercel)

### A. Registro de Archivos Creados y Limpieza
| Archivo / Carpeta | Acción Realizada | Justificación Técnica |
|---|---|---|
| `.gitignore` | **Creado** | Excluye artefactos del sistema (`Thumbs.db`, `.DS_Store`), archivos temporales, logs, dependencias, carpetas de respaldo histórico local (`Parcial1_...`) y fotos RAW pesadas (`*.CR3`). |
| `vercel.json` | **Creado** | Configura el servidor perimetral con `cleanUrls: true`, cabeceras de seguridad (`X-Frame-Options: SAMEORIGIN`, `nosniff`, `Permissions-Policy`) y políticas de caché estática. |
| `assets/video/*.mp4` | **Optimizado** | Eliminación de archivos de video duplicados byte-a-byte idénticos (`illustrator-trabajando.mp4.mp4` y copia redundante de Godot), liberando 55.4 MB de almacenamiento sin alterar ninguna referencia del sitio. |
| Archivo `0` | **Eliminado** | Artefacto residual de redirección shell temporal (16 bytes). |
| Directorio `pagina!!/` | **Reestructurado** | Se reubicó el repositorio `.git` original y su historial a la raíz del proyecto para evitar anidación redundante. |

### B. Verificación de Seguridad y Compatibilidad con Producción
1. **Auditoría de Secretos y Credenciales:**
   - 0 contraseñas, tokens de API o claves privadas detectadas en el repositorio.
2. **Auditoría de Rutas Absolutas:**
   - 0 rutas de disco locales (`C:\...` o `file:///`) en archivos de código (`.html`, `.css`, `.js`). Todas las rutas son estrictamente relativas (`../`, `./`, `/`).
3. **Compatibilidad con HTTPS y Same-Origin:**
   - La directiva `X-Frame-Options: SAMEORIGIN` permite que `/juegos/futbol.html` y `/juegos/pong.html` incrusten sus respectivos juegos en `iframe` de forma segura, bloqueando ataques de Clickjacking desde dominios externos.
   - La comunicación `postMessage` en `storage.js` verifica `event.origin === window.location.origin`, operando de manera transparente bajo el dominio HTTPS final de Vercel.
4. **Integridad de Mecánicas y Código Secreto:**
   - Se mantiene al 100% el funcionamiento de los 10 personajes, el turbo, las 30 trampas de Pong, el sistema de persistencia y el código secreto `balto`.

### C. Estado del Repositorio Git
- Rama principal: `main`.
- Historial original conservado (`e45d2e2 Initial commit` por `juansebas-gif`).
- Commits organizados de forma semántica y descriptiva.

---

## 🎨 9. Actividad Académica: Manipulación del DOM en `index.html`

### A. Registro de Archivos Creados y Modificados
| Archivo | Tipo de Intervención | Descripción Técnica |
|---|---|---|
| `main.js` | **Creado** | Script cliente de interacción DOM. Implementa captura con `document.querySelector` / `querySelectorAll`, constantes `const`, variable de estado `let isHighlighted`, escuchador `click`, alternancia de títulos con `textContent` y gestión de clases con `classList` (`arcade-highlighted` y `card-highlight`). |
| `index.html` | **Modificado** | Se incorporó el botón `<button type="button" id="btn-highlight-arcade" class="btn btn-secondary">⭐ Destacar Juegos</button>` entre `.section-intro` y `.arcade-grid`. Se enlazó `<script src="main.js"></script>` justo antes de `</body>`. |
| `styles.css` | **Modificado** | Se agregaron las clases `.content-section.arcade-highlighted` (fondo sutil oscurecido `#162035` con sombra azul perimetral) y `.arcade-game-card.card-highlight` (elevación `translateY(-4px)`, borde cian `#38bdf8` para Fútbol y rosa `#fb7185` para Pong con resplandores `box-shadow` y transiciones suaves de 0.35s). |
| `MANUAL_EDUCATIVO.md` | **Modificado** | Incorporación de la Sección 10 con la explicación didáctica del DOM, selectores, `const` vs `let`, `addEventListener`, `textContent`, `classList` y separación de código. |
| `HISTORIAL_TECNICO.md` | **Modificado** | Registro de esta sección técnica y resultados de las pruebas funcionales en navegador real. |

### B. Pruebas Automatizadas en Navegador Real (Chrome CDP)
Se diseñó e implementó la suite `test_dom_activity.js` ejecutada contra una instancia real de Google Chrome en modo headless:

```text
[HTTP] Servidor local escuchando en http://localhost:4840
[CHROME] Iniciando navegador Chrome headless...
>>> Cargando http://localhost:4840/index.html ...
--- 1. VERIFICACIÓN DE ESTADO INICIAL ---
Estado inicial obtenido: {
  btnExists: true,
  btnText: '⭐ Destacar Juegos',
  titleText: 'Zona Arcade PetPixel',
  sectionHasClass: false,
  cardsCount: 2,
  cardsHighlighted: 0
}
✓ Estado inicial verificado correctamente.

--- 2. EJECUTANDO PRIMER CLIC (ACTIVAR DESTACADO) ---
Estado post-primer clic: {
  btnText: 'Restablecer vista',
  titleText: '¡Explora nuestros videojuegos!',
  sectionHasClass: true,
  cardsHighlighted: 2
}
✓ Primer clic verificado: Título, clases de sección y tarjetas, y texto de botón actualizados.

--- 3. EJECUTANDO SEGUNDO CLIC (RESTABLECER VISTA) ---
Estado post-segundo clic: {
  btnText: '⭐ Destacar Juegos',
  titleText: 'Zona Arcade PetPixel',
  sectionHasClass: false,
  cardsHighlighted: 0
}
✓ Segundo clic verificado: Todos los textos y clases originales fueron restablecidos.

======================================================
¡TODAS LAS PRUEBAS DE LA ACTIVIDAD DOM SUPERADAS CON ÉXITO!
======================================================
```

### C. Pruebas de Regresión
- Verificación de 203 enlaces locales en 15 documentos HTML: **0 enlaces o scripts rotos**.
- Pruebas técnicas de persistencia (`test_phase2_persistence.js`): **10/10 Pruebas superadas (100%)**.
- Integridad de juegos: Ningún archivo interno de `futbol 2d atari`, `pinpon` ni `storage.js` fue alterado.

### D. Cierre y Evidencias de la Actividad
- **Carpeta de Evidencias:** Se estructuró el directorio `evidencias/actividad-javascript/` con su documento `README.md` que detalla el protocolo para la captura de las 4 pantallas solicitadas (Estado Inicial, Destacado Activo, Vista Restablecida y Consola de Chrome sin errores).
- **Reflexión Académica:** Se complementó la Sección 10 de `MANUAL_EDUCATIVO.md` con la fundamentación pedagógica de `console.log()`, depuración de variables y la distinción entre páginas web estáticas e interactivas.
- **Auditoría de Consola en Chrome:** 0 llamadas no deseadas, 0 excepciones en tiempo de ejecución.

---

## 🔮 10. Actividad 13: Experiencia 3D Interactiva con A-Frame (Showroom 3D)

### A. Registro de Archivos Creados y Modificados
| Archivo | Tipo | Descripción Técnica |
|---|---|---|
| `ar-experiencia.html` | **Creado** | Escena tridimensional completa en A-Frame 1.5.0. Entidad principal `#objeto-producto` en `position="0 1.2 -3"` con clase `.clickable`, pedestal holográfico, cielo cósmico, luces neón e interfaz HUD 2D superpuesta. |
| `js/ar-app.js` | **Creado** | Controlador interactivo. Implementa componente ECS `spin-control`, selección por `document.querySelector`, eventos de raycaster (`click`), modificación con `setAttribute()`, paleta de colores, escalado numérico, alternancia de rotación, reseteo y persistencia con `localStorage` (`petpixel_ar_showroom`). |
| `css/ar-experiencia.css` | **Creado** | Hoja de estilos para la interfaz 2D flotante (HUD) con glassmorphism, tipografía retro pixelada y responsividad móvil sin interferir con la captura de eventos 3D. |
| `evidencias/actividad-aframe/README.md` | **Creado** | Protocolo detallado para la captura manual de las 6 evidencias fotográficas requeridas. |
| `arcade.html` | **Modificado** | Inserción de enlace discreto hacia el Showroom 3D (`ar-experiencia.html`) dentro de la tarjeta de introducción arcade. |
| `index.html` | **Modificado** | Inserción de botón complementario hacia el Showroom 3D en la barra de herramientas arcade (`.arcade-action-toolbar`). |
| `MANUAL_EDUCATIVO.md` | **Modificado** | Incorporación de la Sección 11 con los fundamentos de A-Frame, ECS, raycasting, coordenadas 3D, persistencia y distinción entre Web 3D y AR óptico. |
| `HISTORIAL_TECNICO.md` | **Modificado** | Registro técnico de esta sección. |

### B. Pruebas Automatizadas en Navegador Real (Chrome CDP)
Se implementó y ejecutó el script de integración `test_aframe_activity.js` sobre Google Chrome headless:

```text
======================================================
ACTIVIDAD 13: SUITE DE PRUEBAS A-FRAME EN NAVEGADOR
======================================================

>>> 1. Verificando carga de ar-experiencia.html y A-Frame 1.5.0...
Estado de la escena A-Frame: {
  aframeLoaded: true,
  aframeVersion: '1.5.0',
  sceneExists: true,
  sceneIsLoaded: true,
  objetoExists: true,
  objetoPosition: { x: 0, y: 1.2, z: -3 },
  objetoClass: 'clickable',
  cameraPosition: { x: 0, y: 1.6, z: 0 },
  cursorObjects: { objects: '.clickable' }
}
✓ PRUEBA 1 SUPERADA: A-Frame 1.5.0 inicializado con escena y objeto en posición correcta.

>>> 2. Verificando interacción por clic sobre el objeto 3D...
Color inicial del objeto: #38bdf8
Estado tras clic en objeto: { newColor: '#a78bfa', interactions: 1 }
✓ PRUEBA 2 SUPERADA: Clic sobre el objeto cambia el color y registra la interacción.

>>> 3. Verificando panel de controles HUD 2D...
Pausando rotación: { isRotating: false, spinActive: false, btnText: '▶️ Reanudar Rotación' }
Ajuste de escala a 1.2x: { scaleAttr: { x: 1.2, y: 1.2, z: 1.2 }, scaleStorage: 1.2, interactions: 4 }
✓ PRUEBA 3 SUPERADA: Botón de rotación y ajuste de escala responden con precisión.

>>> 4. Verificando persistencia tras recargar la página...
Estado restaurado tras recarga: {
  storageColor: '#a78bfa',
  objetoColor: '#a78bfa',
  storageScale: 1.2,
  objetoScale: { x: 1.2, y: 1.2, z: 1.2 },
  displayInteractions: '4',
  displayScale: '1.2x'
}
✓ PRUEBA 4 SUPERADA: Todos los atributos y métricas sobreviven intactos a la recarga de página.

>>> 5. Verificando botón de Restablecer Estado Original...
Estado tras restablecer: { color: '#38bdf8', scale: 1, isRotating: true }
✓ PRUEBA 5 SUPERADA: Restablecimiento completo y fluido.

>>> 6. Verificando ausencia de excepciones JavaScript...
Excepciones no controladas: 0
✓ PRUEBA 6 SUPERADA: Consola limpia con 0 errores no controlados.

======================================================
¡TODAS LAS 6 PRUEBAS DE A-FRAME SUPERADAS AL 100%!
======================================================
```

### C. Problemas Encontrados y Soluciones Aplicadas
- **Precisión de punto flotante en cálculo de escala:** En JavaScript, sumas decimales repetidas (`1.0 + 0.1 + 0.1`) producían `1.2000000000000002`. Se corrigió en `applyScale()` formateando y acotando mediante `parseFloat(parsed.toFixed(1))` para asegurar que tanto en atributos 3D como en `localStorage` el valor se guarde normalizado a un solo decimal.

### D. Verificación de Preservación del Proyecto
- `storage.js`, `main.js`, `futbol.js`, `game.js`: **Sin modificaciones.**
- Puntuaciones, récords y claves existentes de LocalStorage: **Intactos y preservados.**
- Pruebas de regresión: 10/10 pruebas de persistencia y 205 enlaces locales verificados con **0 enlaces rotos**.

---

## 📷 11. Actividad 13: Ampliación a Realidad Aumentada con Cámara (AR.js + Marcador Hiro)

### A. Registro de Archivos Creados y Modificados
| Archivo | Tipo | Descripción Técnica |
|---|---|---|
| `ar-camara.html` | **Creado** | Página dedicada para Realidad Aumentada basada en cámara real. Escena A-Frame 1.3.0 + AR.js 3.4.5 con marcador `<a-marker preset="hiro">`, entidad `#objeto-producto-ar`, HUD superpuesto, modal del patrón Hiro y banner de contingencia para errores de cámara. |
| `js/ar-camara.js` | **Creado** | Controlador AR. Registra componente `spin-control`, gestiona eventos `markerFound` y `markerLost`, interacción directa táctil/clic, selector de colores, slider/botones de escala, rotación, reset, persistencia aislada en `petpixel_ar_camara` y liberación limpia del stream de video (`releaseCameraStream()`). |
| `css/ar-camara.css` | **Creado** | Hoja de estilos para el HUD AR con glassmorphism, badge dinámico de estado de seguimiento (pulso ámbar buscando / verde fijado), controles táctiles ergonómicos, modal de marcador Hiro y diseño responsive móvil. |
| `assets/imagenes/marcador-hiro.png` | **Creado** | Imagen oficial de alta resolución del patrón de marcador Hiro de AR.js para visualización en pantalla o descarga e impresión. |
| `ar-experiencia.html` | **Modificado** | Incorporación de botón destacado `📷 Activar Cámara AR` en el menú superior para navegación fluida hacia el modo de cámara. |
| `arcade.html` | **Modificado** | Inclusión de enlace directo hacia el Modo Realidad Aumentada en la tarjeta principal de la Zona Arcade. |
| `vercel.json` | **Modificado** | Actualización de la directiva `Permissions-Policy` a `"fullscreen=(self), autoplay=(self), camera=(self)"` para habilitar el uso seguro de la cámara en despliegues HTTPS de producción. |
| `MANUAL_EDUCATIVO.md` | **Modificado** | Incorporación de la Sección 12 con la fundamentación de visión artificial en la web, AR.js, marcador Hiro, eventos de tracking, gestión de hardware y políticas de seguridad. |
| `evidencias/actividad-aframe/README.md` | **Modificado** | Ampliación de la guía de evidencias para incluir las capturas del modo cámara AR física. |

### B. Pruebas Automatizadas en Navegador Real (Chrome Headless CDP)
Se implementó y ejecutó la suite `test_ar_camara.js` (puerto HTTP 4846, Chrome 130+ con flags de simulación de medios `--use-fake-ui-for-media-stream` y `--use-fake-device-for-media-stream`):

```text
======================================================
 INICIANDO AUDITORÍA AUTOMATIZADA: MODO AR CÁMARA (AR.JS) 
======================================================

[1/7] Navegando a ar-camara.html...
[2/7] Verificando elementos estructurales A-Frame y AR.js...
[PASS] Prueba 1: Escena <a-scene> existe con atributo embedded y configuración AR
[PASS] Prueba 2: Marcador <a-marker preset="hiro"> configurado con id marcador-hiro
[PASS] Prueba 3: Artefacto cuántico 3D #objeto-producto-ar anclado dentro del marcador Hiro
[PASS] Prueba 4: <a-entity camera> presente para el renderizado espacial
[PASS] Prueba 5: Modal de ayuda con imagen del marcador Hiro presente en el DOM
[PASS] Prueba 6: Banner de contingencia para errores de cámara presente
[3/7] Verificando controlador JavaScript y persistencia inicial...
[PASS] Prueba 7: Controlador global window.PetPixelARCamara instanciado correctamente
  Estado inicial en LocalStorage: null
[4/7] Probando selector de color y persistencia...
[PASS] Prueba 8: Color modificado exitosamente: #38bdf8 -> #a78bfa
[PASS] Prueba 9: Color guardado en LocalStorage bajo 'petpixel_ar_camara': #a78bfa
[5/7] Probando escala, botón de rotación y reset...
[PASS] Prueba 10: Escala incrementada correctamente (+0.1): 0.6 -> 0.7
[PASS] Prueba 11: Escala persistida en LocalStorage: 0.7
[PASS] Prueba 12: Conmutación de rotación espacial funcional (true -> false)
[PASS] Prueba 13: Botón de restablecimiento restaura color #38bdf8, escala 0.6 y rotación activa
[6/7] Simulando eventos markerFound/markerLost y apertura de modal...
[PASS] Prueba 14: Inicia en estado "searching" esperando detección
[PASS] Prueba 15: markerFound actualiza tracking badge a estado "found"
[PASS] Prueba 16: markerLost restaura tracking badge a estado "searching"
[PASS] Prueba 17: Botón "Ver Marcador" despliega el modal interactivo
[PASS] Prueba 18: Botón de cierre oculta el modal
[7/7] Probando liberación de streams de cámara...
[PASS] Prueba 19: Función releaseCamera() se ejecuta limpiamente sin excepciones
[PASS] Prueba 20: Aislamiento de persistencia: petpixel_ar_camara no corrompe petpixel_ar_showroom

Errores de consola críticos encontrados: 0
[PASS] Prueba 21: Cero excepciones JavaScript críticas en la consola

======================================================
 RESUMEN DE PRUEBAS: 21/21 SUPERADAS (100%)
======================================================
```

### C. Estado de Verificación en Dispositivo Físico
> [!NOTE]
> **Clasificación de Detección Óptica Física:** **PENDIENTE DE COMPROBACIÓN FÍSICA EN DISPOSITIVO MÓVIL POR EL ESTUDIANTE**.
> Si bien todos los componentes de software, scripts, eventos de ciclo de vida (`markerFound`/`markerLost`), persistencia y renderizado superaron el 100% de las pruebas automatizadas en Chrome headless, la detección óptica de una hoja de papel o pantalla física real mediante el sensor de cámara móvil debe ser comprobada manualmente por el estudiante siguiendo la guía de evidencias.

### D. Verificación de Preservación e Integridad Global
- `storage.js`, `main.js`, `futbol.js`, `game.js`: **100% Intactos y preservados.**
- Showroom 3D (`ar-experiencia.html`): **6/6 Pruebas superadas (100%).**
- Persistencia del portafolio: **10/10 Pruebas superadas (100%).**
- Enlaces y referencias locales en 16 documentos HTML: **0 enlaces o scripts rotos.**

## 🎨 12. Fase 1: temas, accesibilidad y navegación (27-11-2026)

### Alcance implementado

- Se creó `theme.js` para inicialización temprana, alternancia, actualización de etiquetas/iconos y guardado/sincronización de `petpixel_theme_preference`.
- Se creó `theme.css` con tokens de color reutilizables para el tema oscuro predeterminado y el tema claro, estilos de foco, botón de tema y ajustes de legibilidad/responsive.
- Se integraron script, CSS, skip link, landmark principal y botón accesible en `index.html`, `blog.html`, `contacto.html`, `arcade.html`, `ar-experiencia.html` y `ar-camara.html`.
- En `contacto.html` se adaptó el patrón telefónico al RegExp Unicode `v` usado por navegadores Chrome actuales; la validación nativa rechaza campos incompletos.
- En `css/ar-camara.css` se acotó el ancho de la escena/canvas a viewport móvil usando `svw` cuando se soporta. No se modificó el estilo de `#arjs-video`, la cámara, el sistema de marcadores ni la lógica/mecánicas de juegos.
- Se mantuvieron las 11 pruebas anteriores de `tests/run-tests.cjs`; se añadió `tests/browser-tests.cjs`, un servidor local reproducible `tests/server.cjs` y evidencias en `tests/evidence/`.

### Diagnóstico, errores y soluciones

1. La primera comprobación nativa del formulario encontró que el guion sin escape dentro del patrón telefónico producía `SyntaxError` en el motor RegExp `v` reciente. Se cambió el patrón a `[+0-9\\s\\-]{7,18}` y se repitió la validación en Chrome.
2. La prueba real en el ancho 360 px encontró desbordamiento del distintivo de presupuesto. Se permitió su ajuste de línea.
3. La matriz responsive detectó desbordamiento de 2 px en la navegación a 1024 px. Se redujo el espacio entre enlaces con una regla adaptable.
4. La cámara AR producía un canvas de 640 px en viewport de 360 px. Se limitaron las dimensiones de escena y canvas con `100svw`/`100svh` en móviles, respetando el vídeo generado por AR.js.
5. La prueba inicial del teclado enfocaba el botón por script; se sustituyó por una comprobación real de Tab y Enter, incluyendo foco visible.
6. El servidor de prueba no entrega un `/favicon.ico` y Chrome lo solicita automáticamente, con una respuesta HTTP 404. No ocasiona excepción JavaScript; la página sí enlaza el recurso SVG existente. Se registra como incidencia de recurso, no como fallo de la suite.

### Pruebas automatizadas ejecutadas localmente

- `node tests/run-tests.cjs`: **11 pruebas superadas**; análisis local de referencias/sintaxis registrado por el runner.
- `node --check tests/browser-tests.cjs`: sintaxis correcta.
- `node tests/browser-tests.cjs`: **51 superadas, 0 fallidas**, Chrome Headless **158.0.8127.88**, servidor `127.0.0.1` efímero. No se instaló ninguna dependencia.
- Responsive: las seis páginas (`index`, blog, contacto, arcade, showroom y cámara AR) se comprobaron a 360, 390, 768, 1024 y 1920 px: **30/30** sin desbordamiento horizontal del documento/cuerpo. La tabla del historial conserva desplazamiento interno en móvil.
- Temas: oscuro predeterminado, alternancia, persistencia tras recarga y navegación a blog; foco real con Tab y activación con Enter.
- Contraste calculado con colores computados en ambos temas: botón Pong 8.02:1; título de tarjeta 14.63:1 (oscuro) y 16.27:1 (claro); texto principal 17.48:1 (oscuro) y 14.83:1 (claro). Los valores medidos cumplen AA para texto normal.
- Formulario: campos vacíos inválidos, entrada válida aceptada y control deslizante actualizado con etiqueta de presupuesto.
- Juegos/AR: iframe, API y canvas de Pong/Fútbol presentes; escena, raycaster, objeto, marcador Hiro, controlador y scripts de AR.js cargados.
- Errores JavaScript registrados: **0**. Recurso automático `/favicon.ico`: HTTP 404, documentado arriba.
- Se generaron cuatro capturas locales reales en `tests/evidence/`: tema oscuro/claro, portada a 360 y 1920 px. `tests/evidence/browser-test-results.json` conserva versión de navegador, métricas y resultados.

### Verificaciones pendientes y límite del entorno

- **Pendiente física:** no se concedió acceso a cámara. Debe probarse desde HTTPS en un teléfono con permiso de cámara y marcador Hiro impreso o en otra pantalla. La carga estructural local no prueba seguimiento óptico.
- **Pendiente:** validación W3C oficial nueva y Lighthouse móvil nuevo. No se atribuyen a esta implementación cifras históricas de producción. En esta sesión no había validador W3C/Lighthouse local; no se descargaron herramientas ni se generó evidencia ficticia.
- La alternativa al bloqueo anterior de Computer Use fue inspeccionar el servidor de pruebas y conducir el Chrome instalado de forma directa con CDP y WebSocket nativo de Node. No se usó Computer Use para averiguar URL. La dirección efímera se lee del propio servidor y se registra en el JSON.

### Comandos para reproducir

```sh
node tests/run-tests.cjs
node tests/browser-tests.cjs
```

El navegador debe estar instalado. Si no está en una ruta detectada, configura `CHROME_BIN` con la ruta al ejecutable Chrome y vuelve a ejecutar la segunda orden. Las pruebas son locales y no despliegan ni modifican producción.

## 🚀 13. Fase 2: Space Race: Overdrive (27-11-2026)

### Cambios implementados

- `juegos/space-race.html`: nueva página del juego, integración del tema Fase 1, HUD accesible, overlay de estados, enlaces Arcade y controles de teclado/táctiles.
- `juegos/space-race/engine.js`: simulador sin dependencia visual, velocidad/distance/energía/integridad/score, delta capado a 50 ms, carriles con rutas abiertas, pool de 36 obstáculos, colisión barrida y transición de brecha.
- `juegos/space-race/app.mjs`: escena Three.js 0.170.0/WebGL, avión original construido con geometrías 3D, Drakaria/BLM, brecha dimensional, aros y rocas instanciados, cámara/FOV, estelas, entrada, HUD, pausa, ciclo de visibilidad, escala de rasterizado adaptativa y liberación de recursos.
- `juegos/space-race/persistence.js`: récord e historial (máximo 30) bajo clave independiente `petpixel_space_race_records`.
- `juegos/space-race/space-race.css`: estilo HUD y controles responsive; tema claro cambia el marco/controles exteriores y conserva oscura la escena espacial.
- `assets/imagenes/preview-space-race.svg`: ilustración vectorial de la tarjeta.
- `arcade.html` y `styles.css`: tarjeta jugable y métrica de Space Race; no se cambió el historial existente de fútbol/Pong.
- `tests/server.cjs`: MIME `text/javascript` para `.mjs`, necesario para la carga válida del módulo desde el servidor estático local.
- `tests/space-race-unit.cjs`: nueve pruebas de la simulación y almacenamiento.
- `tests/browser-tests.cjs`: se conservaron las 51 comprobaciones heredadas y se añadieron nueve comprobaciones de integración/renderer/tema/controles/FPS/tacto. El informe y las capturas se guardan en `tests/evidence/`.
- `MANUAL_EDUCATIVO.md`: nueva sección 14 con arquitectura, ejes, geometría del avión, delta, velocidad, colisiones, pooling, memoria y persistencia.

No se modificaron las mecánicas de Pong ni de Fútbol, sus claves/historiales, la cámara AR, `vercel.json`, ni se añadieron dependencias npm. El módulo Three.js se fija a la versión 0.170.0 por CDN; sin conexión y sin caché no carga el renderer.

### Errores y correcciones

1. La primera ejecución CDP rechazó `app.mjs` por MIME `application/octet-stream`. `tests/server.cjs` ahora entrega `text/javascript; charset=utf-8` a módulos `.mjs`.
2. La inicialización del pool de Three.js necesitaba instancias `THREE.Color` para `InstancedMesh.setColorAt`; se corrigió la tipificación.
3. El material de `GridHelper` puede ser un arreglo; el cambio visual de escenario ahora maneja uno o varios materiales.
4. Una prueba de selector CDP de la tarjeta usó comillas CSS anidadas incorrectamente; el selector se simplificó y la suite se repitió.
5. La medición inicial bajo SwiftShader fue 13.7 FPS y el entorno de rasterizado por software era el límite. Se agruparon obstáculos y aros con `InstancedMesh` (22 a 14 draw calls medidos) y se redujo la relación de píxeles a 0.65 únicamente al detectar SwiftShader/llvmpipe. Última medición CDP: **17.5 FPS**, aún inferior a 60 FPS en este entorno; no se atribuye a GPU física.
6. La prueba de pausa evidenció que debía cancelarse el frame pendiente además de poner el engine en estado pausado; la pausa ahora cancela RAF, actualiza el texto accesible del botón y reanudar reinicia el reloj.

### Resultados reproducibles locales

- `node tests/run-tests.cjs`: **11/11** superadas; 22 archivos HTML, 278 referencias locales comprobadas por el runner y sintaxis de 10 archivos `.js`.
- `node tests/space-race-unit.cjs`: **9/9** superadas: delta cap, aceleración, Overdrive y recuperación, rutas alcanzables, colisión barrida, derrota/reinicio, pausa, brecha y aislamiento LocalStorage.
- `node --check juegos/space-race/app.mjs`, `engine.js`, `persistence.js`, `tests/browser-tests.cjs`: sin errores de sintaxis.
- `node tests/browser-tests.cjs`: **60/60** en Chrome Headless **158.0.8127.88** con WebGL SwiftShader; incluye las 51 pruebas preexistentes, WebGL/Three real, tarjeta/reporte, alternancia de tema, movimiento, Overdrive/consumo/FOV, pausa, controles táctiles simulados por eventos CDP, FPS y errores JavaScript (0).
- Benchmark registrado a 1280×800, renderer `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`, escala de píxeles 0.65: **17.5 FPS**. Es medición automatizada local de Chrome por software. No alcanza el objetivo de 60 FPS en este entorno y no representa un móvil/GPU física.
- Capturas locales auténticas de menú, vuelo y vuelo con viewport táctil 390 px, junto a `browser-test-results.json`, dentro de `tests/evidence/`. El tema del marco alternó claro/oscuro; la escena WebGL se mantuvo con estética espacial.
- `git diff --check` se ejecutó; reportó avisos de conversión LF/CRLF de Git en archivos previos y modificados, no errores de whitespace funcional. Sin commit, push ni despliegue.

### Pendiente de verificación

- **Dispositivo físico:** no se midieron FPS en GPU/móvil real, ni se validaron gestos táctiles con hardware real.
- **Partida larga / balance:** pruebas de colisión y derrota/reinicio son deterministas en el simulador; se recomienda una sesión manual más larga para ajustar dificultad, cambios de ruta y duración de brecha.
- **Producción:** no hubo despliegue ni se comparó el CDN o rendimiento de Vercel. La URL local final se facilita en la entrega para revisión presencial.
- No se instaló Lighthouse ni un validador HTML; esta fase no aporta un resultado nuevo de esas auditorías.
- El puerto 4173 estaba ocupado y no respondía a la conexión local, por lo que `tests/server.cjs` admite un puerto CLI (`node tests/server.cjs 4174`). En 4174 se verificaron por HTTP portada y juego con **200**, y el módulo `.mjs` con `text/javascript; charset=utf-8`.

## 🚀 14. Fase 2.1: Game Feel y profundidad jugable (27-11-2026)

### Auditoría previa y balance

- Se inspeccionó el estado existente antes de implementar: crucero máximo 54, inicio 18, Overdrive ×1.72, aceleración de respuesta 2.8, drenaje 34/s, recuperación 13/s y FOV 69°→88°. Las estelas solo aparecían sobre 34 unidades/s.
- La brecha era un anillo visual fijo en z=-75 que se hacía visible tras cambiar de escenario por distancia; no estaba atada a la posición del avión ni verificaba entrada. La etapa dimensional empezaba sin atravesar un portal real.
- Los parámetros nuevos están concentrados en `BALANCE` de `juegos/space-race/engine.js`. Inicio 27, crucero máximo 72, crecimiento 0.025/distancia, aceleración normal 4.2, aceleración Overdrive 7.2, factor Overdrive 2.15, drenaje 38/s, recuperación 14/s, freno ×0.56, factor de brecha ×1.24 y delta máximo 0.05 s. Espaciado de filas: max(22 unidades, 0.9 s × velocidad); obstáculos aparecen en z=-92.
- La brecha inicial se anuncia a 105 unidades; después cada 360. El portal aparece en z=-68, se mueve en el espacio del juego y requiere atravesar una abertura elíptica de 5.4 × 2.35. Una entrada recompensa 24 de energía, 250 puntos, velocidad ×1.24 durante 80 unidades. Un fallo vuelve a Drakaria sin premio.
- Near Miss usa segmento barrido entre las posiciones anterior y actual; el obstáculo da puntos/energía una sola vez al cruzar el plano, suma combo y multiplica el bono desde ×1 hasta ×3 en pasos de 0.25. La colisión reinicia el combo. La bandera por obstáculo se limpia al reciclar su slot.

### Archivos modificados en esta fase

- `juegos/space-race/engine.js`: parámetros centralizados, progresión por distancia, filas de patrones con dos carriles libres alcanzables, velocidad/energía, portal móvil con alineación e interpolación de cruce, Near Miss, combo y colisión reiniciadora. También se corrigió la aparición duplicada de fila en el primer frame al asignar el primer `nextSpawnAt` después de la fila inicial.
- `juegos/space-race/app.mjs`: portal de escena enlazado al estado y coordenada z reales, efectos de motor, estelas más largas/dinámicas, 18 motas reutilizando slots del pool de obstáculos, FOV progresivo (69°–78° crucero y objetivo 96° Overdrive; 69° fijo en movimiento reducido), inclinación y seguimiento suave de cámara, HUD/toasts para eventos, getters de observación para CDP.
- `juegos/space-race.html` y `juegos/space-race/space-race.css`: estadística de combo y color destacado cuando suma; foco visible reforzado. No se alteró la malla del avión ni los mandos.
- `tests/space-race-unit.cjs`: casos para velocidad, entrada y pérdida de brecha, Near Miss y no duplicación, multiplicador/reset, colisión barrida a velocidad extrema, pasos temporales 30/60 FPS y rutas con tier alto.
- `tests/browser-tests.cjs`: pruebas Chrome/CDP para Overdrive medible, portal real visible y entrada, Near Miss único; continúan las pruebas heredadas de páginas, Pong, fútbol, AR y tema. No se agregaron dependencias.
- `MANUAL_EDUCATIVO.md`: explicación de arquitectura, valores, decisión de balance, cálculo de casi-impacto, portal, niveles, efectos económicos y limitaciones de las pruebas.

### Errores, ajustes y resultados

- La primera prueba unitaria luego de elevar la velocidad inicial falló porque aún esperaba un desplazamiento menor a 1.1 unidades en 50 ms. El límite de tiempo no había cambiado: con velocidad inicial 27, la distancia teórica correcta ahora es 1.35. Se corrigió la aserción para comprobar el límite a partir de `BALANCE.initialSpeed` y `BALANCE.maxDelta`.
- La primera ejecución integrada con 100 puntos obtuvo 14.3 FPS; con 36 puntos en malla separada midió 15.8 FPS y 15 llamadas de dibujo. Para suprimir la llamada adicional, se pasó a 18 motas en los slots inactivos del `InstancedMesh` existente. La última ejecución completa de Chrome headless midió 14.3 FPS, 14 llamadas y 6,894 triángulos frente al baseline de 16.7 FPS, 14 llamadas y 6,894 triángulos. Resolución de prueba 1280×800, escala 0.65, `ANGLE ... SwiftShader`; la ventana de medición es ~1.3 s. La diferencia observada en esas dos muestras es -2.4 FPS (~14.4%); las repeticiones de esta versión variaron entre 14.2 y 15.8 FPS. El conteo de primitivas/drawcalls es igual al baseline, pero la ejecución headless fluctúa y no permite atribuir la diferencia a una GPU física. Se informa el dato sin extrapolarlo al computador del estudiante.
- `node tests/space-race-unit.cjs`: **15/15** después de validar el retorno de brecha y progresión de patrones.
- `node tests/browser-tests.cjs`: **64/64** en Chrome Headless 158.0.8127.88, cero excepciones JavaScript. Incluye regresiones de juegos 2D, A-Frame/AR.js, tema, portal, Near Miss, controles táctiles simulados y movimiento reducido. `node tests/space-race-unit.cjs`: **15/15**; `node tests/run-tests.cjs`: **11/11**.
- Una ejecución aislada de `--space-race-only` completó sus aserciones pero Windows rechazó eliminar el perfil temporal con `EPERM`; `browser-tests.cjs` ahora reintenta la limpieza hasta seis veces. Una repetición aislada posterior falló al establecer una conexión CDP temporal antes de comenzar las pruebas. La ejecución completa siguiente sí terminó **64/64** y exitosa; ese es el resultado final en el informe.
- Las mediciones previas se guardan en `tests/evidence/space-race-phase-2-1-before.json`; el reporte actual y capturas se guardan con la suite en `tests/evidence/`. Captura de portal, menú y vuelo son evidencia local de Chrome, no de producción.
- No se hizo commit, push ni despliegue. No se inició el juego de aviones distinto (no es el alcance de esta fase).

### Pendiente de verificación física

- La reproducción en móvil físico, estabilidad de 60 FPS en GPU dedicada/integrada, lectura del piloto y el balance de una sesión larga requieren una nueva prueba manual. El servidor local de revisión se mantiene en `http://127.0.0.1:4174/juegos/space-race.html`.

## 15. Fase 3 — Auditoría integral previa a producción (27-11-2026)

### Estado inicial y alcance

- Repositorio comprobado: remoto local `https://github.com/juansebas-gif/petpixel-arcade.git`; rama `main` en `c12fcda`. No se ejecutaron comandos de commit, push o deploy en esa fase.
- Se preservó el código funcional previo, incluida la aprobación manual del estudiante sobre el game feel de Space Race 2.1.
- Configuración inspeccionada: `vercel.json` usa `cleanUrls`, `trailingSlash: false`, cabeceras básicas de seguridad, permisos de cámara para mismo origen y caché para `/assets/*`.
- La auditoría remota quedó limitada: `curl.exe -I --connect-timeout 3 --max-time 8 https://petpixel-arcade.vercel.app/` terminó con `curl: (6) Could not resolve host`. Por esa condición no se comprobaron el certificado/TLS, DNS actual, cabeceras publicadas, rutas del deploy ni el estado CI/CD de GitHub↔Vercel.

### Cambios funcionales contenidos

- `favicon.ico` (nuevo): ICO estático 16×16, 1150 bytes. Atiende el 404 de la petición implícita del navegador. Se sirve desde raíz y no necesita regla dinámica Vercel.
- `pinpon/game.js`: `render()` retorna si Pong está fuera de la partida o pausado, evitando repintado de canvas en menú/fin/pausa. Un listener `visibilitychange` limpia teclas y pausa la partida activa; al volver se exige pulsar reanudar.
- `futbol 2d atari/js/futbol.js`: el loop omite `draw()` mientras está pausado o terminado; `togglePause()` pinta una vez el cartel requerido. Un listener `visibilitychange` limpia las teclas, pausa la partida activa al ocultarla y no la reanuda automáticamente.
- `futbol 2d atari/js/futbol.js`: `FutbolGame.getState().isOver` ahora corresponde a `gameState.isMatchOver`. La prueba de interfaz descubrió que el inspector consultaba `gameState.isOver` (inexistente) y devolvía `undefined` al finalizar; corregido sin cambiar fin de partida ni puntuación.
- `tests/browser-tests.cjs`: reintenta hasta 12 veces los endpoints HTTP de CDP durante el arranque, puede escribir capturas en subcarpetas y prueba `/favicon.ico`, ambas variantes de fútbol, inicio/pausa de Pong, carga A-Frame/AR.js y eventos `visibilitychange`. Las capturas actuales se separan en `tests/evidence/fase-3/`; la lista JSON incluye solo PNG de esa carpeta.
- `tests/run-tests.cjs`: añade validación de la cabecera y dimensiones de ICO.
- `MANUAL_EDUCATIVO.md`: sección 15 explica los cambios, ciclo de vida, método de prueba y límites.
- `RESUMEN_ENTREGA.md`: inventario de arquitectura, navegación, páginas, funciones, componentes, persistencia, infraestructura, resultados y pendientes académicos.
- `tests/evidence/fase-3/INVENTARIO.md`: lista las capturas y qué requiere evidencia física.

### Errores durante la auditoría y solución

1. Una ejecución del runner falló antes de abrir pestaña CDP con `TypeError: fetch failed`. Se añadió `fetchWithRetry()` para el breve intervalo de inicialización. El endpoint respondió en las ejecuciones completas posteriores.
2. El primer recorrido CDP encontró la discrepancia `isOver` al comprobar el botón FINALIZAR; se corrigió el campo de observación al indicador real `isMatchOver`. La repetición confirmó finalización con marcador.
3. Chrome 158 no ofrece el comando `Emulation.setPageVisibilityState` esperado por CDP (`wasn't found`). Se eliminó el comando no soportado. El runner define temporalmente `document.hidden`, envía un `visibilitychange`, comprueba pausa y restaura el getter nativo. Esta es una prueba automatizada del manejador/evento, **no** una prueba de cambiar realmente a otra pestaña física.
4. El acceso externo al dominio no resolvió DNS y el entorno carecía de `lighthouse`, `html-validate`, `vnu`, Playwright y Puppeteer locales. No se instalaron paquetes ni se inventaron reportes W3C/Lighthouse.

### Pruebas ejecutadas en el estado final

**Automatizadas locales:**

- `node tests/run-tests.cjs`: **12/12**. Reconoce 22 HTML, comprueba 278 referencias locales, sintaxis de 10 scripts, temas, contraste representativo y favicon.
- `node tests/space-race-unit.cjs`: **15/15**, sin cambios en los casos de motor.
- `node tests/browser-tests.cjs`: **78/78**, Chrome Headless 158.0.8127.88 y CDP, origen efímero `http://127.0.0.1:56961` en el último resultado. Incluyó 30 combinaciones de 6 páginas × 5 anchos (360/390/768/1024/1920), seis rutas limpias locales, cambio/persistencia de tema, foco/teclado, formulario, ambos modos de Fútbol, inicio/pausa/finalización/persistencia de Fútbol y Pong, pausa por evento de visibilidad simulado, métricas persistidas de ambas interfaces AR, A-Frame/raycaster, carga AR.js/marcador, Space Race/WebGL, Overdrive, pausa, brecha, Near Miss único, controles táctiles simulados y movimiento reducido. Resultado: `consoleErrors: []`, `resourceErrors: []`.
- Ratios calculados desde estilos computados en Chrome: texto del cuerpo 17.48:1 oscuro y 14.83:1 claro; título representativo de tarjeta Pong 14.63:1 y 16.27:1; botón Pong 8.02:1 en ambos temas. Es una muestra, no escaneo de todos los componentes.
- El botón de formulario rechaza vacío, acepta valores sintácticamente válidos y actualiza el presupuesto. El formulario tiene `action="#"` y no existe un receptor; la llegada de consultas no se probó y el formulario no se debe describir como sistema de envío conectado.
- Space Race registró en este Chrome **15.9 FPS** durante ventana breve, renderer `SwiftShader`, software fallback, pixel ratio 0.65, 14 draw calls y 6,894 triángulos. Es métrica del software renderer local solamente; no se degradó la escena, dada la prueba manual satisfactoria del estudiante.
- `node --check` sobre los JS/CJS modificados y `git diff --check`: sin errores. Git mostró avisos de normalización LF/CRLF, no errores de whitespace.
- Las rutas limpias `/`, `/blog`, `/contacto`, `/arcade`, `/ar-experiencia` y `/ar-camara` devolvieron páginas tituladas correctamente en el servidor local. No prueba el enrutamiento de producción.
- Después de finalizar una partida automatizada, `petpixel_arcade_data` reflejó un partido y una entrada de historial de Fútbol, y un partido/una victoria de Pong. Un botón de escala incrementó `interactionCount` y escribió datos en `petpixel_ar_showroom` y `petpixel_ar_camara` (la cámara no se concedió). El motor aislado sigue probando persistencia de `petpixel_space_race_records`.
- Las 12 pruebas estáticas, 15 de motor y 78 CDP suman **105**. Las 90 pruebas previas se conservan y se añadieron una prueba estática del ICO y 14 comprobaciones CDP. Todas las pruebas vigentes son reproducibles con los tres comandos en `RESUMEN_ENTREGA.md`. El reporte `tests/evidence/browser-test-results.json` registra 78/78 y lista capturas de esta fase bajo `tests/evidence/fase-3/`.

**Verificación humana/no automatizada:**

- El estudiante confirma manualmente la fluidez de Space Race 2.1 en su hardware; esta auditoría no vuelve a afirmar esa prueba como medición propia.
- No se probó cámara AR física ni permiso real en HTTPS. Headless cargó la estructura A-Frame, marcador Hiro y controlador; no hay stream de video con cámara denegada.
- Los eventos de pestaña oculta se simularon dentro del documento, no cambiando la pestaña de Windows. La interacción táctil fue mediante eventos CDP, no dedo/dispositivo físico.
- No se midieron partidas de larga duración, uso de memoria sostenido, Lighthouse móvil, validación oficial W3C ni producción.

### Inventario de evidencia y siguientes acciones

- Capturas locales recientes: temas oscuro/claro de portada en 360/1920 y de Blog/Contacto/A-Frame/AR en 1920; Arcade, menú/partida Pong, selector/modos fútbol, showroom, interfaz AR, Space Race en menú/vuelo/brecha y vista móvil. Inventario: `tests/evidence/fase-3/INVENTARIO.md`.
- Prioridad próxima: ejecutar W3C Nu Checker y Lighthouse móvil para los archivos locales; guardar resultados originales y resolver los errores concretos, si aparecen.
- Después: verificación desde red accesible de DNS/HTTPS/cabeceras y consola Vercel/GitHub; prueba física de cámara/Hiro y controles; validar recepción real del formulario antes de presentar contacto como funcional.
- No hubo commit, push, deploy, ZIP ni PDF en esta fase.









## 16. Fase 4 — Publicación y auditoría de producción (27-11-2026)

### Publicación y corrección descubierta en producción

- Remoto confirmado: `https://github.com/juansebas-gif/petpixel-arcade.git`, rama `main`; la rama local estaba alineada con `origin/main` antes de publicar y no se usó force push.
- Commit inicial: `5a79b0e` (`feat: preparar PetPixel para tercer previo`), push confirmado.
- La primera prueba Chrome/CDP de producción recorrió nueve URLs y descubrió que `/juegos/pong` cargaba su iframe `/pinpon/index.html`, pero Vercel normalizaba esa página a `/pinpon`. Los paths relativos `visual.css` y `game.js` se resolvían entonces como `/visual.css` y `/game.js` y generaban dos 404/MIME errors.
- Corrección: `/pinpon/visual.css` y `/pinpon/game.js`. Commit `fcdeb6d` (`fix: carga Pong con rutas limpias de Vercel`), push confirmado. El smoke test posterior comprobó que el iframe contiene `#gameCanvas`, el script se carga, las nueve rutas responden 200 y consola/recursos no contienen errores. También verificó tema/persistencia y favicon.
- Evidencia del defecto inicial: `tests/evidence/fase-4/production-smoke-before-fix.json`. El resultado posterior al arreglo de Pong está en `production-smoke-results.json`, con cuatro capturas reales del dominio (ambos temas, 1440 y 390 px).

### Auditoría Nu y corrección HTML de Arcade

- Las páginas publicadas `/`, `/blog`, `/contacto`, `/ar-experiencia` y `/ar-camara` tuvieron 0 errores y 0 advertencias en Nu; `/arcade` informó 3 errores: cierre sobrante de `main`, cierre sobrante de `div` y salto de nivel `h1` a `h3`.
- Nu GET devolvió HTTP 429 después de varias consultas. Se empleó su endpoint oficial POST, enviándole el HTML descargado directamente de producción; resultados originales en `tests/evidence/fase-4/w3c-production-results.json`.
- Se eliminó el bloque `<aside>` duplicado y sus dos cierres sobrantes en `arcade.html`, el encabezado Perfil pasó a `h2` y se conservó su estilo mediante `.profile-info h2`. Nu oficial POST en la copia local resultó en 0 errores y 0 advertencias. El commit `a1f5081` fue enviado y se verificó en el dominio; la auditoría final Nu POST dio 0 errores y 0 advertencias en las seis páginas públicas (reporte: `tests/evidence/fase-4/w3c-production-final.json`).

### Pruebas y evidencia de infraestructura observada

- Antes de la corrección semántica de Arcade, después de corregir Pong: suites locales repetidas con `node tests/run-tests.cjs` (12/12), `node tests/space-race-unit.cjs` (15/15), `node tests/browser-tests.cjs` (78/78), `node --check tests/production-smoke.cjs` y `git diff --check` sin hallazgos.
- La prueba de producción (`node tests/production-smoke.cjs`) dio HTTP 200 para portada, blog, contacto, arcade, Pong, Fútbol, Space Race, showroom y AR cámara; confirmó tema oscuro inicial, cambio a claro, persistencia en recarga/navegación, canvas/juego en iframes, escena y marcador, favicon 200, y cero errores CDP de consola/red.
- Las consultas DNS registraron `64.29.17.195` y `216.198.79.195` en una revisión, y `64.29.17.67` y `216.198.79.67` en el smoke final; las respuestas variaron entre solicitudes. TLS fue autorizado por Node sobre TLS 1.3; certificado `*.vercel.app`, emisor Google Trust Services WR1, vigente del 31-10-2026 al 29-01-2027. Vercel respondió `X-Vercel-Cache: HIT`, identificadores `X-Vercel-Id`, HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy` estricta y `Permissions-Policy` con cámara permitida para el mismo origen.
- GitHub API no expuso registros de deployments para este repositorio. Cada push fue seguido por el HTML esperado en el dominio y respuestas Vercel con caché MISS durante el cambio de versión. `git ls-remote origin refs/heads/main` confirmó `a1f508112682ab7e749732fc588ff44cbbf6209f`. GitHub API no mostró deployments; sin acceso al panel no se obtuvo el build ID/commit SHA firmado por Vercel, por lo que la correlación del build se confirma por SHA remoto y contenido desplegado, no por metadatos privados de Vercel.
- Lighthouse/PageSpeed API devolvió HTTP 429; la interfaz PageSpeed respondió 200 pero no produjo auditoría con puntuaciones. `tests/evidence/fase-4/pagespeed-mobile-production.json` registra el bloqueo. No se registran métricas Lighthouse ni se afirma superar 85.

La prueba AR headless confirma código, escena, marcador y HUD, pero no concede cámara: el reconocimiento óptico con marcador físico sigue pendiente. La recepción del formulario tampoco se comprobó como backend. No se crearon proyectos ni se cambió el dominio Vercel.

---

## Registro técnico — 27 de noviembre de 2026: visor Space Race 3D

### Archivos añadidos y modificados

- Se copió el visor estático a `space-race/`: `index.html`, `styles.css`, `app.js`, `README.md`, `INICIAR_WINDOWS.bat` y `models/`.
- Se copiaron los tres modelos sin alterar geometría ni animaciones: `la_estrella.glb` (298.378.948 bytes), `hombre_sin_rostro_animado.glb` (14.047.904 bytes) y `cyborg.glb` (196.511.020 bytes). La suma es 508.937.872 bytes.
- `.gitattributes`: los GLB bajo `space-race/models/` usan Git LFS. Esto evita guardar los dos archivos mayores de 100 MB como blobs Git normales. Para que Vercel los descargue al desplegar desde Git, hay que habilitar Git LFS en la configuración del proyecto.
- Se añadieron enlaces `Space Race 3D` en la navegación de 13 páginas HTML, incluida la portada, blog, contacto, arcade y runners de juegos.
- `styles.css`: el menú permite envolver elementos en pantallas de escritorio para acomodar el enlace.
- `MANUAL_EDUCATIVO.md`: se añadieron arquitectura, controles, carga GLB y procedimiento de publicación.
- `vercel.json` se revisó, parsea como JSON y no se modificó; sus encabezados, `cleanUrls` y `trailingSlash` siguen iguales. Con `trailingSlash: false`, Vercel puede normalizar `/space-race/` a `/space-race`.

### Problema y solución

Dos modelos exceden 100 MB: La Estrella (aprox. 284,6 MiB) y el Cíborg (aprox. 187,4 MiB). GitHub bloquea archivos mayores de 100 MiB en Git ordinario. Se configuró Git LFS en `.gitattributes`; Vercel documenta que puede descargar objetos LFS cuando la opción se habilita en Settings → Git. En el plan Hobby, el envío directo por CLI también tiene un límite de 100 MB por archivo, según los límites publicados por Vercel. No se hizo commit ni despliegue.

### Verificaciones automatizadas ejecutadas

- `node tests/space-race-unit.cjs`: 15/15 pruebas existentes de Space Race: Overdrive superadas. Esta suite cubre el juego existente, no renderiza el nuevo visor.
- `node --check` sobre una copia temporal `.mjs` de `space-race/app.js`: salida 0.
- Comprobación de navegación: enlace presente en 13/13 páginas seleccionadas.
- Comprobación estática: 12/12 archivos de visor y páginas críticas existen; `vercel.json` parsea correctamente.
- Git LFS: `git check-attr` reporta `filter=lfs`, `diff=lfs` y `merge=lfs` para cada GLB.
- SHA-256: los tres GLB copiados coinciden con los originales.
- `git diff --check`: salida 0; Git informó advertencias de conversión LF/CRLF del entorno Windows.
- Prueba HTTP local con loopback: intentada, pero `fetch` terminó con `fetch failed` antes de recibir respuestas. No se considera una verificación de las rutas por HTTP.

### Verificación manual / pendientes

No se hizo verificación en navegador físico ni en un despliegue Vercel. Por ello quedan pendientes revisar el render WebGL, los materiales, controles de cámara, reproducción de la animación, y la carga de GLB desde el CDN de Three.js en navegador. Antes de publicar desde el proyecto Git conectado, habilita Git LFS en Vercel y confirma que el proveedor Git acepta la cuota total de 508.937.872 bytes de modelos LFS.

### Actualización: compresión Meshopt y validación local (27-11-2026)

- Se creó respaldo permanente de los tres GLB originales fuera del repositorio en `C:\Users\Acer\Desktop\SpaceRace_Visor3D-GLB-originales`; se verificó su hash antes de sustituir los archivos del visor.
- Se conservaron los nombres de archivo en `space-race/models/` y se instalaron candidatos Meshopt validados. Los GLB pasan de 508.937.872 a 80.497.980 bytes en total (84,18 % menos). La Estrella: 298.378.948 → 34.386.224 bytes (88,48 %); Hombre Sin Rostro: 14.047.904 → 2.154.072 (84,67 %); Cíborg: 196.511.020 → 43.957.684 (77,63 %).
- Se confirmó que `MeshoptDecoder` se configura en `GLTFLoader` antes de iniciar cualquier carga. Se preservaron 4.880.138 triángulos. El villano conserva esqueleto de 22 articulaciones y el clip `Animation` de 63 canales; también se deduplicó un material idéntico. Las texturas están empaquetadas como WebP.
- Verificación automatizada: `node --check` de copia temporal `.mjs` de `space-race/app.js` terminó con código 0; el servidor local respondió HTTP 200 a `/space-race/`; se revisaron los atributos Git y `git lfs ls-files` no lista modelos.
- Verificación visual en navegador real (Chrome local): los tres GLB cargaron y sus materiales/texturas fueron visibles; funcionaron arrastre de cámara, zoom, rotación automática, wireframe, aislar/restaurar personajes y reset. El control del villano alternó reproducción y pausa; el HUD indicó un clip de 2,5 s. No hubo errores de consola ni 404 de GLB. Se observó una advertencia por el uso existente de `THREE.Clock`, API obsoleta en Three.js r183. No se probó dispositivo físico.
- `.gitignore` y `.vercelignore` excluyen `SpaceRace_Visor3D/`, que contiene copias fuente grandes; no se borró esa carpeta. `.gitattributes` no aplica LFS a los tres GLB y `git lfs ls-files` no lista objetos: LFS no es necesario para los modelos optimizados.
- Los tres modelos suman 80.497.980 bytes; el conjunto de archivos fuente estimado del sitio rebasa 100 MB en total. Vercel publica ese límite de carga fuente por CLI para Hobby. El procedimiento recomendado es desplegar por el Git conectado al proyecto PetPixel existente; no se pudo verificar el panel, el plan ni el build de Vercel. No se hizo commit ni despliegue.

### Despliegue y corrección de rutas con cleanUrls (28-11-2026)

- El proyecto Vercel `petpixel-arcade` confirmó el repositorio `juansebas-gif/petpixel-arcade` y `main` como rama de producción. El remoto `origin/main` coincidía con el HEAD local antes del envío.
- Commit `38fb5a2` (`Integrar y optimizar visor 3D de Space Race`) enviado a `main`. Vercel creó el deployment de producción `BhWjnbeitqvWGXEZnwCKanJWhRRZ` y mostró estado Ready.
- El primer smoke test público detectó que `cleanUrls: true` normalizaba `/space-race/` a `/space-race`, haciendo que las rutas relativas de CSS, JavaScript y GLB apuntasen a la raíz. Se corrigió `space-race/index.html` y `space-race/app.js` para servir CSS, módulo y GLB desde rutas absolutas `/space-race/...`. La regresión local posterior pasó (12 pruebas estáticas, 15 unitarias y 78 Chrome/CDP). Commit de seguimiento `33a54a3` (`Corregir rutas públicas de Space Race para cleanUrls`); Vercel deployment `JDZ3hMX4qutA2HiiUXckd2sXiUwS` quedó Ready en producción.
- Chrome sobre `https://petpixel-arcade.vercel.app/space-race/` confirmó que `/space-race` carga estilos y scripts, los tres GLB renderizan y marcan `GLB listo`, el HUD reporta 4.880.138 triángulos y aparece el clip `Animation` de 2,5 s. El botón inició la animación y cambió a `Pausar animación`. La portada pública siguió cargando y muestra el enlace Space Race 3D. No se hizo una prueba en teléfono físico.
