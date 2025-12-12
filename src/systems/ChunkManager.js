/**
 * ChunkManager - Gestión de chunks activos
 * 
 * Crea chunks por delante del jugador y destruye los de atrás.
 * Usa pooling para eficiencia.
 */

import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';
import ChunkComponent, { TILE_TYPE } from '../components/ChunkComponent.js';
import IsoPositionComponent from '../components/IsoPositionComponent.js';
import TileComponent, { TILE_TYPES } from '../components/TileComponent.js';
import ChunkGenerator from './ChunkGenerator.js';

class ChunkManager extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['Fall', 'IsoPosition'];
        this.priority = 2;

        // Generador
        this.generator = new ChunkGenerator();

        // Chunks activos (por nivel Z)
        this.activeChunks = new Map();

        // Configuración
        this.chunkSize = 8;
        this.chunksAhead = 3;   // Chunks a generar por delante
        this.chunksBehind = 1;  // Chunks a mantener atrás

        // Pool de entidades de tiles (reutilizables)
        this.tilePool = [];

        // Último chunk generado
        this.lastGeneratedZ = 0;
    }

    update(dt) {
        const entities = this.getEntities();

        for (const entityId of entities) {
            const fall = this.getComponent(entityId, 'Fall');
            const isoPos = this.getComponent(entityId, 'IsoPosition');

            if (!fall || !isoPos) continue;

            const playerZ = Math.floor(isoPos.gridZ);

            // Generar chunks por delante
            for (let z = playerZ; z > playerZ - this.chunksAhead; z--) {
                if (!this.activeChunks.has(z)) {
                    this.createChunk(z, fall.depth);
                }
            }

            // Destruir chunks muy atrás
            for (const [chunkZ, chunkData] of this.activeChunks) {
                if (chunkZ > playerZ + this.chunksBehind) {
                    this.destroyChunk(chunkZ);
                }
            }
        }
    }

    /**
     * Crea un chunk en un nivel Z
     */
    createChunk(z, depth) {
        // Crear componente de chunk
        const chunk = new ChunkComponent(z);

        // Generar contenido
        const difficulty = this.generator.getDifficulty(depth);
        this.generator.generate(chunk, difficulty);

        // Crear entidades de tiles para este chunk
        const tileEntities = [];

        for (let y = 0; y < chunk.height; y++) {
            for (let x = 0; x < chunk.width; x++) {
                const tileType = chunk.getTile(x, y);

                if (tileType !== TILE_TYPE.EMPTY) {
                    const tileId = this.createTileEntity(x, y, z, tileType);
                    tileEntities.push(tileId);
                }
            }
        }

        // Guardar referencia
        this.activeChunks.set(z, {
            chunk: chunk,
            entities: tileEntities
        });

        EventBus.emit('chunk:created', { z, difficulty });
    }

    /**
     * Crea una entidad de tile
     */
    createTileEntity(x, y, z, tileType) {
        const tileId = this.entityManager.createEntity();

        // Posición isométrica
        this.entityManager.addComponent(
            tileId,
            new IsoPositionComponent(x, y, z)
        );

        // Componente de tile con color según tipo
        let colorIndex;
        switch (tileType) {
            case TILE_TYPE.PLATFORM:
                colorIndex = 2 + (Math.abs(z) % 2); // Alternar colores
                break;
            case TILE_TYPE.HAZARD:
                colorIndex = 1; // Rojo/oscuro
                break;
            case TILE_TYPE.POWERUP:
                colorIndex = 4; // Brillante
                break;
            default:
                colorIndex = 2;
        }

        this.entityManager.addComponent(
            tileId,
            new TileComponent({
                tileType: TILE_TYPES.FLOOR,
                walkable: tileType === TILE_TYPE.PLATFORM,
                colorIndex: colorIndex
            })
        );

        return tileId;
    }

    /**
     * Destruye un chunk y sus entidades
     */
    destroyChunk(z) {
        const chunkData = this.activeChunks.get(z);
        if (!chunkData) return;

        // Destruir todas las entidades de tiles
        for (const entityId of chunkData.entities) {
            this.entityManager.destroyEntity(entityId);
        }

        this.activeChunks.delete(z);
        EventBus.emit('chunk:destroyed', { z });
    }

    /**
     * Limpia todos los chunks
     */
    clearAll() {
        for (const z of this.activeChunks.keys()) {
            this.destroyChunk(z);
        }
    }
}

export default ChunkManager;
