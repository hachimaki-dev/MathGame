/**
 * RangeComponent - Radio de alcance del jugador
 */

import Component from '../ecs/Component.js';

class RangeComponent extends Component {
    static type = 'Range';

    constructor(radius = 2) {
        super();

        // Radio en tiles (distancia Manhattan)
        this.radius = radius;

        // Bloques actualmente en rango
        this.blocksInRange = [];
    }

    /**
     * Verifica si una posición está en rango
     */
    isInRange(playerX, playerY, playerZ, targetX, targetY, targetZ) {
        const dx = Math.abs(targetX - playerX);
        const dy = Math.abs(targetY - playerY);
        const dz = Math.abs(targetZ - playerZ);

        // Distancia Manhattan en 3D
        return (dx + dy + dz) <= this.radius;
    }
}

export default RangeComponent;
