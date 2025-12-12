/**
 * InputSystem - Procesa input del teclado y controles UI
 * 
 * Lee eventos de teclado y toques en botones UI,
 * actualiza los InputComponent de entidades controlables.
 */

import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';

class InputSystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['Input'];
        this.priority = 0; // Ejecutar primero

        // Estado de teclas presionadas
        this.keys = {
            up: false,
            down: false,
            left: false,
            right: false,
            jump: false,
            action: false
        };

        // Vincular eventos
        this.bindKeyboardEvents();
        this.createTouchControls();
    }

    /**
     * Vincula eventos de teclado
     */
    bindKeyboardEvents() {
        document.addEventListener('keydown', (e) => {
            this.handleKey(e.key, true);
        });

        document.addEventListener('keyup', (e) => {
            this.handleKey(e.key, false);
        });
    }

    /**
     * Maneja teclas individuales
     */
    handleKey(key, pressed) {
        switch (key.toLowerCase()) {
            case 'w': case 'arrowup':
                this.keys.up = pressed;
                break;
            case 's': case 'arrowdown':
                this.keys.down = pressed;
                break;
            case 'a': case 'arrowleft':
                this.keys.left = pressed;
                break;
            case 'd': case 'arrowright':
                this.keys.right = pressed;
                break;
            case ' ':
                this.keys.jump = pressed;
                break;
            case 'e': case 'enter':
                this.keys.action = pressed;
                break;
        }
    }

    /**
     * Crea controles táctiles en pantalla
     */
    createTouchControls() {
        const container = document.getElementById('game-container');
        if (!container) return;

        // Crear contenedor de controles
        const controls = document.createElement('div');
        controls.id = 'touch-controls';
        controls.innerHTML = `
            <div class="dpad">
                <button class="dpad-btn up" data-dir="up">▲</button>
                <button class="dpad-btn left" data-dir="left">◀</button>
                <button class="dpad-btn right" data-dir="right">▶</button>
                <button class="dpad-btn down" data-dir="down">▼</button>
            </div>
            <div class="action-buttons">
                <button class="action-btn jump" data-action="jump">JUMP</button>
            </div>
        `;
        container.appendChild(controls);

        // Vincular eventos táctiles
        this.bindTouchEvents(controls);
    }

    /**
     * Vincula eventos táctiles a los botones
     */
    bindTouchEvents(container) {
        // Botones direccionales
        const dpadBtns = container.querySelectorAll('.dpad-btn');
        dpadBtns.forEach(btn => {
            const dir = btn.dataset.dir;

            // Touch start
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.keys[dir] = true;
                btn.classList.add('active');
            });

            // Touch end
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.keys[dir] = false;
                btn.classList.remove('active');
            });

            // Mouse (para testing en desktop)
            btn.addEventListener('mousedown', () => {
                this.keys[dir] = true;
                btn.classList.add('active');
            });
            btn.addEventListener('mouseup', () => {
                this.keys[dir] = false;
                btn.classList.remove('active');
            });
            btn.addEventListener('mouseleave', () => {
                this.keys[dir] = false;
                btn.classList.remove('active');
            });
        });

        // Botón de salto
        const jumpBtn = container.querySelector('.jump');
        if (jumpBtn) {
            jumpBtn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.keys.jump = true;
                jumpBtn.classList.add('active');
            });
            jumpBtn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.keys.jump = false;
                jumpBtn.classList.remove('active');
            });

            // Mouse
            jumpBtn.addEventListener('mousedown', () => {
                this.keys.jump = true;
                jumpBtn.classList.add('active');
            });
            jumpBtn.addEventListener('mouseup', () => {
                this.keys.jump = false;
                jumpBtn.classList.remove('active');
            });
            jumpBtn.addEventListener('mouseleave', () => {
                this.keys.jump = false;
                jumpBtn.classList.remove('active');
            });
        }
    }

    /**
     * Actualiza los componentes de input
     */
    update(dt) {
        const entities = this.getEntities();

        for (const entityId of entities) {
            const input = this.getComponent(entityId, 'Input');
            if (!input || !input.enabled) continue;

            // Si está controlado por script, NO sobrescribir
            if (input.isControlledByScript) continue;

            // Resetear input
            input.moveX = 0;
            input.moveY = 0;

            // Convertir WASD a direcciones isométricas
            if (this.keys.up) {
                input.moveX = -1;
                input.moveY = -1;
            }
            if (this.keys.down) {
                input.moveX = 1;
                input.moveY = 1;
            }
            if (this.keys.left) {
                input.moveX = -1;
                input.moveY = 1;
            }
            if (this.keys.right) {
                input.moveX = 1;
                input.moveY = -1;
            }

            // Acciones
            input.jump = this.keys.jump;
            input.action = this.keys.action;
        }
    }
}

export default InputSystem;
