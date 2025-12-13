/**
 * MathComponent - Sistema de múltiples ecuaciones
 * 
 * 3 ecuaciones activas, resultados flotantes.
 * Flujo: seleccionar ecuación → seleccionar resultado → teleport.
 */

import Component from '../ecs/Component.js';

class MathComponent extends Component {
    static type = 'Math';

    constructor() {
        super();

        // 3 slots de ecuaciones (siempre 3)
        // Ahora son objetos: { id, operand1, operand2, operator, result, type, strategy, bonus }
        this.equations = [];
        this.maxEquations = 3;

        // Estrategias asignadas a cada slot
        // Slot 0: ADJACENT (1-2 tiles)
        // Slot 1: NEAR (3-5 tiles)
        // Slot 2: FLEXIBLE (Any)
        this.strategies = ['ADJACENT', 'NEAR', 'FLEXIBLE'];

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

        // Difficulty configuration
        this.difficultyConfig = {
            operandMin: 0,
            operandMax: 9,
            resultMin: 0,
            resultMax: 9,
            operators: ['+', '-'],
            allowNegativeResults: false
        };
    }

    /**
     * Inicializa el sistema
     */
    initialize() {
        this.equations = [];
        this.selectedIndex = -1;

        // Generar 3 ecuaciones basándose en las estrategias
        this.regenerateAllEquations();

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
    setDifficultyConfig(config) {
        this.difficultyConfig = { ...this.difficultyConfig, ...config };
        console.log('📊 MathComponent difficulty updated:', config.name || 'custom');
    }

    /**
     * Genera TODAS las ecuaciones respetando estrategias
     */
    regenerateAllEquations() {
        this.equations = [];
        for (let i = 0; i < this.maxEquations; i++) {
            const strategy = this.strategies[i] || 'FLEXIBLE';
            this.equations.push(this.generateEquation(strategy));
        }
    }

    /**
     * Genera una nueva ecuación para un slot específico
     */
    regenerateEquation(index) {
        if (index >= 0 && index < this.maxEquations) {
            const strategy = this.strategies[index] || 'FLEXIBLE';
            this.equations[index] = this.generateEquation(strategy);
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

        // 3. Generar operandos
        const equation = this._constructEquation(targetResult, config);

        return {
            ...equation,
            type: eqType,
            strategy: strategy,
            bonus: bonus,
            id: Math.random().toString(36).substr(2, 9)
        };
    }

    _constructEquation(targetResult, config) {
        const operators = config.operators || ['+', '-'];
        let operator = operators[Math.floor(Math.random() * operators.length)];

        // Restricción: Números negativos requieren resta si no se permiten ops complejos que den negativos
        if (targetResult < 0 && !operators.includes('-') && !operators.includes('%')) {
            targetResult = Math.abs(targetResult);
        }

        let a, b;
        const opMax = config.operandMax ?? 9;
        const opMin = config.operandMin ?? 0;

        // Intentar construir ecuación válida hasta 5 veces
        for (let i = 0; i < 5; i++) {
            // Re-roll operator
            operator = operators[Math.floor(Math.random() * operators.length)];

            if (operator === '+') {
                // target = a + b
                // a <= target (si positivo). Si target negativo, imposible con sumas de positivos.
                // Asumimos operandos positivos por ahora salvo configuración experta?
                // Mantenemos lógica simple: a y b positivos.
                if (targetResult < 0) continue;

                a = Math.floor(Math.random() * Math.min(targetResult, opMax + 1));
                b = targetResult - a;
                if (b <= opMax && b >= 0) break;
            }
            else if (operator === '-') {
                // target = a - b  => a = target + b
                const minB = targetResult < 0 ? Math.abs(targetResult) : 0;
                b = Math.floor(Math.random() * (opMax - minB + 1)) + minB;
                a = targetResult + b;
                if (a <= opMax && a >= 0) break;
            }
            else if (operator === '×') {
                // target = a * b
                // Buscar factores
                const absT = Math.abs(targetResult);
                if (absT === 0) { a = Math.floor(Math.random() * opMax); b = 0; break; }
                const factors = [];
                for (let k = 1; k <= Math.sqrt(absT); k++) {
                    if (absT % k === 0) {
                        if (k <= opMax && (absT / k) <= opMax) factors.push(k);
                    }
                }
                if (factors.length > 0) {
                    a = factors[Math.floor(Math.random() * factors.length)];
                    b = absT / a;
                    if (targetResult < 0) b = -b; // Uno negativo
                    break;
                }
            }
            else if (operator === '/') {
                // target = a / b => a = target * b
                // b random (avoid 0)
                b = Math.floor(Math.random() * (opMax / Math.max(1, Math.abs(targetResult)))) + 1;
                // Avoid b=1 if possible for variety, unless opMax is small
                if (b === 1 && opMax > 5) b = Math.floor(Math.random() * 5) + 2;

                a = targetResult * b;
                if (Math.abs(a) <= opMax) break;
            }
            else if (operator === '^') {
                // target = a ^ b
                // Supports square and cube typically
                if (targetResult < 0) continue; // No complex numbers

                // Find rough roots
                // If target is small (0, 1), simple
                if (targetResult <= 1) { a = targetResult; b = 2; break; }

                // Check perfect squares/cubes
                const sqrt = Math.sqrt(targetResult);
                const cbrt = Math.cbrt(targetResult);

                if (Number.isInteger(sqrt)) { a = sqrt; b = 2; break; }
                if (Number.isInteger(cbrt)) { a = cbrt; b = 3; break; }

                // If forced, maybe random small base?
                // Hard to force arbitrary result into power.
                // Fallback to + or - if loop fails.
            }
            else if (operator === 'sqrt') {
                // target = sqrt(a) => a = target^2
                if (targetResult < 0) continue;
                a = targetResult * targetResult;
                b = 2; // dummy for display "sqrt(a)"
                if (a <= opMax * 10) break; // Allow larger operand for sqrt content?
            }
            else if (operator === '%') {
                // target = a % b
                // Many solutions. Pick b > target.
                // a = k*b + target
                if (targetResult < 0) continue;
                const minB = targetResult + 1;
                if (minB > opMax) continue;
                b = minB + Math.floor(Math.random() * (opMax - minB + 1));
                const k = Math.floor(Math.random() * 3) + 1; // 1, 2, 3 multiplier
                a = (k * b) + targetResult;
                if (a <= opMax * 2) break; // Allow slightly larger A for modulo
            }
        }

        // Fallback seguro si constraints fallaron (simpre sumar)
        if (a === undefined) {
            operator = '+';
            if (targetResult < 0) targetResult = Math.abs(targetResult);
            a = Math.floor(Math.random() * targetResult);
            b = targetResult - a;
        }

        return {
            operand1: a,
            operand2: b,
            operator: operator,
            result: targetResult
        };
    }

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
    update(dt) {
        if (this.combo > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.combo = 0;
                this.multiplier = 1;
                // Opcional: Emitir evento de combo perdido si fuera necesario
            }
        }
    }

    /**
     * Obtiene string de ecuación
     */
    getEquationString(index) {
        const eq = this.equations[index];
        if (!eq) return '';

        if (eq.operator === 'sqrt') {
            return `√${eq.operand1}`;
        }
        return `${eq.operand1} ${eq.operator} ${eq.operand2}`;
    }
}

export default MathComponent;
