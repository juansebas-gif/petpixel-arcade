# 📸 GUÍA DE EVIDENCIAS: ACTIVIDAD 13 — EXPERIENCIA 3D CON A-FRAME

Este documento detalla el protocolo para la toma de las **6 capturas de pantalla manuales** requeridas para la sustentación académica de la actividad **«Realidad Aumentada en la Web: Framework A-Frame y Experiencias Espaciales»** en **PetPixel Indie Game Studio**.

> **Nota:** Las capturas deben ser tomadas directamente por el estudiante en su navegador web (Google Chrome o Edge) para certificar la interacción real en el entorno local o desplegado.

---

## 📋 Lista de Capturas Requeridas

Guarda los archivos de imagen en esta carpeta (`evidencias/actividad-aframe/`) con los nombres exactos:

### 1. `01-escena-3d-inicial.png`
- **Página:** `ar-experiencia.html`.
- **Vista a encuadrar:** Plano general de la escena 3D al cargar por primera vez.
- **Qué debe evidenciarse:**
  - El artefacto tridimensional octaédrico centrado en `position="0 1.2 -3"` sobre su pedestal holográfico neón.
  - El color cian inicial (`#38BDF8`), sus anillos concéntricos orbitantes y partículas suspendidas.
  - La barra superior con la marca `PetPixel 3D Showroom` y el badge `A-Frame 1.5.0`.
  - El panel de control HUD a la izquierda con el contador de interacciones en `0` y escala `1.0x`.

### 2. `02-objeto-tras-interaccion.png`
- **Acción previa:** Hacer clic directamente sobre el artefacto 3D dentro del lienzo (utilizando el cursor del ratón o el retículo central).
- **Qué debe evidenciarse:**
  - El cambio de color del material en el objeto 3D (pasa al siguiente color de la paleta neón, ej. `#A78BFA` púrpura o `#FB7185` rosa).
  - La micro-animación de pulso visual.
  - La notificación flotante (*Toast*) activa en pantalla: `✨ Color cambiado a #...`.

### 3. `03-panel-controles-funcionando.png`
- **Acción previa:** Utilizar los controles del panel HUD:
  - Cambiar el color pulsando un botón de la paleta.
  - Modificar la escala mediante el deslizador o botones `+` / `-` (ej. `1.3x` o `1.5x`).
  - Pulsar el botón `⏸️ Pausar Rotación` (que cambiará visualmente a `▶️ Reanudar Rotación`).
- **Qué debe evidenciarse:**
  - El panel reflejando los nuevos valores (`Escala: 1.3x`, botón de rotación en estado pausado en color rosa).
  - El objeto 3D redimensionado en la escena respondiendo a los atributos modificados en tiempo real.

### 4. `04-registros-localstorage.png`
- **Acción:** Abrir **Chrome DevTools** (`F12` o `Ctrl + Shift + I`).
- **Pestaña:** Ir a **Application** > **Storage** > **Local Storage** > seleccionar el dominio local (`http://localhost:...` o dominio de despliegue).
- **Qué debe evidenciarse:**
  - La clave exclusiva: `petpixel_ar_showroom`.
  - El valor en formato JSON conteniendo los campos actualizados:
    - `"interactionCount"` (número mayor a 0).
    - `"color"` (código hexadecimal del último color).
    - `"scale"` (valor decimal de la escala aplicada).
    - `"isRotating"` (`true` o `false`).
    - `"lastInteractionDate"` (marca temporal ISO).
  - Confirmar que las claves previas del portafolio (`petpixel_arcade_data`) coexisten intactas sin interferencias.

### 5. `05-consola-sin-errores.png`
- **Acción:** En **Chrome DevTools**, abrir la pestaña **Console**.
- **Qué debe evidenciarse:**
  - Tras interactuar con el objeto, pausar rotación y ajustar escalas, la consola debe mostrarse completamente limpia, sin errores en rojo (`Uncaught TypeError`, fallos de WebGL o scripts no encontrados).

### 6. `06-experiencia-publicada-https.png`
- **Acción:** Acceder a la experiencia una vez sincronizada con GitHub y publicada en Vercel bajo URL definitiva HTTPS (ej. `https://tu-proyecto.vercel.app/ar-experiencia.html` o ruta limpia `/ar-experiencia`).
- **Qué debe evidenciarse:**
  - La barra de direcciones del navegador mostrando el candado de seguridad HTTPS activo (`https://...`).
  - La escena 3D y el HUD flotante operando correctamente en el entorno de producción en la nube.

---

## 📷 Capturas Adicionales: Modo Realidad Aumentada con Cámara (`ar-camara.html`)

Para la ampliación de Realidad Aumentada con AR.js y Marcador Hiro, captura las siguientes evidencias (preferiblemente desde un teléfono celular o navegador con webcam):

### 7. `07-ar-camara-buscando-marcador.png`
- **Página:** `ar-camara.html`.
- **Vista:** La cámara activa mostrando el entorno real con el badge superior en color ámbar: `🔍 Buscando marcador Hiro...` y el botón de ayuda `📄 Ver Marcador`.

### 8. `08-ar-camara-marcador-detectado.png`
- **Acción:** Apuntar la cámara hacia el marcador Hiro (impreso en papel o proyectado en la pantalla de un computador/segundo dispositivo desde `assets/imagenes/marcador-hiro.png`).
- **Qué debe evidenciarse:**
  - El artefacto cuántico 3D holográfico proyectado con precisión sobre el marcador físico Hiro.
  - El badge superior en color verde resplandeciente: `🎯 Marcador Hiro Detectado`.
  - El panel de controles interactivo respondiendo en tiempo real.

### 9. `09-ar-camara-localstorage.png`
- **Acción:** Inspeccionar LocalStorage en DevTools.
- **Qué debe evidenciarse:**
  - La clave independiente `petpixel_ar_camara` con su configuración de color, escala y métricas de interacción, conviviendo armónicamente con `petpixel_ar_showroom`.

---

## 🛠️ Procedimiento Rápido de Captura

1. Inicia un servidor web local (ej. mediante extensión Live Server en VS Code o ejecutando un servidor local en el puerto del proyecto).
2. Abre `http://localhost:PUERTO/ar-experiencia.html` en Google Chrome para las capturas 1 a 5.
3. Abre `http://localhost:PUERTO/ar-camara.html` y concede permiso de cámara para las capturas 7 a 9.
4. Utiliza la herramienta de recorte de Windows (`Windows + Shift + S`) o la captura nativa de tu teléfono celular.
5. Abre `F12` para capturar las vistas de Application (Local Storage) y Console sin errores.
6. Guarda cada archivo en formato PNG dentro de esta carpeta.

