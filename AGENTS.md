# Instrucciones para PetPixel Indie Game Studio

## Antes de modificar

- Inspecciona primero los archivos, rutas, dependencias y convenciones relacionados con el cambio. No asumas que una función falta sin buscarla en el proyecto.
- Conserva las funcionalidades existentes y comprueba cómo afecta cada cambio a las páginas, juegos, almacenamiento, navegación y despliegue que dependan de él.
- Evita agregar dependencias o complejidad si la plataforma web nativa y la arquitectura existente resuelven el problema.
- No implementes soluciones funcionales detectadas durante una auditoría hasta recibir autorización explícita del usuario.

## Implementación y calidad

- Prioriza accesibilidad WCAG, HTML semántico, diseño responsive, rendimiento, seguridad y facilidad de mantenimiento.
- Mantén los juegos aislados según la arquitectura actual y protege el historial y las claves de LocalStorage.
- Ejecuta las pruebas pertinentes después de cada implementación. Informa los comandos y resultados reales; nunca inventes, infieras ni presentes resultados históricos como pruebas recién ejecutadas.
- Distingue claramente las pruebas automatizadas de las comprobaciones manuales en navegador o dispositivo físico. Si una prueba no puede ejecutarse, registra el motivo como pendiente o no verificado.
- No realices commits, push ni despliegues sin autorización del usuario.

## Documentación del proyecto

- Actualiza `MANUAL_EDUCATIVO.md` con cada nueva parte funcional: qué hace, cómo funciona, por qué se eligió y cómo se integra con el resto del proyecto.
- Actualiza `HISTORIAL_TECNICO.md` con los archivos afectados, el problema atendido, la solución y los resultados concretos de las pruebas, separando automatización de verificación física.
- Mantén las afirmaciones de documentación alineadas con el código y la evidencia disponible; identifica explícitamente lo que no se haya comprobado.

## Alcance y contexto

- PetPixel es principalmente un sitio estático multipágina en HTML, CSS y JavaScript, desplegado en Vercel; los juegos Canvas y las experiencias A-Frame/AR.js tienen páginas y controladores propios.
- Revisa `vercel.json` antes de cambiar rutas, cabeceras, permisos de cámara, políticas de iframe o caché.
- Respeta los nombres de archivo y las rutas existentes, incluidas las rutas codificadas con espacios de `futbol 2d atari`.
- No añadas herramientas de prueba ni dependencias sin necesidad y autorización. Usa la configuración existente y declara con claridad cualquier límite del entorno.
