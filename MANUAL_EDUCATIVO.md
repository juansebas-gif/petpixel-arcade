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




