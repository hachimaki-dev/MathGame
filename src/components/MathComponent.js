/**
 * MathComponent - Operación matemática con resultados posibles
 */

import Component from '../ecs/Component.js';

class MathComponent extends Component {
    static type = 'Math';

    constructor() {
        super();

        // Operación actual
        this.operand1 = 0;
        this.operand2 = 0;
        this.operator = '+';
        this.result = 0;

        // Resultados posibles (4 opciones)
        this.options = [];

        // Preview
        this.nextOperand1 = 0;
        this.nextOperand2 = 0;
        this.nextOperator = '+';
        this.nextResult = 0;

        // Timer (30 segundos)
        this.timeLimit = 30;
        this.timeRemaining = 30;

        // Stats
        this.correctCount = 0;
        this.wrongCount = 0;
        this.skippedCount = 0;
        this.score = 0;
    }

    generateNew() {
        this.operand1 = this.nextOperand1;
        this.operand2 = this.nextOperand2;
        this.operator = this.nextOperator;
        this.result = this.nextResult;

        // Generar opciones (resultado + 3 incorrectos)
        this.generateOptions();

        this.generateNext();
        this.timeRemaining = this.timeLimit;
    }

    generateOptions() {
        const options = new Set();
        options.add(this.result); // Respuesta correcta

        // Agregar opciones incorrectas cercanas
        while (options.size < 4) {
            let wrongAnswer;
            const offset = Math.floor(Math.random() * 5) - 2; // -2 a +2
            wrongAnswer = this.result + offset;

            // Mantener en rango 0-9 y diferente al resultado
            if (wrongAnswer >= 0 && wrongAnswer <= 9 && wrongAnswer !== this.result) {
                options.add(wrongAnswer);
            } else {
                // Agregar número aleatorio 0-9
                options.add(Math.floor(Math.random() * 10));
            }
        }

        // Convertir a array y mezclar
        this.options = Array.from(options).sort(() => Math.random() - 0.5);
    }

    generateNext() {
        this.nextOperator = Math.random() > 0.5 ? '+' : '-';

        if (this.nextOperator === '+') {
            this.nextOperand1 = Math.floor(Math.random() * 10);
            this.nextOperand2 = Math.floor(Math.random() * (10 - this.nextOperand1));
            this.nextResult = this.nextOperand1 + this.nextOperand2;
        } else {
            this.nextOperand1 = Math.floor(Math.random() * 10);
            this.nextOperand2 = Math.floor(Math.random() * (this.nextOperand1 + 1));
            this.nextResult = this.nextOperand1 - this.nextOperand2;
        }
    }

    initialize() {
        this.generateNext();
        this.generateNew();
    }

    getCurrentString() {
        return `${this.operand1} ${this.operator} ${this.operand2} = ?`;
    }

    getNextString() {
        return `${this.nextOperand1} ${this.nextOperator} ${this.nextOperand2}`;
    }
}

export default MathComponent;
