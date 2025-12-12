/**
 * MovementSystem - Movimiento con salto y desplazamiento aéreo
 */

import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';
import { MOVE_STATE } from '../components/MovementComponent.js';

class MovementSystem extends System {
    constructor(entityManager, mapData, tileConfig) {
        super(entityManager);
        this.requiredComponents = ['Input', 'Movement', 'IsoPosition'];
        this.priority = 10;

        this.mapData = mapData;
        this.tileConfig = tileConfig;
        this.map3D = {};
        this.platforms = [];
    }

    update(dt) {
        const entities = this.getEntities();

        for (const entityId of entities) {
            const input = this.getComponent(entityId, 'Input');
            const movement = this.getComponent(entityId, 'Movement');
            const isoPos = this.getComponent(entityId, 'IsoPosition');

            if (!input || !movement || !isoPos) continue;

            if (movement.moveCooldown > 0) {
                movement.moveCooldown -= dt;
            }

            switch (movement.state) {
                case MOVE_STATE.IDLE:
                    this.handleIdle(input, movement, isoPos);
                    break;
                case MOVE_STATE.MOVING:
                    this.handleMoving(dt, movement, isoPos);
                    break;
                case MOVE_STATE.JUMPING:
                case MOVE_STATE.FALLING:
                    this.handleAirborne(dt, input, movement, isoPos);
                    break;
            }
        }
    }

    handleIdle(input, movement, isoPos) {
        if (movement.moveCooldown > 0) return;

        // Salto
        if (input.jump && movement.canJump) {
            movement.state = MOVE_STATE.JUMPING;
            movement.jumpVelocity = movement.jumpStrength;
            movement.startZ = isoPos.gridZ;
            movement.canJump = false;
            movement.airMoveTimer = 0;
            EventBus.emit('player:jump');
            return;
        }

        // Movimiento en suelo
        if ((input.moveX !== 0 || input.moveY !== 0) && movement.canMove()) {
            const newX = isoPos.gridX + input.moveX;
            const newY = isoPos.gridY + input.moveY;

            if (this.canMoveTo(newX, newY, isoPos.gridZ)) {
                movement.targetX = newX;
                movement.targetY = newY;
                movement.state = MOVE_STATE.MOVING;
                movement.moveProgress = 0;
                this.updateFacing(input, movement);
            }
        }
    }

    handleMoving(dt, movement, isoPos) {
        const speed = movement.moveSpeed * dt;
        movement.moveProgress += speed;

        const progress = Math.min(movement.moveProgress, 1);
        const eased = this.easeInOut(progress);

        const dx = movement.targetX - isoPos.gridX;
        const dy = movement.targetY - isoPos.gridY;

        isoPos.offsetX = dx * 8 * eased;
        isoPos.offsetY = dy * 4 * eased;

        if (movement.moveProgress >= 1) {
            isoPos.gridX = movement.targetX;
            isoPos.gridY = movement.targetY;
            isoPos.offsetX = 0;
            isoPos.offsetY = 0;
            movement.state = MOVE_STATE.IDLE;
            movement.moveProgress = 0;
            movement.moveCooldown = 0.05;

            EventBus.emit('player:moved', { x: isoPos.gridX, y: isoPos.gridY, z: isoPos.gridZ });
        }
    }

    easeInOut(t) {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    handleAirborne(dt, input, movement, isoPos) {
        // Física
        movement.jumpVelocity -= movement.gravity * dt;
        movement.visualHeight += movement.jumpVelocity * dt * 10;

        // Limitar
        if (movement.visualHeight < 0) movement.visualHeight = 0;
        if (movement.visualHeight > 50) movement.visualHeight = 50;

        // Estado
        if (movement.jumpVelocity < 0 && movement.state === MOVE_STATE.JUMPING) {
            movement.state = MOVE_STATE.FALLING;
        }

        // ========================================
        // MOVIMIENTO HORIZONTAL EN EL AIRE
        // ========================================
        movement.airMoveTimer = (movement.airMoveTimer || 0) + dt;

        if ((input.moveX !== 0 || input.moveY !== 0) && movement.airMoveTimer >= 0.12) {
            const newX = isoPos.gridX + input.moveX;
            const newY = isoPos.gridY + input.moveY;

            if (this.isInBounds(newX, newY)) {
                isoPos.gridX = newX;
                isoPos.gridY = newY;
                movement.airMoveTimer = 0;
                this.updateFacing(input, movement);
            }
        }

        // ========================================
        // ATERRIZAJE EN PLATAFORMA
        // ========================================
        // Buscar plataforma en la posición actual a diferentes niveles Z
        const currentPlatformSameZ = this.findPlatformAt(isoPos.gridX, isoPos.gridY, isoPos.gridZ);
        const platformAbove = this.findPlatformAt(isoPos.gridX, isoPos.gridY, isoPos.gridZ + 1);

        // Si está cayendo y hay plataforma arriba, subir a ella
        if (movement.state === MOVE_STATE.FALLING && platformAbove && movement.visualHeight > 0 && movement.visualHeight < 15) {
            isoPos.gridZ = isoPos.gridZ + 1;
            movement.visualHeight = 0;
            movement.jumpVelocity = 0;
            movement.state = MOVE_STATE.IDLE;
            movement.canJump = true;
            movement.moveCooldown = 0.1;
            EventBus.emit('player:climbUp', { z: isoPos.gridZ });
            return;
        }

        // Aterrizaje normal
        if (movement.visualHeight <= 0) {
            movement.visualHeight = 0;
            movement.jumpVelocity = 0;

            // Verificar plataforma actual
            const platform = this.findPlatformAt(isoPos.gridX, isoPos.gridY, isoPos.gridZ);

            if (platform || isoPos.gridZ === 0) {
                movement.state = MOVE_STATE.IDLE;
                movement.canJump = true;
                movement.moveCooldown = 0.08;
                EventBus.emit('player:land', { z: isoPos.gridZ });
            } else {
                // Caer a nivel inferior
                const lowerZ = this.findHighestPlatformBelow(isoPos.gridX, isoPos.gridY, isoPos.gridZ);
                isoPos.gridZ = lowerZ;
                movement.state = MOVE_STATE.IDLE;
                movement.canJump = true;
                EventBus.emit('player:fall', { z: lowerZ });
            }
        }
    }

    updateFacing(input, movement) {
        if (input.moveX === -1 && input.moveY === -1) movement.facing = 2;
        else if (input.moveX === 1 && input.moveY === 1) movement.facing = 0;
        else if (input.moveX === -1 && input.moveY === 1) movement.facing = 1;
        else if (input.moveX === 1 && input.moveY === -1) movement.facing = 3;
    }

    canMoveTo(x, y, z) {
        if (!this.isInBounds(x, y)) return false;

        const key = `${x},${y},${z}`;
        if (this.map3D[key]) return this.map3D[key].walkable;

        if (z === 0) {
            const tileValue = this.mapData[y]?.[x];
            const config = this.tileConfig[tileValue];
            return config && config.walkable;
        }

        return false;
    }

    isInBounds(x, y) {
        return y >= 0 && y < this.mapData.length &&
            x >= 0 && x < (this.mapData[0]?.length || 0);
    }

    findPlatformAt(x, y, z) {
        const key = `${x},${y},${z}`;
        return this.map3D[key] || null;
    }

    findHighestPlatformBelow(x, y, startZ) {
        for (let z = startZ - 1; z >= 0; z--) {
            const key = `${x},${y},${z}`;
            if (this.map3D[key]) return z;
        }
        return 0;
    }
}

export default MovementSystem;
