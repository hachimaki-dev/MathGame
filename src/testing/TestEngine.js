/**
 * TestEngine - Motor de tests para el juego
 * 
 * Permite registrar y ejecutar tests automáticos.
 * Incluye UI con menú FAB.
 */

import EventBus from '../core/EventBus.js';

class TestEngine {
    constructor() {
        this.tests = new Map();
        this.currentTest = null;
        this.isRunning = false;
        this.isPaused = false;

        // UI Elements
        this.fabButton = null;
        this.menuPanel = null;
        this.statusPanel = null;

        this.createUI();
    }

    /**
     * Registra un test
     * @param {string} name - Nombre del test
     * @param {Object} test - Objeto con métodos start, update, stop
     */
    register(name, test) {
        this.tests.set(name, test);
        this.updateMenu();
    }

    /**
     * Ejecuta un test
     * @param {string} name - Nombre del test
     */
    run(name) {
        if (this.currentTest) {
            this.stop();
        }

        const test = this.tests.get(name);
        if (!test) {
            console.error(`Test "${name}" no encontrado`);
            return;
        }

        this.currentTest = { name, instance: test };
        this.isRunning = true;
        this.isPaused = false;

        // Llamar start del test
        if (test.start) {
            test.start();
        }

        this.updateStatus(`Running: ${name}`);
        this.closeMenu();

        EventBus.emit('test:start', { name });
    }

    /**
     * Pausa el test actual
     */
    pause() {
        if (this.currentTest && this.isRunning) {
            this.isPaused = !this.isPaused;
            this.updateStatus(this.isPaused ? 'PAUSED' : `Running: ${this.currentTest.name}`);
        }
    }

    /**
     * Detiene el test actual
     */
    stop() {
        if (this.currentTest) {
            if (this.currentTest.instance.stop) {
                this.currentTest.instance.stop();
            }
            EventBus.emit('test:stop', { name: this.currentTest.name });
            this.currentTest = null;
        }
        this.isRunning = false;
        this.isPaused = false;
        this.updateStatus('Stopped');
    }

    /**
     * Actualiza el test (llamar desde game loop)
     */
    update(dt) {
        if (this.isRunning && !this.isPaused && this.currentTest) {
            if (this.currentTest.instance.update) {
                this.currentTest.instance.update(dt);
            }
        }
    }

    // ========================================
    // UI
    // ========================================

    createUI() {
        // Contenedor principal
        const container = document.getElementById('game-container');
        if (!container) return;

        // FAB Button
        this.fabButton = document.createElement('button');
        this.fabButton.id = 'test-fab';
        this.fabButton.innerHTML = '🧪';
        this.fabButton.title = 'Tests';
        this.fabButton.addEventListener('click', () => this.toggleMenu());
        container.appendChild(this.fabButton);

        // Menu Panel
        this.menuPanel = document.createElement('div');
        this.menuPanel.id = 'test-menu';
        this.menuPanel.className = 'hidden';
        this.menuPanel.innerHTML = `
            <div class="test-menu-header">
                <span>🧪 Tests</span>
                <button class="close-btn" onclick="this.parentElement.parentElement.classList.add('hidden')">×</button>
            </div>
            <div class="test-menu-list"></div>
            <div class="test-menu-controls">
                <button id="test-pause-btn">⏸️ Pause</button>
                <button id="test-stop-btn">⏹️ Stop</button>
            </div>
        `;
        container.appendChild(this.menuPanel);

        // Status Panel
        this.statusPanel = document.createElement('div');
        this.statusPanel.id = 'test-status';
        this.statusPanel.className = 'hidden';
        container.appendChild(this.statusPanel);

        // Event listeners
        this.menuPanel.querySelector('#test-pause-btn').addEventListener('click', () => this.pause());
        this.menuPanel.querySelector('#test-stop-btn').addEventListener('click', () => this.stop());

        // Agregar estilos
        this.injectStyles();
    }

    toggleMenu() {
        this.menuPanel.classList.toggle('hidden');
    }

    closeMenu() {
        this.menuPanel.classList.add('hidden');
    }

    updateMenu() {
        const list = this.menuPanel.querySelector('.test-menu-list');
        list.innerHTML = '';

        for (const [name, test] of this.tests) {
            const btn = document.createElement('button');
            btn.className = 'test-item';
            btn.textContent = name;
            btn.addEventListener('click', () => this.run(name));
            list.appendChild(btn);
        }
    }

    updateStatus(text) {
        this.statusPanel.textContent = text;
        this.statusPanel.classList.remove('hidden');

        if (text === 'Stopped') {
            setTimeout(() => {
                this.statusPanel.classList.add('hidden');
            }, 2000);
        }
    }

    injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            #test-fab {
                position: absolute;
                top: 10px;
                right: 10px;
                width: 40px;
                height: 40px;
                border-radius: 50%;
                background: linear-gradient(135deg, #6b2d8a, #9b4dca);
                border: 2px solid #9b4dca;
                font-size: 20px;
                cursor: pointer;
                z-index: 200;
                box-shadow: 0 2px 10px rgba(155, 77, 202, 0.5);
                transition: transform 0.2s, box-shadow 0.2s;
            }
            #test-fab:hover {
                transform: scale(1.1);
                box-shadow: 0 4px 15px rgba(155, 77, 202, 0.7);
            }
            #test-menu {
                position: absolute;
                top: 60px;
                right: 10px;
                width: 180px;
                background: rgba(26, 10, 46, 0.95);
                border: 2px solid #6b2d8a;
                border-radius: 10px;
                z-index: 200;
                overflow: hidden;
            }
            #test-menu.hidden { display: none; }
            .test-menu-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 8px 12px;
                background: #3d1a5c;
                color: #fff;
                font-size: 14px;
            }
            .close-btn {
                background: none;
                border: none;
                color: #9b4dca;
                font-size: 18px;
                cursor: pointer;
            }
            .test-menu-list {
                padding: 8px;
            }
            .test-item {
                display: block;
                width: 100%;
                padding: 10px;
                margin-bottom: 5px;
                background: #3d1a5c;
                border: 1px solid #6b2d8a;
                border-radius: 5px;
                color: #fff;
                cursor: pointer;
                font-size: 12px;
                text-align: left;
            }
            .test-item:hover {
                background: #6b2d8a;
            }
            .test-menu-controls {
                display: flex;
                gap: 5px;
                padding: 8px;
                border-top: 1px solid #3d1a5c;
            }
            .test-menu-controls button {
                flex: 1;
                padding: 6px;
                background: #1a0a2e;
                border: 1px solid #6b2d8a;
                border-radius: 5px;
                color: #fff;
                cursor: pointer;
                font-size: 11px;
            }
            .test-menu-controls button:hover {
                background: #3d1a5c;
            }
            #test-status {
                position: absolute;
                top: 10px;
                left: 10px;
                background: rgba(0,0,0,0.7);
                color: #9b4dca;
                padding: 5px 10px;
                border-radius: 5px;
                font-size: 10px;
                font-family: monospace;
                z-index: 150;
            }
            #test-status.hidden { display: none; }
        `;
        document.head.appendChild(style);
    }
}

export default TestEngine;
