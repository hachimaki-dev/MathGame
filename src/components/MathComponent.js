/**
 * MathComponent - Sistema de múltiples ecuaciones
 * 
 * Usa el nuevo ArithmeticGenerator para aritmética de enteros progresiva.
 * Flujo: seleccionar ecuación → seleccionar resultado → teleport.
 */

import Component from '../ecs/Component.js';
import ArithmeticGenerator from '../game/ArithmeticGenerator.js';
import { getLevelConfig } from '../data/ArithmeticWorld.js';

class MathComponent extends Component {
    static type = 'Math';

    constructor() {
        super();

        // Generator instance (new arithmetic-focused generator)
        this.generator = new ArithmeticGenerator();

        // Current level tracking
        this.currentLevel = 1;

        // List of equations (dynamic size)
        this.equations = [];

        // Circular strategies for infinite generation
        this.strategies = ['ADJACENT', 'NEAR', 'FLEXIBLE'];

        // Tracking generation cycle
        this.strategyIndex = 0;

        // Resultados siempre son 0-9 (Keypad fijo)
        // this.floatingResults ya no es necesario

        // Ecuación seleccionada actualmente (-1 = ninguna)
        this.selectedIndex = -1;

        // Timer global
        this.timeLimit = 30;
        this.timeRemaining = 30;

        // Stats
        this.correctCount = 0;
        this.wrongCount = 0;
        this.score = 0;
        this.skippedCount = 0;

        // Callback para obtener números por estrategia
        this.numbersProvider = null;

        // Sistema de Combos
        this.combo = 0;
        this.maxCombo = 0;
        this.multiplier = 1;
        this.comboTimer = 0;
        this.comboTimeLimit = 5.0; // Segundos para mantener el combo

        // Difficulty configuration (now driven by ArithmeticWorld levels)
        this.difficultyConfig = getLevelConfig(1);
    }

    /**
     * Inicializa el sistema
     */
    initialize() {
        this.equations = [];
        this.selectedIndex = -1;

        // Generar lote inicial (ej. 5)
        this.strategyIndex = 0;
        this.regenerateAllEquations(5);

        this.timeRemaining = this.timeLimit;
    }

    /**
     * Establece la función proveedora de números
     * @param {Function} provider - (strategy) => number[]
     */
    setNumbersProvider(provider) {
        this.numbersProvider = provider;
    }

    /**
     * Sets the difficulty configuration for equation generation
     * @param {Object} config - Difficulty config from DifficultyManager
     */
    /**
     * Sets the current level and loads its configuration
     * @param {number} levelId - Level ID from ArithmeticWorld
     */
    setLevel(levelId) {
        this.currentLevel = levelId;
        this.difficultyConfig = getLevelConfig(levelId);
        console.log(`📊 MathComponent level set to ${levelId}:`, this.difficultyConfig.name);
    }

    /**
     * Sets the difficulty configuration directly (legacy support)
     * @param {Object} config - Difficulty config
     */
    setDifficultyConfig(config) {
        this.difficultyConfig = { ...this.difficultyConfig, ...config };
        console.log('📊 MathComponent difficulty updated:', config.name || 'custom');
    }

    /**
     * Genera un lote base de ecuaciones
     */
    regenerateAllEquations(count = 5) {
        this.equations = [];
        this.strategyIndex = 0;
        for (let i = 0; i < count; i++) {
            this.addEquation();
        }
        // Select middle one
        this.selectedIndex = Math.floor(count / 2);
    }

    /**
     * Adds a new equation to the end of the list
     */
    addEquation() {
        const strat = this.strategies[this.strategyIndex % this.strategies.length];
        this.strategyIndex++;
        this.equations.push(this.generateEquation(strat));
    }

    /**
     * Expand the list if needed (Infinite Scroll support)
     */
    ensureBuffer(lookAhead = 2) {
        if (this.selectedIndex >= this.equations.length - lookAhead) {
            this.addEquation();
            this.addEquation();
        }
    }

    /**
     * Regenera una ecuación específica (usado tras completarla)
     * En modo infinito, simplemente la marcamos como "completed" o la reemplazamos
     * para mantener el flujo, o generamos una nueva al final?
     * El usuario dice "renovando".
     * Si la reemplazamos in-place, el carrusel se queda quieto pero cambia contenido.
     */
    regenerateEquation(index) {
        if (index >= 0 && index < this.equations.length) {
            // Respect original strategy of this slot if possible, or cycle?
            // Let's reuse the strategy stored in the equation if specific, 
            // or infer from index cycle.
            // Better: just generate a NEW equation with same params as 'fresh'
            const oldEq = this.equations[index];
            const strat = oldEq.strategy || 'FLEXIBLE';
            this.equations[index] = this.generateEquation(strat);
        }
    }

    generateNew() {
        this.regenerateAllEquations();
    }

    /**
     * Genera una ecuación basada en estrategia
     */
    generateEquation(strategy = 'FLEXIBLE') {
        const config = this.difficultyConfig;

        // 1. Obtener posible resultado basado en estrategia
        let targetResult = null;
        if (this.numbersProvider) {
            const available = this.numbersProvider(strategy);
            if (available && available.length > 0) {
                targetResult = available[Math.floor(Math.random() * available.length)];
            }
        }

        // Fallback si no hay números disponibles en esa estrategia: usar FLEXIBLE (cualquiera visible)
        if (targetResult === null && strategy !== 'FLEXIBLE' && this.numbersProvider) {
            const allAvailable = this.numbersProvider('FLEXIBLE');
            if (allAvailable && allAvailable.length > 0) {
                targetResult = allAvailable[Math.floor(Math.random() * allAvailable.length)];
            }
        }

        // Fallback total: generar random dentro de rango de dificultad
        if (targetResult === null) {
            const minResult = config.resultMin ?? 0;
            const maxResult = config.resultMax ?? 9;
            targetResult = minResult + Math.floor(Math.random() * (maxResult - minResult + 1));
        }

        // 2. Determinar tipo especial (10% chance si combo > 5)
        let eqType = 'NORMAL';
        let bonus = {};
        if (this.combo >= 5 && Math.random() < 0.15) {
            const types = ['URGENT', 'BONUS', 'CURSED'];
            eqType = types[Math.floor(Math.random() * types.length)];

            if (eqType === 'URGENT') {
                bonus = { timePenalty: 0.5, scoreMult: 3, label: 'URGENTE' };
            } else if (eqType === 'BONUS') {
                bonus = { scoreFlat: 500, label: 'BONUS' };
            } else if (eqType === 'CURSED') {
                bonus = { risk: true, label: 'MALDITA' }; // Fallar = -5 combo
            }
        }

        // 3. Generar operandos usando el Generator
        const equation = this.generator.generate(config, targetResult);

        // Debug fallback
        if (!equation) {
            console.error("Generator failed to produce equation for", targetResult);
            return {
                operand1: 0, operand2: targetResult, operator: '+', result: targetResult,
                type: 'NORMAL', strategy, bonus: {}, id: Math.random().toString(36).substr(2, 9)
            };
        }

        return {
            ...equation,
            type: eqType,
            strategy: strategy,
            bonus: bonus,
            id: Math.random().toString(36).substr(2, 9)
        };
    }

    // _constructEquation removed - delegated to EquationGenerator

    /**
     * Regenera TODAS las ecuaciones
     * Útil para castigos o refresh completo
     */
    // regenerateAllEquations moved and modified

    /**
     * Regenera todos los resultados flotantes asegurando que
     * los correctos estén incluidos
     */
    // refreshResults eliminado (Keypad fijo)

    /**
     * Selecciona una ecuación
     */
    selectEquation(index) {
        if (index >= 0 && index < this.equations.length) {
            this.selectedIndex = index;
            return true;
        }
        return false;
    }

    /**
     * Deselecciona
     */
    deselectEquation() {
        this.selectedIndex = -1;
    }

    /**
     * Verifica si una respuesta es correcta SIN modificar el estado del juego
     * Usado para preview de feedback visual
     */
    checkAnswer(resultValue) {
        if (this.selectedIndex < 0) return false;
        const eq = this.equations[this.selectedIndex];
        return eq && eq.result === resultValue;
    }


    /**
     * Intenta emparejar el resultado con la ecuación seleccionada
     * @returns {Object} { correct: boolean, resultValue?: number }
     */
    tryMatch(resultValue) {
        if (this.selectedIndex < 0) {
            return { correct: false, message: 'Selecciona una ecuación primero' };
        }

        const eq = this.equations[this.selectedIndex];

        if (eq.result === resultValue) {
            // ¡Correcto!
            this.correctCount++;

            // Lógica de Combo
            this.combo++;
            this.comboTimer = this.comboTimeLimit;
            if (this.combo > this.maxCombo) this.maxCombo = this.combo;

            // Calcular multiplicador
            if (this.combo >= 20) this.multiplier = 4; // x20 -> x4
            else if (this.combo >= 10) this.multiplier = 3;
            else if (this.combo >= 5) this.multiplier = 2;
            else this.multiplier = 1;

            // Special Equation Effects
            let scoreMult = 1;
            let scoreFlat = 0;
            let extraCombo = 0;

            if (eq.type === 'URGENT') scoreMult = (eq.bonus.scoreMult || 1);
            if (eq.type === 'BONUS') scoreFlat = (eq.bonus.scoreFlat || 0);
            if (eq.type === 'CURSED') extraCombo = 2; // Reward risk

            // Score final
            const basePoints = Math.ceil(this.timeRemaining * 10);
            this.score += (basePoints * this.multiplier * scoreMult) + scoreFlat;

            // Reemplazar ecuación en el mismo slot manteniendo estrategia
            this.regenerateEquation(this.selectedIndex);

            // Deseleccionar
            const selectedIdx = this.selectedIndex;
            this.selectedIndex = -1;

            return {
                correct: true,
                resultValue,
                combo: this.combo,
                multiplier: this.multiplier,
                eqType: eq.type,
                extraCombo: extraCombo
            };
        } else {
            // Incorrecto - Romper Combo
            this.wrongCount++;

            // Cursed Penalty
            let penalty = 0;
            if (eq.type === 'CURSED') {
                penalty = 5;
            }

            // "si fallas -5 combos en lugar de reset" -> implication: normal is reset (0). 
            // Cursed is -5. Does that mean if I have 10, normal -> 0. Cursed -> 5? 
            // Or normal -> 0. Cursed -> max(0, combo -5)? 
            // Generally "instead of reset" implies it's SAFER for high combos but riskier for low? 
            // Or implies it's just a penalty. Let's assume Normal = Reset to 0. Cursed = -5 (Soft Landing).

            if (eq.type === 'CURSED') {
                this.combo = Math.max(0, this.combo - 5);
            } else {
                this.combo = 0;
            }

            this.multiplier = 1;
            this.comboTimer = 0;
            return { correct: false, resultValue, combo: this.combo, multiplier: 1 };
        }
    }

    /**
     * Asegura que los resultados correctos estén disponibles
     */
    // ensureCorrectResults, addResult, update eliminados

    /**
     * Update para timer de combo
     */
    /**
     * Update para timer de combo y ecuaciones urgentes
     */
    update(dt) {
        if (this.combo > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.combo = 0;
                this.multiplier = 1;
                // Opcional: Emitir evento de combo perdido si fuera necesario
            }
        }

        // Update Urgent Equations
        this.equations.forEach((eq, index) => {
            if (eq.type === 'URGENT') {
                if (!eq.timer) eq.timer = 10.0; // Default 10s for urgent
                eq.timer -= dt;
                if (eq.timer <= 0) {
                    // Punishment!
                    this.combo = 0; // Reset combo
                    this.score = Math.max(0, this.score - 500); // Score penalty
                    // Regenerate this slot safely? 
                    // We need to keep the slot usable.
                    // Just regenerate it as a punishment
                    this.regenerateEquation(index);
                }
            }
        });
    }

    /**
     * Obtiene string de ecuación
     */
    getEquationString(index) {
        const eq = this.equations[index];
        if (!eq) return '';

        if (eq.display) {
            if (typeof eq.display === 'object') {
                const lang = window.gameLanguage || 'es';
                return eq.display[lang] || eq.display['es'] || Object.values(eq.display)[0];
            }
            return eq.display;
        }

        if (eq.operator === 'sqrt') {
            return `√${eq.operand1}`;
        }
        return `${eq.operand1} ${eq.operator} ${eq.operand2}`;
    }
}

export default MathComponent;
