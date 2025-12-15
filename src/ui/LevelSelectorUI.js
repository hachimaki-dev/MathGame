/**
 * LevelSelectorUI.js
 * 
 * UI for selecting levels from the Arithmetic World.
 * Shows 18 levels organized in 6 zones with visual progress tracking.
 */

import { ARITHMETIC_WORLD, getLevelConfig, getZones } from '../data/ArithmeticWorld.js';

/* global gsap */

export default class LevelSelectorUI {
    constructor(containerId = 'level-selector') {
        this.containerId = containerId;
        this.container = null;
        this.isVisible = false;
        this.onLevelSelect = null;
        this.unlockedLevels = 1; // Start with only level 1 unlocked
    }

    /**
     * Initialize the UI elements
     */
    init() {
        // Remove existing if any
        const existing = document.getElementById(this.containerId);
        if (existing) existing.remove();

        this.container = document.createElement('div');
        this.container.id = this.containerId;
        this.container.className = 'level-selector-overlay';
        this.container.innerHTML = this._buildHTML();
        document.body.appendChild(this.container);

        this._attachStyles();
        this._attachEvents();
    }

    /**
     * Build the HTML structure
     */
    _buildHTML() {
        const levels = ARITHMETIC_WORLD.levels;
        const zones = [
            { id: 'sumas', name: '➕ Sumas', color: '#4ade80', levels: [1, 2, 3] },
            { id: 'restas', name: '➖ Restas', color: '#f97316', levels: [4, 5, 6] },
            { id: 'multiplicacion', name: '✖️ Multiplicación', color: '#3b82f6', levels: [7, 8, 9] },
            { id: 'division', name: '➗ División', color: '#a855f7', levels: [10, 11, 12] },
            { id: 'potencias', name: '⚡ Potencias', color: '#ef4444', levels: [13, 14, 15] },
            { id: 'avanzado', name: '🧠 Avanzado', color: '#ec4899', levels: [16, 17, 18] }
        ];

        let zonesHTML = '';
        for (const zone of zones) {
            let levelsHTML = '';
            for (const levelId of zone.levels) {
                const level = levels[levelId];
                const isUnlocked = levelId <= this.unlockedLevels;
                const isFinal = level.isFinal;

                levelsHTML += `
                    <button class="level-btn ${isUnlocked ? 'unlocked' : 'locked'} ${isFinal ? 'final' : ''}"
                            data-level="${levelId}"
                            ${!isUnlocked ? 'disabled' : ''}>
                        <span class="level-number">${levelId}</span>
                        <span class="level-name">${level.name}</span>
                        ${!isUnlocked ? '<span class="lock-icon">🔒</span>' : ''}
                        ${isFinal ? '<span class="final-icon">👑</span>' : ''}
                    </button>
                `;
            }

            zonesHTML += `
                <div class="zone-section" style="--zone-color: ${zone.color}">
                    <h3 class="zone-title">${zone.name}</h3>
                    <div class="zone-levels">
                        ${levelsHTML}
                    </div>
                </div>
            `;
        }

        return `
            <div class="level-selector-modal">
                <div class="level-selector-header">
                    <h2>🔢 Mundo Aritmético</h2>
                    <p>Domina las operaciones con enteros</p>
                </div>
                <div class="level-selector-content">
                    ${zonesHTML}
                </div>
                <div class="level-selector-footer">
                    <button class="close-btn" id="close-level-selector">Cerrar</button>
                </div>
            </div>
        `;
    }

    /**
     * Attach CSS styles
     */
    _attachStyles() {
        if (document.getElementById('level-selector-styles')) return;

        const style = document.createElement('style');
        style.id = 'level-selector-styles';
        style.textContent = `
            .level-selector-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.85);
                backdrop-filter: blur(8px);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.3s, visibility 0.3s;
            }

            .level-selector-overlay.visible {
                opacity: 1;
                visibility: visible;
            }

            .level-selector-modal {
                background: linear-gradient(145deg, #1a1a2e, #16213e);
                border-radius: 16px;
                padding: 24px;
                max-width: 600px;
                width: 90%;
                max-height: 85vh;
                overflow-y: auto;
                border: 2px solid rgba(255, 255, 255, 0.1);
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
            }

            .level-selector-header {
                text-align: center;
                margin-bottom: 20px;
            }

            .level-selector-header h2 {
                font-size: 28px;
                margin: 0;
                background: linear-gradient(135deg, #667eea, #764ba2);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                background-clip: text;
            }

            .level-selector-header p {
                margin: 8px 0 0;
                color: #888;
                font-size: 14px;
            }

            .zone-section {
                margin-bottom: 16px;
                padding: 12px;
                background: rgba(255, 255, 255, 0.03);
                border-radius: 12px;
                border-left: 4px solid var(--zone-color);
            }

            .zone-title {
                font-size: 16px;
                margin: 0 0 10px;
                color: var(--zone-color);
            }

            .zone-levels {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
            }

            .level-btn {
                position: relative;
                background: rgba(255, 255, 255, 0.05);
                border: 2px solid rgba(255, 255, 255, 0.1);
                border-radius: 10px;
                padding: 12px 8px;
                cursor: pointer;
                transition: all 0.2s;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
            }

            .level-btn.unlocked:hover {
                background: rgba(255, 255, 255, 0.1);
                border-color: var(--zone-color);
                transform: translateY(-2px);
            }

            .level-btn.locked {
                opacity: 0.5;
                cursor: not-allowed;
            }

            .level-btn.final {
                border-color: gold;
                box-shadow: 0 0 15px rgba(255, 215, 0, 0.3);
            }

            .level-number {
                font-size: 20px;
                font-weight: bold;
                color: #fff;
            }

            .level-name {
                font-size: 10px;
                color: #aaa;
                text-align: center;
            }

            .lock-icon, .final-icon {
                position: absolute;
                top: 4px;
                right: 4px;
                font-size: 12px;
            }

            .level-selector-footer {
                text-align: center;
                margin-top: 16px;
            }

            .close-btn {
                background: linear-gradient(135deg, #667eea, #764ba2);
                border: none;
                padding: 12px 32px;
                border-radius: 8px;
                color: white;
                font-size: 16px;
                cursor: pointer;
                transition: transform 0.2s, box-shadow 0.2s;
            }

            .close-btn:hover {
                transform: scale(1.05);
                box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Attach event listeners
     */
    _attachEvents() {
        // Level buttons
        this.container.querySelectorAll('.level-btn.unlocked').forEach(btn => {
            btn.addEventListener('click', () => {
                const levelId = parseInt(btn.dataset.level);
                this.hide();
                if (this.onLevelSelect) {
                    this.onLevelSelect(levelId);
                }
            });
        });

        // Close button
        const closeBtn = this.container.querySelector('#close-level-selector');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hide());
        }

        // Click outside to close
        this.container.addEventListener('click', (e) => {
            if (e.target === this.container) {
                this.hide();
            }
        });
    }

    /**
     * Show the level selector
     */
    show() {
        if (!this.container) this.init();
        this.container.classList.add('visible');
        this.isVisible = true;

        // Animate in
        if (typeof gsap !== 'undefined') {
            gsap.from('.level-selector-modal', {
                scale: 0.9,
                opacity: 0,
                duration: 0.3,
                ease: 'back.out(1.5)'
            });
        }
    }

    /**
     * Hide the level selector
     */
    hide() {
        if (this.container) {
            this.container.classList.remove('visible');
        }
        this.isVisible = false;
    }

    /**
     * Update unlocked levels and refresh UI
     * @param {number} maxUnlocked - Highest unlocked level
     */
    setUnlockedLevels(maxUnlocked) {
        this.unlockedLevels = maxUnlocked;
        if (this.container) {
            this.container.innerHTML = this._buildHTML();
            this._attachEvents();
        }
    }

    /**
     * Set callback for level selection
     * @param {Function} callback - (levelId) => void
     */
    setOnLevelSelect(callback) {
        this.onLevelSelect = callback;
    }
}
