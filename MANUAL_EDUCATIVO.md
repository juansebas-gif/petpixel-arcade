# 📘 MANUAL EDUCATIVO: INTEGRACIÓN DE VIDEOJUEGOS WEB EN PETPIXEL

> **Estudio:** PetPixel — Indie Game Studio  
> **Autor:** Juan Sebastian Peñaranda Acosta  
> **Área:** Ingeniería Multimedia / Desarrollo Web Interactivo  
> **Juegos Integrados:** *Fútbol 2D Atari* (10 Personajes & Habilidades) y *Pong: Impossible* (30 Trampas & IA)  

---

## 🎯 1. Propósito Didáctico

Este manual describe detalladamente los conceptos de arquitectura web, diseño lúdico y buenas prácticas aplicadas para integrar videojuegos nativos en HTML5 Canvas dentro de un portafolio profesional existente.

El objetivo fue incorporar dos experiencias jugables independientes sin alterar su código interno, preservando su rendimiento a **60 FPS**, sus físicas 2D y sus sistemas de audio, asegurando al mismo tiempo una experiencia de navegación cohesiva, moderna y accesible.

---

## 🏗️ 2. Arquitectura de Integración: ¿Por qué Cápsulas de Ejecución (Runners)?

Al integrar videojuegos desarrollados en JavaScript puro en un sitio web multipágina preexistente, surgen dos grandes estrategias:

### Estrategia A: Fusión Directa en el Mismo DOM (Monolítico)
* **Riesgos:**
  - **Colisión de eventos de teclado:** Ambos juegos escuchan `keydown` (`W`, `S`, flechas, `Espacio`). Si se ejecutan en el mismo documento, pulsar `Espacio` en el portafolio podría pausar ambos o hacer scroll en la ventana.
  - **Conflictos de estilos CSS:** Reglas globales como `html, body { overflow: hidden; }` o el reset universal `* { ... }` de los juegos podrían romper el header y los estilos del portafolio.
  - **Sobrecarga de Game Loops:** Múltiples ciclos de `requestAnimationFrame` corriendo en paralelo degradan el rendimiento y la batería.

### Estrategia B: Cápsula Aislada Mediante Páginas Runner con Iframes (Seleccionada)
* **Ventajas Técnicas:**
  - **Aislamiento Hermético de Alcance (Scope Isolation):** Cada juego corre en su propio contexto de ejecución `window` y `document`. Las variables globales (`canvas`, `ctx`, `gameState`) nunca entran en conflicto.
  - **Preservación Total del Código Original:** No fue necesario renombrar funciones, refactorizar IDs ni eliminar mecánicas. Los 10 personajes, el turbo, las colisiones y las 30 trampas se conservan al 100%.
  - **Enfoque de Teclado Controlado:** La página anfitriona enfoca automáticamente el iframe (`iframe.focus()`), permitiendo que el usuario juegue al instante sin interferencias de scroll exterior.
  - **Soporte de Pantalla Completa:** La página runner proporciona un botón de *Fullscreen* que expande el lienzo a toda la pantalla del dispositivo.

```
Portafolio PetPixel (Entorno Principal)
 │
 ├── arcade.html ──────────────────► Catálogo de Videojuegos (Tarjetas, Previews, Fichas)
 │     ├── [Jugar Fútbol] ─────────► /juegos/futbol.html (Runner con Iframe a 'futbol 2d atari')
 │     └── [Jugar Pong] ───────────► /juegos/pong.html   (Runner con Iframe a 'pinpon')
 └── Retorno Fluido ◄────────────── Botón "← Volver a Zona Arcade" en cada Runner
```

---

## 🗺️ 3. Sistema de Rutas y Navegación

La estructura de rutas se diseñó para cumplir los estándares de desarrollo web tanto en entornos estáticos locales (`file:///`) como en servidores de producción (Apache, Nginx, Vercel, GitHub Pages):

| Ruta Lógica | Archivo Físico | Función |
|---|---|---|
| `/` o `/index.html` | `index.html` | Portada con llamada a la acción hacia la Zona Arcade. |
| `/arcade.html` | `arcade.html` | Galería principal Arcade con tarjetas informativas de ambos juegos. |
| `/juegos/futbol` | `juegos/futbol.html` y `juegos/futbol/index.html` | Entorno de ejecución de *Fútbol 2D Atari*. |
| `/juegos/pong` | `juegos/pong.html` y `juegos/pong/index.html` | Entorno de ejecución de *Pong: Impossible*. |
| `/futbol 2d atari/futbol.html` | `futbol 2d atari/futbol.html` | Archivo nativo del juego Fútbol 2D. |
| `/pinpon/index.html` | `pinpon/index.html` | Archivo nativo del juego Pong: Impossible. |

### Enlaces Relativos Seguros:
- Desde la raíz (`arcade.html`): `juegos/futbol.html` y `juegos/pong.html`.
- Desde `juegos/futbol.html`: `../arcade.html` y `../futbol%202d%20atari/futbol.html`.
- Desde `juegos/futbol/index.html`: `../../arcade.html` y `../../futbol%202d%20atari/futbol.html`.
- **Doble soporte URL:** Se crearon tanto los archivos directos (`.html`) como las carpetas con `index.html` para admitir URLs limpias (`/juegos/futbol/`) en servidores HTTP.

---

## ⚙️ 4. Ciclo de Carga y Ejecución de los Juegos

### Fútbol 2D Atari
1. **Inicialización del Canvas:** Define un espacio virtual de `960 × 560 px`. La función `resizeCanvasView()` escala automáticamente el contenedor manteniendo la relación de aspecto sin deformar los elementos.
2. **Motor de Físicas:**
   - Vector de velocidad, masa, fricción de pasto y coeficiente de restitución.
   - Colisiones Círculo-Círculo (jugadores, balón) y Círculo-Rectángulo (barreras del Constructor).
3. **Delta-Time:**
   - Calcula `dt = Math.min((now - lastTime) / 1000, 0.05)`.
   - Garantiza que la velocidad de movimiento y los tiempos de recarga de habilidades sean idénticos en monitores de 60Hz, 120Hz o 144Hz.
4. **Dilatación Temporal (Sandevistan):** Ralentiza el factor de tiempo del entorno a `0.28x` permitiendo al jugador esquivar y rematar con estelas de neón.
5. **Código Secreto "balto" (Easter Egg):**
   - **Activación:** Si el usuario escribe de forma consecutiva la palabra `balto` en el teclado durante la partida.
   - **Efecto:** Anula el tiempo de recarga (`skillCooldownTimer = 0`) del personaje del Jugador 1, permitiendo usar su habilidad especial sin límite de espera.
   - **Indicador Visual:** El HUD superior muestra el estado `BALTO ∞` en color cian resplandeciente y el canvas proyecta un banner retro arcade.
   - **Condiciones de Desactivación:**
     1. Escribir nuevamente la palabra `balto` (interruptor on/off).
     2. Anotación de 3 goles en el partido (contador acumulado).
     3. Finalización del partido (por victoria o manual).
     4. Salida al menú de selección de personajes o reinicio de la partida.

### Pong: Impossible
1. **Lienzo Proporcional:** `960 × 540 px` con estilización responsiva en `visual.css` mediante `object-fit: contain`.
2. **Síntesis Web Audio API Procedural:**
   - Generación en tiempo real de tonos arcade (ondas cuadradas para raquetas, triangulares para puntos del jugador, sawtooth para puntos del bot y ruido blanco filtrado para explosiones).
   - Sin dependencias de archivos `.mp3` ni demoras de red.
3. **Inteligencia Artificial Tramposa:**
   - Algoritmo reactivo que analiza el marcador y la trayectoria de la bola.
   - Activa 30 trampas coleccionables (teletransporte, bombas, inversión de controles, aceleración sónica).

---

## 🔌 5. Comunicación y Control Portafolio-Juego

Para garantizar la mejor experiencia de usuario sin alterar los juegos:

1. **Gestión Automática del Foco:**
   ```javascript
   function focusIframe() {
       if (iframe && iframe.contentWindow) {
           iframe.focus();
           iframe.contentWindow.focus();
       }
   }
   window.addEventListener('load', () => setTimeout(focusIframe, 300));
   ```
   Esto asegura que cuando el usuario entra a la página del juego, las pulsaciones de teclado (`WASD`, Flechas, `E`, `Enter`, `ESC`) sean capturadas inmediatamente por el juego y no por la barra de desplazamiento del navegador.

2. **Detección Fuera del Iframe (Fallback de Retorno):**
   Si un usuario o profesor abre directamente `futbol 2d atari/futbol.html` o `pinpon/index.html` de forma independiente, un script no invasivo detecta:
   ```javascript
   if (window.self === window.top) {
       document.getElementById('standalone-return-bar').style.display = 'flex';
   }
   ```
   Mostrando una barra superior discreta con el enlace "← Volver al Portafolio". Si el juego está dentro del iframe, la barra permanece completamente oculta.

3. **Modo Pantalla Completa Nativo (Full Screen API):**
   El botón `⛶ Pantalla Completa` en el runner activa `requestFullscreen()` sobre el contenedor del gabinete, permitiendo una experiencia inmersiva estilo máquina recreativa tanto en escritorio como en tabletas.

---

## 📱 6. Adaptabilidad Móvil y Accesibilidad

- **Responsive Design:** Ambos lienzos emplean cálculo de aspecto adaptable con `max-width: 100%`, evitando desbordamientos horizontales o barras de desplazamiento indeseadas.
- **Modo Oscuro Integrado:** La sección Arcade y los runners respetan fielmente la paleta de colores existente del estudio PetPixel (`#0b0f19`, `#151c2e`, `#7c3aed`, `#38bdf8`), garantizando armonía estética.
- **Guía de Controles Permanente:** Cada runner incluye una barra de atajos visibles y una ficha técnica completa debajo del juego para consulta rápida de mecánicas y habilidades.

---

## 💾 7. Fase 2: Sistema de Persistencia con LocalStorage

En la segunda fase se implementó un sistema de persistencia centralizado y robusto que permite almacenar las estadísticas, récords, identidad del jugador e historial de encuentros sin requerir servidores o bases de datos externas.

### A. Biblioteca Reutilizable: `storage.js`
El módulo `PetPixelStorage` implementa el patrón UMD (Universal Module Definition) para ejecutarse de forma idéntica en navegadores y en entornos de testing Node.js.

```javascript
// Funciones expuestas por PetPixelStorage:
PetPixelStorage.getData();                   // Retorna el árbol completo en formato objeto JSON
PetPixelStorage.saveData(data);              // Serializa y guarda en LocalStorage con try/catch
PetPixelStorage.getPlayerAlias();            // Retorna el alias actual o 'Jugador 1'
PetPixelStorage.setPlayerAlias(newAlias);    // Valida y actualiza el alias del jugador
PetPixelStorage.recordMatch(game, matchData);// Registra un partido de Fútbol o Pong
PetPixelStorage.clearFutbolHistory();        // Limpia el historial preservando el perfil
PetPixelStorage.initPostMessageListener();   // Escucha mensajes seguros desde los iframes
```

### B. Estructura y Esquema del Objeto JSON
Los datos se almacenan bajo la clave `petpixel_arcade_data` con la siguiente estructura:

```json
{
  "version": "2.0",
  "player": {
    "alias": "JuanchoPixel",
    "avatar": "🎮",
    "updatedAt": "2026-10-31T21:30:00.000Z"
  },
  "futbol": {
    "matchesPlayed": 5,
    "wins": 4,
    "losses": 1,
    "draws": 0,
    "goalsScored": 14,
    "goalsConceded": 6,
    "bestResult": {
      "playerScore": 3,
      "rivalScore": 0,
      "diff": 3,
      "date": "31/10/2026, 16:30",
      "rivalChar": "Constructor"
    },
    "history": [
      {
        "id": "futbol_1730410200000_123",
        "date": "31/10/2026, 16:30",
        "isoDate": "2026-10-31T21:30:00.000Z",
        "timestamp": 1730410200000,
        "mode": "1P vs IA",
        "playerAlias": "JuanchoPixel",
        "p1Character": "Velocista",
        "p2Character": "Constructor",
        "scoreBlue": 3,
        "scoreOrange": 1,
        "winner": "blue",
        "winnerLabel": "JUGADOR 1 (JuanchoPixel)",
        "durationSeconds": 94,
        "durationFormatted": "01:34"
      }
    ]
  },
  "pong": {
    "highScore": 5,
    "matchesPlayed": 3,
    "wins": 2,
    "losses": 1,
    "lastMatchDate": "31/10/2026, 16:40",
    "cheatsDiscovered": 8
  }
}
```

### C. Protocolo de Comunicación Segura con `postMessage`
Dado que ambos juegos se ejecutan dentro de elementos `<iframe>`, la comunicación con el portafolio principal se realiza mediante el estándar `window.postMessage`:

1. **Emisión desde el Iframe:**
   Cuando finaliza un partido en Fútbol o Pong, el juego genera el paquete de datos y lo envía al contexto padre:
   ```javascript
   window.parent.postMessage({
       source: 'petpixel_game',
       game: 'futbol', // o 'pong'
       type: 'MATCH_END',
       data: matchData
   }, '*');
   ```
2. **Recepción y Validación en el Portafolio:**
   `storage.js` valida que el mensaje contenga el identificador de origen `source: 'petpixel_game'` y el tipo de evento esperado antes de invocar `recordMatch()`.
3. **Respaldo Standalone:**
   Si el juego es abierto directamente en una pestaña independiente (fuera del iframe), `storage.js` es detectado localmente y el resultado se guarda directamente en LocalStorage.

### D. Prevención de Duplicados y Manejo de Errores
- **IDs Únicos:** Cada encuentro incluye un `id` generado con marca temporal y entropía aleatoria. Si el mismo ID ya existe en el arreglo `history`, la función descarta la inserción para prevenir duplicaciones.
- **Tolerancia a Fallos:** Todas las operaciones con `localStorage` están envueltas en bloques `try/catch`. Si el usuario navega en modo incógnito estricto o con cuota agotada, el módulo activa automáticamente un fallback en memoria, evitando que la aplicación se congele o genere excepciones en consola.
- **Sincronización Reactiva:** Cada guardado exitoso dispara el evento `petpixel:storage-updated`, permitiendo que el tablero de estadísticas y la tabla de historial en `arcade.html` se actualicen en tiempo real sin necesidad de recargar la página.

---

## 🔬 8. Fase 2.1: Lecciones de la Auditoría Funcional en Navegador Real

La ejecución automatizada en navegador real (Google Chrome vía CDP) reveló lecciones pedagógicas fundamentales en el desarrollo frontend moderno:

1. **La trampa de la doble persistencia en arquitecturas Iframe:**
   Cuando un archivo HTML embebido en un `iframe` comparte el mismo dominio que su contenedor padre, ambos acceden a la misma base de datos `localStorage`. Si el iframe dispara un `postMessage` al contenedor y al mismo tiempo invoca directamente la función de guardado local, el dato se guardará dos veces. La solución arquitectónica es establecer una política estricta de responsabilidad: **si hay ventana padre (`window.parent !== window`), el iframe solo delega vía mensaje; la responsabilidad de escritura en almacenamiento recae exclusivamente en el documento contenedor.**

2. **Sincronización con bases de datos heredadas (Legacy Migration):**
   Al migrar aplicaciones independientes que ya poseían sus propias variables de almacenamiento (`pong_impossible_wins`), el sistema central debe sincronizar mediante lecturas idempotentes (`Math.max`), reconociendo si el payload entrante ya contiene el total acumulado de victorias para no incrementar doblemente la cuenta.

3. **Defensa contra marcas temporales nulas:**
   En entornos interactivos donde el usuario puede finalizar un encuentro manualmente sin haber pasado por todos los estados de un selector, los cálculos de tiempo transcurrido (`now - startTime`) deben contar con valores de seguridad por defecto para evitar diferencias astronómicas que corrompan el formato de visualización del historial.

4. **Validación estricta de origen en mensajería entre ventanas:**
   Para prevenir ataques de inyección mediante mensajes cruzados (Cross-Window Scripting o Spoofing), el receptor de `postMessage` debe verificar rigurosamente el origen `event.origin === window.location.origin`, la estructura del payload y la existencia de esquemas válidos antes de persistir cualquier registro.

---

## 🚀 9. Fase 4: Despliegue en Producción (GitHub & Vercel)

El paso final en el ciclo de vida de desarrollo de software es llevar la aplicación web desde el entorno local de desarrollo hasta un entorno de producción en la nube accesible públicamente mediante HTTPS.

### A. Arquitectura de Despliegue Estático (JAMstack)
PetPixel es un portafolio web estático moderno enriquecido con JavaScript vanilla, Web Audio API y Canvas 2D. No requiere un servidor dinámico con Node.js en tiempo de ejecución, lo que permite aprovechar las redes de distribución de contenido (Edge CDN) globales de **Vercel**:
- **Baja latencia:** Los archivos HTML, CSS, JS e imágenes se sirven desde el nodo de red más cercano al visitante.
- **HTTPS Automático:** Certificado SSL/TLS gestionado de forma transparente sin costos de mantenimiento.
- **Inmutabilidad:** Cada commit en GitHub genera una vista previa (*Preview Deployment*) aislada antes de pasar a la rama principal (`main`).

### B. Configuración de `vercel.json`
El archivo de manifiesto `vercel.json` estandariza el comportamiento del servidor perimetral de Vercel:
1. `cleanUrls: true`: Permite que rutas como `/arcade` o `/juegos/futbol` se resuelvan limpiamente sin forzar la extensión `.html`.
2. `X-Frame-Options: SAMEORIGIN`: Protege el portafolio contra ataques de Clickjacking garantizando que los `<iframe>` de los juegos solo puedan ser incrustados desde el propio dominio de PetPixel.
3. `Cache-Control`: Configura cabeceras de caché estáticas prolongadas para recursos multimedia en `/assets/` optimizando drásticamente la velocidad de carga.
4. `Permissions-Policy: fullscreen=(self), autoplay=(self)`: Otorga permisos explícitos al contenedor y a los juegos para alternar a pantalla completa y reproducir audio retro sin bloqueos de navegador.

### C. Comportamiento de LocalStorage en Dominio Definitivo
En la web, el mecanismo de almacenamiento `localStorage` está estrictamente delimitado por la **Same-Origin Policy** (Esquema + Dominio + Puerto):
- Al pasar de `file:///` o `localhost` a `https://tu-proyecto.vercel.app`, el navegador asigna un almacenamiento aislado e independiente para el dominio.
- Tanto la página anfitriona (`/juegos/futbol.html`) como el iframe (`/futbol 2d atari/futbol.html`) comparten exactamente el mismo origen HTTPS (`https://tu-proyecto.vercel.app`), lo que garantiza que los datos de partidas, alias y récords fluyan y se sincronicen de manera unificada y persistente.

### D. Procedimiento Paso a Paso para el Usuario

1. **Subir el Repositorio a GitHub:**
   - Crear un repositorio nuevo en GitHub (público o privado) con el nombre `petpixel-arcade`.
   - Vincular el repositorio local y subir la rama `main`:
     ```bash
     git remote add origin https://github.com/juansebas-gif/petpixel-arcade.git
     git branch -M main
     git push -u origin main
     ```
2. **Conectar e Importar en Vercel:**
   - Iniciar sesión en [vercel.com](https://vercel.com) con la cuenta de GitHub.
   - Seleccionar **"Add New Project"** e importar el repositorio `petpixel-arcade`.
   - En **Framework Preset**, seleccionar **"Other"** (sitio estático estándar).
   - En **Root Directory**, mantener `./`.
   - Hacer clic en **"Deploy"**. Vercel detectará automáticamente `vercel.json` y publicará el sitio en menos de 1 minuto bajo una URL segura HTTPS.

---

## 💻 10. Guía Pedagógica: Manipulación del DOM e Interactividad con JavaScript

En esta actividad académica se implementó el primer script de interactividad visual directa en la página de inicio (`index.html`) mediante un archivo externo exclusivo: `main.js`.

A continuación se explican en detalle los conceptos fundamentales de desarrollo web involucrados:

### A. ¿Qué es el DOM (Document Object Model)?
El **DOM** es una interfaz de programación de aplicaciones (API) estructurada como un árbol de objetos en memoria que representa el documento HTML cargado por el navegador. 
- Cada etiqueta HTML (`<section>`, `<h2>`, `<article>`, `<button>`) se convierte en un **nodo objeto**.
- JavaScript no interactúa directamente con el texto plano del archivo `.html` en disco, sino con este árbol vivo en la memoria RAM del navegador.
- Cuando JavaScript modifica un nodo del DOM, el motor de renderizado del navegador recalcula el diseño (*reflow*) y redibuja la pantalla (*repaint*) en tiempo real sin recargar la página.

### B. Selección de Nodos: `querySelector` vs `querySelectorAll`
La API moderna de selectores del DOM permite localizar elementos utilizando exactamente la misma sintaxis que las reglas CSS:
1. **`document.querySelector(selector)`:**
   - Busca en el árbol y devuelve el **primer elemento** que coincida con el selector CSS proporcionado (o `null` si no existe).
   - Ejemplo en `main.js`:
     ```javascript
     const btnHighlight = document.querySelector('#btn-highlight-arcade');
     const sectionTitle = document.querySelector('#arcade-destacado .section-title');
     ```
2. **`document.querySelectorAll(selector)`:**
   - Busca y devuelve una colección estática de nodos (**`NodeList`**) con **todos los elementos** que coincidan.
   - Aunque no es un arreglo (`Array`) puro, permite iterar directamente usando el método `.forEach()` de forma limpia y moderna.
   - Ejemplo en `main.js`:
     ```javascript
     const gameCards = document.querySelectorAll('.arcade-game-card');
     gameCards.forEach(card => card.classList.add('card-highlight'));
     ```

### C. Declaración de Variables: `const` vs `let`
En JavaScript moderno (ES6+), se abandonó el uso de `var` por problemas de elevación (*hoisting*) y alcance de función (*scope*), adoptando dos palabras clave con alcance de bloque:
- **`const` (Constante):** Crea una referencia inmutable en memoria. La variable no puede ser reasignada con el operador `=`. Se utiliza para almacenar las referencias a los nodos del DOM seleccionados (`btnHighlight`, `sectionTitle`, `arcadeSection`, etc.) y cadenas fijas (`ORIGINAL_TITLE`), ya que los elementos HTML en memoria no cambian de identidad.
- **`let` (Variable reasignable):** Permite cambiar el valor asignado a la variable durante el ciclo de vida del programa. Se utiliza para la variable booleana de estado (`let isHighlighted = false;`), cuyo valor cambia a `true` o `false` en cada clic.

### D. Escucha y Control de Eventos: `addEventListener`
El método `addEventListener(tipoEvento, callback)` implementa el patrón de diseño *Observer/Listener*:
```javascript
btnHighlight.addEventListener('click', function () {
    // Lógica ejecutada asíncronamente cuando el usuario pulsa el botón
});
```
- **Separación limpia:** No ensucia el HTML con atributos obsoletos como `onclick="..."`.
- **Múltiples escuchadores:** Permite registrar varios eventos sobre el mismo elemento sin sobrescribir escuchadores previos.
- **Asincronía no bloqueante:** El navegador continúa respondiendo a otros estímulos mientras espera la interacción del usuario.

### E. Modificación Segura de Contenido y Estilos: `textContent` y `classList`
1. **`textContent` vs `innerHTML`:**
   - `textContent` lee o reemplaza únicamente el texto sin formato del nodo:
     ```javascript
     sectionTitle.textContent = '¡Explora nuestros videojuegos!';
     ```
   - **Seguridad contra inyecciones XSS:** `textContent` trata cualquier carácter especial (como `<`, `>`) como texto plano y nunca interpreta etiquetas HTML maliciosas, a diferencia de `innerHTML`.
2. **`classList` (`add` / `remove` / `contains`):**
   - El objeto `classList` expone métodos para manipular las clases CSS del elemento sin sobrescribir las clases previas (`className` borraría clases existentes como `content-section` o `card-section`).
   - Métodos empleados:
     ```javascript
     arcadeSection.classList.add('arcade-highlighted');    // Agrega la clase
     arcadeSection.classList.remove('arcade-highlighted'); // Remueve la clase
     ```

### F. Cómo se Conecta `main.js` con `index.html`
El script se enlaza mediante la etiqueta `<script>` en la raíz de `index.html`, posicionado estratégicamente al final del documento, justo antes del cierre de `</body>`:
```html
    <footer class="site-footer">
        ...
    </footer>

    <script src="main.js"></script>
</body>
```
- **Por qué al final del `body`:** Garantiza que el navegador ya haya parseado y construido todo el DOM de la página antes de que el script se descargue y ejecute.
- **Doble protección con `DOMContentLoaded`:** Adicionalmente, `main.js` envuelve su código dentro del evento `document.addEventListener('DOMContentLoaded', ...)` y programación defensiva (`if (!btnHighlight) return;`), asegurando que jamás se produzca un error de tipo `TypeError: Cannot read properties of null`.

### G. Principio Arquitectónico: ¿Por qué Separamos JavaScript del HTML?
1. **Separación de Responsabilidades (SoC - Separation of Concerns):**
   - **HTML:** Estructura y semántica de la información.
   - **CSS:** Presentación, diseño estético y adaptación visual.
   - **JavaScript:** Comportamiento, interactividad y manipulación dinámica.
2. **Mantenibilidad y Limpieza:** El código no se mezcla en atributos en línea (`onclick`, `onmouseover`), lo que facilita localizar y corregir errores.
3. **Reutilización y Caché:** Los archivos `.js` externos son almacenados en la memoria caché del navegador tras la primera visita, reduciendo el consumo de ancho de banda y acelerando las visitas posteriores.
4. **Seguridad (CSP - Content Security Policy):** Muchos entornos de producción prohíben la ejecución de scripts inline por políticas de seguridad contra inyecciones de código. Mantener los scripts en archivos externos independientes cumple con los estándares de la industria.

### H. Reflexión Académica: Depuración e Interactividad en la Web
1. **¿Para qué sirve `console.log()` y cómo ayuda a identificar errores?**
   - Es la herramienta fundamental de diagnóstico y depuración (*debugging*) en el desarrollo con JavaScript. Permite imprimir mensajes, estados de variables y objetos directamente en la consola de herramientas de desarrollador del navegador (DevTools) sin interferir en la interfaz visible para el usuario.
   - **Comprobación de variables y flujo de ejecución:** Permite verificar si un selector del DOM capturó el nodo deseado o retornó `null` (`console.log(btnHighlight)`), confirmar si una variable contiene el valor esperado en un punto específico (`console.log('Estado de resaltado:', isHighlighted)`), y constatar que un escuchador de eventos se esté ejecutando al hacer clic.
   - **Rastreo y prevención de fallos:** Permite inspeccionar anomalías antes de que desencadenen excepciones graves como `TypeError` o comportamientos inesperados en producción.

2. **Diferencia entre una Página Estática y una Página Interactiva:**
   - **Página Estática:** Su contenido, marcado y estilos son fijos. El servidor entrega los documentos HTML y CSS y el navegador los procesa de forma inmutable; la única manera de actualizar la información visual es realizando una recarga completa de la página (*page refresh*) o navegando hacia una nueva URL. Las respuestas visuales quedan limitadas a pseudo-clases CSS básicas como `:hover` o `:focus`.
   - **Página Interactiva:** Incorpora JavaScript para escuchar las acciones del usuario (pulsaciones, clics, entradas de texto) y modificar en tiempo real el árbol del DOM (textos con `textContent`, clases con `classList`, cálculos o inserciones de nodos). Esto permite una experiencia de aplicación web fluida, reactiva y dinámica sin recargas innecesarias.

---

## 🌐 11. Actividad 13: Experiencias 3D y Espaciales en la Web con A-Frame

Esta sección documenta los fundamentos pedagógicos y técnicos de la integración de computación espacial tridimensional en **PetPixel Indie Game Studio**, mediante el archivo [`ar-experiencia.html`](file:///c:/Users/Acer/Desktop/pagina!!/ar-experiencia.html) y su controlador [`js/ar-app.js`](file:///c:/Users/Acer/Desktop/pagina!!/js/ar-app.js).

### A. ¿Qué es A-Frame?
**A-Frame** es un framework de código abierto basado en **three.js** y **WebGL** que permite construir experiencias tridimensionales, de Realidad Virtual (VR) y Realidad Aumentada (AR) directamente en el navegador utilizando código declarativo estilo HTML.
- Transforma la complejidad matemática de matrices, vértices y shaders de Three.js en elementos comprensibles del DOM (`<a-scene>`, `<a-entity>`, `<a-box>`).
- Es compatible con estándares abiertos de la W3C como **WebXR**, funcionando de forma transparente en computadores de escritorio, teléfonos móviles y visores de realidad extendida (Meta Quest, Apple Vision Pro).

### B. Arquitectura Entity-Component-System (ECS)
A diferencia de la programación orientada a objetos clásica basada en herencia, A-Frame implementa el patrón de desarrollo de videojuegos **ECS**:
1. **Entity (Entidad):** Es un contenedor general vacío (`<a-entity>`). Por sí misma no tiene forma, física ni comportamiento; representa un objeto en el espacio tridimensional.
2. **Component (Componente):** Módulo de datos y lógica reutilizable que se acopla a la entidad para otorgarle capacidades específicas (ej. `geometry`, `material`, `light`, `position`, `sound`, o componentes personalizados como `spin-control`).
3. **System (Sistema):** Provee el alcance global, los servicios y la gestión de ciclo de vida para clases de componentes.

### C. ¿Qué hacen `<a-scene>` y `<a-entity>`?
- **`<a-scene>`:** Es el nodo raíz de cualquier mundo tridimensional. Inicializa el contexto WebGL, el bucle principal de renderizado (`requestAnimationFrame`), la cámara predeterminada, la gestión de luces, el motor de físicas y el lienzo (*canvas*) en el que se proyecta la escena.
- **`<a-entity>`:** Es el bloque de construcción fundamental del árbol 3D. En la experiencia de PetPixel se utilizó para crear el artefacto central:
  ```html
  <a-entity id="objeto-producto" class="clickable"
            position="0 1.2 -3"
            geometry="primitive: octahedron; radius: 0.85;"
            material="color: #38bdf8; metalness: 0.75; roughness: 0.25;">
  </a-entity>
  ```

### D. Sistema de Coordenadas Tridimensionales
A-Frame utiliza el sistema de coordenadas de **mano derecha** estándar de OpenGL/Three.js, donde las unidades equivalen a **metros reales**:
- **Eje X (Horizontal):** Valores positivos hacia la derecha, negativos hacia la izquierda.
- **Eje Y (Vertical):** Valores positivos hacia arriba, negativos hacia abajo (`1.2` sitúa el artefacto a la altura del pecho; `1.6` sitúa la cámara a la altura promedio de los ojos de una persona de pie).
- **Eje Z (Profundidad):** Valores positivos salen de la pantalla hacia el espectador; valores negativos entran hacia el fondo del mundo virtual (`-3` ubica el objeto a 3 metros de distancia frente a la cámara).

### E. Cámara y Raycasting (Detección de Objetos Interactivos)
Para interactuar con entidades 3D en un entorno bidimensional (pantalla de ordenador o táctil de móvil), se utiliza la técnica de **Raycasting (Lanzamiento de Rayos)**:
1. Se proyecta un rayo invisible desde la posición de la cámara (`position="0 1.6 0"`) a través del cursor en la dirección hacia donde apunta el usuario.
2. **Optimización con `objects: .clickable`:** Para evitar calcular colisiones contra miles de polígonos del suelo, cielo o luces, el raycaster se configura con el filtro:
   ```html
   <a-cursor raycaster="objects: .clickable"></a-cursor>
   ```
   Esto garantiza que el motor únicamente compruebe intersecciones geométricas sobre entidades que contengan la clase `.clickable`, optimizando la tasa de cuadros por segundo (FPS).

### F. Eventos y Modificación Dinámica con `setAttribute()`
A-Frame traduce las colisiones del raycaster a eventos estándar del DOM como `'click'`, `'mouseenter'` y `'mouseleave'`:
```javascript
const objeto3D = document.querySelector('#objeto-producto');

// Escuchar el impacto del rayo sobre el objeto
objeto3D.addEventListener('click', function () {
    // Modificar propiedades visuales del material
    objeto3D.setAttribute('material', {
        color: '#fb7185',
        metalness: 0.75,
        roughness: 0.25
    });
    
    // Modificar escala tridimensional
    objeto3D.setAttribute('scale', '1.2 1.2 1.2');
});
```

### G. Persistencia con LocalStorage (`petpixel_ar_showroom`)
Para garantizar que las preferencias del usuario no se pierdan al navegar o recargar, se diseñó un canal de persistencia desacoplado de los juegos de Arcade:
- **Clave Exclusiva:** `petpixel_ar_showroom`.
- **Estructura JSON:** Almacena `interactionCount`, `color`, `scale`, `isRotating` y `lastInteractionDate`.
- Al iniciar `ar-app.js`, la función `loadStorageData()` recupera el estado previo y lo aplica con `setAttribute()` tan pronto como el evento `loaded` de `<a-scene>` confirma que el motor Three.js ha levantado el escenario.

### H. Clarificación Técnica: Escena 3D Web vs Realidad Aumentada (AR)
Es fundamental distinguir conceptualmente entre una **escena 3D Web interactiva** y una **experiencia de Realidad Aumentada**:
- **Escena 3D Web (`ar-experiencia.html`):** Renderiza un mundo virtual computarizado completo con cielo cósmico, suelo cyberpunk e iluminación artificial mediante WebGL/Three.js. El usuario orbita e interactúa dentro de un espacio sintético controlado.
- **Realidad Aumentada basada en Cámara (`ar-camara.html`):** Superpone los modelos 3D directamente sobre la señal de video del entorno físico capturada por la cámara del dispositivo, anclando los objetos mediante visión artificial sobre patrones fiduciales (marcador Hiro con AR.js). Ambas modalidades coexisten de forma complementaria en PetPixel.

---

## 📷 12. Ampliación a Realidad Aumentada Auténtica con Cámara (AR.js + Marcador Hiro)

Para completar la experiencia inmersiva de PetPixel, se implementó el **Modo AR con Cámara** en [`ar-camara.html`](file:///c:/Users/Acer/Desktop/pagina!!/ar-camara.html), controlado por [`js/ar-camara.js`](file:///c:/Users/Acer/Desktop/pagina!!/js/ar-camara.js) y estilizado con [`css/ar-camara.css`](file:///c:/Users/Acer/Desktop/pagina!!/css/ar-camara.css).

```
                      ARQUITECTURA DUAL DE EXPERIENCIAS ESPACIALES
┌─────────────────────────────────────────┐     ┌─────────────────────────────────────────┐
│     MODO 1: SHOWROOM 3D ESPACIAL        │     │         MODO 2: MODO CÁMARA AR          │
│        (ar-experiencia.html)            │     │            (ar-camara.html)             │
├─────────────────────────────────────────┤     ├─────────────────────────────────────────┤
│ • A-Frame 1.5.0 nativo                  │     │ • A-Frame 1.3.0 + AR.js 3.4.5           │
│ • Lienzo WebGL completo (a-sky, plane)  │     │ • Video continuo de la cámara en vivo   │
│ • Navegación WASD + Look-Controls       │     │ • Visión por computador (jsartoolkit5)  │
│ • Retículo central y click raycaster    │     │ • Seguimiento óptico de Marcador Hiro   │
│ • Persistencia: petpixel_ar_showroom    │     │ • Persistencia: petpixel_ar_camara      │
│ • Sin acceso a hardware de cámara       │     │ • Liberación segura de MediaStream      │
└─────────────────────────────────────────┘     └─────────────────────────────────────────┘
```

### A. ¿Qué es AR.js y cómo funciona el seguimiento óptico?
**AR.js** es una biblioteca ligera y de alto rendimiento para Realidad Aumentada web. Utiliza internamente una compilación WebAssembly/JavaScript de **ARToolKit** (`jsartoolkit5`):
1. **Captura de Fotogramas:** Accede a la cámara del dispositivo mediante `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })` y proyecta el flujo en un elemento `<video id="arjs-video">`.
2. **Binarización y Umbralización:** Cada cuadro de video se procesa para identificar contornos poligonales cerrados de alto contraste blanco y negro.
3. **Identificación del Patrón Hiro:** El marcador **Hiro** posee un patrón asimétrico en su interior que permite al algoritmo determinar de inmediato su posición tridimensional `(X, Y, Z)` y su matriz de rotación `(Pitch, Yaw, Roll)` en el espacio real.
4. **Proyección en el Escenario A-Frame:** AR.js calcula la matriz de transformación de la cámara virtual de A-Frame para que coincida exactamente con la posición y orientación del marcador físico:
   ```html
   <a-marker preset="hiro" id="marcador-hiro">
       <!-- El artefacto 3D se ubica a 0.5 unidades por encima del marcador -->
       <a-entity id="objeto-producto-ar" position="0 0.5 0" scale="0.6 0.6 0.6" ...></a-entity>
   </a-marker>
   ```

### B. Ciclo de Vida del Marcador: Eventos `markerFound` y `markerLost`
AR.js emite eventos específicos cuando el marcador entra o sale del campo de visión de la cámara:
- **`markerFound`:** Se dispara cuando los algoritmos de visión identifican el marcador Hiro con suficiente confianza. En ese momento, el HUD actualiza el indicador a estado verde resplandeciente (`🎯 Marcador Hiro Detectado`) y muestra una notificación toast.
- **`markerLost`:** Se dispara si el usuario retira la cámara del marcador o si la iluminación impide el rastreo. El objeto 3D se oculta automáticamente para evitar proyecciones fantasma y el indicador regresa a estado ámbar (`🔍 Buscando marcador Hiro...`).

```javascript
const marker = document.querySelector('#marcador-hiro');

marker.addEventListener('markerFound', () => {
    trackingBadge.className = 'tracking-badge found';
    trackingText.textContent = 'Marcador Hiro Detectado';
});

marker.addEventListener('markerLost', () => {
    trackingBadge.className = 'tracking-badge searching';
    trackingText.textContent = 'Buscando marcador Hiro...';
});
```

### C. Compatibilidad de Versiones: A-Frame 1.3.0 + AR.js 3.4.5
Uno de los retos académicos más frecuentes en el desarrollo de Realidad Aumentada Web es la **incompatibilidad entre versiones de Three.js y AR.js**:
- Versiones recientes de A-Frame (como 1.5.0) actualizan Three.js a versiones que modifican las firmas de proyección de matrices (`matrixWorldInverse`, `camera.projectionMatrix`), lo cual puede romper el renderizado de AR.js si no se utiliza una compilación empaquetada específica.
- Para garantizar una estabilidad absoluta del 100% sin advertencias en consola, `ar-camara.html` utiliza **A-Frame 1.3.0** enlazado con **AR.js 3.4.5**, mientras que `ar-experiencia.html` se mantiene en **A-Frame 1.5.0**. Al ser páginas HTML completamente independientes, ninguna interfiere con la otra.

### D. Gestión Limpia del Hardware de Cámara (`MediaStream`)
Cuando un usuario interactúa con la cámara web, el navegador mantiene activa la luz o indicador de grabación de hardware, lo que consume batería y puede despertar sospechas de privacidad si no se detiene adecuadamente:
- En `js/ar-camara.js` se implementó la función `releaseCameraStream()` que recorre todos los elementos de video, recupera su `srcObject` y ejecuta `.stop()` sobre cada una de las pistas (`MediaStreamTrack`):
  ```javascript
  function releaseCameraStream() {
    const videos = document.querySelectorAll('video');
    videos.forEach(video => {
      if (video && video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
        video.srcObject = null;
      }
    });
  }
  ```
- Esta función se enlaza preventivamente a los eventos `beforeunload`, `pagehide` y al botón interactivo `← Volver al Showroom 3D`, garantizando que la cámara se apague al instante al abandonar la página.

### E. Aislamiento de Persistencia (`petpixel_ar_camara`)
Para evitar que las configuraciones de escala o color en el modo AR alteren las del showroom convencional, se asignaron claves independientes en `localStorage`:
- **Showroom 3D:** Clave `petpixel_ar_showroom` (escala por defecto `1.0x` para habitación virtual).
- **Modo Cámara AR:** Clave `petpixel_ar_camara` (escala por defecto `0.6x` optimizada para marcadores de tamaño mesa o sobre pantallas de portátiles).

### F. Política de Seguridad y Permisos para Producción (Vercel HTTPS)
Las APIs modernas de medios como `getUserMedia` exigen un contexto seguro (**Secure Context**):
1. **Desarrollo local:** Funciona en `http://localhost` o `http://127.0.0.1`.
2. **Producción:** Requiere protocolo **HTTPS**. Además, para permitir que los navegadores móviles otorguen permiso a la cámara en despliegues estáticos, se añadió la cabecera `camera=(self)` en `vercel.json`:
   ```json
   {
     "key": "Permissions-Policy",
     "value": "fullscreen=(self), autoplay=(self), camera=(self)"
   }
   ```

## 🎨 13. Fase 1: temas, accesibilidad y navegación

Esta fase añade una preferencia visual compartida a las páginas principales y a las dos interfaces AR, sin cambiar las mecánicas de los videojuegos ni los elementos de vídeo de cámara. Se integró en `index.html`, `blog.html`, `contacto.html`, `arcade.html`, `ar-experiencia.html` y `ar-camara.html`.

### A. Variables de color reutilizables (`theme.css`)

`theme.css` define tokens CSS en `:root` para fondo, superficies, tarjetas, cabecera, controles de formulario, HUD, textos, colores de marca, bordes, sombras y foco. Los valores base representan el tema oscuro existente. El selector `html[data-theme="light"]` reemplaza los tokens con una paleta clara violeta, azul y blanca coherente con PetPixel. Los componentes y formularios consumen las mismas variables, de modo que ambos temas se mantienen legibles sin duplicar reglas por cada página.

El archivo declara `color-scheme` para que los controles nativos del navegador acompañen el tema. Los estilos compartidos también ofrecen un control táctil de al menos 44 × 44 px, enlace para saltar al contenido y anillo de foco de 3 px. El color de texto de la tarjeta y el botón de Pong se ajustó para conservar contraste AA medido en Chrome. En el HUD AR se aplican variables a las capas de interfaz, pero las reglas no apuntan a `video`, `canvas` ni a la etiqueta `a-scene`; la imagen de cámara y el renderizador 3D quedan fuera del cambio de paleta.

Para pantallas pequeñas, `theme.css` ajusta el espacio entre enlaces de navegación y permite que el indicador de presupuesto del formulario se divida en varias líneas. `css/ar-camara.css` usa unidades pequeñas de viewport cuando están disponibles para limitar la escena y el canvas al ancho del dispositivo; no altera las dimensiones ni el estilo del vídeo de cámara. El historial de marcadores de Arcade permanece en su contenedor desplazable.

### B. Controlador (`theme.js`) y persistencia

Cada una de las seis páginas carga `theme.js` de forma síncrona en el `<head>`, antes de las hojas de estilo. El controlador lee la clave independiente `petpixel_theme_preference` y establece `data-theme="dark"` o `data-theme="light"` sobre `<html>` antes del primer pintado. Así se evita mostrar brevemente el tema equivocado cuando hay una preferencia guardada. Si el navegador bloquea `localStorage`, la página mantiene el tema oscuro y la alternancia sigue funcionando durante la sesión actual.

Al llegar `DOMContentLoaded`, el controlador localiza `[data-theme-toggle]`, actualiza su etiqueta accesible e icono y enlaza el evento de clic. El botón cambia el atributo del documento y guarda la preferencia. El icono de sol ofrece la acción de cambiar a claro cuando se está en oscuro; el icono de luna ofrece cambiar a oscuro cuando se está en claro. `aria-label`, `aria-pressed` y el texto visualmente oculto comunican estado y acción a tecnologías de asistencia. El evento `storage` sincroniza pestañas abiertas del mismo origen.

El orden de carga es deliberado: el script solo hace una lectura pequeña y una asignación del atributo al inicio; el enlace del botón se realiza tras construir el DOM. No se añadió una biblioteca ni se modificó el almacenamiento de resultados de juegos o de métricas AR.

### C. Semántica y navegación por teclado

Las páginas cuentan con enlace de salto y landmark principal. Las interfaces AR identifican el `a-scene` existente como región principal con nombre y foco, conservando sus componentes A-Frame/AR.js. La página de cámara permite el zoom del navegador mediante su viewport. Los controles mantienen el foco visible y los botones tienen etiquetas; el script de contacto conserva la validación nativa, con un patrón telefónico compatible con las versiones actuales de Chrome.

### D. Pruebas reproducibles

Las pruebas no requieren dependencias npm nuevas. Desde la raíz del repositorio, ejecuta:

```sh
node tests/run-tests.cjs
node tests/browser-tests.cjs
```

La primera orden ejecuta las 11 pruebas de regresión de tema, integración, almacenamiento, contraste, referencias locales y sintaxis. La segunda inicia el servidor local descrito en `tests/server.cjs`, localiza Chrome instalado (o la ruta indicada por `CHROME_BIN`) y lo conduce mediante Chrome DevTools Protocol (CDP) con la API `WebSocket` de Node. Prueba las seis páginas en anchos de 360, 390, 768, 1024 y 1920 px y escribe el informe JSON y capturas reales en `tests/evidence/`. Esta suite se limita al servidor local y no utiliza ni actualiza la versión desplegada.

En la ejecución del 27 de noviembre de 2026, Chrome 158 completó 51 comprobaciones automatizadas con 0 fallos: alternancia y persistencia, teclado/foco, formulario y 30 combinaciones página/viewport sin desbordamiento del documento, además de carga de los juegos y estructuras A-Frame/AR.js. Los ratios medidos para el botón Pong y textos representativos superaron WCAG AA en los dos temas. Las cuatro capturas de portada corresponden a los temas oscuro/claro en 360 y 1920 px.

La suite no concedió permiso de cámara: se comprobó la carga de las librerías, escena, marcador y controlador AR, no la detección óptica física ni la reproducción de un stream real. Tampoco se generó un informe nuevo del validador W3C ni de Lighthouse; no estaban disponibles en el entorno local sin instalar herramientas adicionales. El navegador hizo una petición automática a `/favicon.ico` que devolvió 404, mientras que la página enlaza el icono SVG del proyecto. El informe separa ese recurso de los errores JavaScript, de los que no se detectaron.

## 🚀 14. Space Race: Overdrive — arquitectura del runner 3D

El tercer título del Arcade se implementa en `juegos/space-race.html` y en la carpeta independiente `juegos/space-race/`. Three.js 0.170.0 se carga como módulo ES desde jsDelivr; el simulador (`engine.js`) no depende del DOM ni del renderer y puede probarse directamente con Node. `app.mjs` enlaza la simulación con WebGL, teclado, controles táctiles, HUD y ciclo de vida de la pestaña. `persistence.js` conserva las partidas en una clave independiente. `space-race.css` mantiene el tablero espacial, overlays y controles fuera de las hojas globales de las otras páginas.

### A. Coordenadas tridimensionales y avión

Three.js usa un sistema de ejes consistente: `x` mueve el avión a izquierda/derecha, `y` sube o baja y `z` apunta a lo largo del recorrido. La cámara se sitúa detrás y encima de la nave mirando hacia `-z`; el avión mira a `-z` y permanece cerca de la cámara. El mundo simula el avance desplazando obstáculos desde `z` negativo hacia la nave, en lugar de trasladar la cámara y cada malla del escenario en direcciones distintas.

`makeShip()` construye el avión con geometrías primitivas y una malla propia para las alas: fuselaje cónico, morro, ala extendida, cabina y dos propulsores luminosos. Las geometrías y materiales se crean una vez. Al mover la nave, el grupo completo recibe su posición y una inclinación pequeña para comunicar el viraje. La silueta tiene ala, cuerpo longitudinal y dos motores y es una escena WebGL real, no una perspectiva simulada en 2D.

El fondo de Drakaria usa niebla, suelo cuadriculado, aros concéntricos y la BLM como punto de fuga. La brecha se anuncia al alcanzar 105 unidades; un portal visible se acerca desde z=-68 y el simulador interpola la posición de la nave y del portal en el cruce del plano z=0. El jugador debe quedar dentro de una elipse de abertura de 5.4 por 2.35 unidades. Si la atraviesa, gana 24 de energía, 250 puntos, aceleración ×1.24 y 80 unidades de tramo dimensional; si la pierde, regresa a Drakaria sin premio. La siguiente oportunidad está separada 360 unidades.

### B. Delta time, velocidad y puntuación

`requestAnimationFrame` entrega la hora de cada frame. `app.mjs` calcula `delta = (ahora - frameAnterior) / 1000`, y `engine.js` lo limita a 0.05 segundos. Así las entradas, distancia, aceleración y animación no avanzan más de 50 ms por actualización si el navegador se detuvo un instante; esto también limita saltos después de una pausa o una tarea pesada.

El balance vigente se centraliza en el objeto congelado `BALANCE` de `engine.js`: velocidad inicial 27, crucero máximo 72 unidades/s, ganancia 0.025 por unidad recorrida, aceleración normal 4.2, aceleración de Overdrive 7.2 y multiplicador de Overdrive 2.15. El consumo de energía es 38 puntos/s y la recuperación es 14 puntos/s; el freno aplica 0.56. El FOV responde progresivamente al crucero (69° hasta 78°) y al Overdrive (objetivo 96°). El HUD convierte unidades con el factor existente de `50 × 3.6`; esta escala es una convención arcade. `BALANCE.maxDelta` sigue limitando el paso de simulación a 0.05 s.

La sensación de velocidad combina el movimiento de obstáculos y referencias del suelo, 18 motas próximas y 34 segmentos de estela reutilizados. Las motas se dibujan en los slots inactivos del mismo `InstancedMesh` de los obstáculos, usando geometrías ya cargadas, así no agregan una llamada de dibujo ni crean objetos por frame. Los motores crecen y aumentan su emisión con la velocidad; el FOV, la inclinación del avión y el seguimiento lateral/vertical de cámara responden gradualmente al estado. No se usa motion blur. La capa de partículas y las estelas se ocultan con la opción de movimiento reducido, que también mantiene fijo el FOV en 69°.

Para presentar una velocidad arcade extrema, una unidad de simulación se calibra visualmente a 50 metros: el HUD convierte la velocidad con `50 × 3.6` a km/h y la distancia a metros. Es una escala ficticia del juego, no una medición física del avión. La puntuación combina distancia simulada e incremento de velocidad máxima; el HUD muestra velocidad actual, récord, distancia, puntos, integridad, energía y escenario.

### C. Obstáculos, rutas y colisiones

El simulador conserva un pool fijo de 36 obstáculos. Cada fila usa seis posiciones dispuestas en tres carriles horizontales y dos alturas. `spawnRow()` selecciona dos carriles libres que se pueden alcanzar desde la fila previa; ocupa hasta cuatro espacios y alterna tres patrones (`weave`, `split` y `crosswind`). `intensityTier` progresa cada 240 unidades, aumentando paulatinamente el bloqueo, sin cerrar la ruta. El intervalo de aparición es el mayor entre 22 unidades y el equivalente a 0.9 segundos según la velocidad actual. El pool reutiliza las mismas entidades sin crear y destruir mallas durante la partida.

En el renderer, las posiciones visuales comparten geometría y material mediante `THREE.InstancedMesh`; las instancias inactivas se colapsan a escala cero. Los ocho aros del túnel también se representan con instancias. Esto reduce llamadas de dibujo y asignaciones de memoria. Las colisiones se resuelven con la distancia mínima entre el origen relativo del obstáculo antes y después del delta y el segmento de movimiento. Esta colisión barrida evita que una roca atraviese la nave cuando se acerca a velocidades altas. Un segundo de invulnerabilidad tras un impacto evita consumir toda la integridad en frames contiguos; tres impactos terminan el vuelo.

### D. Controles, pausa y rendimiento

W/S o flechas arriba/abajo cambian `y`; A/D o flechas izquierda/derecha cambian `x`; Shift solicita Overdrive, Espacio frena y Escape pausa. Los controles móviles son botones con eventos Pointer/Touch y liberan la entrada al soltar o cancelar el puntero. La pausa cancela el `requestAnimationFrame` pendiente; reanudar reinicia el reloj para que no se acumule delta. Si la pestaña pasa a segundo plano, el juego se pausa y se cancela el frame; al volver no intenta simular el tiempo oculto.

El renderer desactiva antialias por defecto y limita la relación de píxeles. Si WebGL informa que el renderer es software (SwiftShader/llvmpipe), usa escala 0.65 para reducir el coste de rasterizado; en otros renderers permite hasta 1.0. `prefers-reduced-motion` activa por defecto la opción que quita estelas y vibración suave; ambas pueden controlarse en la interfaz. Antes de salir, se cancelan temporizadores/frames y se liberan las geometrías y materiales únicos de la escena.

### E. Preferencias y récords sin sobrescritura

`persistence.js` guarda puntuación más alta, velocidad máxima, distancia máxima e historial de las últimas 30 partidas bajo `petpixel_space_race_records`. No modifica `petpixel_arcade_data`, las claves heredadas de Pong, `petpixel_ar_showroom`, `petpixel_ar_camara` ni la preferencia `petpixel_theme_preference`. La página Arcade presenta el máximo de puntuación y métricas del historial independiente. Si LocalStorage no está disponible, la sesión sigue jugable; no se afirma que la partida se haya persistido.

### F. Pruebas locales

Desde la raíz del repositorio:

```sh
node tests/run-tests.cjs
node tests/space-race-unit.cjs
node tests/browser-tests.cjs
```

Para iniciar el servidor para una comprobación manual, usa `node tests/server.cjs 4174`. La raíz del portafolio queda en `http://127.0.0.1:4174/index.html` y el juego en `http://127.0.0.1:4174/juegos/space-race.html`. El puerto también se puede elegir con `PETPIXEL_TEST_PORT`; la suite CDP inicia su propia instancia efímera.

`space-race-unit.cjs` cubre límite de delta, progresión de velocidad, consumo y recuperación de energía, rutas libres, colisión barrida, integridad/derrota/reinicio, brecha dimensional, pausa y aislamiento de persistencia. La suite CDP conserva las comprobaciones anteriores de Fase 1 y añade carga Three.js/WebGL, tema, movimiento real, Overdrive/FOV, pausa, controles táctiles, FPS y capturas. `tests/server.cjs` asigna MIME de módulo a `.mjs`; Chrome se arranca con WebGL/SwiftShader. Los PNG y el JSON se guardan en `tests/evidence/`.

La matriz anterior a Fase 2.1 se conserva en `tests/evidence/space-race-phase-2-1-before.json`. La ejecución completa de Chrome 158 headless completó 64/64 comprobaciones del sitio y la simulación 15/15. La muestra corta de vuelo a 1280×800 en SwiftShader y escala 0.65 registró 14.3 FPS en la última repetición frente a 16.7 FPS en la línea base (una diferencia observada de 14.4%). Repeticiones de la versión actual variaron entre 14.2 y 15.8 FPS; renderer, llamadas de dibujo y triángulos finales fueron 14, 6,894 y los mismos de la línea base. La variación de este entorno de software y la medición de ~1.3 s impiden atribuir el cambio a una GPU real. Sigue por debajo de 60 FPS en SwiftShader y no representa una GPU física ni producción. La medición de un teléfono real sigue pendiente. Las capturas y `browser-test-results.json` registran la ejecución local final.

Three.js llega de `https://cdn.jsdelivr.net/npm/three@0.170.0/`; el juego requiere conexión para cargar ese módulo mientras el navegador no lo tenga en caché. La detección óptica de AR no pertenece a esta fase.

### G. Overdrive, brechas y Near Miss — Fase 2.1

Los números de equilibrio están juntos en `BALANCE` para poder probar y ajustar el ritmo sin dispersar constantes. El acelerador normal interpola a un crucero que sube de 27 a 72 unidades/s; mantener Shift apunta a 2.15 veces ese crucero, con aceleración mayor (7.2 frente a 4.2). Al gastar energía a 38 puntos/s, el usuario decide cuánto mantener la ventaja; cuando suelta el botón, la reserva vuelve a 14 puntos/s. Una brecha exitosa añade brevemente otro factor de 1.24. Pruebas comparables con dos motores separados demuestran diferencia de velocidad; Chrome midió una razón aproximada 2.17 durante el segmento automatizado.

El motor anuncia un portal delante de la nave, avanza su coordenada z con la misma velocidad que los obstáculos y resuelve el cruce interpolando el movimiento del portal y de la nave dentro del delta. La comprobación usa una elipse de abertura. De esta manera, una brecha requiere alineación y puede perderse; no se concede el premio por recorrer una distancia o cambiar el color. El cambio de escenario se refleja en paleta de Drakaria/dimensión. Un fallo no da premio y retorna al escenario normal.

Para Near Miss, `update()` resuelve la separación mínima del segmento de movimiento barrido en cada frame. Solo cuando el obstáculo cruza el plano de la nave se revisa que la distancia quede entre el radio de colisión y el margen cercano. El identificador reutilizado de obstáculo guarda `nearMissAwarded`; al reciclarse se reinicia este seguro. La recompensa agrega `bonusScore`, energía, contador de combo y multiplicador. Una colisión (incluido impacto amortiguado por invulnerabilidad) restablece combo. El tiempo avanza con delta capado a 50 ms, por lo que el detector no depende de que el obstáculo caiga exactamente en un frame.

El HUD muestra el combo y el toast comunica cada casi-impacto. Las 18 motas próximas, los segmentos de velocidad, el brillo/alargamiento de motores, el FOV y el seguimiento de cámara refuerzan Overdrive sin blur ni geometrías nuevas por frame. Las motas aprovechan slots libres del `InstancedMesh` que ya se dibuja; las referencias lejanas preexistentes (aros, cuadrícula y BLM) conservan el paralaje de fondo. «Reducir efectos de movimiento» elimina las motas y estelas y mantiene quieto el campo visual.

La progresión aumenta `intensityTier` cada 240 unidades y alterna tres ordenamientos de los obstáculos. Cada fila conserva al menos dos carriles libres alcanzables desde la anterior; el intervalo se relaciona con velocidad para mantener cerca de 0.9 segundos entre patrones, con suelo de 22 unidades.

## 🔎 15. Auditoría integral previa a producción (27-11-2026)

Esta sección documenta el estado verificado del código local al cierre de la auditoría. Los resultados son de Chrome Headless sobre un servidor local; no equivalen a una auditoría de producción ni a una prueba en teléfono físico.

### A. Ciclo de vida de juegos y pestañas ocultas

Los tres juegos usan una cadena de `requestAnimationFrame` cada uno. Pong limita el delta a 33 ms; Fútbol usa `PHYSICS.MAX_DELTA`; Space Race limita el delta a 50 ms y cancela su frame pendiente cuando se pausa. Space Race ya escuchaba `visibilitychange` y detiene el vuelo al ocultar el documento.

La auditoría encontró que Pong y Fútbol limpiaban o podían limpiar las teclas al perder foco, pero mantenían la partida activa con el documento oculto. Ambos controladores ahora escuchan `visibilitychange`: si existe una partida cuando la pestaña pasa a segundo plano, limpian todas las teclas y abren su estado de pausa. Al volver, el jugador debe reanudar explícitamente. No se cambian la física, los marcadores, la IA ni las reglas.

Mientras Pong está pausado o en menú/fin, `render()` sale antes de pintar el Canvas. Fútbol pinta una vez el mensaje de pausa al entrar en ese estado y su loop evita repetir `draw()` durante la pausa y el fin. Los RAF siguen programándose, pero se reduce el trabajo de dibujo en pantallas estáticas. No se afirma que esta revisión pruebe fugas de memoria bajo sesiones de horas.

### B. Interfaz de inspección de Fútbol

`FutbolGame.getState()` entrega al runner de navegador un subconjunto acotado del estado. Su campo `isOver` ahora lee `gameState.isMatchOver`, que sí modifica `finishMatch()`. Antes consultaba una propiedad inexistente, devolviendo `undefined` pese a que el flujo de fin sí había funcionado. La corrección alinea observabilidad y estado interno, sin crear una mecánica.

### C. Favicon y servidor de pruebas

Se agregó `favicon.ico` de 16×16 a la raíz para cubrir la petición automática `/favicon.ico` observada como 404. Vercel puede servirlo estáticamente; no se necesita función de backend o regla especial de rutas. CDP comprobó HTTP 200, MIME `image/x-icon` y 1150 bytes en la ejecución local.

El runner `tests/browser-tests.cjs` automatiza Chrome Headless con Chrome DevTools Protocol y `WebSocket` nativo de Node; no requiere Playwright ni Puppeteer. Chrome y el servidor `tests/server.cjs` se inician con puertos efímeros y un perfil temporal. `fetchWithRetry()` espera hasta 12 intentos (150 ms entre intentos) para conectar los endpoints HTTP de CDP y tolerar la breve carrera de arranque. Las capturas de esta fase se guardan separadamente en `tests/evidence/fase-3/`; los PNG históricos de `tests/evidence/` no se presentan como evidencia de la ejecución actual.

Comandos reproducibles desde la raíz:

```sh
node tests/run-tests.cjs
node tests/space-race-unit.cjs
node tests/browser-tests.cjs
```

La suite de navegador incluye cambio y persistencia del tema, teclado/foco, contraste de componentes representativos, formulario, rutas, juegos y pausas, renderer Three.js y eventos de Near Miss/brecha, y carga del showroom y la estructura AR.js. La cámara física, seguimiento óptico de Hiro y controles táctiles físicos requieren persona/dispositivo; el navegador headless no simula una detección real.

### D. Alcance y límites de medición

La medición de Space Race en la suite se ejecutó en Chrome con SwiftShader (`softwareFallback: true`, `pixelRatio: 0.65`). El FPS de ese renderizador de software es diagnóstico local y no debe tomarse como desempeño de GPU física: el estudiante confirmó mediante prueba manual que el juego vuela fluido en su computador. No se bajó la calidad de Space Race en respuesta a SwiftShader.

El runner de referencias y sintaxis no es un validador oficial W3C. No se encontró instalado `html-validate`, `vnu`, Lighthouse, Playwright ni Puppeteer; no se instaló ninguna dependencia. El DNS externo tampoco resolvió `petpixel-arcade.vercel.app` en esta sesión. En consecuencia, quedan sin verificar los estados actuales de HTTPS/TLS, DNS, cabeceras efectivas del despliegue y CI/CD remoto, además de validación oficial W3C y Lighthouse móvil. La carga de CDN y el seguimiento de marcador en móvil dependen de red y dispositivo.



## 16. Publicación y validaciones de producción — Fase 4

### Rutas limpias de Vercel en Pong

Vercel tiene `cleanUrls: true`: la URL pública `/pinpon/index.html` puede quedar como `/pinpon`. En esa URL, el navegador resuelve un recurso relativo como `game.js` desde la raíz del dominio, no desde la carpeta física `pinpon`. Por eso la página del juego ahora referencia `/pinpon/visual.css` y `/pinpon/game.js` con rutas absolutas desde la raíz. El iframe del runner conserva su URL y aislamiento originales, y el motor de Pong no cambia.

El script `tests/production-smoke.cjs` automatiza Chrome Headless/CDP contra `https://petpixel-arcade.vercel.app`. Verifica las rutas públicas, títulos y landmarks, carga el canvas y el script del juego dentro de los iframes de Pong y Fútbol, alterna el tema, comprueba LocalStorage después de recargar/navegar, revisa favicon y recolecta errores de consola/red. También captura pantallas de portada en escritorio y móvil, resuelve DNS y registra certificado TLS y cabeceras HTTP. Ejecutar con `node tests/production-smoke.cjs`; requiere Chrome local y acceso de red al dominio publicado, no instala paquetes. `node tests/production-w3c.cjs` descarga seis páginas del dominio, las envía por POST al Nu oficial y guarda el reporte JSON con fecha.

### Semántica de Arcade

La publicación produjo tres diagnósticos Nu en `/arcade`: dos cierres duplicados de `main`/`div` y un `h3` que saltaba desde el único `h1`. Se retiró el bloque de filosofía repetido que había quedado después de los scripts, junto con sus cierres sobrantes, y el título de Perfil se convirtió en `h2`. El selector visual correspondiente cambió de `.profile-info h3` a `.profile-info h2`, para conservar la presentación. Esta edición no modifica los controles ni el almacenamiento Arcade.

Antes de enviar esta corrección, la copia local de Arcade dio 0 errores y 0 advertencias en Nu, y las suites estática (12), Space Race (15) y Chrome/CDP local (78) pasaron. Después del push de `a1f5081`, las seis páginas públicas dieron 0 errores y 0 advertencias en Nu; Chrome/CDP verificó las nueve rutas, los temas y los recursos de juegos sin errores de consola/red. Los resultados vigentes están en `tests/evidence/fase-4/w3c-production-final.json` y `production-smoke-results.json`; `INVENTARIO.md` describe las capturas. Las validaciones previas al arreglo se conservan como evidencia histórica y están claramente identificadas.

---

## 11. Visor 3D Space Race integrado en PetPixel

La ruta `/space-race/` sirve una página independiente de exhibición para La Estrella, El Hombre Sin Rostro y el Cíborg. El visor conserva su propio `index.html`, `styles.css`, `app.js` y `models/`, dentro de `space-race/`; así mantiene aislados sus estilos y su escena Three.js del DOM y los juegos del portafolio. La configuración de import maps descarga Three.js 0.187.0 y sus complementos desde jsDelivr.

La cámara usa OrbitControls para girar y hacer zoom. Los botones permiten ver los tres personajes, aislar uno, activar el giro automático, cambiar a wireframe y restablecer la cámara. GLTFLoader sustituye las figuras de demostración al encontrar `models/la_estrella.glb`, `models/hombre_sin_rostro_animado.glb` y `models/cyborg.glb`; el clip del segundo modelo se controla desde el panel de animación. También se puede cargar un GLB local durante la sesión.

Los modelos se integraron inicialmente con sus nombres originales. Las cifras de esta fase inicial y la configuración LFS que se usó entonces están registradas en el historial técnico; la subsección 11.1 documenta los tamaños y la configuración vigentes después de Meshopt.

Se añadió el enlace **Space Race 3D** a las navegaciones principales del portafolio y sus runners de juego. La ruta absoluta `/space-race/` permite volver desde cualquier nivel de carpetas. El menú puede envolver sus elementos en pantallas de escritorio para acomodar el nuevo enlace. `vercel.json` no necesita una regla adicional: el sitio publica archivos estáticos y la carpeta incluye un `index.html`; se conservaron intactas sus reglas y cabeceras.

Para el estado actualizado de optimización y publicación, consulta la subsección siguiente.

### 11.1. Meshopt, respaldo y validación web (27-11-2026)

Los GLB originales se conservaron fuera del repositorio en `C:\Users\Acer\Desktop\SpaceRace_Visor3D-GLB-originales`. Las copias publicables conservan sus nombres y están en `space-race/models/`. Meshopt comprime los datos de geometría sin reducir triángulos; las texturas se convierten a WebP y se eliminan materiales idénticos redundantes. El `GLTFLoader` registra `MeshoptDecoder` antes de iniciar la carga de los modelos.

| Modelo | Original (bytes) | Optimizado (bytes) | Reducción |
| --- | ---: | ---: | ---: |
| La Estrella | 298.378.948 | 34.386.224 | 88,48 % |
| Hombre Sin Rostro animado | 14.047.904 | 2.154.072 | 84,67 % |
| Cíborg | 196.511.020 | 43.957.684 | 77,63 % |
| **Total** | **508.937.872** | **80.497.980** | **84,18 %** |

Chrome local cargó los tres personajes, sus materiales/texturas y los 4.880.138 triángulos totales; se comprobó giro con arrastre, zoom, rotación automática, wireframe, aislamiento, vista conjunta, reinicio y reproducción/pausa del clip `Animation` de 2,5 s del villano. No se comprobó un teléfono físico. La consola no mostró errores; sí una advertencia de Three.js porque el código existente usa `THREE.Clock`, API obsoleta desde r183. El FPS observado localmente rondó 22–38 y no predice el rendimiento de cada dispositivo.

Git no rastrea ningún GLB con LFS y los tres archivos actuales no tienen atributo `filter=lfs`; esta configuración no es necesaria para los modelos ya comprimidos. `SpaceRace_Visor3D/` queda excluida por `.gitignore` y `.vercelignore` para no incluir los originales duplicados en el repositorio o en una carga de CLI. Los GLB de publicación suman 80.497.980 bytes y cada uno está por debajo de 100 MB. La carga fuente estimada con los archivos del sitio y la integración supera 100 MB en conjunto; Vercel documenta ese límite para carga por CLI Hobby, así que publica mediante el Git conectado al proyecto PetPixel existente. Como `vercel.json` usa `cleanUrls: true`, CSS, módulo y modelos usan rutas absolutas bajo `/space-race/` para seguir cargando cuando Vercel normaliza `/space-race/` a `/space-race`. No se necesita una regla nueva en `vercel.json`.
