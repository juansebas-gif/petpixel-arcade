/**
 * =============================================================================
 * PETPIXEL INDIE GAME STUDIO — ACTIVIDAD ACADÉMICA DE MANIPULACIÓN DEL DOM
 * =============================================================================
 * Archivo: main.js
 * Descripción: Script principal del portafolio encargado de la manipulación interactiva
 *              del Document Object Model (DOM) en la página de inicio (index.html).
 * Autor: Juan Sebastian Peñaranda Acosta
 *
 * Conceptos Académicos Implementados:
 * 1. Selección de nodos con document.querySelector y document.querySelectorAll.
 * 2. Inmutabilidad de referencias con 'const' vs reasignación de estado con 'let'.
 * 3. Escucha de eventos de usuario con addEventListener('click').
 * 4. Modificación de texto accesible mediante la propiedad textContent.
 * 5. Gestión dinámica de clases CSS utilizando el objeto classList (add / remove).
 * 6. Programación defensiva con validación previa de referencias nulas.
 * =============================================================================
 */

(function () {
  'use strict';

  // Esperar a que el árbol del DOM esté completamente construido antes de ejecutar
  document.addEventListener('DOMContentLoaded', function () {

    // -------------------------------------------------------------------------
    // 1. SELECCIÓN DE ELEMENTOS DEL DOM (querySelector y querySelectorAll)
    // -------------------------------------------------------------------------
    // Usamos 'const' porque las referencias a los nodos del DOM en memoria son
    // inmutables: la variable siempre apuntará al mismo elemento HTML.

    // Botón de interacción dentro de la sección Arcade
    const btnHighlight = document.querySelector('#btn-highlight-arcade');

    // Contenedor principal de la sección Arcade destacada
    const arcadeSection = document.querySelector('#arcade-destacado');

    // Título de la sección Arcade
    const sectionTitle = document.querySelector('#arcade-destacado .section-title');

    // Colección de todas las tarjetas de videojuegos (NodeList)
    const gameCards = document.querySelectorAll('.arcade-game-card');

    // -------------------------------------------------------------------------
    // 2. PROGRAMACIÓN DEFENSIVA (Verificación de Referencias)
    // -------------------------------------------------------------------------
    // Si la página actual no contiene estos elementos, evitamos arrojar errores en consola
    if (!btnHighlight || !arcadeSection || !sectionTitle || gameCards.length === 0) {
      return;
    }

    // -------------------------------------------------------------------------
    // 3. CONSTANTES Y VARIABLE DE ESTADO ('const' vs 'let')
    // -------------------------------------------------------------------------
    // Las cadenas de texto no cambian en tiempo de ejecución: usamos 'const'
    const ORIGINAL_TITLE = 'Zona Arcade PetPixel';
    const HIGHLIGHTED_TITLE = '¡Explora nuestros videojuegos!';
    const ORIGINAL_BTN_TEXT = '⭐ Destacar Juegos';
    const RESET_BTN_TEXT = 'Restablecer vista';

    // Variable booleana de estado: usamos 'let' porque su valor se alternará (toggle)
    // entre true (destacado activo) y false (vista original) en cada clic.
    let isHighlighted = false;

    // -------------------------------------------------------------------------
    // 4. ESCUCHADOR DE EVENTOS (addEventListener 'click')
    // -------------------------------------------------------------------------
    btnHighlight.addEventListener('click', function () {
      // Invertir el estado booleano
      isHighlighted = !isHighlighted;

      if (isHighlighted) {
        // --- ESTADO ACTIVO (Primer clic: Destacar) ---

        // a) Cambiar el texto del encabezado mediante textContent
        sectionTitle.textContent = HIGHLIGHTED_TITLE;

        // b) Modificar sutilmente el fondo de la sección mediante classList.add
        arcadeSection.classList.add('arcade-highlighted');

        // c) Resaltar cada tarjeta de juego iterando sobre la NodeList con forEach
        gameCards.forEach(function (card) {
          card.classList.add('card-highlight');
        });

        // d) Actualizar el texto del botón para invitar a revertir la vista
        btnHighlight.textContent = RESET_BTN_TEXT;

      } else {
        // --- ESTADO RESTABLECIDO (Segundo clic: Revertir) ---

        // a) Recuperar el título original de la sección
        sectionTitle.textContent = ORIGINAL_TITLE;

        // b) Remover la clase de fondo destacado de la sección
        arcadeSection.classList.remove('arcade-highlighted');

        // c) Remover el borde y resplandor de las tarjetas
        gameCards.forEach(function (card) {
          card.classList.remove('card-highlight');
        });

        // d) Restaurar el texto inicial del botón
        btnHighlight.textContent = ORIGINAL_BTN_TEXT;
      }
    });

  });
})();
