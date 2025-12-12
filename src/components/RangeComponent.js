/**
 * RangeComponent - Radio de alcance con patrones
 */

import Component from '../ecs/Component.js';

/**
 * Patrones de radio disponibles
 */
export const RANGE_PATTERNS = {
    SQUARE: 'square',       // Cuadrado (perímetro)
    DIAMOND: 'diamond',     // Diamante (Manhattan)
    CROSS: 'cross',         // Cruz (+)
    STAR: 'star',           // Estrella (8 direcciones)
    RECTANGLE_H: 'rect_h',  // Rectángulo horizontal
    RECTANGLE_V: 'rect_v',  // Rectángulo vertical
    TRIANGLE_UP: 'tri_up',  // Triángulo arriba
    TRIANGLE_DOWN: 'tri_down' // Triángulo abajo
};

class RangeComponent extends Component {
    static type = 'Range';

    constructor(radius = 2, pattern = RANGE_PATTERNS.DIAMOND) {
        super();

        this.radius = radius;
        this.pattern = pattern;

        // Bloques en rango (calculados)
        this.blocksInRange = [];
    }

    /**
     * Verifica si una posición está en rango según el patrón
     */
    isInRange(playerX, playerY, playerZ, targetX, targetY, targetZ) {
        // Ignorar altura por ahora
        if (targetZ !== playerZ) return false;

        const dx = targetX - playerX;
        const dy = targetY - playerY;
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        switch (this.pattern) {
            case RANGE_PATTERNS.SQUARE:
                // Cuadrado: max de dx, dy <= radius
                return Math.max(absDx, absDy) <= this.radius && (absDx > 0 || absDy > 0);

            case RANGE_PATTERNS.DIAMOND:
                // Diamante: distancia Manhattan
                return (absDx + absDy) <= this.radius && (absDx > 0 || absDy > 0);

            case RANGE_PATTERNS.CROSS:
                // Cruz: solo en ejes
                return ((dx === 0 && absDy <= this.radius && absDy > 0) ||
                    (dy === 0 && absDx <= this.radius && absDx > 0));

            case RANGE_PATTERNS.STAR:
                // Estrella: ejes + diagonales
                return ((dx === 0 && absDy <= this.radius) ||
                    (dy === 0 && absDx <= this.radius) ||
                    (absDx === absDy && absDx <= this.radius)) && (absDx > 0 || absDy > 0);

            case RANGE_PATTERNS.RECTANGLE_H:
                // Rectángulo horizontal
                return absDx <= this.radius * 2 && absDy <= 1 && (absDx > 0 || absDy > 0);

            case RANGE_PATTERNS.RECTANGLE_V:
                // Rectángulo vertical
                return absDx <= 1 && absDy <= this.radius * 2 && (absDx > 0 || absDy > 0);

            case RANGE_PATTERNS.TRIANGLE_UP:
                // Triángulo hacia arriba (Y negativo)
                return dy <= 0 && absDy <= this.radius && absDx <= (this.radius - absDy) && (absDx > 0 || absDy > 0);

            case RANGE_PATTERNS.TRIANGLE_DOWN:
                // Triángulo hacia abajo (Y positivo)
                return dy >= 0 && absDy <= this.radius && absDx <= (this.radius - absDy) && (absDx > 0 || absDy > 0);

            default:
                return (absDx + absDy) <= this.radius && (absDx > 0 || absDy > 0);
        }
    }

    /**
     * Cambia el patrón
     */
    setPattern(pattern) {
        this.pattern = pattern;
    }

    /**
     * Cambia el radio
     */
    setRadius(radius) {
        this.radius = Math.max(1, Math.min(5, radius));
    }
}

export default RangeComponent;
