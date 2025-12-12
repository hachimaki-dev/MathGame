/**
 * IsoPositionComponent - Posición en grid isométrico
 * 
 * Almacena la posición en coordenadas de grid (no pantalla).
 * El sistema de renderizado convertirá a coordenadas de pantalla.
 */

import Component from '../ecs/Component.js';

class IsoPositionComponent extends Component {
    static type = 'IsoPosition';

    /**
     * @param {number} [gridX=0] - Posición X en el grid
     * @param {number} [gridY=0] - Posición Y en el grid
     * @param {number} [gridZ=0] - Altura (para objetos elevados)
     */
    constructor(gridX = 0, gridY = 0, gridZ = 0) {
        super();
        this.gridX = gridX;
        this.gridY = gridY;
        this.gridZ = gridZ;

        // Offset para animaciones suaves entre tiles
        this.offsetX = 0;
        this.offsetY = 0;

        // Dirección actual (para animaciones)
        // 0: abajo, 1: izquierda, 2: arriba, 3: derecha
        this.direction = 0;
    }

    /**
     * Establece la posición en el grid
     * @param {number} x - Posición X
     * @param {number} y - Posición Y
     * @param {number} [z=0] - Altura
     */
    setPosition(x, y, z = 0) {
        this.gridX = x;
        this.gridY = y;
        this.gridZ = z;
    }

    /**
     * Mueve la posición relativamente
     * @param {number} dx - Delta X
     * @param {number} dy - Delta Y
     */
    move(dx, dy) {
        this.gridX += dx;
        this.gridY += dy;
    }
}

export default IsoPositionComponent;
