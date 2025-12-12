/**
 * FallSystem - Sistema de caída constante
 * 
 * Maneja la caída del jugador, aceleración y boost.
 */

import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';

class FallSystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['Fall', 'IsoPosition'];
        this.priority = 5;
    }

    update(dt) {
        const entities = this.getEntities();

        for (const entityId of entities) {
            const fall = this.getComponent(entityId, 'Fall');
            const isoPos = this.getComponent(entityId, 'IsoPosition');
            const input = this.getComponent(entityId, 'Input');

            if (!fall || !isoPos || !fall.isAlive) continue;

            // Actualizar cooldowns
            fall.updateCooldowns(dt);
            fall.timeSurvived += dt;

            // Boost con Space
            if (input && input.jump && fall.boostCooldown <= 0) {
                fall.applyBoost();
                EventBus.emit('player:boost');
            }

            // Aceleración gradual
            fall.fallSpeed += fall.acceleration * dt;
            fall.fallSpeed = Math.min(fall.fallSpeed, fall.maxFallSpeed);

            // Aplicar modificadores
            const effectiveSpeed = fall.fallSpeed * fall.speedModifier;

            // Caída (Z decrece)
            isoPos.gridZ -= effectiveSpeed * dt;

            // Actualizar profundidad (score)
            fall.depth = Math.abs(Math.floor(isoPos.gridZ));
            if (fall.depth > fall.maxDepth) {
                fall.maxDepth = fall.depth;
            }

            // Movimiento lateral (continuo mientras cae)
            if (input) {
                const lateralSpeed = 3 * dt;

                if (input.moveX !== 0) {
                    isoPos.gridX += input.moveX * lateralSpeed;
                }
                if (input.moveY !== 0) {
                    isoPos.gridY += input.moveY * lateralSpeed;
                }

                // Limitar a bounds del chunk (0-7)
                isoPos.gridX = Math.max(0, Math.min(7, isoPos.gridX));
                isoPos.gridY = Math.max(0, Math.min(7, isoPos.gridY));
            }

            // Emitir eventos
            EventBus.emit('player:falling', {
                depth: fall.depth,
                speed: effectiveSpeed,
                z: isoPos.gridZ
            });
        }
    }
}

export default FallSystem;
