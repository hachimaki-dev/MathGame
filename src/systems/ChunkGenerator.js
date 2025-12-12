/**
 * ChunkGenerator - Generación procedural de chunks
 * 
 * Genera plataformas, huecos, trampas y power-ups
 * según la profundidad y dificultad.
 */

import ChunkComponent, { TILE_TYPE } from '../components/ChunkComponent.js';

class ChunkGenerator {
    constructor() {
        // Semilla para reproducibilidad (opcional)
        this.seed = Date.now();
    }

    /**
     * Genera un chunk para un nivel Z específico
     * @param {ChunkComponent} chunk - Chunk a generar
     * @param {number} difficulty - Dificultad 0-1
     */
    generate(chunk, difficulty = 0) {
        chunk.clear();

        // Calcular probabilidades según dificultad
        const platformChance = 0.8 - (difficulty * 0.4); // 80% → 40%
        const hazardChance = 0.05 + (difficulty * 0.2);  // 5% → 25%
        const powerupChance = 0.02;                       // 2% fijo

        // Generar tiles
        for (let y = 0; y < chunk.height; y++) {
            for (let x = 0; x < chunk.width; x++) {
                const rand = Math.random();

                if (rand < powerupChance) {
                    chunk.setTile(x, y, TILE_TYPE.POWERUP);
                } else if (rand < powerupChance + hazardChance) {
                    chunk.setTile(x, y, TILE_TYPE.HAZARD);
                } else if (rand < powerupChance + hazardChance + platformChance) {
                    chunk.setTile(x, y, TILE_TYPE.PLATFORM);
                } else {
                    chunk.setTile(x, y, TILE_TYPE.EMPTY);
                }
            }
        }

        // Garantizar al menos un camino seguro
        this.ensurePath(chunk);

        chunk.isGenerated = true;
    }

    /**
     * Garantiza que haya al menos un camino de plataformas
     */
    ensurePath(chunk) {
        // Crear un camino vertical de plataformas
        const pathX = Math.floor(Math.random() * chunk.width);

        for (let y = 0; y < chunk.height; y++) {
            // Colocar plataforma en el camino
            chunk.setTile(pathX, y, TILE_TYPE.PLATFORM);

            // Añadir plataformas adyacentes (hace el camino más ancho)
            if (pathX > 0 && Math.random() > 0.5) {
                chunk.setTile(pathX - 1, y, TILE_TYPE.PLATFORM);
            }
            if (pathX < chunk.width - 1 && Math.random() > 0.5) {
                chunk.setTile(pathX + 1, y, TILE_TYPE.PLATFORM);
            }

            // Variar el camino
            if (Math.random() > 0.7) {
                if (Math.random() > 0.5 && pathX < chunk.width - 1) {
                    // pathX++; // Comentado para evitar modificar en loop
                } else if (pathX > 0) {
                    // pathX--;
                }
            }
        }
    }

    /**
     * Calcula la dificultad basada en la profundidad
     * @param {number} depth - Profundidad actual
     * @returns {number} Dificultad 0-1
     */
    getDifficulty(depth) {
        // Escalado logarítmico para suavizar la curva
        const maxDepth = 200;
        return Math.min(1, Math.log(depth + 1) / Math.log(maxDepth + 1));
    }
}

export default ChunkGenerator;
