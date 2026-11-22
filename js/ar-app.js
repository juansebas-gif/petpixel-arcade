/**
 * =============================================================================
 * PETPIXEL INDIE GAME STUDIO — SHOWROOM 3D (A-FRAME)
 * =============================================================================
 * Archivo: js/ar-app.js
 * Descripción: Controlador de interactividad 3D, manipulación de entidades A-Frame,
 *              eventos de raycasting, interfaz HUD 2D y persistencia en LocalStorage.
 * Autor: Juan Sebastian Peñaranda Acosta
 *
 * Conceptos Académicos Implementados:
 * 1. Arquitectura Entity-Component-System (ECS) de A-Frame mediante AFRAME.registerComponent.
 * 2. Selección de nodos 3D con document.querySelector('#objeto-producto').
 * 3. Actualización dinámica de atributos 3D con setAttribute('material', ...), setAttribute('scale', ...).
 * 4. Escucha de eventos de interacción sobre entidades 3D (raycaster 'click').
 * 5. Persistencia independiente en LocalStorage con clave exclusiva 'petpixel_ar_showroom'.
 * 6. Programación defensiva con validación previa de referencias y soporte de degradación.
 * =============================================================================
 */

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. CONSTANTES Y CONFIGURACIÓN BASE
  // ---------------------------------------------------------------------------
  const STORAGE_KEY = 'petpixel_ar_showroom';

  const COLOR_PALETTE = [
    { id: 'cyan', name: 'Cian Neón', hex: '#38bdf8' },
    { id: 'purple', name: 'Púrpura Arcade', hex: '#a78bfa' },
    { id: 'pink', name: 'Rosa Neón', hex: '#fb7185' },
    { id: 'gold', name: 'Dorado Épico', hex: '#facc15' },
    { id: 'green', name: 'Esmeralda Cyber', hex: '#34d399' }
  ];

  const DEFAULTS = {
    color: '#38bdf8',
    scale: 1.0,
    isRotating: true,
    rotationSpeed: 0.6,
    interactionCount: 0,
    lastInteractionDate: null
  };

  // ---------------------------------------------------------------------------
  // 2. COMPONENTE A-FRAME PERSONALIZADO (ECS): 'spin-control'
  // ---------------------------------------------------------------------------
  // Controla la rotación continua del objeto sobre el eje Y con normalización Delta-Time.
  if (typeof AFRAME !== 'undefined') {
    AFRAME.registerComponent('spin-control', {
      schema: {
        speed: { type: 'number', default: 0.6 },
        active: { type: 'boolean', default: true }
      },
      tick: function (time, timeDelta) {
        if (!this.data.active || !timeDelta) return;
        const currentRot = this.el.getAttribute('rotation') || { x: 0, y: 0, z: 0 };
        const deltaFactor = timeDelta / 16.666; // Normalizado a 60 FPS
        const newY = (currentRot.y + (this.data.speed * deltaFactor)) % 360;
        this.el.setAttribute('rotation', {
          x: currentRot.x,
          y: newY,
          z: currentRot.z
        });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 3. GESTIÓN DE PERSISTENCIA (LOCALSTORAGE)
  // ---------------------------------------------------------------------------
  function loadStorageData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS };
      const parsed = JSON.parse(raw);
      return {
        color: parsed.color || DEFAULTS.color,
        scale: typeof parsed.scale === 'number' ? parsed.scale : DEFAULTS.scale,
        isRotating: typeof parsed.isRotating === 'boolean' ? parsed.isRotating : DEFAULTS.isRotating,
        rotationSpeed: DEFAULTS.rotationSpeed,
        interactionCount: parseInt(parsed.interactionCount, 10) || 0,
        lastInteractionDate: parsed.lastInteractionDate || null
      };
    } catch (e) {
      console.warn('[PetPixel AR] Error al leer LocalStorage, cargando valores por defecto:', e);
      return { ...DEFAULTS };
    }
  }

  function saveStorageData(state) {
    try {
      const payload = {
        color: state.color,
        scale: state.scale,
        isRotating: state.isRotating,
        interactionCount: state.interactionCount,
        lastInteractionDate: state.lastInteractionDate
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('[PetPixel AR] Error al guardar datos en LocalStorage:', e);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. CONTROLADOR PRINCIPAL DE LA APLICACIÓN
  // ---------------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', function () {
    // Referencia al objeto 3D principal
    const objeto3D = document.querySelector('#objeto-producto');

    // Referencias a elementos del HUD 2D
    const paletteContainer = document.querySelector('#palette-container');
    const scaleSlider = document.querySelector('#scale-slider');
    const scaleDisplay = document.querySelector('#scale-display');
    const btnScaleDown = document.querySelector('#btn-scale-down');
    const btnScaleUp = document.querySelector('#btn-scale-up');
    const btnRotationToggle = document.querySelector('#btn-rotation-toggle');
    const btnResetAll = document.querySelector('#btn-reset-all');
    const statInteractions = document.querySelector('#stat-interactions');
    const statLastColor = document.querySelector('#stat-last-color');
    const statLastDate = document.querySelector('#stat-last-date');
    const toastEl = document.querySelector('#ar-toast');

    // Estado reactivo en memoria
    let state = loadStorageData();

    // Notificación flotante (Toast)
    let toastTimeout = null;
    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('active');
      if (toastTimeout) clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => {
        toastEl.classList.remove('active');
      }, 2200);
    }

    // -------------------------------------------------------------------------
    // 5. MÉTODOS DE MANIPULACIÓN DEL OBJETO 3D (setAttribute)
    // -------------------------------------------------------------------------

    /**
     * Aplica un color al material del objeto principal y actualiza el HUD.
     */
    function applyColor(hexColor, registerInteraction = true) {
      state.color = hexColor;

      if (objeto3D) {
        // Actualizar material en la entidad principal A-Frame
        objeto3D.setAttribute('material', {
          color: hexColor,
          metalness: 0.75,
          roughness: 0.25
        });

        // Actualizar anillos o núcleos hijos para mantener coherencia cromática
        const core = objeto3D.querySelector('.accent-core');
        if (core) {
          core.setAttribute('material', 'color', hexColor);
        }
      }

      // Actualizar botones de paleta activos en el HUD
      if (paletteContainer) {
        const btns = paletteContainer.querySelectorAll('.color-btn');
        btns.forEach(btn => {
          if (btn.dataset.color.toLowerCase() === hexColor.toLowerCase()) {
            btn.classList.add('active');
          } else {
            btn.classList.remove('active');
          }
        });
      }

      // Actualizar badge en métricas
      if (statLastColor) {
        statLastColor.textContent = hexColor.toUpperCase();
        statLastColor.style.color = hexColor;
      }

      if (registerInteraction) {
        recordInteraction(`Color cambiado a ${hexColor}`);
      }
    }

    /**
     * Modifica la escala dimensional del objeto en los 3 ejes (X, Y, Z).
     */
    function applyScale(scaleValue, registerInteraction = true) {
      const parsed = parseFloat(scaleValue) || 1.0;
      const clamped = Math.max(0.5, Math.min(2.0, parseFloat(parsed.toFixed(1))));
      state.scale = clamped;

      if (objeto3D) {
        objeto3D.setAttribute('scale', `${clamped} ${clamped} ${clamped}`);
      }

      if (scaleSlider) {
        scaleSlider.value = clamped;
      }
      if (scaleDisplay) {
        scaleDisplay.textContent = clamped.toFixed(1) + 'x';
      }

      if (registerInteraction) {
        recordInteraction(`Escala ajustada a ${clamped.toFixed(1)}x`);
      }
    }

    /**
     * Alterna la rotación continua del objeto A-Frame.
     */
    function toggleRotation(registerInteraction = true) {
      state.isRotating = !state.isRotating;

      if (objeto3D) {
        objeto3D.setAttribute('spin-control', {
          active: state.isRotating,
          speed: state.rotationSpeed
        });
      }

      updateRotationButtonUI();

      if (registerInteraction) {
        const msg = state.isRotating ? 'Rotación reanudada' : 'Rotación pausada';
        recordInteraction(msg);
      }
    }

    function updateRotationButtonUI() {
      if (!btnRotationToggle) return;
      if (state.isRotating) {
        btnRotationToggle.innerHTML = '⏸️ Pausar Rotación';
        btnRotationToggle.classList.remove('paused');
      } else {
        btnRotationToggle.innerHTML = '▶️ Reanudar Rotación';
        btnRotationToggle.classList.add('paused');
      }
    }

    /**
     * Registra una interacción, actualiza contadores y persiste en LocalStorage.
     */
    function recordInteraction(actionDescription) {
      state.interactionCount += 1;
      state.lastInteractionDate = new Date().toISOString();

      updateStatsUI();
      saveStorageData(state);
      if (actionDescription) {
        showToast(`✨ ${actionDescription}`);
      }
    }

    function updateStatsUI() {
      if (statInteractions) {
        statInteractions.textContent = state.interactionCount;
      }
      if (statLastDate) {
        if (state.lastInteractionDate) {
          const date = new Date(state.lastInteractionDate);
          statLastDate.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        } else {
          statLastDate.textContent = 'Ninguna';
        }
      }
    }

    /**
     * Restablece el artefacto 3D y el estado a sus valores por defecto.
     */
    function resetShowroom() {
      state.color = DEFAULTS.color;
      state.scale = DEFAULTS.scale;
      state.isRotating = DEFAULTS.isRotating;

      if (objeto3D) {
        objeto3D.setAttribute('rotation', '0 0 0');
      }

      applyColor(DEFAULTS.color, false);
      applyScale(DEFAULTS.scale, false);
      updateRotationButtonUI();
      if (objeto3D) {
        objeto3D.setAttribute('spin-control', { active: true, speed: DEFAULTS.rotationSpeed });
      }

      recordInteraction('Estado original restablecido');
    }

    // -------------------------------------------------------------------------
    // 6. GENERACIÓN DINÁMICA DE LA PALETA DE COLORES
    // -------------------------------------------------------------------------
    if (paletteContainer) {
      paletteContainer.innerHTML = '';
      COLOR_PALETTE.forEach(c => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'color-btn';
        btn.dataset.color = c.hex;
        btn.title = `${c.name} (${c.hex})`;
        btn.style.backgroundColor = c.hex;
        btn.addEventListener('click', () => {
          applyColor(c.hex, true);
        });
        paletteContainer.appendChild(btn);
      });
    }

    // -------------------------------------------------------------------------
    // 7. ESCUCHADORES DE EVENTOS SOBRE EL HUD 2D
    // -------------------------------------------------------------------------
    if (scaleSlider) {
      scaleSlider.addEventListener('input', function () {
        applyScale(this.value, false);
      });
      scaleSlider.addEventListener('change', function () {
        recordInteraction(`Escala fijada en ${parseFloat(this.value).toFixed(1)}x`);
      });
    }

    if (btnScaleDown) {
      btnScaleDown.addEventListener('click', function () {
        applyScale(state.scale - 0.1, true);
      });
    }

    if (btnScaleUp) {
      btnScaleUp.addEventListener('click', function () {
        applyScale(state.scale + 0.1, true);
      });
    }

    if (btnRotationToggle) {
      btnRotationToggle.addEventListener('click', function () {
        toggleRotation(true);
      });
    }

    if (btnResetAll) {
      btnResetAll.addEventListener('click', function () {
        resetShowroom();
      });
    }

    // -------------------------------------------------------------------------
    // 8. INTERACCIÓN RAYCASTER DIRECTA SOBRE EL OBJETO 3D
    // -------------------------------------------------------------------------
    // Al hacer clic directamente en el objeto dentro de la escena 3D,
    // se conmuta al siguiente color de la paleta y se genera una micro-animación.
    if (objeto3D) {
      objeto3D.addEventListener('click', function (evt) {
        // Encontrar índice actual y seleccionar el siguiente color
        const currentIndex = COLOR_PALETTE.findIndex(c => c.hex.toLowerCase() === state.color.toLowerCase());
        const nextIndex = (currentIndex + 1) % COLOR_PALETTE.length;
        const nextColor = COLOR_PALETTE[nextIndex].hex;

        // Efecto visual de pulso mediante escala
        const baseScale = state.scale;
        objeto3D.setAttribute('scale', `${baseScale * 1.15} ${baseScale * 1.15} ${baseScale * 1.15}`);
        setTimeout(() => {
          objeto3D.setAttribute('scale', `${baseScale} ${baseScale} ${baseScale}`);
        }, 180);

        applyColor(nextColor, true);
      });
    }

    // -------------------------------------------------------------------------
    // 9. INICIALIZACIÓN CON DATOS RESTAURADOS
    // -------------------------------------------------------------------------
    // Esperar a que la escena A-Frame esté lista para aplicar propiedades 3D
    const scene = document.querySelector('a-scene');
    function initialize3DScene() {
      applyColor(state.color, false);
      applyScale(state.scale, false);
      updateRotationButtonUI();
      updateStatsUI();

      if (objeto3D) {
        objeto3D.setAttribute('spin-control', {
          active: state.isRotating,
          speed: DEFAULTS.rotationSpeed
        });
      }
    }

    if (scene) {
      if (scene.hasLoaded) {
        initialize3DScene();
      } else {
        scene.addEventListener('loaded', initialize3DScene);
      }
    } else {
      initialize3DScene();
    }

    // Exponer API segura para auditoría y testing sin alterar mecánicas
    window.PetPixelARApp = {
      getState: () => ({ ...state }),
      applyColor: applyColor,
      applyScale: applyScale,
      toggleRotation: toggleRotation,
      resetShowroom: resetShowroom
    };
  });
})();
