/**
 * =============================================================================
 * PETPIXEL INDIE GAME STUDIO — MODO REALIDAD AUMENTADA CON CÁMARA (AR.JS)
 * =============================================================================
 * Archivo: js/ar-camara.js
 * Descripción: Controlador de la experiencia de Realidad Aumentada basada en
 *              marcador Hiro con AR.js y A-Frame. Gestiona eventos de seguimiento,
 *              manipulación 3D en tiempo real, HUD 2D, persistencia en LocalStorage
 *              y ciclo de vida seguro de la cámara web.
 * Autor: Juan Sebastian Peñaranda Acosta
 *
 * Principios Técnicos y Académicos:
 * 1. Arquitectura Entity-Component-System (ECS) con AFRAME.registerComponent('spin-control', ...).
 * 2. Detección espacial y seguimiento óptico mediante eventos markerFound y markerLost.
 * 3. Manipulación dinámica del DOM 3D (color, escala, animación) anclado al marcador.
 * 4. Persistencia independiente en LocalStorage bajo la clave 'petpixel_ar_camara'.
 * 5. Gestión responsable de recursos de hardware: liberación limpia del MediaStream (cámara).
 * 6. Manejo defensivo de excepciones y soporte para navegadores móviles/de escritorio.
 * =============================================================================
 */

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. CONFIGURACIÓN Y CONSTANTES
  // ---------------------------------------------------------------------------
  const STORAGE_KEY = 'petpixel_ar_camara';

  const COLOR_PALETTE = [
    { id: 'cyan', name: 'Cian Neón', hex: '#38bdf8' },
    { id: 'purple', name: 'Púrpura Arcade', hex: '#a78bfa' },
    { id: 'pink', name: 'Rosa Neón', hex: '#fb7185' },
    { id: 'gold', name: 'Dorado Épico', hex: '#facc15' },
    { id: 'green', name: 'Esmeralda Cyber', hex: '#34d399' }
  ];

  // Valores predeterminados optimizados para escala de marcador de mesa
  const DEFAULTS = {
    color: '#38bdf8',
    scale: 0.6,
    isRotating: true,
    rotationSpeed: 0.8,
    interactionCount: 0,
    lastInteractionDate: null
  };

  // ---------------------------------------------------------------------------
  // 2. REGISTRO DEL COMPONENTE ECS DE A-FRAME: 'spin-control'
  // ---------------------------------------------------------------------------
  if (typeof AFRAME !== 'undefined') {
    // Evitar registrar duplicado si ya fue definido
    if (!AFRAME.components['spin-control']) {
      AFRAME.registerComponent('spin-control', {
        schema: {
          speed: { type: 'number', default: 0.8 },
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
  }

  // ---------------------------------------------------------------------------
  // 3. PERSISTENCIA EN LOCALSTORAGE (CLAVE INDEPENDIENTE)
  // ---------------------------------------------------------------------------
  function loadStorageData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS };
      const parsed = JSON.parse(raw);
      return {
        color: parsed.color || DEFAULTS.color,
        scale: typeof parsed.scale === 'number' ? parseFloat(parsed.scale.toFixed(2)) : DEFAULTS.scale,
        isRotating: typeof parsed.isRotating === 'boolean' ? parsed.isRotating : DEFAULTS.isRotating,
        rotationSpeed: DEFAULTS.rotationSpeed,
        interactionCount: parseInt(parsed.interactionCount, 10) || 0,
        lastInteractionDate: parsed.lastInteractionDate || null
      };
    } catch (e) {
      console.warn('[PetPixel AR Cámara] Error al leer LocalStorage, usando defaults:', e);
      return { ...DEFAULTS };
    }
  }

  function saveStorageData(state) {
    try {
      const payload = {
        color: state.color,
        scale: parseFloat(state.scale.toFixed(2)),
        isRotating: state.isRotating,
        interactionCount: state.interactionCount,
        lastInteractionDate: state.lastInteractionDate
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('[PetPixel AR Cámara] Error al escribir en LocalStorage:', e);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. LIBERACIÓN LIMPIA DE HARDWARE (STREAM DE CÁMARA)
  // ---------------------------------------------------------------------------
  function releaseCameraStream() {
    try {
      // 1. Detener streams del video de AR.js
      const videos = document.querySelectorAll('video');
      videos.forEach(video => {
        if (video && video.srcObject) {
          const tracks = video.srcObject.getTracks();
          tracks.forEach(track => {
            track.stop();
            console.log('[PetPixel AR Cámara] Pista de video detenida:', track.label);
          });
          video.srcObject = null;
        }
      });
    } catch (e) {
      console.warn('[PetPixel AR Cámara] Error al liberar la cámara:', e);
    }
  }

  // Registrar listeners de descarte de página para apagar la cámara de inmediato
  window.addEventListener('beforeunload', releaseCameraStream);
  window.addEventListener('pagehide', releaseCameraStream);

  // ---------------------------------------------------------------------------
  // 5. CONTROLADOR PRINCIPAL DE LA APLICACIÓN
  // ---------------------------------------------------------------------------
  class ARCameraController {
    constructor() {
      this.state = loadStorageData();
      this.isMarkerDetected = false;
      this.toastTimeout = null;

      // Nodos DOM 3D
      this.sceneEl = null;
      this.markerEl = null;
      this.artifactEl = null;
      this.accentCoreEl = null;

      // Nodos DOM HUD 2D
      this.trackingBadge = null;
      this.trackingText = null;
      this.paletteContainer = null;
      this.scaleSlider = null;
      this.scaleDisplay = null;
      this.btnScaleUp = null;
      this.btnScaleDown = null;
      this.btnRotationToggle = null;
      this.btnReset = null;
      this.statInteractions = null;
      this.statLastDate = null;
      this.statColor = null;
      this.toastEl = null;
      this.modalBackdrop = null;
      this.btnOpenModal = null;
      this.btnCloseModal = null;
      this.cameraErrorBanner = null;
      this.btnToggleHud = null;
      this.controlsPanel = null;
      this.btnBackShowroom = null;

      this.init();
    }

    init() {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.bindElements());
      } else {
        this.bindElements();
      }
    }

    bindElements() {
      // Elementos A-Frame
      this.sceneEl = document.querySelector('a-scene');
      this.markerEl = document.querySelector('#marcador-hiro') || document.querySelector('a-marker');
      this.artifactEl = document.querySelector('#objeto-producto-ar');

      // Elementos HUD
      this.trackingBadge = document.querySelector('#tracking-badge');
      this.trackingText = document.querySelector('#tracking-text');
      this.paletteContainer = document.querySelector('#palette-container');
      this.scaleSlider = document.querySelector('#scale-slider');
      this.scaleDisplay = document.querySelector('#scale-display');
      this.btnScaleUp = document.querySelector('#btn-scale-up');
      this.btnScaleDown = document.querySelector('#btn-scale-down');
      this.btnRotationToggle = document.querySelector('#btn-rotation-toggle');
      this.btnReset = document.querySelector('#btn-reset-all');
      this.statInteractions = document.querySelector('#stat-interactions');
      this.statLastDate = document.querySelector('#stat-last-date');
      this.statColor = document.querySelector('#stat-last-color');
      this.toastEl = document.querySelector('#ar-toast');
      this.modalBackdrop = document.querySelector('#marker-modal');
      this.btnOpenModal = document.querySelector('#btn-open-marker-modal');
      this.btnCloseModal = document.querySelector('#btn-close-marker-modal');
      this.cameraErrorBanner = document.querySelector('#camera-error-banner');
      this.btnToggleHud = document.querySelector('#btn-toggle-hud');
      this.controlsPanel = document.querySelector('#hud-controls-panel');
      this.btnBackShowroom = document.querySelector('#btn-back-showroom');

      // Renderizar UI y registrar eventos
      this.renderPalette();
      this.setupHUDListeners();
      this.setupMarkerListeners();
      this.setupModalListeners();
      this.setupCameraErrorWatchdog();

      // Esperar carga de escena A-Frame para aplicar estado inicial
      if (this.sceneEl) {
        if (this.sceneEl.hasLoaded) {
          this.onSceneReady();
        } else {
          this.sceneEl.addEventListener('loaded', () => this.onSceneReady());
        }
      }
    }

    onSceneReady() {
      if (this.artifactEl) {
        this.accentCoreEl = this.artifactEl.querySelector('.accent-core');

        // Configurar o asegurar componente de rotación
        this.artifactEl.setAttribute('spin-control', {
          speed: this.state.rotationSpeed,
          active: this.state.isRotating
        });

        // Listener de interacción directa por clic o toque sobre el artefacto
        this.artifactEl.addEventListener('click', (evt) => {
          this.cycleColor();
          this.triggerDirectPulse();
        });
      }

      this.applyStateToScene();
      this.updateHUDDisplay();
    }

    // -------------------------------------------------------------------------
    // 6. EVENTOS DE SEGUIMIENTO DEL MARCADOR HIRO (markerFound / markerLost)
    // -------------------------------------------------------------------------
    setupMarkerListeners() {
      if (!this.markerEl) return;

      this.markerEl.addEventListener('markerFound', () => {
        this.isMarkerDetected = true;
        if (this.trackingBadge && this.trackingText) {
          this.trackingBadge.className = 'tracking-badge found';
          this.trackingText.textContent = 'Marcador Hiro Detectado';
        }
        this.showToast('🎯 Marcador Hiro fijado');
      });

      this.markerEl.addEventListener('markerLost', () => {
        this.isMarkerDetected = false;
        if (this.trackingBadge && this.trackingText) {
          this.trackingBadge.className = 'tracking-badge searching';
          this.trackingText.textContent = 'Buscando marcador Hiro...';
        }
      });
    }

    // -------------------------------------------------------------------------
    // 7. RENDERIZADO Y LISTENERS DEL HUD
    // -------------------------------------------------------------------------
    renderPalette() {
      if (!this.paletteContainer) return;
      this.paletteContainer.innerHTML = '';

      COLOR_PALETTE.forEach(col => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-color' + (col.hex.toLowerCase() === this.state.color.toLowerCase() ? ' active' : '');
        btn.style.backgroundColor = col.hex;
        btn.title = `${col.name} (${col.hex})`;
        btn.setAttribute('data-color', col.hex);
        btn.setAttribute('aria-label', `Color ${col.name}`);

        btn.addEventListener('click', () => {
          this.setColor(col.hex, true);
        });

        this.paletteContainer.appendChild(btn);
      });
    }

    setupHUDListeners() {
      // Control de Escala por Slider
      if (this.scaleSlider) {
        this.scaleSlider.addEventListener('input', (e) => {
          const val = parseFloat(parseFloat(e.target.value).toFixed(2));
          this.setScale(val, false);
        });
        this.scaleSlider.addEventListener('change', (e) => {
          const val = parseFloat(parseFloat(e.target.value).toFixed(2));
          this.setScale(val, true);
        });
      }

      // Control de Escala por Botones (+ / -)
      if (this.btnScaleUp) {
        this.btnScaleUp.addEventListener('click', () => {
          const newScale = Math.min(1.5, parseFloat((this.state.scale + 0.1).toFixed(2)));
          this.setScale(newScale, true);
        });
      }

      if (this.btnScaleDown) {
        this.btnScaleDown.addEventListener('click', () => {
          const newScale = Math.max(0.2, parseFloat((this.state.scale - 0.1).toFixed(2)));
          this.setScale(newScale, true);
        });
      }

      // Conmutador de Rotación
      if (this.btnRotationToggle) {
        this.btnRotationToggle.addEventListener('click', () => {
          this.toggleRotation();
        });
      }

      // Restablecer Valores
      if (this.btnReset) {
        this.btnReset.addEventListener('click', () => {
          this.resetToDefaults();
        });
      }

      // Toggle HUD en móviles
      if (this.btnToggleHud && this.controlsPanel) {
        this.btnToggleHud.addEventListener('click', () => {
          this.controlsPanel.classList.toggle('collapsed');
        });
      }

      // Botón volver al Showroom (detiene la cámara de forma explícita)
      if (this.btnBackShowroom) {
        this.btnBackShowroom.addEventListener('click', () => {
          releaseCameraStream();
        });
      }
    }

    setupModalListeners() {
      if (this.btnOpenModal && this.modalBackdrop) {
        this.btnOpenModal.addEventListener('click', () => {
          this.modalBackdrop.classList.add('open');
        });
      }

      if (this.btnCloseModal && this.modalBackdrop) {
        this.btnCloseModal.addEventListener('click', () => {
          this.modalBackdrop.classList.remove('open');
        });
      }

      if (this.modalBackdrop) {
        this.modalBackdrop.addEventListener('click', (e) => {
          if (e.target === this.modalBackdrop) {
            this.modalBackdrop.classList.remove('open');
          }
        });
      }
    }

    // -------------------------------------------------------------------------
    // 8. MANEJO DEFENSIVO DE LA CÁMARA
    // -------------------------------------------------------------------------
    setupCameraErrorWatchdog() {
      // Si el navegador no soporta mediaDevices
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('[PetPixel AR Cámara] getUserMedia no está disponible en este entorno.');
        this.showCameraError('Tu navegador o conexión (HTTP) no permite el acceso a la cámara. Usa HTTPS o un navegador compatible.');
        return;
      }

      // Escuchar eventos de error de A-Frame / AR.js
      window.addEventListener('camera-error', (e) => {
        console.warn('[PetPixel AR Cámara] Evento camera-error capturado:', e);
        this.showCameraError('No se pudo acceder a la cámara. Verifica los permisos de tu dispositivo.');
      });
    }

    showCameraError(message) {
      if (this.cameraErrorBanner) {
        const msgEl = this.cameraErrorBanner.querySelector('.camera-error-msg');
        if (msgEl && message) msgEl.textContent = message;
        this.cameraErrorBanner.classList.add('show');
      }
    }

    // -------------------------------------------------------------------------
    // 9. ACCIONES SOBRE EL OBJETO 3D
    // -------------------------------------------------------------------------
    setColor(colorHex, shouldSave = true) {
      this.state.color = colorHex;
      if (shouldSave) {
        this.state.interactionCount++;
        this.state.lastInteractionDate = new Date().toISOString();
        saveStorageData(this.state);
        this.showToast(`Color actualizado: ${colorHex}`);
      }

      this.applyColorToArtifact(colorHex);
      this.updateHUDDisplay();
    }

    cycleColor() {
      const currentIndex = COLOR_PALETTE.findIndex(c => c.hex.toLowerCase() === this.state.color.toLowerCase());
      const nextIndex = (currentIndex + 1) % COLOR_PALETTE.length;
      this.setColor(COLOR_PALETTE[nextIndex].hex, true);
    }

    setScale(scaleVal, shouldSave = true) {
      this.state.scale = parseFloat(scaleVal.toFixed(2));
      if (shouldSave) {
        this.state.interactionCount++;
        this.state.lastInteractionDate = new Date().toISOString();
        saveStorageData(this.state);
      }

      if (this.artifactEl) {
        this.artifactEl.setAttribute('scale', {
          x: this.state.scale,
          y: this.state.scale,
          z: this.state.scale
        });
      }

      this.updateHUDDisplay();
    }

    toggleRotation() {
      this.state.isRotating = !this.state.isRotating;
      this.state.interactionCount++;
      this.state.lastInteractionDate = new Date().toISOString();
      saveStorageData(this.state);

      if (this.artifactEl) {
        this.artifactEl.setAttribute('spin-control', 'active', this.state.isRotating);
      }

      this.showToast(this.state.isRotating ? '▶️ Rotación reanudada' : '⏸️ Rotación pausada');
      this.updateHUDDisplay();
    }

    resetToDefaults() {
      this.state = {
        ...DEFAULTS,
        interactionCount: this.state.interactionCount + 1,
        lastInteractionDate: new Date().toISOString()
      };
      saveStorageData(this.state);

      this.applyStateToScene();
      this.updateHUDDisplay();
      this.showToast('🔄 Valores restablecidos');
    }

    triggerDirectPulse() {
      if (!this.artifactEl) return;
      // Pequeño efecto visual de salto al hacer clic
      const baseScale = this.state.scale;
      const pulseScale = baseScale * 1.15;
      this.artifactEl.setAttribute('scale', `${pulseScale} ${pulseScale} ${pulseScale}`);
      setTimeout(() => {
        if (this.artifactEl) {
          this.artifactEl.setAttribute('scale', `${baseScale} ${baseScale} ${baseScale}`);
        }
      }, 150);
    }

    // -------------------------------------------------------------------------
    // 10. SINCRONIZACIÓN ESCENA <-> HUD
    // -------------------------------------------------------------------------
    applyStateToScene() {
      if (!this.artifactEl) return;

      this.applyColorToArtifact(this.state.color);

      this.artifactEl.setAttribute('scale', {
        x: this.state.scale,
        y: this.state.scale,
        z: this.state.scale
      });

      this.artifactEl.setAttribute('spin-control', {
        speed: this.state.rotationSpeed,
        active: this.state.isRotating
      });
    }

    applyColorToArtifact(hex) {
      if (!this.artifactEl) return;

      this.artifactEl.setAttribute('material', {
        color: hex,
        metalness: 0.75,
        roughness: 0.25
      });

      if (!this.accentCoreEl) {
        this.accentCoreEl = this.artifactEl.querySelector('.accent-core');
      }

      if (this.accentCoreEl) {
        this.accentCoreEl.setAttribute('material', {
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.45,
          metalness: 0.9,
          roughness: 0.15
        });
      }
    }

    updateHUDDisplay() {
      // 1. Selector de color activo
      if (this.paletteContainer) {
        const buttons = this.paletteContainer.querySelectorAll('.btn-color');
        buttons.forEach(btn => {
          const bColor = btn.getAttribute('data-color') || '';
          if (bColor.toLowerCase() === this.state.color.toLowerCase()) {
            btn.classList.add('active');
          } else {
            btn.classList.remove('active');
          }
        });
      }

      if (this.statColor) {
        this.statColor.textContent = this.state.color.toUpperCase();
        this.statColor.style.color = this.state.color;
      }

      // 2. Control de escala
      if (this.scaleSlider) {
        this.scaleSlider.value = this.state.scale;
      }
      if (this.scaleDisplay) {
        this.scaleDisplay.textContent = `${this.state.scale.toFixed(1)}x`;
      }

      // 3. Botón rotación
      if (this.btnRotationToggle) {
        if (this.state.isRotating) {
          this.btnRotationToggle.innerHTML = '⏸️ Pausar Rotación';
          this.btnRotationToggle.style.borderColor = 'rgba(255, 255, 255, 0.15)';
        } else {
          this.btnRotationToggle.innerHTML = '▶️ Reanudar Rotación';
          this.btnRotationToggle.style.borderColor = 'var(--color-purple)';
        }
      }

      // 4. Métricas
      if (this.statInteractions) {
        this.statInteractions.textContent = this.state.interactionCount;
      }

      if (this.statLastDate) {
        if (this.state.lastInteractionDate) {
          const d = new Date(this.state.lastInteractionDate);
          this.statLastDate.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        } else {
          this.statLastDate.textContent = 'Ninguna';
        }
      }
    }

    showToast(message) {
      if (!this.toastEl) return;
      this.toastEl.textContent = message;
      this.toastEl.classList.add('show');
      if (this.toastTimeout) clearTimeout(this.toastTimeout);
      this.toastTimeout = setTimeout(() => {
        if (this.toastEl) this.toastEl.classList.remove('show');
      }, 2200);
    }
  }

  // ---------------------------------------------------------------------------
  // 11. INICIALIZACIÓN GLOBAL PROTEGIDA
  // ---------------------------------------------------------------------------
  window.PetPixelARCamara = {
    Controller: ARCameraController,
    instance: null,
    releaseCamera: releaseCameraStream
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.PetPixelARCamara.instance = new ARCameraController();
    });
  } else {
    window.PetPixelARCamara.instance = new ARCameraController();
  }
})();

