/**
 * MovementComponent - Estado de movimiento y salto
 */

import Component from '../ecs/Component.js';

export const MOVE_STATE = {
    IDLE: 'idle',
    MOVING: 'moving',
    JUMPING: 'jumping',
    FALLING: 'falling'
};

class MovementComponent extends Component {
    static type = 'Movement';

    constructor() {
        super();

        this.state = MOVE_STATE.IDLE;

        this.targetX = 0;
        this.targetY = 0;
        this.targetZ = 0;

        // Velocidad de movimiento
        this.moveSpeed = 2.0;

        // Salto MUY ALTO para superar fácilmente las plataformas
        this.canJump = true;
        this.jumpVelocity = 0;
        this.jumpStrength = 30;     // MUY ALTO (era 22)
        this.gravity = 40;          // Ajustado para que no flote mucho
        this.groundZ = 0;

        this.visualHeight = 0;
        this.moveProgress = 0;
        this.moveCooldown = 0;
        this.airMoveCooldown = 0;   // Cooldown para movimiento en el aire

        this.facing = 0;
    }

    isGrounded() {
        return this.state !== MOVE_STATE.JUMPING &&
            this.state !== MOVE_STATE.FALLING;
    }

    canMove() {
        return this.state === MOVE_STATE.IDLE && this.moveCooldown <= 0;
    }
}

export default MovementComponent;
