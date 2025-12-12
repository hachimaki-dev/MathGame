/**
 * FallComponent - Estado de caída del jugador
 */

import Component from '../ecs/Component.js';

class FallComponent extends Component {
    static type = 'Fall';

    constructor() {
        super();

        // Velocidad de caída (Z negativo por segundo)
        this.fallSpeed = 2;
        this.baseFallSpeed = 2;
        this.maxFallSpeed = 10;

        // Aceleración
        this.acceleration = 0.05; // +0.05/s

        // Profundidad actual (score)
        this.depth = 0;
        this.maxDepth = 0;

        // Impulso (boost hacia arriba)
        this.canBoost = true;
        this.boostCooldown = 0;
        this.boostStrength = 3; // Reduce velocidad temporalmente

        // Modificadores (power-ups)
        this.speedModifier = 1.0;
        this.isShielded = false;

        // Estado
        this.isAlive = true;
        this.timeSurvived = 0;
    }

    /**
     * Aplica un impulso (frena la caída temporalmente)
     */
    applyBoost() {
        if (this.canBoost && this.boostCooldown <= 0) {
            this.fallSpeed = Math.max(this.baseFallSpeed, this.fallSpeed - this.boostStrength);
            this.boostCooldown = 2; // 2 segundos de cooldown
            return true;
        }
        return false;
    }

    /**
     * Actualiza cooldowns
     */
    updateCooldowns(dt) {
        if (this.boostCooldown > 0) {
            this.boostCooldown -= dt;
        }
    }
}

export default FallComponent;
