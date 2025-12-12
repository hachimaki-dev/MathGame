/**
 * TileComponent - Componente para tiles del mapa
 * 
 * Define el tipo de tile, si es caminable, y su apariencia visual.
 */

import Component from '../ecs/Component.js';

/**
 * Tipos de tiles disponibles
 */
export const TILE_TYPES = {
    FLOOR: 'floor',
    WALL: 'wall',
    WATER: 'water',
    PIT: 'pit'
};

class TileComponent extends Component {
    static type = 'Tile';

    /**
     * @param {Object} options - Opciones del tile
     * @param {string} [options.tileType='floor'] - Tipo de tile
     * @param {boolean} [options.walkable=true] - Si se puede caminar
     * @param {boolean} [options.transparent=true] - Si se puede ver a través
     * @param {number} [options.colorIndex=2] - Índice de color de la paleta
     */
    constructor(options = {}) {
        super();
        this.tileType = options.tileType || TILE_TYPES.FLOOR;
        this.walkable = options.walkable !== undefined ? options.walkable : true;
        this.transparent = options.transparent !== undefined ? options.transparent : true;
        this.colorIndex = options.colorIndex !== undefined ? options.colorIndex : 2;
    }
}

export default TileComponent;
