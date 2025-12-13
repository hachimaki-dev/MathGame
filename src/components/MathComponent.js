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
     * Genera una ecuación
     * Intenta usar un número disponible cercano si es posible
     */
    generateEquation(forcedResult = null) {
        let resultSource = forcedResult;

        // Si no se fuerza resultado, intentar obtener uno de los disponibles
        if (resultSource === null && this.availableNumbersProvider) {
            const available = this.availableNumbersProvider();
            if (available && available.length > 0) {
                // Elegir uno al azar
                resultSource = available[Math.floor(Math.random() * available.length)];
            }
        }

        const operator = Math.random() > 0.5 ? '+' : '-';
        let a, b, result;

        // Si tenemos un resultado objetivo (del entorno o forzado)
        const targetResult = resultSource !== null ? resultSource : Math.floor(Math.random() * 10);

        if (operator === '+') {
            // result = a + b  =>  targetResult = a + b
            // a <= targetResult
            if (targetResult === 0) {
                a = 0; b = 0;
            } else {
                a = Math.floor(Math.random() * (targetResult + 1));
                b = targetResult - a;
            }
            result = targetResult;
        } else {
            // result = a - b  =>  targetResult = a - b
            // a = targetResult + b
            b = Math.floor(Math.random() * 10); // b puede ser cualquier cosa razonable
            a = targetResult + b;
            result = targetResult;
        }

        return {
            operand1: a,
            operand2: b,
            operator: operator,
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
