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

        // Resultados flotantes (8 opciones para grid 4x2)
        this.floatingResults = [];
        this.maxResults = 8;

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
        this.refreshResults();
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
     * Regenera todos los resultados flotantes asegurando que
     * los correctos estén incluidos
     */
    refreshResults() {
        const results = new Set();

        // Agregar resultados correctos de todas las ecuaciones
        this.equations.forEach(eq => {
            results.add(eq.result);
        });

        // Completar con números aleatorios
        while (results.size < this.maxResults) {
            results.add(Math.floor(Math.random() * 10));
        }

        // Crear objetos con posición y animación
        this.floatingResults = Array.from(results).map((num, i) => ({
            value: num,
            id: Date.now() + Math.random() + i,
            // Posición en grilla
            col: i % 4,
            row: Math.floor(i / 4),
            // Offset para animación idle
            offsetX: 0,
            offsetY: 0,
            phase: Math.random() * Math.PI * 2,
            speed: 0.8 + Math.random() * 0.4,
            amplitude: 2 + Math.random() * 2
        }));
    }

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
            this.score += Math.ceil(this.timeRemaining * 10);

            // Reemplazar ecuación en el mismo slot
            this.equations[this.selectedIndex] = this.generateEquation();

            // Remover resultado usado y regenerar
            this.floatingResults = this.floatingResults.filter(r => r.value !== resultValue);

            // Asegurar que tenemos los resultados correctos
            this.ensureCorrectResults();

            // Deseleccionar
            this.selectedIndex = -1;

            return { correct: true, resultValue };
        } else {
            // Incorrecto
            this.wrongCount++;
            return { correct: false, resultValue };
        }
    }

    /**
     * Asegura que los resultados correctos estén disponibles
     */
    ensureCorrectResults() {
        const neededResults = new Set(this.equations.map(eq => eq.result));
        const availableResults = new Set(this.floatingResults.map(r => r.value));

        // Agregar los que faltan
        neededResults.forEach(r => {
            if (!availableResults.has(r)) {
                this.addResult(r);
            }
        });

        // Completar hasta maxResults
        while (this.floatingResults.length < this.maxResults) {
            const num = Math.floor(Math.random() * 10);
            if (!this.floatingResults.find(r => r.value === num)) {
                this.addResult(num);
            }
        }
    }

    /**
     * Agrega un resultado flotante
     */
    addResult(value) {
        const i = this.floatingResults.length;
        this.floatingResults.push({
            value: value,
            id: Date.now() + Math.random(),
            col: i % 4,
            row: Math.floor(i / 4),
            offsetX: 0,
            offsetY: 0,
            phase: Math.random() * Math.PI * 2,
            speed: 0.8 + Math.random() * 0.4,
            amplitude: 2 + Math.random() * 2
        });
    }

    /**
     * Actualiza animaciones idle
     */
    update(dt) {
        this.floatingResults.forEach(r => {
            r.phase += r.speed * dt;
            r.offsetX = Math.sin(r.phase) * r.amplitude;
            r.offsetY = Math.cos(r.phase * 0.7) * r.amplitude * 0.5;
        });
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
