/**
 * MathSystem - Sistema de operaciones matemáticas
 * 
 * Genera operaciones, maneja timer, valida respuestas.
 */

import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';

class MathSystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['Math'];
        this.priority = 5;
    }

    update(dt) {
        const entities = this.getEntities();

        for (const entityId of entities) {
            const math = this.getComponent(entityId, 'Math');
            if (!math) continue;

            // Actualizar timer
            math.timeRemaining -= dt;

            // Tiempo agotado
            if (math.timeRemaining <= 0) {
                math.skippedCount++;
                math.generateNew();
                EventBus.emit('math:timeout');
            }
        }
    }

    /**
     * Verifica si un número es la respuesta correcta
     */
    checkAnswer(entityId, selectedNumber) {
        const math = this.getComponent(entityId, 'Math');
        if (!math) return false;

        if (selectedNumber === math.result) {
            math.correctCount++;
            math.generateNew();
            EventBus.emit('math:correct', { answer: selectedNumber });
            return true;
        } else {
            math.wrongCount++;
            EventBus.emit('math:wrong', { answer: selectedNumber, correct: math.result });
            return false;
        }
    }
}

export default MathSystem;
