/**
 * TestEngine - Motor de tests y configuración
 * 
 * Incluye panel de configuración para ajustar parámetros del juego.
 */

import EventBus from '../core/EventBus.js';
import { RANGE_PATTERNS } from '../components/RangeComponent.js';
import { MAP_TYPES } from '../game/MapTypeConfig.js';
import { DIFFICULTY_TIERS } from '../game/DifficultyManager.js';

class TestEngine {
    constructor() {
        this.tests = new Map();
        this.currentTest = null;
        this.isRunning = false;
        this.isPaused = false;

        // Configuración del juego
        // Configuración del juego (Load from storage or default)
        const savedConfig = JSON.parse(localStorage.getItem('math_game_config') || '{}');

        this.config = {
            rangeRadius: 1,
            rangePattern: RANGE_PATTERNS.DIAMOND,
            timeLimit: 30,
            tileGap: 3,
            handedness: 'right',

            // Custom Level Settings
            mapType: 'basic_cave',
            mapSize: 25,
            difficulty: 1,
            operators: ['+', '-'],

            ...savedConfig
        };

        // UI Elements
        this.fabButton = null;
        this.menuPanel = null;
        this.statusPanel = null;

        this.createUI();
    }

    // Getters para config
    getConfig(key) {
        return this.config[key];
    }

    setConfig(key, value) {
        this.config[key] = value;
        localStorage.setItem('math_game_config', JSON.stringify(this.config));
        EventBus.emit('config:changed', { key, value });
    }

    register(name, test) {
        this.tests.set(name, test);
        this.updateMenu();
    }

    run(name) {
        if (this.currentTest) {
            this.stop();
        }

        const test = this.tests.get(name);
        if (!test) return;

        this.currentTest = { name, instance: test };
        this.isRunning = true;
        this.isPaused = false;

        if (test.start) test.start();
        this.updateStatus(`Running: ${name}`);
        this.closeMenu();
    }

    pause() {
        if (this.currentTest && this.isRunning) {
            this.isPaused = !this.isPaused;
            this.updateStatus(this.isPaused ? 'PAUSED' : `Running: ${this.currentTest.name}`);
        }
    }

    stop() {
        if (this.currentTest) {
            if (this.currentTest.instance.stop) this.currentTest.instance.stop();
            this.currentTest = null;
        }
        this.isRunning = false;
        this.isPaused = false;
        this.updateStatus('Stopped');
    }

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
        const container = document.getElementById('game-container');
        if (!container) return;

        // FAB Button
        this.fabButton = document.createElement('button');
        this.fabButton.id = 'test-fab';
        this.fabButton.innerHTML = '⚙️';
        this.fabButton.title = 'Config';
        this.fabButton.addEventListener('click', () => this.toggleMenu());
        container.appendChild(this.fabButton);

        // Menu Panel con configuración
        this.menuPanel = document.createElement('div');
        this.menuPanel.id = 'test-menu';
        this.menuPanel.className = 'hidden';
        this.menuPanel.innerHTML = `
            <div class="test-menu-header">
                <span>⚙️ Config</span>
                <button class="close-btn">×</button>
            </div>
            
            <div class="config-section">
                <label>Radio de Alcance</label>
                <div class="config-row">
                    <button class="config-btn" data-action="radius-down">−</button>
                    <span id="radius-value">2</span>
                    <button class="config-btn" data-action="radius-up">+</button>
                </div>
            </div>
            
            <div class="config-section">
                <label>Patrón de Radio</label>
                <select id="pattern-select">
                    <option value="diamond">◇ Diamante</option>
                    <option value="square">□ Cuadrado</option>
                    <option value="cross">+ Cruz</option>
                    <option value="star">✦ Estrella</option>
                    <option value="rect_h">▭ Rect. Horizontal</option>
                    <option value="rect_v">▯ Rect. Vertical</option>
                    <option value="tri_up">△ Triángulo Arriba</option>
                    <option value="tri_down">▽ Triángulo Abajo</option>
                </select>
            </div>
            
            <div class="config-section">
                <label>Tiempo por Operación</label>
                <div class="config-row">
                    <button class="config-btn" data-action="time-down">−</button>
                    <span id="time-value">30s</span>
                    <button class="config-btn" data-action="time-up">+</button>
                </div>
            </div>
            
            <div class="config-section">
                <label>Espacio entre Tiles</label>
                <div class="config-row">
                    <button class="config-btn" data-action="gap-down">−</button>
                    <span id="gap-value">2</span>
                    <button class="config-btn" data-action="gap-up">+</button>
                </div>
            </div>
            
            <div class="config-section">
                <label>Mano Dominante</label>
                <div class="config-row">
                    <button class="config-btn hand-btn active" data-hand="right">Diestro</button>
                    <button class="config-btn hand-btn" data-hand="left">Zurdo</button>
                </div>
            </div>

            <div class="config-section">
                <label>🗺️ Tipo de Mapa</label>
                <select id="map-type-select">
                    ${Object.values(MAP_TYPES).map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
                </select>
            </div>

            <div class="config-section">
                <label>📐 Tamaño Mapa</label>
                <div class="config-row">
                    <button class="config-btn" data-action="size-down">−</button>
                    <span id="size-value">25</span>
                    <button class="config-btn" data-action="size-up">+</button>
                </div>
            </div>

            <div class="config-section">
                <label>🔥 Dificultad Inicial</label>
                <div class="config-row">
                    <button class="config-btn" data-action="diff-down">−</button>
                    <span id="diff-value">1</span>
                    <button class="config-btn" data-action="diff-up">+</button>
                </div>
            </div>

            <div class="config-section">
                <label>➗ Operadores</label>
                <div class="config-checkboxes" style="display: flex; gap: 10px; justify-content: center;">
                    <label style="color:white; display:flex; align-items:center; gap:4px; font-size:12px;">
                        <input type="checkbox" id="op-add" checked> Suma
                    </label>
                    <label style="color:white; display:flex; align-items:center; gap:4px; font-size:12px;">
                        <input type="checkbox" id="op-sub" checked> Resta
                    </label>
                    <label style="color:white; display:flex; align-items:center; gap:4px; font-size:12px;">
                        <input type="checkbox" id="op-mul"> Multi
                    </label>
                </div>
            </div>
            
            <button id="restart-btn" style="width: 100%; padding: 12px; margin-top: 20px; background: var(--neon-lime); color: black; font-weight: bold; border: none; border-radius: 8px; cursor: pointer;">
                🚀 REINICIAR NIVEL
            </button>

            <!-- <div class="test-menu-list"></div> -->
        `;
        container.appendChild(this.menuPanel);

        // Status Panel
        this.statusPanel = document.createElement('div');
        this.statusPanel.id = 'test-status';
        this.statusPanel.className = 'hidden';
        container.appendChild(this.statusPanel);

        this.bindConfigEvents();
        this.injectStyles();
    }

    bindConfigEvents() {
        // Close button
        this.menuPanel.querySelector('.close-btn').addEventListener('click', () => this.closeMenu());

        // Config buttons
        this.menuPanel.querySelectorAll('.config-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                this.handleConfigAction(action);
            });
        });

        // Handedness buttons
        this.menuPanel.querySelectorAll('.hand-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const hand = btn.dataset.hand;
                this.setConfig('handedness', hand);

                // Update active state visual
                this.menuPanel.querySelectorAll('.hand-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Pattern select
        this.menuPanel.querySelector('#pattern-select').addEventListener('change', (e) => {
            this.setConfig('rangePattern', e.target.value);
            this.updateConfigUI();
        });

        // Map Type
        const mapSelect = this.menuPanel.querySelector('#map-type-select');
        if (mapSelect) {
            mapSelect.addEventListener('change', (e) => {
                this.setConfig('mapType', e.target.value);
            });
        }

        // Restart Btn
        const restartBtn = this.menuPanel.querySelector('#restart-btn');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                window.location.reload();
            });
        }

        // Operators
        ['add', 'sub', 'mul'].forEach(op => {
            const cb = this.menuPanel.querySelector(`#op-${op}`);
            if (cb) {
                cb.addEventListener('change', () => {
                    const ops = [];
                    if (this.menuPanel.querySelector('#op-add').checked) ops.push('+');
                    if (this.menuPanel.querySelector('#op-sub').checked) ops.push('-');
                    if (this.menuPanel.querySelector('#op-mul').checked) ops.push('×');
                    this.setConfig('operators', ops);
                });
            }
        });
    }

    handleConfigAction(action) {
        switch (action) {
            case 'radius-up':
                this.setConfig('rangeRadius', Math.min(5, this.config.rangeRadius + 1));
                break;
            case 'radius-down':
                this.setConfig('rangeRadius', Math.max(1, this.config.rangeRadius - 1));
                break;
            case 'time-up':
                this.setConfig('timeLimit', Math.min(60, this.config.timeLimit + 5));
                break;
            case 'time-down':
                this.setConfig('timeLimit', Math.max(5, this.config.timeLimit - 5));
                break;
            case 'gap-up':
                this.setConfig('tileGap', Math.min(6, this.config.tileGap + 1));
                break;
            case 'gap-down':
                this.setConfig('tileGap', Math.max(0, this.config.tileGap - 1));
                break;
            case 'size-up':
                this.setConfig('mapSize', Math.min(50, this.config.mapSize + 5));
                break;
            case 'size-down':
                this.setConfig('mapSize', Math.max(15, this.config.mapSize - 5));
                break;
            case 'diff-up':
                this.setConfig('difficulty', Math.min(5, this.config.difficulty + 1));
                break;
            case 'diff-down':
                this.setConfig('difficulty', Math.max(1, this.config.difficulty - 1));
                break;
        }
        this.updateConfigUI();
    }

    updateConfigUI() {
        document.getElementById('radius-value').textContent = this.config.rangeRadius;
        document.getElementById('time-value').textContent = this.config.timeLimit + 's';
        document.getElementById('gap-value').textContent = this.config.tileGap;
        document.getElementById('gap-value').textContent = this.config.tileGap;
        document.getElementById('gap-value').textContent = this.config.tileGap;
        document.getElementById('pattern-select').value = this.config.rangePattern;

        // New UI updates
        const mapSelect = document.getElementById('map-type-select');
        if (mapSelect) mapSelect.value = this.config.mapType;

        const sizeVal = document.getElementById('size-value');
        if (sizeVal) sizeVal.textContent = this.config.mapSize;

        const diffVal = document.getElementById('diff-value');
        if (diffVal) diffVal.textContent = this.config.difficulty;

        // Checkboxes
        if (this.config.operators) {
            const opAdd = document.getElementById('op-add');
            const opSub = document.getElementById('op-sub');
            const opMul = document.getElementById('op-mul');
            if (opAdd) opAdd.checked = this.config.operators.includes('+');
            if (opSub) opSub.checked = this.config.operators.includes('-');
            if (opMul) opMul.checked = this.config.operators.includes('×');
        }

        // Update hand buttons state
        this.menuPanel.querySelectorAll('.hand-btn').forEach(btn => {
            if (btn.dataset.hand === this.config.handedness) btn.classList.add('active');
            else btn.classList.remove('active');
        });
    }

    toggleMenu() {
        this.menuPanel.classList.toggle('hidden');
        if (!this.menuPanel.classList.contains('hidden')) {
            this.updateConfigUI();
        }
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
                transition: transform 0.2s;
            }
            #test-fab:hover {
                transform: scale(1.1) rotate(90deg);
            }
            #test-menu {
                position: absolute;
                top: 60px;
                right: 10px;
                width: 200px;
                background: rgba(26, 10, 46, 0.98);
                border: 2px solid #6b2d8a;
                border-radius: 12px;
                z-index: 200;
                overflow: hidden;
            }
            #test-menu.hidden { display: none; }
            .test-menu-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 10px 14px;
                background: #3d1a5c;
                color: #fff;
                font-size: 14px;
                font-weight: bold;
            }
            .close-btn {
                background: none;
                border: none;
                color: #9b4dca;
                font-size: 20px;
                cursor: pointer;
            }
            .config-section {
                padding: 10px 14px;
                border-bottom: 1px solid #3d1a5c;
            }
            .config-section label {
                display: block;
                color: #9b4dca;
                font-size: 10px;
                margin-bottom: 6px;
                text-transform: uppercase;
            }
            .config-row {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
            }
            .config-row span {
                color: #fff;
                font-size: 16px;
                font-weight: bold;
                min-width: 40px;
                text-align: center;
            }
            .config-btn {
                width: 32px;
                height: 32px;
                border-radius: 8px;
                background: #3d1a5c;
                border: 2px solid #6b2d8a;
                color: #fff;
                font-size: 18px;
                cursor: pointer;
                transition: all 0.1s;
            }
            .config-btn:hover {
                background: #6b2d8a;
                transform: scale(1.1);
            }
            .hand-btn {
                width: auto;
                padding: 0 10px;
                font-size: 12px;
            }
            .hand-btn.active {
                background: #6b2d8a;
                border-color: #fff;
            }
            #pattern-select {
                width: 100%;
                padding: 8px;
                background: #3d1a5c;
                border: 2px solid #6b2d8a;
                border-radius: 8px;
                color: #fff;
                font-size: 12px;
                cursor: pointer;
            }
            .test-menu-list {
                padding: 8px;
            }
            .test-item {
                display: block;
                width: 100%;
                padding: 8px 10px;
                margin-bottom: 4px;
                background: #3d1a5c;
                border: 1px solid #6b2d8a;
                border-radius: 6px;
                color: #fff;
                cursor: pointer;
                font-size: 11px;
            }
            .test-item:hover {
                background: #6b2d8a;
            }
            #test-status {
                position: absolute;
                top: 10px;
                left: 10px;
                background: rgba(0,0,0,0.8);
                color: #9b4dca;
                padding: 6px 12px;
                border-radius: 6px;
                font-size: 11px;
                font-family: monospace;
                z-index: 150;
            }
            #test-status.hidden { display: none; }
        `;
        document.head.appendChild(style);
    }
}

export default TestEngine;
