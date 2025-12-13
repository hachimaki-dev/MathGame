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
        this.equations = [];
        this.maxEquations = 3;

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

        // Callback para obtener números disponibles en rango
        this.availableNumbersProvider = null;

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
        this.floatingResults = [];
        this.selectedIndex = -1;

        // Generar 3 ecuaciones
        for (let i = 0; i < this.maxEquations; i++) {
            this.equations.push(this.generateEquation());
        }

        // Generar resultados
        // No necesitamos generar resultados flotantes dinámicos
        // this.refreshResults();
        this.timeRemaining = this.timeLimit;
    }

    /**
     * Establece la función para obtener números disponibles cerca del jugador
     */
    setAvailableNumbersProvider(provider) {
        this.availableNumbersProvider = provider;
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
     * Genera una ecuación
     * Intenta usar un número disponible cercano si es posible
     */
    generateEquation(forcedResult = null) {
        const config = this.difficultyConfig;
        let resultSource = forcedResult;

        // Si no se fuerza resultado, intentar obtener uno de los disponibles
        if (resultSource === null && this.availableNumbersProvider) {
            const available = this.availableNumbersProvider();
            if (available && available.length > 0) {
                // Elegir uno al azar
                resultSource = available[Math.floor(Math.random() * available.length)];
            }
        }

        // Select operator based on difficulty config
        const operators = config.operators || ['+', '-'];
        const operator = operators[Math.floor(Math.random() * operators.length)];
        let a, b, result;

        // Generate target result within difficulty range
        const minResult = config.resultMin ?? 0;
        const maxResult = config.resultMax ?? 9;
        let targetResult = resultSource !== null
            ? resultSource
            : minResult + Math.floor(Math.random() * (maxResult - minResult + 1));

        // Start with random operator
        let finalOperator = operator;

        // Constraint Check: 
        // If target is negative, we MUST use subtraction (assuming positive operands)
        if (targetResult < 0) {
            if (operators.includes('-')) {
                finalOperator = '-';
            } else {
                // Cannot make negative result with available ops, force positive target
                targetResult = Math.abs(targetResult);
            }
        }

        // Generate operands based on operator and difficulty
        const opMin = config.operandMin ?? 0;
        const opMax = config.operandMax ?? 9;

        if (finalOperator === '+') {
            // result = a + b  =>  targetResult = a + b
            // Ensure target is reachable with positive operands
            if (targetResult < 0) targetResult = 0; // Should be handled above but failsafe

            a = Math.floor(Math.random() * Math.min(targetResult + 1, opMax + 1));
            b = Math.floor(targetResult - a); // Ensure integer? It is.
            result = targetResult;

        } else if (finalOperator === '-') {
            // result = a - b  =>  a = targetResult + b
            // We want positive a and b.
            // b range: opMin to opMax
            // a range: target + b. Must be >= 0 (always true if target>=0, if target<0 then b must be >= -target)

            let minB = opMin;
            if (targetResult < 0) {
                // For a >= 0, b >= -targetResult
                minB = Math.max(opMin, -targetResult);
            }

            // If minB > opMax, we can't satisfy constraints within operand range.
            // Cap target or expand B? Let's cap B to opMax, so logic works even if a bit off.
            // Ideally we reroll. simpler: valid range for B.

            if (minB > opMax) {
                // Impossible to make this negative result with these operand limits
                // Fallback: make result positive
                targetResult = Math.abs(targetResult);
                minB = opMin;
            }

            b = Math.floor(Math.random() * (opMax - minB + 1)) + minB;
            a = targetResult + b;
            result = targetResult;

        } else if (finalOperator === '×') {
            // result = a × b  =>  find factors
            // For simplicity, pick a then calculate b
            const absResult = Math.abs(targetResult);
            if (absResult === 0) {
                a = Math.floor(Math.random() * 10) + 1;
                b = 0;
            } else {
                // Find divisors of absResult within range
                const divisors = [];
                for (let i = 1; i <= Math.min(absResult, opMax); i++) {
                    if (absResult % i === 0 && absResult / i <= opMax) {
                        divisors.push(i);
                    }
                }
                if (divisors.length > 0) {
                    a = divisors[Math.floor(Math.random() * divisors.length)];
                    b = absResult / a;
                } else {
                    // Fallback: simple multiplication
                    a = Math.floor(Math.random() * 5) + 1;
                    b = Math.floor(Math.random() * 5) + 1;
                }
            }
            result = a * b * (targetResult < 0 ? -1 : 1);
        }

        return {
            operand1: a,
            operand2: b,
            operator: finalOperator,
            result: result
        };
    }

    /**
     * Regenera TODAS las ecuaciones
     * Útil para castigos o refresh completo
     */
    regenerateAllEquations() {
        for (let i = 0; i < this.equations.length; i++) {
            this.equations[i] = this.generateEquation();
        }
    }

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
            if (this.combo >= 10) this.multiplier = 3;
            else if (this.combo >= 5) this.multiplier = 2;
            else this.multiplier = 1;

            // Score con multiplicador
            const basePoints = Math.ceil(this.timeRemaining * 10);
            this.score += basePoints * this.multiplier;

            // Reemplazar ecuación en el mismo slot
            this.equations[this.selectedIndex] = this.generateEquation();

            // Deseleccionar
            this.selectedIndex = -1;

            return { correct: true, resultValue, combo: this.combo, multiplier: this.multiplier };
        } else {
            // Incorrecto - Romper Combo
            this.wrongCount++;
            this.combo = 0;
            this.multiplier = 1;
            this.comboTimer = 0;
            return { correct: false, resultValue, combo: 0, multiplier: 1 };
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
        return `${eq.operand1} ${eq.operator} ${eq.operand2}`;
    }
}

export default MathComponent;
