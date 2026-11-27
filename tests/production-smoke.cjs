/* Smoke test de producción con Chrome headless y CDP; sin dependencias npm.
 * Ejecutar: node tests/production-smoke.cjs
 * CHROME_BIN permite indicar otra ruta al ejecutable de Chrome.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const tls = require('node:tls');
const dns = require('node:dns').promises;
const { spawn } = require('node:child_process');

const origin = 'https://petpixel-arcade.vercel.app';
const evidenceDir = path.join(__dirname, 'evidence', 'fase-4');
const routes = ['/', '/blog', '/contacto', '/arcade', '/juegos/pong', '/juegos/futbol', '/juegos/space-race', '/ar-experiencia', '/ar-camara'];
const failures = [];
const consoleErrors = [];
const resourceErrors = [];

function findChrome() {
  return [process.env.CHROME_BIN, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium']
    .filter(Boolean).find((candidate) => fs.existsSync(candidate));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
  });
}

async function inspectTlsAndDns() {
  const addresses = await dns.lookup('petpixel-arcade.vercel.app', { all: true });
  const certificate = await new Promise((resolve, reject) => {
    const socket = tls.connect({ host: 'petpixel-arcade.vercel.app', port: 443, servername: 'petpixel-arcade.vercel.app' }, () => {
      const cert = socket.getPeerCertificate();
      resolve({ authorized: socket.authorized, authorizationError: socket.authorizationError || null, protocol: socket.getProtocol(), subject: cert.subject, issuer: cert.issuer, validFrom: cert.valid_from, validTo: cert.valid_to, fingerprint256: cert.fingerprint256 });
      socket.end();
    });
    socket.setTimeout(15000, () => { socket.destroy(new Error('Timeout TLS')); });
    socket.once('error', reject);
  });
  return { addresses, tls: certificate };
}

class CdpPage {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', () => reject(new Error('No se pudo abrir CDP')), { once: true });
    });
    this.socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data);
      if (message.id && this.pending.has(message.id)) {
        const waiter = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) waiter.reject(new Error(message.error.message));
        else waiter.resolve(message.result);
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') consoleErrors.push(message.params.exceptionDetails.text || 'Runtime exception');
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        const entry = message.params.entry;
        (entry.source === 'network' ? resourceErrors : consoleErrors).push(entry.text);
      }
      if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) {
        resourceErrors.push(`${message.params.response.status} ${message.params.response.url}`);
      }
      for (const callback of this.events.get(message.method) || []) callback(message.params);
    });
  }
  command(method, params = {}, timeout = 20000) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`Timeout CDP ${method}`)); }, timeout);
      this.pending.set(id, {
        resolve: (value) => { clearTimeout(timer); resolve(value); },
        reject: (error) => { clearTimeout(timer); reject(error); }
      });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
  once(method, timeout = 45000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.events.set(method, (this.events.get(method) || []).filter((fn) => fn !== done)); reject(new Error(`Timeout ${method}`)); }, timeout);
      const done = (params) => { clearTimeout(timer); this.events.set(method, (this.events.get(method) || []).filter((fn) => fn !== done)); resolve(params); };
      this.events.set(method, [...(this.events.get(method) || []), done]);
    });
  }
  async evaluate(expression) {
    const result = await this.command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  async navigate(url) {
    const loaded = this.once('Page.loadEventFired');
    await this.command('Page.navigate', { url });
    await loaded;
  }
  async screenshot(name) {
    const result = await this.command('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.mkdirSync(evidenceDir, { recursive: true });
    fs.writeFileSync(path.join(evidenceDir, name), Buffer.from(result.data, 'base64'));
  }
}

async function main() {
  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome no está instalado; define CHROME_BIN.');
  const port = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'petpixel-production-cdp-'));
  const chrome = spawn(chromePath, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-extensions',
    '--remote-allow-origins=*', '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`, 'about:blank'
  ], { stdio: 'ignore', windowsHide: true });
  let page;
  const routeResults = [];
  let productionFormValidation = null;
  try {
    const endpoint = `http://127.0.0.1:${port}/json`;
    let targets;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      try { const response = await fetch(endpoint); if (response.ok) { targets = await response.json(); break; } } catch {}
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (!targets) throw new Error('Chrome CDP no inició.');
    const target = targets.find((item) => item.type === 'page');
    page = new CdpPage(target.webSocketDebuggerUrl);
    await page.ready;
    for (const method of ['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable']) await page.command(method);

    await page.command('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    for (const route of routes) {
      const response = await fetch(origin + route, { redirect: 'follow' });
      const finalUrl = response.url;
      await page.navigate(finalUrl);
      const detail = await page.evaluate(`({title:document.title, main:!!document.querySelector('main,[role="main"],a-scene'), theme:document.documentElement.dataset.theme||null, frames:Array.from(document.querySelectorAll('iframe')).map(frame=>{try{const doc=frame.contentDocument;return {src:frame.src,ready:doc?.readyState,gameCanvas:!!doc?.querySelector('#gameCanvas,#game-canvas'),gameScript:!!Array.from(doc?.scripts||[]).find(script=>{const url=decodeURIComponent(script.src);return url.includes('/pinpon/game.js')||url.includes('/futbol 2d atari/js/futbol.js')})}}catch{return {src:frame.src,accessible:false}}}), canvas:document.querySelectorAll('canvas').length, scene:!!document.querySelector('a-scene'), marker:!!document.querySelector('a-marker[type="barcode"],a-marker[value="0"],a-marker[preset="hiro"]')})`);
      const selectedHeaders = Object.fromEntries(['content-type', 'strict-transport-security', 'permissions-policy', 'referrer-policy', 'x-content-type-options', 'x-frame-options', 'x-vercel-id', 'x-vercel-cache'].map((name) => [name, response.headers.get(name)]).filter(([, value]) => value));
      routeResults.push({ route, status: response.status, finalUrl, headers: selectedHeaders, ...detail });
      if (!response.ok) failures.push(`${route} devolvió HTTP ${response.status}`);
      if (!detail.title) failures.push(`${route} no tiene title`);
      if ((route === '/juegos/pong' || route === '/juegos/futbol') && !detail.frames.some((frame) => frame.gameCanvas && frame.gameScript)) failures.push(`${route} no cargó su juego dentro del iframe`);
      if (route === '/contacto') {
        productionFormValidation = await page.evaluate(`(() => {
          const form = document.querySelector('form.contact-form-bs');
          if (!form) return { found: false };
          const emptyRejected = !form.checkValidity();
          document.querySelector('#nombre').value = 'Prueba PetPixel';
          document.querySelector('#correo').value = 'prueba@example.com';
          document.querySelector('#telefono').value = '+573001234567';
          document.querySelector('#tipo_servicio').value = 'desarrollo_juegos';
          document.querySelector('#mensaje').value = 'Prueba automatizada local de validación del formulario.';
          document.querySelector('#acepto_terminos').checked = true;
          return { found: true, emptyRejected, validAccepted: form.checkValidity(), submitted: false };
        })()`);
        if (!productionFormValidation.found || !productionFormValidation.emptyRejected || !productionFormValidation.validAccepted) failures.push(`Validación del formulario de producción incorrecta: ${JSON.stringify(productionFormValidation)}`);
      }
    }

    await page.command('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await page.navigate(`${origin}/`);
    await page.evaluate('localStorage.removeItem("petpixel_theme_preference"); location.reload()');
    await page.once('Page.loadEventFired').catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 500));
    const themeButton = await page.evaluate('!!document.querySelector("[data-theme-toggle]")');
    if (!themeButton) failures.push('No se encontró el botón de tema en producción.');
    await page.screenshot('portada-dark-1440.png');
    await page.evaluate('document.querySelector("[data-theme-toggle]").click()');
    const lightTheme = await page.evaluate('({theme:document.documentElement.dataset.theme,stored:localStorage.getItem("petpixel_theme_preference")})');
    if (lightTheme.theme !== 'light' || lightTheme.stored !== 'light') failures.push(`Alternancia/persistencia falló: ${JSON.stringify(lightTheme)}`);
    await page.screenshot('portada-light-1440.png');
    await page.command('Page.reload');
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const reloaded = await page.evaluate('document.documentElement.dataset.theme');
    if (reloaded !== 'light') failures.push('El tema claro no persistió tras recargar.');
    await page.navigate(`${origin}/blog`);
    const navigated = await page.evaluate('document.documentElement.dataset.theme');
    if (navigated !== 'light') failures.push('El tema claro no persistió al navegar.');
    await page.command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await page.navigate(`${origin}/`);
    await page.screenshot('portada-mobile-light-390.png');
    await page.evaluate('document.querySelector("[data-theme-toggle]").click()');
    await page.screenshot('portada-mobile-dark-390.png');

    const favicon = await fetch(`${origin}/favicon.ico`, { method: 'HEAD' });
    if (!favicon.ok) failures.push(`favicon devolvió HTTP ${favicon.status}`);
    const infrastructure = await inspectTlsAndDns();
    const result = {
      testedAt: new Date().toISOString(), origin, browser: 'Chrome Headless/CDP',
      routes: routeResults, theme: { button: themeButton, lightToggle: lightTheme, afterReload: reloaded, afterNavigation: navigated },
      formValidation: productionFormValidation,
      favicon: { status: favicon.status, contentType: favicon.headers.get('content-type') },
      infrastructure,
      consoleErrors: [...new Set(consoleErrors)], resourceErrors: [...new Set(resourceErrors)], failures
    };
    fs.mkdirSync(evidenceDir, { recursive: true });
    fs.writeFileSync(path.join(evidenceDir, 'production-smoke-results.json'), `${JSON.stringify(result, null, 2)}\n`);
    console.log(JSON.stringify(result, null, 2));
    if (failures.length) process.exitCode = 1;
  } finally {
    page?.socket.close();
    chrome.kill();
    await new Promise((resolve) => chrome.once('exit', resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
