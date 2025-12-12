/**
 * ChunkComponent - Datos de un chunk de terreno
 */

import Component from '../ecs/Component.js';

/**
 * Tipos de tile en el chunk
 */
export const TILE_TYPE = {
    EMPTY: 0,      // Hueco (caída libre)
    PLATFORM: 1,   // Plataforma segura
    HAZARD: 2,     // Trampa (daño)
    POWERUP: 3     // Power-up
};

class ChunkComponent extends Component {
    static type = 'Chunk';

    constructor(zLevel = 0) {
        super();

        // Nivel Z de este chunk
        this.zLevel = zLevel;

        // Datos del chunk (8x8 grid)
        this.width = 8;
        this.height = 8;
        this.tiles = [];

        // Estado
        this.isActive = true;
        this.isGenerated = false;

        // Inicializar grid vacío
        this.clear();
    }

    /**
     * Limpia el chunk
     */
    clear() {
        this.tiles = [];
        for (let y = 0; y < this.height; y++) {
            const row = [];
            for (let x = 0; x < this.width; x++) {
                row.push(TILE_TYPE.EMPTY);
            }
            this.tiles.push(row);
        }
        this.isGenerated = false;
    }

    /**
     * Obtiene el tipo de tile en una posición
     */
    getTile(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return TILE_TYPE.EMPTY;
        }
        return this.tiles[y][x];
    }

    /**
     * Establece el tipo de tile en una posición
     */
    setTile(x, y, type) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.tiles[y][x] = type;
        }
    }
}

export default ChunkComponent;
