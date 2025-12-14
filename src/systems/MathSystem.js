/**
 * MathSystem - Sistema de operaciones matemáticas
 * 
 * Maneja timer y actualiza animaciones de MathComponent.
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

            // Actualizar animaciones idle de resultados
            math.update(dt);

            // Actualizar timer
            // TIMER REMOVED - Using LevelTimerSystem now
            // math.timeRemaining -= dt;

            // if (math.timeRemaining <= 0) {
            //     math.timeRemaining = math.timeLimit;
            //     EventBus.emit('math:timeout');
            // }
        }
    }
}

export default MathSystem;
