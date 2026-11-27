/* Suite sin dependencias externas: node tests/run-tests.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const themeScript = fs.readFileSync(path.join(root, 'theme.js'), 'utf8');
let passed = 0;

function test(name, callback) {
  callback();
  passed += 1;
  console.log(`PASS ${name}`);
}

function createHarness(storage, storageThrows = false) {
  const listeners = {};
  const attributes = {};
  const icon = { textContent: '' };
  const label = { textContent: '' };
  const buttonListeners = {};
  const button = {
    setAttribute(name, value) { attributes[name] = value; },
    getAttribute(name) { return attributes[name]; },
    querySelector(selector) {
      if (selector === '[data-theme-icon]') return icon;
      if (selector === '[data-theme-label]') return label;
      return null;
    },
    addEventListener(name, callback) { buttonListeners[name] = callback; }
  };
  let domReady;
  const document = {
    documentElement: { dataset: {} },
    querySelector(selector) { return selector === '[data-theme-toggle]' ? button : null; },
    addEventListener(name, callback) { if (name === 'DOMContentLoaded') domReady = callback; }
  };
  const localStorage = {
    getItem(key) {
      if (storageThrows) throw new Error('storage unavailable');
      return Object.prototype.hasOwnProperty.call(storage, key) ? storage[key] : null;
    },
    setItem(key, value) {
      if (storageThrows) throw new Error('storage unavailable');
      storage[key] = value;
    }
  };
  const window = {
    localStorage,
    addEventListener(name, callback) { listeners[name] = callback; }
  };

  vm.runInNewContext(themeScript, { document, window });
  return {
    root: document.documentElement,
    button,
    attributes,
    icon,
    label,
    ready: () => domReady(),
    click: () => buttonListeners.click(),
    storageEvent: (event) => listeners.storage(event)
  };
}

function walk(directory, result = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath, result);
    else result.push(fullPath);
  }
  return result;
}

function tokenFromBlock(css, selector, token) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = css.match(new RegExp(`${escaped}\\s*\\{([^}]+)\\}`));
  assert.ok(block, `No se encontró el bloque ${selector}`);
  const value = block[1].match(new RegExp(`${token}:\\s*(#[0-9a-fA-F]{3,8})`));
  assert.ok(value, `No se encontró ${token} en ${selector}`);
  return value[1];
}

function luminance(hex) {
  let value = hex.slice(1);
  if (value.length === 3) value = value.split('').map((part) => part + part).join('');
  const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255);
  const linear = channels.map((channel) => channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

const storage = { petpixel_theme_preference: 'light' };
let page = createHarness(storage);

test('Aplica el tema guardado antes del evento DOMContentLoaded', () => {
  assert.equal(page.root.dataset.theme, 'light');
});

test('Expone etiqueta, estado e icono accesibles para el tema claro', () => {
  page.ready();
  assert.equal(page.attributes['aria-label'], 'Cambiar a tema oscuro');
  assert.equal(page.attributes['aria-pressed'], 'true');
  assert.equal(page.icon.textContent, '🌙');
  assert.equal(page.label.textContent, 'Cambiar a tema oscuro');
});

test('Alterna a oscuro y persiste la preferencia con clave independiente', () => {
  page.click();
  assert.equal(page.root.dataset.theme, 'dark');
  assert.equal(storage.petpixel_theme_preference, 'dark');
  assert.equal(page.attributes['aria-pressed'], 'false');
  assert.equal(page.icon.textContent, '☀️');
});

test('Restaura la preferencia después de recargar o navegar a otra página', () => {
  page = createHarness(storage);
  assert.equal(page.root.dataset.theme, 'dark');
  page.ready();
  page.click();
  page = createHarness(storage);
  assert.equal(page.root.dataset.theme, 'light');
});

test('Mantiene un fallback oscuro si LocalStorage no está disponible', () => {
  page = createHarness({}, true);
  assert.equal(page.root.dataset.theme, 'dark');
  page.ready();
  page.click();
  assert.equal(page.root.dataset.theme, 'light');
});

test('Sincroniza cambios de tema recibidos desde otra pestaña', () => {
  page = createHarness(storage);
  page.storageEvent({ key: 'petpixel_theme_preference', newValue: 'dark' });
  assert.equal(page.root.dataset.theme, 'dark');
});

const pages = [
  ['index.html', '#main-content'],
  ['blog.html', '#main-content'],
  ['contacto.html', '#main-content'],
  ['arcade.html', '#main-content'],
  ['ar-experiencia.html', '#main-content'],
  ['ar-camara.html', '#main-content']
];

test('Integra tema, control y salto al contenido en las seis interfaces solicitadas', () => {
  for (const [file, target] of pages) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(html, /<script\s+src="theme\.js"><\/script>/, `${file}: theme.js`);
    assert.match(html, /<link\s+rel="stylesheet"\s+href="theme\.css">/, `${file}: theme.css`);
    assert.match(html, /data-theme-toggle/, `${file}: control de tema`);
    assert.ok(html.includes(`href="${target}"`), `${file}: enlace para saltar al contenido`);
    assert.ok(html.includes('id="main-content"'), `${file}: destino del salto`);
  }
});

test('favicon.ico raíz tiene cabecera ICO válida y no requiere conversión de servidor', () => {
  const faviconPath = path.join(root, 'favicon.ico');
  assert.ok(fs.existsSync(faviconPath), 'favicon.ico debe servirse como archivo estático desde la raíz');
  const favicon = fs.readFileSync(faviconPath);
  assert.equal(favicon.readUInt16LE(0), 0, 'campo reservado ICO');
  assert.equal(favicon.readUInt16LE(2), 1, 'tipo ICO');
  assert.ok(favicon.readUInt16LE(4) >= 1, 'debe incluir al menos una imagen');
  assert.equal(favicon[6], 16, 'ancho de imagen');
  assert.equal(favicon[7], 16, 'alto de imagen');
  assert.equal(favicon.readUInt16LE(12), 32, 'profundidad de color');
});

test('El CSS compartido no aplica reglas al video, canvas o escena A-Frame', () => {
  const css = fs.readFileSync(path.join(root, 'theme.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /(?:^|[,\s])(?:video|canvas|a-scene)(?:\s|[.#:[,])/m);
});

test('Texto blanco en botones primarios y Pong cumple WCAG AA en ambos temas', () => {
  const css = fs.readFileSync(path.join(root, 'theme.css'), 'utf8');
  const blocks = [':root', 'html[data-theme="light"]'];
  for (const selector of blocks) {
    const primary = tokenFromBlock(css, selector, '--color-primary-btn');
    const accent = tokenFromBlock(css, selector, '--color-accent-button');
    assert.ok(contrast('#ffffff', primary) >= 4.5, `${selector}: texto blanco sobre ${primary}`);
    assert.ok(contrast('#ffffff', accent) >= 4.5, `${selector}: texto blanco sobre ${accent}`);
  }
});

test('Las 246 o más referencias HTML locales existentes siguen resolviendo', () => {
  const htmlFiles = walk(root).filter((file) => file.endsWith('.html'));
  let references = 0;
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    for (const match of html.matchAll(/\b(?:href|src|poster|action)\s*=\s*(["'])([^"']+)\1/gi)) {
      let reference = match[2];
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(reference)) continue;
      references += 1;
      reference = decodeURIComponent(reference.split(/[?#]/)[0]);
      if (!reference) continue;
      let target = reference.startsWith('/')
        ? path.join(root, reference.slice(1))
        : path.resolve(path.dirname(file), reference);
      if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
      assert.ok(fs.existsSync(target), `${path.relative(root, file)} -> ${reference}`);
    }
  }
  assert.ok(references >= 246, `Solo se revisaron ${references} referencias`);
  console.log(`  ${htmlFiles.length} HTML; ${references} referencias locales`);
});

test('Todos los JavaScript del proyecto pasan node --check', () => {
  const scripts = walk(root).filter((file) => file.endsWith('.js'));
  for (const file of scripts) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${path.relative(root, file)}: ${result.stderr || result.stdout}`);
  }
  console.log(`  ${scripts.length} scripts JavaScript`);
});

console.log(`\n${passed} pruebas superadas.`);
