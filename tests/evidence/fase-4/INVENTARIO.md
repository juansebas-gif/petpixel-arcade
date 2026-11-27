# Evidencias de producción — Fase 4

Fecha: 27-11-2026. Dominio: `https://petpixel-arcade.vercel.app/`. Versión verificada: commit `a1f508112682ab7e749732fc588ff44cbbf6209f` en `main`; push confirmado. La versión corregida de Arcade ya respondía desde Vercel (HTTP 200, `X-Vercel-Cache: MISS`) antes de ejecutar las pruebas finales.

## Archivos

- `production-smoke-results.json`: Chrome Headless 158/CDP, 9 rutas públicas, resultados de tema, persistencia, formulario, frames/juegos, favicon, errores de consola/red, DNS, TLS y cabeceras. Ejecución final 2026-11-27 17:46:47 UTC.
- `portada-dark-1440.png`, `portada-light-1440.png`, `portada-mobile-dark-390.png`, `portada-mobile-light-390.png`: capturas tomadas por Chrome desde el dominio de producción, no desde el servidor local.
- `w3c-production-final.json`: salida Nu oficial POST para el HTML descargado de portada, blog, contacto, Arcade, showroom y AR cámara. Las seis rutas dieron 0 errores y 0 advertencias; ejecución 2026-11-27 17:45:20 UTC.
- `w3c-production-results.json`: resultados históricos de la primera revisión, antes de corregir Arcade; conserva sus 3 diagnósticos.
- `production-smoke-before-fix.json`: salida que conserva los 404 de los recursos relativos de Pong antes del commit `fcdeb6d`.
- `production-smoke-after-pong-fix.json`: navegador tras corregir Pong y antes de corregir la semántica Arcade.
- `pagespeed-mobile-production.json`: intento oficial PageSpeed; API 429 e interfaz 200 sin resultado, por eso puntuaciones nulas.

## Repetición

Desde la raíz, con Chrome instalado y conexión al sitio:

```sh
node tests/production-smoke.cjs
node tests/production-w3c.cjs
```

La prueba no envía el formulario y el navegador headless no concede permiso ni realiza seguimiento óptico de cámara; el marcador Hiro físico requiere una prueba humana con móvil.
