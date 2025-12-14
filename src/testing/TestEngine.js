/**
 * TestEngine - Motor de tests y configuración
 * 
 * Incluye panel de configuración para ajustar parámetros del juego.
 */

import EventBus from '../core/EventBus.js';
import { RANGE_PATTERNS } from '../components/RangeComponent.js';
import { MAP_TYPES } from '../game/MapTypeConfig.js';
import { DIFFICULTY_TIERS } from '../game/DifficultyManager.js';
import { PREDEFINED_LEVELS, GET_LEVEL_BY_ID } from '../game/LevelConfig.js';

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
            rangeRadius: 3,
            rangePattern: RANGE_PATTERNS.SQUARE,
            timeLimit: 30,
            tileGap: 3,
            handedness: 'right',

            // Custom Level Settings
            selectedLevel: 'level_1', // Default level
            mapType: 'basic_cave',
            mapSize: 25,
            difficulty: 1,
            operators: ['+', '-'],

            ...savedConfig
        };

        // Enforce minimum gameplay range (overriding old saves)
        if (this.config.rangeRadius < 3) {
            this.config.rangeRadius = 3;
        }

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
        this.menuPanel.className = 'hidden'; // Initial state
        this.menuPanel.innerHTML = `
            <div class="test-menu-header">
                <span>⚙️ Game Config</span>
                <button class="close-btn">×</button>
            </div>
            
            <div class="menu-content-scroll">
                <!-- Level Selector (Highlight) -->
                <div class="config-section highlight">
                    <label>🏆 Seleccionar Nivel</label>
                    <div class="level-controls">
                        <div class="level-select-wrapper">
                            <select id="level-select">
                                ${PREDEFINED_LEVELS.map(l => `<option value="${l.id}">${l.name}</option>`).join('')}
                                <option value="custom">🛠️ Configuración Manual</option>
                            </select>
                        </div>
                        <div id="level-desc">Descripción del nivel...</div>
                        <button id="btn-quick-play">
                            🚀 PLAY LEVEL
                        </button>
                    </div>
                </div>

                <!-- Difficulty -->
                <div class="config-section">
                    <label>🔥 Dificultad (Custom)</label>
                    <div class="config-row">
                        <button class="config-btn" data-action="diff-down">−</button>
                        <span id="diff-value" class="config-value">1</span>
                        <button class="config-btn" data-action="diff-up">+</button>
                    </div>
                </div>
                
                <!-- Map Settings -->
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
                        <span id="size-value" class="config-value">25</span>
                        <button class="config-btn" data-action="size-up">+</button>
                    </div>
                </div>

                <!-- Game Mechanics -->
                <div class="config-section">
                    <label>Radio de Alcance</label>
                    <div class="config-row">
                        <button class="config-btn" data-action="radius-down">−</button>
                        <span id="radius-value" class="config-value">2</span>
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
                    </select>
                </div>
                
                <div class="config-section">
                    <label>Mano Dominante</label>
                    <div class="hand-toggle">
                        <button class="hand-btn active" data-hand="right">Diestro</button>
                        <button class="hand-btn" data-hand="left">Zurdo</button>
                    </div>
                </div>

                <div class="config-section">
                    <label>➗ Operadores Permitidos</label>
                    <div class="checkbox-group">
                        <label class="checkbox-label"><input type="checkbox" id="op-add" checked> Suma</label>
                        <label class="checkbox-label"><input type="checkbox" id="op-sub" checked> Resta</label>
                        <label class="checkbox-label"><input type="checkbox" id="op-mul"> Multi</label>
                    </div>
                </div>

            </div>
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
        // Level Selector
        const levelSelect = this.menuPanel.querySelector('#level-select');
        const quickPlayBtn = this.menuPanel.querySelector('#btn-quick-play');
        const descEl = this.menuPanel.querySelector('#level-desc');

        if (levelSelect) {
            // Preview on change
            levelSelect.addEventListener('change', (e) => {
                const levelId = e.target.value;
                if (levelId !== 'custom') {
                    const l = GET_LEVEL_BY_ID(levelId);
                    if (descEl) descEl.textContent = l ? l.description : '';
                } else {
                    if (descEl) descEl.textContent = 'Configuración manual personalizada.';
                }
            });

            // Quick Play on click
            if (quickPlayBtn) {
                quickPlayBtn.addEventListener('click', () => {
                    const levelId = levelSelect.value;

                    // Apply Settings
                    this.setConfig('selectedLevel', levelId);
                    if (levelId !== 'custom') {
                        this.applyLevelPreset(levelId);
                    }

                    // Trigger Restart
                    window.location.reload();
                });
            }
        }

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
                this.setConfig('difficulty', Math.min(10, this.config.difficulty + 1));
                this.setConfig('selectedLevel', 'custom'); // Switch to custom if manually changed
                break;
            case 'diff-down':
                this.setConfig('difficulty', Math.max(1, this.config.difficulty - 1));
                this.setConfig('selectedLevel', 'custom'); // Switch to custom if manually changed
                break;
        }
        this.updateConfigUI();
    }

    applyLevelPreset(levelId) {
        const level = GET_LEVEL_BY_ID(levelId);
        if (!level) return;

        console.log(`Applying Level Preset: ${level.name}`);

        // Update local config without emitting individual events yet if possible, 
        // but setConfig emits. That's fine.
        this.setConfig('difficulty', level.config.difficulty);
        this.setConfig('mapType', level.config.mapType);
        this.setConfig('mapSize', level.config.mapSize);
        this.setConfig('operators', level.config.operators);

        // Reload UI will happen in updateConfigUI
    }

    updateConfigUI() {
        document.getElementById('radius-value').textContent = this.config.rangeRadius;
        document.getElementById('time-value').textContent = this.config.timeLimit + 's';
        document.getElementById('gap-value').textContent = this.config.tileGap;
        document.getElementById('gap-value').textContent = this.config.tileGap;
        document.getElementById('gap-value').textContent = this.config.tileGap;
        document.getElementById('pattern-select').value = this.config.rangePattern;

        // Level Select
        const levelSelect = document.getElementById('level-select');
        if (levelSelect) {
            levelSelect.value = this.config.selectedLevel || 'custom';

            const descEl = document.getElementById('level-desc');
            if (descEl) {
                if (this.config.selectedLevel && this.config.selectedLevel !== 'custom') {
                    const l = GET_LEVEL_BY_ID(this.config.selectedLevel);
                    descEl.textContent = l ? l.description : '';
                } else {
                    descEl.textContent = 'Configuración manual personalizada.';
                }
            }
        }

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
        // Toggle Visible class for animation
        if (this.menuPanel.classList.contains('visible')) {
            this.closeMenu();
        } else {
            this.menuPanel.classList.remove('hidden');
            // Small delay to allow display:block to render before adding transform class
            requestAnimationFrame(() => {
                this.menuPanel.classList.add('visible');
            });
            this.updateConfigUI();
        }
    }

    closeMenu() {
        this.menuPanel.classList.remove('visible');
        // Wait for animation to finish before hiding (0.3s matches css)
        setTimeout(() => {
            if (!this.menuPanel.classList.contains('visible')) {
                this.menuPanel.classList.add('hidden');
            }
        }, 300);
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
            :root {
                --ui-bg: #1a0a2e;
                --ui-border: #6b2d8a;
                --ui-accent: #9b4dca;
                --ui-text: #ffffff;
                --ui-highlight: #00ffcc;
                --ui-action: #ccff00;
            }

            #test-fab {
                position: absolute;
                top: 10px;
                right: 10px;
                width: 44px;
                height: 44px;
                border-radius: 50%;
                background: linear-gradient(135deg, var(--ui-border), var(--ui-accent));
                border: 2px solid var(--ui-highlight);
                font-size: 24px;
                cursor: pointer;
                z-index: 1000;
                box-shadow: 0 4px 15px rgba(0,0,0,0.5);
                transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                display: flex;
                align-items: center;
                justify-content: center;
            }
            #test-fab:hover {
                transform: scale(1.1) rotate(90deg);
            }
            
            /* Bottom Sheet Container */
            #test-menu {
                position: absolute;
                bottom: 0;
                left: 0;
                width: 100%;
                height: 60vh;
                background: var(--ui-bg);
                border-top: 4px solid var(--ui-accent);
                border-radius: 20px 20px 0 0;
                z-index: 1001;
                transform: translateY(100%);
                transition: transform 0.3s cubic-bezier(0.4, 0.0, 0.2, 1);
                display: flex;
                flex-direction: column;
                box-shadow: 0 -10px 40px rgba(0,0,0,0.8);
            }
            #test-menu.visible { /* Removed hidden logic, using visible class for animation */
                transform: translateY(0);
                display: flex !important;
            }
            #test-menu.hidden {
                display: none; 
            }
            
            /* Header */
            .test-menu-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 15px 20px;
                background: linear-gradient(to bottom, #2a1045, var(--ui-bg));
                border-bottom: 1px solid var(--ui-border);
                border-radius: 20px 20px 0 0;
            }
            .test-menu-header span {
                font-size: 18px;
                font-weight: 900;
                color: var(--ui-highlight);
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            .close-btn {
                background: rgba(255,255,255,0.1);
                border: none;
                color: var(--ui-highlight);
                width: 30px;
                height: 30px;
                border-radius: 50%;
                font-size: 20px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            /* Content Scroll Area */
            .menu-content-scroll {
                flex: 1;
                overflow-y: auto;
                padding: 20px;
                display: flex;
                flex-direction: column;
                gap: 20px;
                overscroll-behavior: contain;
            }

            /* Scrollbar Style */
            .menu-content-scroll::-webkit-scrollbar {
                width: 6px;
            }
            .menu-content-scroll::-webkit-scrollbar-track {
                background: rgba(0,0,0,0.2);
            }
            .menu-content-scroll::-webkit-scrollbar-thumb {
                background: var(--ui-accent);
                border-radius: 3px;
            }

            /* Sections */
            .config-section {
                background: rgba(255,255,255,0.03);
                border-radius: 12px;
                padding: 15px;
                border: 1px solid rgba(155, 77, 202, 0.3);
            }
            .config-section.highlight {
                background: rgba(0, 255, 204, 0.05);
                border-color: var(--ui-highlight);
            }

            .config-section label {
                display: block;
                color: #ccaadd;
                font-size: 11px;
                font-weight: bold;
                margin-bottom: 10px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            /* Level Selector Specifics */
            .level-controls {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            
            .level-select-wrapper {
                position: relative;
            }
            
            #level-select {
                width: 100%;
                padding: 12px 15px;
                background: rgba(0,0,0,0.3);
                border: 2px solid var(--ui-highlight);
                color: white;
                border-radius: 8px;
                font-size: 14px;
                font-weight: bold;
                cursor: pointer;
                appearance: none;
            }
            
            #btn-quick-play {
                width: 100%;
                padding: 14px;
                background: var(--ui-action);
                color: black;
                border: none;
                border-radius: 8px;
                font-size: 16px;
                font-weight: 900;
                text-transform: uppercase;
                cursor: pointer;
                box-shadow: 0 4px 0 #99bf00; /* 3D effect */
                transition: transform 0.1s;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
            }
            #btn-quick-play:active {
                transform: translateY(4px);
                box-shadow: 0 0 0 transparent;
            }

            #level-desc {
                font-size: 12px;
                color: #ccc;
                font-style: italic;
                line-height: 1.4;
                padding: 0 5px;
            }

            /* Generic Controls */
            .config-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                background: rgba(0,0,0,0.2);
                padding: 5px;
                border-radius: 8px;
            }
            .config-btn {
                width: 40px;
                height: 40px;
                border-radius: 6px;
                background: var(--ui-accent);
                border: none;
                color: white;
                font-size: 20px;
                cursor: pointer;
            }
            .config-value {
                font-size: 18px;
                font-weight: bold;
                color: white;
                font-family: monospace;
            }
            
            /* Selects */
            select {
                width: 100%;
                padding: 10px;
                background: rgba(0,0,0,0.3);
                border: 1px solid var(--ui-border);
                color: white;
                border-radius: 6px;
            }

            /* Toggles / Checkboxes */
            .checkbox-group {
                display: flex;
                gap: 15px;
                flex-wrap: wrap;
            }
            .checkbox-label {
                display: flex;
                align-items: center;
                gap: 8px;
                color: white;
                font-size: 14px;
                background: rgba(255,255,255,0.05);
                padding: 6px 12px;
                border-radius: 20px;
                cursor: pointer;
            }
            .checkbox-label input {
                accent-color: var(--ui-highlight);
                width: 16px;
                height: 16px;
            }
            
            .hand-toggle {
                display: flex;
                background: rgba(0,0,0,0.3);
                border-radius: 8px;
                padding: 2px;
                width: 100%;
            }
            .hand-btn {
                flex: 1;
                padding: 10px;
                background: transparent;
                border: none;
                color: #aaa;
                cursor: pointer;
                transition: all 0.2s;
                border-radius: 6px;
            }
            .hand-btn.active {
                background: var(--ui-accent);
                color: white;
                font-weight: bold;
            }

            /* Status */
            #test-status {
                position: absolute;
                top: 20px;
                left: 50%;
                transform: translateX(-50%);
                background: rgba(26, 10, 46, 0.9);
                border: 1px solid var(--ui-highlight);
                color: var(--ui-highlight);
                padding: 8px 16px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: bold;
                z-index: 2000;
                box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            }
            #test-status.hidden { display: none; }
        `;
        document.head.appendChild(style);
    }
}

export default TestEngine;
