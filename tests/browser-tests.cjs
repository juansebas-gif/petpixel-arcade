/* Chrome headless + CDP, sin Playwright/Puppeteer ni paquetes adicionales.
 * Ejecutar: node tests/browser-tests.cjs
 * CHROME_BIN permite indicar otra ruta al ejecutable de Chrome.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '..');
const evidenceDirectory = path.join(__dirname, 'evidence');
const routes = [
  '/index.html',
  '/blog.html',
  '/contacto.html',
  '/arcade.html',
  '/ar-experiencia.html',
  '/ar-camara.html'
];
const widths = [360, 390, 768, 1024, 1920];
const spaceRaceOnly = process.argv.includes('--space-race-only');
const outcomes = [];
const consoleErrors = [];
const resourceErrors = [];
let passed = 0;
let failed = 0;

function record(name, ok, detail) {
  outcomes.push({ name, status: ok ? 'PASS' : 'FAIL', detail: detail || '' });
  if (ok) {
    passed += 1;
    console.log(`PASS ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed += 1;
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function waitForExit(child, timeoutMs = 5000) {
  if (child.exitCode !== null) return Promise.resolve();
  return Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    new Promise((resolve) => setTimeout(resolve, timeoutMs))
  ]);
}

async function waitForHttp(url, child, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`El servidor terminó (${child.exitCode}).`);
    try {
      const response = await fetch(url);
      if (response.ok) return;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw lastError || new Error(`Timeout esperando ${url}`);
}

async function fetchWithRetry(url, options, child, attempts = 12) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Chrome terminó (${child.exitCode}).`);
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      lastError = new Error(`HTTP ${response.status} al consultar ${url}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw lastError || new Error(`No se pudo consultar ${url}`);
}

class DevToolsPage {
  constructor(webSocketUrl) {
    this.socket = new WebSocket(webSocketUrl);
    this.nextId = 0;
    this.pending = new Map();
    this.events = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', () => reject(new Error('No se pudo abrir el socket CDP.')), { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') {
        const exception = message.params.exceptionDetails;
        consoleErrors.push({
          kind: 'exception',
          text: exception.exception?.description || exception.text,
          stack: exception.stackTrace?.callFrames?.slice(0, 4).map((frame) => `${frame.functionName || '(anónimo)'}@${frame.url}:${frame.lineNumber + 1}`) || []
        });
      }
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        const entry = message.params.entry;
        const detail = { source: entry.source, text: entry.text, url: entry.url || '' };
        if (entry.source === 'network') resourceErrors.push(detail);
        else consoleErrors.push({ kind: 'console', ...detail });
      }
      if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) {
        resourceErrors.push({ status: message.params.response.status, url: message.params.response.url });
      }
      const waiters = this.events.get(message.method) || [];
      waiters.forEach((waiter) => waiter(message.params));
    });
  }

  command(method, params = {}, timeoutMs = 15000) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (value) => { clearTimeout(timeout); resolve(value); },
        reject: (error) => { clearTimeout(timeout); reject(error); }
      });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  once(method, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const waiters = this.events.get(method) || [];
        this.events.set(method, waiters.filter((waiter) => waiter !== onEvent));
        reject(new Error(`CDP event timeout: ${method}`));
      }, timeoutMs);
      const onEvent = (params) => {
        clearTimeout(timeout);
        const waiters = this.events.get(method) || [];
        this.events.set(method, waiters.filter((waiter) => waiter !== onEvent));
        resolve(params);
      };
      const waiters = this.events.get(method) || [];
      waiters.push(onEvent);
      this.events.set(method, waiters);
    });
  }

  async evaluate(expression, timeoutMs = 15000) {
    const result = await this.command('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true
    }, timeoutMs);
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }

  async navigate(url) {
    const loaded = this.once('Page.loadEventFired', 30000);
    await this.command('Page.navigate', { url });
    await loaded;
    await this.evaluate('document.readyState === "complete"');
  }

  async screenshot(filename) {
    const result = await this.command('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false
    });
    const outputPath = path.join(evidenceDirectory, filename);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, Buffer.from(result.data, 'base64'));
  }

  close() {
    if (this.socket.readyState === WebSocket.OPEN) this.socket.close();
  }
}

function rgbFromCss(color) {
  const values = color.match(/[\d.]+/g).map(Number);
  return values.slice(0, 3).map((value) => value / 255);
}

function luminance(color) {
  const [red, green, blue] = rgbFromCss(color).map((channel) => channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

async function main() {
  const chromePath = findChrome();
  if (!chromePath) throw new Error('No se encontró Chrome. Define CHROME_BIN con la ruta al ejecutable.');

  fs.mkdirSync(evidenceDirectory, { recursive: true });
  const serverPort = await freePort();
  const debuggingPort = await freePort();
  const baseUrl = `http://127.0.0.1:${serverPort}`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'petpixel-theme-cdp-'));
  const server = spawn(process.execPath, [path.join(__dirname, 'server.cjs')], {
    cwd: projectRoot,
    env: { ...process.env, PETPIXEL_TEST_PORT: String(serverPort) },
    stdio: 'ignore',
    windowsHide: true
  });
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-extensions',
    '--remote-allow-origins=*',
    '--remote-debugging-address=127.0.0.1',
    `--remote-debugging-port=${debuggingPort}`,
    `--user-data-dir=${profile}`,
    'about:blank'
  ], { stdio: 'ignore', windowsHide: true });

  let page;
  try {
    await waitForHttp(`${baseUrl}/index.html`, server);
    const versionUrl = `http://127.0.0.1:${debuggingPort}/json/version`;
    await waitForHttp(versionUrl, chrome);
    const browserInfo = await (await fetchWithRetry(versionUrl, undefined, chrome)).json();
    const targetResponse = await fetchWithRetry(`http://127.0.0.1:${debuggingPort}/json/new?about%3Ablank`, { method: 'PUT' }, chrome);
    const target = await targetResponse.json();
    page = new DevToolsPage(target.webSocketDebuggerUrl);
    await page.ready;
    await page.command('Page.enable');
    await page.command('Runtime.enable');
    await page.command('Log.enable');
    await page.command('Network.enable');
    await page.command('Emulation.setDeviceMetricsOverride', {
      width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false
    });

    if (!spaceRaceOnly) {
    await page.navigate(`${baseUrl}/index.html`);
    record('Chrome real cargó la portada local', true, `${browserInfo.Browser}; ${baseUrl}`);
    const favicon = await page.evaluate('fetch("/favicon.ico").then(async r=>({status:r.status,type:r.headers.get("content-type"),bytes:(await r.arrayBuffer()).byteLength}))');
    record('favicon.ico se sirve desde el origen local', favicon.status === 200 && favicon.type?.includes('image/x-icon') && favicon.bytes > 100, JSON.stringify(favicon));
    record('Tema oscuro predeterminado', await page.evaluate('document.documentElement.dataset.theme === "dark"'));

    await page.evaluate('document.querySelector("[data-theme-toggle]").click()');
    let theme = await page.evaluate('({theme:document.documentElement.dataset.theme, stored:localStorage.getItem("petpixel_theme_preference"), pressed:document.querySelector("[data-theme-toggle]").getAttribute("aria-pressed"), label:document.querySelector("[data-theme-toggle]").getAttribute("aria-label")})');
    record('Alternancia oscura a clara y guardado', theme.theme === 'light' && theme.stored === 'light' && theme.pressed === 'true', JSON.stringify(theme));
    const reloadComplete = page.once('Page.loadEventFired', 30000);
    await page.command('Page.reload', { ignoreCache: true });
    await reloadComplete;
    theme = await page.evaluate('document.documentElement.dataset.theme');
    record('Persistencia después de recargar', theme === 'light', theme);

    await page.navigate(`${baseUrl}/blog.html`);
    theme = await page.evaluate('document.documentElement.dataset.theme');
    record('Persistencia al navegar entre páginas', theme === 'light', `/blog.html: ${theme}`);
    await page.navigate(`${baseUrl}/index.html`);

    // Prueba de teclado real del navegador y estado de foco visible.
    await page.evaluate('document.body.tabIndex=-1; document.body.focus()');
    let focusStyle = {};
    for (let tabCount = 0; tabCount < 20; tabCount += 1) {
      await page.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
      await page.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
      focusStyle = await page.evaluate('({focused:document.activeElement.matches("[data-theme-toggle]"),visible:document.activeElement.matches(":focus-visible"),outline:getComputedStyle(document.activeElement).outlineStyle,width:getComputedStyle(document.activeElement).outlineWidth})');
      if (focusStyle.focused) break;
    }
    await page.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await page.command('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await page.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    const keyboardTheme = await page.evaluate('document.documentElement.dataset.theme');
    record('Alternancia con teclado y foco visible', focusStyle.focused && focusStyle.visible && focusStyle.outline === 'solid' && focusStyle.width === '3px' && keyboardTheme === 'dark', JSON.stringify({ focusStyle, keyboardTheme }));

    // Capturas verificables de ambos temas en anchos móvil y escritorio.
    await page.evaluate('document.activeElement.blur()');
    for (const width of [360, 1920]) {
      await page.command('Emulation.setDeviceMetricsOverride', {
        width, height: 1000, deviceScaleFactor: 1, mobile: width <= 390
      });
      for (const nextTheme of ['dark', 'light']) {
        const current = await page.evaluate('document.documentElement.dataset.theme');
        if (current !== nextTheme) await page.evaluate('document.querySelector("[data-theme-toggle]").click()');
        await new Promise((resolve) => setTimeout(resolve, 300));
        const overflow = await page.evaluate('({viewport:innerWidth,document:document.documentElement.scrollWidth,body:document.body.scrollWidth})');
        record(`Sin desbordamiento portada ${nextTheme} ${width}px`, overflow.document <= width + 1 && overflow.body <= width + 1, JSON.stringify(overflow));
        await page.screenshot(`fase-3/portada-${nextTheme}-${width}.png`);
      }
    }

    // Inspección de ancho y navegación en las páginas principales y AR.
    for (const width of widths) {
      for (const route of routes) {
        await page.command('Emulation.setDeviceMetricsOverride', {
          width, height: 900, deviceScaleFactor: 1, mobile: width <= 768
        });
        await page.navigate(`${baseUrl}${route}`);
        await page.command('Emulation.setDeviceMetricsOverride', {
          width, height: 900, deviceScaleFactor: 1, mobile: width <= 768
        });
        const layout = await page.evaluate('(() => { const offenders=[...document.querySelectorAll("body *")].map(el=>{const r=el.getBoundingClientRect();return {tag:el.tagName,id:el.id,classes:typeof el.className==="string"?el.className:"",left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)} }).filter(el=>el.right>screen.width+1).slice(0,8); return {width:innerWidth,screen:screen.width,visualViewport:visualViewport?.width,visualScale:visualViewport?.scale,viewportMeta:document.querySelector("meta[name=viewport]")?.content,scene:document.querySelector("a-scene")?.getBoundingClientRect().width,canvas:document.querySelector("a-scene canvas")?.getBoundingClientRect().width,document:document.documentElement.scrollWidth,body:document.body.scrollWidth,themeButton:!!document.querySelector("[data-theme-toggle]"),main:!!document.querySelector("main,[role=main]"),offenders} })()');
        const ok = layout.document <= width + 1 && layout.body <= width + 1 && layout.themeButton && layout.main;
        record(`Responsive ${route} ${width}px`, ok, JSON.stringify(layout));
        if (width === 1920 && ['/blog.html', '/contacto.html', '/ar-experiencia.html', '/ar-camara.html'].includes(route)) {
          const label = route.slice(1).replace('.html', '');
          for (const nextTheme of ['dark', 'light']) {
            const current = await page.evaluate('document.documentElement.dataset.theme');
            if (current !== nextTheme) await page.evaluate('document.querySelector("[data-theme-toggle]").click()');
            await page.screenshot(`fase-3/${label}-${nextTheme}-1920.png`);
          }
        }
      }
    }

    const cleanRouteResults = [];
    for (const route of ['', '/blog', '/contacto', '/arcade', '/ar-experiencia', '/ar-camara']) {
      await page.navigate(`${baseUrl}${route}`);
      cleanRouteResults.push({ route: route || '/', title: await page.evaluate('document.title') });
    }
    record('Rutas limpias de Vercel encuentran sus páginas locales', cleanRouteResults.every((item) => item.title.length > 0 && !item.title.includes('404')), JSON.stringify(cleanRouteResults));

    // Contraste calculado sobre los estilos realmente renderizados.
    await page.navigate(`${baseUrl}/index.html`);
    for (const nextTheme of ['dark', 'light']) {
      const current = await page.evaluate('document.documentElement.dataset.theme');
      if (current !== nextTheme) await page.evaluate('document.querySelector("[data-theme-toggle]").click()');
      const colors = await page.evaluate('(() => { const button=document.querySelector(".card-pong .btn-accent"); const card=document.querySelector(".card-pong"); return {theme:document.documentElement.dataset.theme,button:{fg:getComputedStyle(button).color,bg:getComputedStyle(button).backgroundColor},card:{fg:getComputedStyle(card.querySelector(".arcade-title")).color,bg:getComputedStyle(card).backgroundColor},body:{fg:getComputedStyle(document.body).color,bg:getComputedStyle(document.body).backgroundColor}} })()');
      const buttonRatio = contrast(colors.button.fg, colors.button.bg);
      const bodyRatio = contrast(colors.body.fg, colors.body.bg);
      const cardRatio = contrast(colors.card.fg, colors.card.bg);
      record(`Contraste de textos, tarjeta y botón Pong ${nextTheme}`, buttonRatio >= 4.5 && bodyRatio >= 4.5 && cardRatio >= 4.5 && colors.theme === nextTheme, JSON.stringify({ buttonRatio: buttonRatio.toFixed(2), bodyRatio: bodyRatio.toFixed(2), cardRatio: cardRatio.toFixed(2), colors }));
    }

    // Validación del formulario y actualización del control de presupuesto.
    await page.navigate(`${baseUrl}/contacto.html`);
    const invalidForm = await page.evaluate('(() => { const form=document.querySelector(".contact-form-bs"); form.requestSubmit(); return {valid:form.checkValidity(),marked:form.classList.contains("was-validated"),nameLabel:document.querySelector("label[for=nombre]")?.textContent.trim(),emailLabel:document.querySelector("label[for=correo]")?.textContent.trim()} })()');
    record('Formulario rechaza campos vacíos y muestra validación', !invalidForm.valid && invalidForm.marked && invalidForm.nameLabel && invalidForm.emailLabel, JSON.stringify(invalidForm));
    const validForm = await page.evaluate('(() => { const set=(selector,value)=>{document.querySelector(selector).value=value}; set("#nombre","Prueba local"); set("#correo","prueba@example.test"); set("#telefono","+57 300 123 4567"); document.querySelector("#tipo_servicio").value="academico"; set("#mensaje","Mensaje de prueba local"); document.querySelector("#acepto_terminos").checked=true; return document.querySelector(".contact-form-bs").checkValidity() })()');
    record('Formulario acepta los campos válidos', validForm === true);
    const budget = await page.evaluate('(() => { const slider=document.querySelector("#presupuesto"); slider.value="2000000"; slider.dispatchEvent(new Event("input",{bubbles:true})); return document.querySelector("#presupuesto-valor").textContent })()');
    record('Slider de presupuesto actualiza su etiqueta', /2[.]000[.]000/.test(budget), budget);

    // Los runners se cargan dentro de iframes y mantienen sus propias mecánicas.
    for (const [route, property] of [['/juegos/futbol.html', 'FutbolGame'], ['/juegos/pong.html', 'PongGame']]) {
      await page.navigate(`${baseUrl}${route}`);
      const game = await page.evaluate(`(() => { const frame=document.querySelector("iframe"); return {frame:!!frame,loaded:!!frame?.contentDocument && frame.contentDocument.readyState === "complete",game:!!frame?.contentWindow?.${property},canvas:!!frame?.contentDocument?.querySelector("canvas")} })()`);
      record(`Carga del juego ${route}`, game.frame && game.loaded && game.game && game.canvas, JSON.stringify(game));
      if (game.loaded && property === 'PongGame') {
        await page.screenshot('fase-3/pong-menu.png');
        await page.evaluate('document.querySelector("iframe").contentDocument.querySelector("#btn-play").click()');
        await new Promise((resolve) => setTimeout(resolve, 500));
        const playing = await page.evaluate('document.querySelector("iframe").contentWindow.PongGame.getState().gameState');
        record('Pong inicia una partida desde su menú', playing === 'playing', String(playing));
        await page.screenshot('fase-3/pong-partida.png');
        await page.evaluate('document.querySelector("iframe").contentDocument.querySelector("#btn-pause-trigger").click()');
        const paused = await page.evaluate('document.querySelector("iframe").contentDocument.querySelector("#pause-modal").classList.contains("hidden") === false');
        record('Pong expone pausa durante la partida', paused);
        await page.evaluate('document.querySelector("iframe").contentDocument.querySelector("#btn-resume").click()');
        const hiddenPause = await page.evaluate('(() => {const f=document.querySelector("iframe");const d=f.contentDocument;Object.defineProperty(d,"hidden",{configurable:true,value:true});d.dispatchEvent(new Event("visibilitychange"));const paused=!d.querySelector("#pause-modal").classList.contains("hidden");delete d.hidden;d.dispatchEvent(new Event("visibilitychange"));return {paused,visible:d.hidden===false,staysPaused:!d.querySelector("#pause-modal").classList.contains("hidden")}})()');
        record('Pong responde a visibilitychange y espera reanudación', hiddenPause.paused && hiddenPause.visible && hiddenPause.staysPaused, JSON.stringify(hiddenPause));
        await page.evaluate('(() => {const f=document.querySelector("iframe");f.contentDocument.querySelector("#btn-resume").click();f.contentWindow.PongGame.setScore(5,0);f.contentWindow.PongGame.endMatch("player")})()');
        await new Promise((resolve) => setTimeout(resolve, 100));
        const pongRecord = await page.evaluate('(() => {const d=JSON.parse(localStorage.getItem("petpixel_arcade_data")||"null");return {matches:d?.pong?.matchesPlayed||0,wins:d?.pong?.wins||0,lastId:!!d?.pong?.lastMatchId}})()');
        record('Pong persiste el resultado a través de su runner', pongRecord.matches > 0 && pongRecord.wins > 0 && pongRecord.lastId, JSON.stringify(pongRecord));
      } else if (game.loaded && property === 'FutbolGame') {
        await page.screenshot('fase-3/futbol-menu.png');
        await page.evaluate('(() => {const d=document.querySelector("iframe").contentDocument;d.querySelector("#btn-mode-1p").click();d.querySelector("#btn-start-match").click()})()');
        await new Promise((resolve) => setTimeout(resolve, 500));
        const onePlayer = await page.evaluate('document.querySelector("iframe").contentWindow.FutbolGame.getState()');
        record('Fútbol inicia el modo contra IA', onePlayer.mode === '1P' && !onePlayer.isOver, JSON.stringify(onePlayer));
        await page.screenshot('fase-3/futbol-vs-ia.png');
        await page.evaluate('document.querySelector("iframe").contentDocument.querySelector("#btn-pause").click()');
        const paused = await page.evaluate('document.querySelector("iframe").contentWindow.FutbolGame.getState()');
        record('Fútbol pausa la simulación', paused.isPaused === true, JSON.stringify(paused));
        await page.evaluate('document.querySelector("iframe").contentDocument.querySelector("#btn-pause").click()');
        await page.evaluate('document.querySelector("iframe").contentDocument.querySelector("#btn-finish-match").click()');
        const finished = await page.evaluate('document.querySelector("iframe").contentWindow.FutbolGame.getState()');
        record('Fútbol finaliza la partida con su control de interfaz', finished.isOver === true, JSON.stringify(finished));
        await new Promise((resolve) => setTimeout(resolve, 100));
        const footballRecord = await page.evaluate('(() => {const d=JSON.parse(localStorage.getItem("petpixel_arcade_data")||"null");return {matches:d?.futbol?.matchesPlayed||0,history:d?.futbol?.history?.length||0}})()');
        record('Fútbol persiste el resultado recibido por postMessage', footballRecord.matches > 0 && footballRecord.history > 0, JSON.stringify(footballRecord));
        await page.navigate(`${baseUrl}${route}`);
        await page.evaluate('(() => {const d=document.querySelector("iframe").contentDocument;d.querySelector("#btn-mode-2p").click();d.querySelector("#btn-start-match").click()})()');
        await new Promise((resolve) => setTimeout(resolve, 300));
        const twoPlayer = await page.evaluate('document.querySelector("iframe").contentWindow.FutbolGame.getState()');
        record('Fútbol inicia el modo local de dos jugadores', twoPlayer.mode === '2P' && !twoPlayer.isOver, JSON.stringify(twoPlayer));
        await page.screenshot('fase-3/futbol-dos-jugadores.png');
        const hiddenPause = await page.evaluate('(() => {const f=document.querySelector("iframe");const d=f.contentDocument;Object.defineProperty(d,"hidden",{configurable:true,value:true});d.dispatchEvent(new Event("visibilitychange"));const paused=f.contentWindow.FutbolGame.getState().isPaused;delete d.hidden;d.dispatchEvent(new Event("visibilitychange"));return {paused,visible:d.hidden===false,staysPaused:f.contentWindow.FutbolGame.getState().isPaused}})()');
        record('Fútbol responde a visibilitychange y espera reanudación', hiddenPause.paused && hiddenPause.visible && hiddenPause.staysPaused, JSON.stringify(hiddenPause));
      }
    }

    // Comprobar estructura y carga del motor; no se concede permiso a cámara real.
    await page.navigate(`${baseUrl}/ar-experiencia.html`);
    const showroom = await page.evaluate('new Promise(resolve => { const start=Date.now(); const poll=()=>{ const scene=document.querySelector("a-scene"); if ((window.AFRAME && scene?.hasLoaded) || Date.now()-start>12000) resolve({aframe:!!window.AFRAME,loaded:!!scene?.hasLoaded,object:!!document.querySelector("#objeto-producto"),raycaster:!!document.querySelector("a-cursor[raycaster]")}); else setTimeout(poll,100) }; poll() })', 16000);
    record('Carga del showroom A-Frame y su raycaster', showroom.aframe && showroom.loaded && showroom.object && showroom.raycaster, JSON.stringify(showroom));
    await page.screenshot('fase-3/showroom-aframe.png');
    await page.evaluate('document.querySelector("#btn-scale-up").click()');
    const showroomRecord = await page.evaluate('JSON.parse(localStorage.getItem("petpixel_ar_showroom")||"null")');
    record('Showroom persiste métricas tras interacción del HUD', showroomRecord && showroomRecord.interactionCount > 0 && showroomRecord.scale > 0.6, JSON.stringify(showroomRecord));

    await page.navigate(`${baseUrl}/ar-camara.html`);
    const arCamera = await page.evaluate('new Promise(resolve => { const start=Date.now(); const poll=()=>{ const scene=document.querySelector("a-scene"); if ((window.AFRAME && scene?.hasLoaded) || Date.now()-start>12000) resolve({aframe:!!window.AFRAME,loaded:!!scene?.hasLoaded,marker:!!document.querySelector("a-marker[preset=hiro]"),controller:!!window.PetPixelARCamara,videoRule:!!document.querySelector("#arjs-video")}); else setTimeout(poll,100) }; poll() })', 16000);
    record('Carga estructural de AR.js y marcador Hiro', arCamera.aframe && arCamera.loaded && arCamera.marker && arCamera.controller, JSON.stringify(arCamera));
    await page.screenshot('fase-3/interfaz-ar-camara.png');
    await page.evaluate('document.querySelector("#btn-scale-up").click()');
    const cameraRecord = await page.evaluate('JSON.parse(localStorage.getItem("petpixel_ar_camara")||"null")');
    record('Interfaz AR persiste métricas del HUD sin conceder cámara', cameraRecord && cameraRecord.interactionCount > 0 && cameraRecord.scale > 0.6, JSON.stringify(cameraRecord));
    record('No se autorizó el uso de cámara física', true, 'El navegador headless conserva su permiso predeterminado; tracking óptico real queda pendiente.');
    }

    // Space Race: carga WebGL/Three.js, controles, pausa, capturas y FPS local.
    await page.command('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await page.navigate(`${baseUrl}/arcade.html`);
    const arcadeIntegration = await page.evaluate('(() => ({card:!!document.querySelector(".card-space-race"),link:document.querySelector(".card-space-race a")?.getAttribute("href"),metric:!!document.querySelector("#stat-space-race-score"),theme:!!document.querySelector("[data-theme-toggle]")}))()');
    record('Arcade integra Space Race, récord y alternador de tema', arcadeIntegration.card && arcadeIntegration.link === 'juegos/space-race.html' && arcadeIntegration.metric && arcadeIntegration.theme, JSON.stringify(arcadeIntegration));
    await page.screenshot('fase-3/arcade.png');

    await page.navigate(`${baseUrl}/juegos/space-race.html`);
    const gameReady = await page.evaluate('new Promise(resolve => { const start=Date.now(); const poll=()=>{const game=window.SpaceRaceGame;const canvas=document.querySelector("#flight-view canvas");if(game&&canvas)resolve({game:true,canvas:true,webgl:game.rendererInfo.calls>0,mode:game.state.mode});else if(Date.now()-start>25000)resolve({game:!!game,canvas:!!canvas,mode:game?.state?.mode||"missing"});else setTimeout(poll,100)};poll() })', 28000);
    record('Three.js inicializa renderer WebGL y canvas 3D', gameReady.game && gameReady.canvas && gameReady.webgl && gameReady.mode === 'ready', JSON.stringify(gameReady));
    if (gameReady.game && gameReady.canvas) {
      const themeCheck = await page.evaluate('(() => { const button=document.querySelector("[data-theme-toggle]"); const first={theme:document.documentElement.dataset.theme,background:getComputedStyle(document.body).backgroundColor}; button.click(); const second={theme:document.documentElement.dataset.theme,background:getComputedStyle(document.body).backgroundColor}; button.click(); return {first,second} })()');
      record('Tema claro/oscuro también se conserva en la interfaz del juego', themeCheck.first.theme !== themeCheck.second.theme && themeCheck.first.background !== themeCheck.second.background, JSON.stringify(themeCheck));
      await page.screenshot('fase-3/space-race-menu.png');
      await page.evaluate('document.querySelector("#overlay-action").click()');
      await new Promise((resolve) => setTimeout(resolve, 650));
      const moving = await page.evaluate('({mode:window.SpaceRaceGame.state.mode,distance:window.SpaceRaceGame.state.distance,speed:window.SpaceRaceGame.state.speed,integrity:window.SpaceRaceGame.state.health,obstacles:window.SpaceRaceGame.obstacleCount})');
      record('El avión vuela y actualiza velocidad/distancia con delta time', moving.mode === 'playing' && moving.distance > 0 && moving.speed >= 18 && moving.obstacles > 0, JSON.stringify(moving));
      await page.screenshot('fase-3/space-race-flight.png');

      await page.evaluate('window.__srFrameCount=0;window.__srFrameStart=performance.now();(function tick(){if(window.__srFrameStart){window.__srFrameCount+=1;requestAnimationFrame(tick)}})()');
      await new Promise((resolve) => setTimeout(resolve, 1300));
      const measuredFps = await page.evaluate('({fps:window.__srFrameCount/((performance.now()-window.__srFrameStart)/1000),renderer:window.SpaceRaceGame.rendererInfo,quality:window.SpaceRaceGame.rendererQuality})');
      record('Mide FPS del vuelo local sin aplicar un umbral inventado', measuredFps.fps > 0, JSON.stringify({ fps: Number(measuredFps.fps.toFixed(1)), renderer: measuredFps.renderer, quality: measuredFps.quality }));

      const normalSpeed = await page.evaluate('window.SpaceRaceGame.state.speed');
      await page.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, nativeVirtualKeyCode: 16 });
      await new Promise((resolve) => setTimeout(resolve, 650));
      const drive = await page.evaluate('({overdrive:window.SpaceRaceGame.state.overdrive,energy:window.SpaceRaceGame.state.energy,speed:window.SpaceRaceGame.state.speed,fov:window.SpaceRaceGame.cameraFov})');
      await page.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, nativeVirtualKeyCode: 16 });
      record('Overdrive supera al crucero en al menos 80%, consume energía y expande el FOV', drive.overdrive && drive.energy < 100 && drive.speed >= normalSpeed * 1.8 && drive.fov > 69, JSON.stringify({ ...drive, normalSpeed, ratio: Number((drive.speed / normalSpeed).toFixed(2)) }));

      await page.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
      await page.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
      const pausedDistance = await page.evaluate('window.SpaceRaceGame.state.distance');
      await new Promise((resolve) => setTimeout(resolve, 250));
      const pauseCheck = await page.evaluate('({mode:window.SpaceRaceGame.state.mode,distance:window.SpaceRaceGame.state.distance,overlay:!document.querySelector("#game-overlay").hidden})');
      record('Escape pausa y detiene el avance', pauseCheck.mode === 'paused' && pauseCheck.overlay && Math.abs(pauseCheck.distance - pausedDistance) < 0.01, JSON.stringify(pauseCheck));

      await page.evaluate('document.querySelector("#overlay-action").click()');
      await page.evaluate('(() => { const s=window.SpaceRaceGame.state; s.distance=s.nextBreachAt-0.05; s.nextSpawnAt=s.distance+10000; s.energy=55; })()');
      const portalApproach = await page.evaluate('new Promise(resolve=>{const start=performance.now();const poll=()=>{const s=window.SpaceRaceGame.state;const value={stage:s.stage,active:s.portalActive,visible:window.SpaceRaceGame.portalVisible,z:window.SpaceRaceGame.portalZ};if(value.active&&value.visible||performance.now()-start>3500)resolve(value);else setTimeout(poll,40)};poll()})', 5000);
      record('La brecha aparece como portal visible y activo en la escena Three.js', portalApproach.stage === 'Portal de brecha' && portalApproach.active && portalApproach.visible && portalApproach.z < 0, JSON.stringify(portalApproach));
      if (portalApproach.visible) await page.screenshot('fase-3/space-race-breach.png');
      await page.evaluate('window.SpaceRaceGame.state.portalZ=-0.01');
      const breachEntry = await page.evaluate('new Promise(resolve=>{const start=performance.now();const poll=()=>{const s=window.SpaceRaceGame.state;const value={stage:s.stage,active:s.portalActive,visible:window.SpaceRaceGame.portalVisible,energy:s.energy,bonusScore:s.bonusScore};if(s.stage==="Brecha dimensional"||performance.now()-start>3500)resolve(value);else setTimeout(poll,40)};poll()})', 5000);
      record('Atravesar el portal inicia la dimensión y activa la recompensa', breachEntry.stage === 'Brecha dimensional' && !breachEntry.active && breachEntry.bonusScore >= 250 && breachEntry.energy > 55, JSON.stringify(breachEntry));

      const comboScenario = await page.evaluate('(() => { const e=window.SpaceRaceEngine.createEngine({random:()=>0.6}); e.start(); e.obstacles.forEach(o=>o.active=false); e.state.energy=30; const o=e.obstacles[0]; Object.assign(o,{active:true,x:2.2,y:0,z:-0.5,nearMissAwarded:false}); e.update(0.05,{}); const first={combo:e.state.combo,multiplier:e.state.multiplier,bonusScore:e.state.bonusScore,nearMisses:e.state.nearMisses}; e.update(0.05,{}); const duplicate={bonusScore:e.state.bonusScore,nearMisses:e.state.nearMisses}; return {first,duplicate} })()');
      record('Near Miss y protección contra recompensa duplicada en Chrome', comboScenario.first.nearMisses === 1 && comboScenario.first.multiplier === 1 && comboScenario.duplicate.nearMisses === 1 && comboScenario.duplicate.bonusScore === comboScenario.first.bonusScore, JSON.stringify(comboScenario));

      await page.command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      const touchControls = await page.evaluate('(() => ({directions:[...document.querySelectorAll(".sr-touch [data-control]")].length,overdrive:!!document.querySelector(".sr-touch-extra [data-control=overdrive]"),brake:!!document.querySelector(".sr-touch-extra [data-control=brake]"),visible:getComputedStyle(document.querySelector(".sr-touch")).display!=="none",canvasWidth:document.querySelector("#flight-view canvas").clientWidth,documentWidth:document.documentElement.scrollWidth}))()');
      record('Controles táctiles y layout móvil están disponibles', touchControls.directions === 4 && touchControls.overdrive && touchControls.brake && touchControls.visible && touchControls.documentWidth <= 390 && touchControls.canvasWidth <= 390, JSON.stringify(touchControls));
      if ((await page.evaluate('window.SpaceRaceGame.state.mode')) === 'paused') await page.evaluate('document.querySelector("#overlay-action").click()');
      await page.command('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      const rightButton = await page.evaluate('(() => { const r=document.querySelector("[data-control=right]").getBoundingClientRect(); return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)} })()');
      await page.command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...rightButton, id: 1, radiusX: 5, radiusY: 5, force: 1 }] });
      await new Promise((resolve) => setTimeout(resolve, 420));
      await page.command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const touchMovement = await page.evaluate('({mode:window.SpaceRaceGame.state.mode,x:window.SpaceRaceGame.state.x})');
      record('El control táctil mueve el avión en el renderer móvil', touchMovement.mode === 'playing' && touchMovement.x > 0, JSON.stringify(touchMovement));
      await page.evaluate('document.querySelector("#reduced-motion").checked=true');
      await page.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, nativeVirtualKeyCode: 16 });
      await new Promise((resolve) => setTimeout(resolve, 500));
      const reducedMotion = await page.evaluate('({enabled:document.querySelector("#reduced-motion").checked,fov:window.SpaceRaceGame.cameraFov,overdrive:window.SpaceRaceGame.state.overdrive})');
      await page.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, nativeVirtualKeyCode: 16 });
      await page.evaluate('document.querySelector("#reduced-motion").checked=false');
      record('Movimiento reducido conserva Overdrive sin expansión de FOV', reducedMotion.enabled && reducedMotion.overdrive && reducedMotion.fov <= 70, JSON.stringify(reducedMotion));
      await page.screenshot('fase-3/space-race-mobile-flight.png');
    }

    record('Sin excepciones ni errores de consola JavaScript', consoleErrors.length === 0, JSON.stringify(consoleErrors));
    const report = {
      testedAt: new Date().toISOString(),
      browser: browserInfo.Browser,
      localOrigin: baseUrl,
      viewportWidths: widths,
      screenshots: (() => {
        const currentEvidence = path.join(evidenceDirectory, 'fase-3');
        const selectedRaceShots = new Set([
          'space-race-menu.png',
          'space-race-flight.png',
          'space-race-breach.png',
          'space-race-mobile-flight.png'
        ]);
        const collect = (directory, relative = '') => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
          const next = path.join(relative, entry.name);
          return entry.isDirectory()
            ? collect(path.join(directory, entry.name), next)
            : entry.name.endsWith('.png') ? [next] : [];
        });
        return collect(currentEvidence, 'fase-3').filter((file) => {
          const name = path.basename(file);
          return !name.startsWith('space-race-') || selectedRaceShots.has(name);
        });
      })(),
      passed,
      failed,
      outcomes,
      consoleErrors,
      resourceErrors,
      notes: ['No se concedió permiso de cámara; la detección física del marcador requiere un teléfono real.', 'La FPS se mide en esta ejecución local de Chrome headless; no representa dispositivos móviles físicos ni producción.']
    };
    fs.writeFileSync(path.join(evidenceDirectory, 'browser-test-results.json'), `${JSON.stringify(report, null, 2)}\n`);
  } finally {
    if (page) page.close();
    try { chrome.kill(); } catch (error) { /* Ya estaba cerrado. */ }
    try { server.kill(); } catch (error) { /* Ya estaba cerrado. */ }
    await Promise.all([waitForExit(chrome), waitForExit(server)]);
    const tempRoot = path.resolve(os.tmpdir());
    const profilePath = path.resolve(profile);
    if (profilePath.startsWith(`${tempRoot}${path.sep}`) && path.basename(profilePath).startsWith('petpixel-theme-cdp-')) {
      fs.rmSync(profilePath, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 });
    }
  }

  console.log(`\nChrome/CDP: ${passed} superadas, ${failed} fallidas.`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`ERROR DE EJECUCIÓN CDP: ${error.stack || error.message}`);
  process.exitCode = 2;
});
