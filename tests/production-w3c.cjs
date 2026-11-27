/* Valida el HTML publicado usando Nu HTML Checker oficial por POST.
 * Ejecutar: node tests/production-w3c.cjs
 * Solo usa fetch de Node; descarga la respuesta actual de producción y la envía a Nu.
 */
const fs = require('node:fs');
const path = require('node:path');

const origin = 'https://petpixel-arcade.vercel.app';
const routes = ['/', '/blog', '/contacto', '/arcade', '/ar-experiencia', '/ar-camara'];
const validator = 'https://validator.w3.org/nu/?out=json';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const pages = [];
  for (const route of routes) {
    const response = await fetch(new URL(route, origin));
    const html = await response.text();
    if (!response.ok) throw new Error(`${route} devolvió HTTP ${response.status}`);
    let result;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      result = await fetch(validator, {
        method: 'POST',
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'User-Agent': 'PetPixelProductionAudit/1.0' },
        body: html
      });
      if (result.status !== 429) break;
      await wait(Number(result.headers.get('retry-after') || 3) * 1000);
    }
    if (!result.ok) throw new Error(`Nu ${route}: HTTP ${result.status}`);
    const report = await result.json();
    const messages = report.messages.map((message) => ({
      type: message.type,
      subType: message.subType || null,
      line: message.lastLine || null,
      column: message.lastColumn || null,
      message: message.message,
      extract: message.extract || null
    }));
    const summary = { route, status: response.status, errors: messages.filter((item) => item.type === 'error').length, warnings: messages.filter((item) => item.type === 'info' && item.subType === 'warning').length, messages };
    pages.push(summary);
    console.log(`${route}: ${summary.errors} error(es), ${summary.warnings} advertencia(s)`);
    await wait(2000);
  }
  const output = {
    testedAt: new Date().toISOString(),
    source: 'HTML descargado directamente desde producción y validado por Nu oficial vía POST',
    origin,
    validator,
    pages
  };
  const filename = path.join(__dirname, 'evidence', 'fase-4', 'w3c-production-final.json');
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, `${JSON.stringify(output, null, 2)}\n`);
  console.log(`Resultado: ${filename}`);
  if (pages.some((page) => page.errors > 0)) process.exitCode = 1;
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
