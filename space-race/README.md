# Space Race — Visor web de la tríada

Proyecto web estático con **Three.js 0.187.0**, controles de cámara, presentación de los tres personajes, carga GLB, modo aislado, wireframe, contador de FPS y reproducción de animaciones incrustadas.

## 1. Colocar tus modelos

Copia dentro de la carpeta `models/` estos tres archivos **.glb** (nombres exactos, sin espacios ni mayúsculas):

```
models/
  la_estrella.glb
  hombre_sin_rostro_animado.glb
  cyborg.glb
```

**No recibí tus modelos 3D en esta conversación**, por lo que el ZIP incluye el visor terminado pero no los tres archivos GLB. Mientras falten, se muestran **figuras temporales de demostración**, claramente identificadas. La página sustituye cada figura automáticamente cuando encuentra su GLB.

También puedes pulsar **Cargar GLB** junto a un personaje para probar un archivo local en esa sesión. Para que quede publicado permanentemente, copia el archivo al directorio `models/` antes de desplegar.

## 2. Ejecutar en Windows

**Opción A — Rápida**: doble clic en `INICIAR_WINDOWS.bat` si tienes Python instalado. Abre `http://localhost:5500`.

**Opción B — VS Code**: abre esta carpeta con VS Code y usa la extensión **Live Server** → "Open with Live Server" sobre `index.html`.

**Opción C — Terminal**:

```powershell
cd C:\ruta\a\SpaceRace_Visor3D
py -m http.server 5500
```

Abre `http://localhost:5500`.

> No abras `index.html` con doble clic (`file://`) para hacer la prueba definitiva: los módulos JavaScript y los archivos GLB requieren un servidor HTTP. Las librerías Three.js y las fuentes se descargan de Internet.

## 3. Exportar cada personaje desde Blender

En `Object Mode`:

1. Selecciona **solo las mallas del personaje**, sus accesorios y (si lo quieres animado) **su Armature**. No selecciones luces, cámara ni escenario.
2. `File → Export → glTF 2.0 (.glb/.gltf)`.
3. Formato **glTF Binary (.glb)**.
4. `Include → Selected Objects` activado. Desactiva filtros adicionales de colección si limitan incorrectamente la exportación.
5. Mantén exportación de materiales y texturas activada. Para el villano, habilita **Animation** y exporta la Action activa.
6. Guarda los tres GLB con los nombres de la sección 1.
7. Comprueba el archivo individual con [glTF Viewer](https://gltf-viewer.donmccurdy.com/) antes de publicarlo.

**Atención al pivot y las transformaciones:** en este visor se centra y escala cada archivo a un tamaño comparable para exhibirlos. Eso **no reemplaza** el requisito de la rúbrica de verificar pivotes y transformaciones en Blender. Para rigged models, evita aplicar transformaciones destructivas después del rigging.

**Animación:** si exportas `hombre_sin_rostro_animado.glb` sin clips, el botón queda deshabilitado y muestra un aviso. Verifica en el Action Editor que la acción exista y en el diálogo de exportación que la exportación de animaciones esté habilitada.

## 4. Funciones de la web

- **Ver los tres:** cámara general y presentación conjunta de la tríada.
- **Seleccionar personaje:** enfoca su modelo; arrastra para girar, rueda para zoom.
- **Aislar seleccionado:** oculta temporalmente a los otros dos (solo en el visor).
- **Giro automático:** rota la cámara alrededor del objetivo.
- **Wireframe:** visualiza la estructura de triángulos.
- **Animación del antagonista:** reproduce/pausa el clip de glTF exportado.
- **Contador FPS:** mide la tasa de imágenes del navegador en este dispositivo (no garantiza 60 FPS en todos los equipos).
- **Contador de triángulos:** muestra el número de triángulos de los GLB que realmente se cargaron (no los modelos de demostración).

## 5. Publicar en Vercel

1. Asegúrate de que `models/` contiene los tres archivos GLB.
2. Sube **todo el contenido de esta carpeta** a un repositorio Git (o despliega la carpeta con la herramienta de Vercel que uses).
3. Configura el directorio raíz como este proyecto. Es un sitio estático; no necesita build.
4. Visita la URL desplegada y confirma que los tres modelos cargan, que el villano se anima y que el FPS es razonable.

**Importante:** si los GLB son demasiado pesados para GitHub o Vercel, deberás optimizarlos o alojarlos en una fuente fiable y actualizar las rutas en `app.js`. El sitio no comprime automáticamente modelos pesados.

## 6. Requisitos del Tercer Previo que esta web ayuda a evidenciar

La web muestra la tríada y permite revisar la presentación en tiempo real, animación del antagonista, materiales y rendimiento observado. Sin embargo, **por sí sola no demuestra**: los Normal Map Bake a 2048×2048, la topología Quad de las zonas deformables, los 60 fotogramas en los otros dos personajes, el rendimiento de 60 FPS en otros dispositivos, colisionadores UCX_ o el dossier editorial. Son requisitos pendientes de verificar en el paquete de entrega.

## 7. Estructura del proyecto

```
SpaceRace_Visor3D/
├── index.html
├── styles.css
├── app.js
├── INICIAR_WINDOWS.bat
├── README.md
└── models/
    └── COLOCA_TUS_MODELOS_AQUI.txt
```

**Nota sobre materiales**: los materiales estándar PBR de glTF funcionan. Los nodos procedurales específicos de Blender, Shrinkwrap, ciertos shaders personalizados y efectos del World no se reproducen automáticamente en glTF. Hornea/convierte a texturas PBR según sea necesario.
