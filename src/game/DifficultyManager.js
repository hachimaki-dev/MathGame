/**
 * DifficultyManager - Manages progressive difficulty based on combo streaks
 * 
 * Every 5 combos, difficulty increases by 1 level.
 * Each level introduces more complex equations and number ranges.
 */

import EventBus from '../core/EventBus.js';

// Difficulty tier configurations
const DIFFICULTY_TIERS = {
    1: {
        name: 'Básico',
        description: 'Suma y resta simple (0-9)',
        operandMin: 0,
        operandMax: 9,
        resultMin: 0,
        resultMax: 9,
        operators: ['+', '-'],
        allowNegativeResults: false
    },
    2: {
        name: 'Intermedio',
        description: 'Operandos más grandes (0-15)',
        operandMin: 0,
        operandMax: 15,
        resultMin: 0,
        resultMax: 9,
        operators: ['+', '-'],
        allowNegativeResults: false
    },
    3: {
        name: 'Negativos',
        description: 'Resultados negativos permitidos (-9 a 9)',
        operandMin: 0,
        operandMax: 15,
        resultMin: -9,
        resultMax: 9,
        operators: ['+', '-'],
        allowNegativeResults: true
    },
    4: {
        name: 'Avanzado',
        description: 'Operandos de dos dígitos (10-99)',
        operandMin: 10,
        operandMax: 99,
        resultMin: -9,
        resultMax: 9,
        operators: ['+', '-'],
        allowNegativeResults: true
    },
    5: {
        name: 'Maestro',
        description: 'Multiplicación incluida',
        operandMin: 1,
        operandMax: 12,
        resultMin: -9,
        resultMax: 9,
        operators: ['+', '-', '×'],
        allowNegativeResults: true
    },
    6: {
        name: 'División',
        description: 'Divisiones exactas',
        operandMin: 1,
        operandMax: 20,
        resultMin: 0,
        resultMax: 9,
        operators: ['+', '-', '×', '/'],
        allowNegativeResults: true
    },
    7: {
        name: 'Potencias',
        description: 'Cuadrados y Cubos',
        operandMin: 1,
        operandMax: 10,
        resultMin: 0,
        resultMax: 9,
        operators: ['+', '-', '×', '^'],
        allowNegativeResults: true
    },
    8: {
        name: 'Raíces',
        description: 'Raíces Cuadradas',
        operandMin: 1,
        operandMax: 81,
        resultMin: 0,
        resultMax: 9,
        operators: ['+', '-', 'sqrt'],
        allowNegativeResults: true
    },
    9: {
        name: 'Módulo',
        description: 'Operación Residuo (%)',
        operandMin: 1,
        operandMax: 20,
        resultMin: 0,
        resultMax: 9,
        operators: ['+', '-', '%'],
        allowNegativeResults: true
    },
    10: {
        name: 'Caos',
        description: 'Todo permitido',
        operandMin: 1,
        operandMax: 50,
        resultMin: -9,
        resultMax: 9,
        operators: ['+', '-', '×', '/', '^', 'sqrt', '%'],
        allowNegativeResults: true
    }
};

class DifficultyManager {
    constructor() {
        this.currentLevel = 1;
        this.maxLevel = 10;
        this.comboThreshold = 5; // Combos needed to level up
        this.lastProcessedCombo = 0;
        this.customOperators = null; // Override for operators

        this._bindEvents();
    }

    _bindEvents() {
        // Listen for combo changes from MathComponent
        EventBus.on('math:correct', () => {
            // The actual combo count is managed by MathComponent
            // We'll check it when called by GameController
        });
    }

    /**
     * Check if difficulty should increase based on current combo
     * @param {number} currentCombo - Current combo count
     * @returns {boolean} True if difficulty increased
     */
    checkAndUpdateDifficulty(currentCombo) {
        // Calculate how many level-ups the combo count represents
        const newLevel = Math.floor(currentCombo / this.comboThreshold) + 1;
        const clampedLevel = Math.min(newLevel, this.maxLevel);

        if (clampedLevel > this.currentLevel) {
            this.currentLevel = clampedLevel;
            this._onLevelUp();
            return true;
        }
        return false;
    }

    /**
     * Called when difficulty level increases
     */
    _onLevelUp() {
        const config = this.getCurrentConfig();
        console.log(`🔥 DIFFICULTY UP! Level ${this.currentLevel}: ${config.name}`);

        EventBus.emit('difficulty:changed', {
            level: this.currentLevel,
            config: config
        });
    }

    /**
     * Get current difficulty configuration
     * @returns {Object} Current tier configuration
     */
    getCurrentConfig() {
        const base = DIFFICULTY_TIERS[this.currentLevel] || DIFFICULTY_TIERS[1];
        const config = { ...base, level: this.currentLevel }; // Include level ID

        if (this.customOperators && this.customOperators.length > 0) {
            return { ...config, operators: this.customOperators };
        }
        return config;
    }

    /**
     * Get configuration for a specific level
     * @param {number} level - Difficulty level (1-5)
     * @returns {Object} Tier configuration
     */
    getConfigForLevel(level) {
        return DIFFICULTY_TIERS[level] || DIFFICULTY_TIERS[1];
    }

    /**
     * Set custom operators to override difficulty defaults
     * @param {string[]} operators - Array of operators ['+', '-', '×']
     */
    setCustomOperators(operators) {
        this.customOperators = operators;
    }

    /**
     * Set difficulty level directly (for custom level editor)
     * @param {number} level - Difficulty level to set
     */
    setLevel(level) {
        const newLevel = Math.max(1, Math.min(level, this.maxLevel));
        if (newLevel !== this.currentLevel) {
            this.currentLevel = newLevel;
            EventBus.emit('difficulty:changed', {
                level: this.currentLevel,
                config: this.getCurrentConfig()
            });
        }
    }

    /**
     * Reset to initial difficulty
     */
    reset() {
        this.currentLevel = 1;
        this.lastProcessedCombo = 0;
        EventBus.emit('difficulty:changed', {
            level: this.currentLevel,
            config: this.getCurrentConfig()
        });
    }

    /**
     * Check if current difficulty allows negative results
     * @returns {boolean}
     */
    allowsNegativeResults() {
        return this.getCurrentConfig().allowNegativeResults;
    }

    /**
     * Get all available tiers (for UI)
     * @returns {Object}
     */
    static getAllTiers() {
        return DIFFICULTY_TIERS;
    }
}

export default DifficultyManager;
export { DIFFICULTY_TIERS };
