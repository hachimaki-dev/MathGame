/**
 * PowerUpComponent - Power-up coleccionable
 */

import Component from '../ecs/Component.js';

/**
 * Tipos de power-up
 */
export const POWERUP_TYPE = {
    PARACHUTE: 'parachute', // -50% velocidad por 5s
    SHIELD: 'shield',       // Inmune a trampas por 3s
    DASH: 'dash',           // Movimiento lateral rápido
    SLOWMO: 'slowmo'        // Tiempo lento por 3s
};

class PowerUpComponent extends Component {
    static type = 'PowerUp';

    constructor(type = POWERUP_TYPE.PARACHUTE) {
        super();

        this.powerUpType = type;
        this.isCollected = false;

        // Duración del efecto
        this.duration = this.getDuration(type);
    }

    getDuration(type) {
        switch (type) {
            case POWERUP_TYPE.PARACHUTE: return 5;
            case POWERUP_TYPE.SHIELD: return 3;
            case POWERUP_TYPE.DASH: return 0.5;
            case POWERUP_TYPE.SLOWMO: return 3;
            default: return 3;
        }
    }
}

export default PowerUpComponent;
