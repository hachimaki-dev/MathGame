import IsoPositionComponent from '../components/IsoPositionComponent.js';
import NumberBlockComponent from '../components/NumberBlockComponent.js';
import DungeonGenerator from '../systems/DungeonGenerator.js';
import { MAP_TYPES } from './MapTypeConfig.js';
import { STATIC_ROOMS } from '../data/StaticRooms.js';
import FinishTileComponent from '../components/FinishTileComponent.js';
import { getLevelConfig } from '../data/ArithmeticWorld.js';

export default class DungeonManager {
    constructor(entityManager) {
        this.entityManager = entityManager;
        this.dungeonGenerator = new DungeonGenerator(25, 25);
        this.dungeonData = null;
        this.currentMapType = MAP_TYPES.BASIC_CAVE;

        // Level-based tile configuration
        this.levelConfig = null;
        this.minNumber = 0;
        this.maxNumber = 9;
        this.allowNegativeTiles = false;
        this.negativeRatio = 0.3;
    }

    generate(mapType = null, size = null, staticRoomId = null) {
        // CLEANUP: If existing entities exist, we should probably clear them outside or here?
        // GameController handles basic cleanup, but let's be sure.

        if (staticRoomId) {
            this._generateStatic(staticRoomId);
            return this.dungeonData;
        }

        if (mapType) this.currentMapType = mapType;

        // Resize generator if needed
        if (size) {
            this.dungeonGenerator.width = size.width;
            this.dungeonGenerator.height = size.height;
        }

        this.dungeonData = this.dungeonGenerator.generate(this.currentMapType);

        // Create entities for each floor tile
        for (let y = 0; y < this.dungeonData.height; y++) {
            for (let x = 0; x < this.dungeonData.width; x++) {
                if (this.dungeonData.map[y][x] === 1) { // Floor
                    // Assign random number
                    const number = this._getRandomNumber();
                    const blockId = this.entityManager.createEntity();
                    this.entityManager.addComponent(blockId, new IsoPositionComponent(x, y, 0));
                    this.entityManager.addComponent(blockId, new NumberBlockComponent(number));
                }
            }
        }

        console.log('🏰 Dungeon generated:', this.dungeonData.rooms.length, 'rooms');

        // Create Finish Tile in furthest room
        this.createFinishTile(this.dungeonData.playerStart);

        return this.dungeonData;
    }

    _generateStatic(roomId) {
        const roomConfig = STATIC_ROOMS[roomId];
        if (!roomConfig) {
            console.error(`Status Room ID ${roomId} not found! Falling back to procedural.`);
            return this.generate();
        }

        console.log(`Loading Static Room: ${roomConfig.meta.name}`);

        // Use generator to parse JSON layout
        this.dungeonData = this.dungeonGenerator.generateFromJSON(roomConfig);

        // Render Floor Tiles
        for (let y = 0; y < this.dungeonData.height; y++) {
            for (let x = 0; x < this.dungeonData.width; x++) {
                if (this.dungeonData.map[y][x] === 1) { // Floor
                    const region = this._getRegionForStatic(x, y, roomConfig);
                    const number = this._getRandomNumber(region); // allow optional region-based difficulty?

                    const blockId = this.entityManager.createEntity();
                    this.entityManager.addComponent(blockId, new IsoPositionComponent(x, y, 0));
                    this.entityManager.addComponent(blockId, new NumberBlockComponent(number));
                }
            }
        }
    }

    _getRegionForStatic(x, y, config) {
        // Placeholder if we want specific numbers in specific areas of static map
        return null;
    }

    createFinishTile(startPos) {
        if (!this.dungeonData || !this.dungeonData.rooms) return;

        // Find furthest room
        let maxDist = -1;
        let furthestRoom = null;

        for (const room of this.dungeonData.rooms) {
            const centerX = Math.floor(room.x + room.w / 2);
            const centerY = Math.floor(room.y + room.h / 2);

            // Skip start room (approximate check)
            const distToStart = Math.hypot(centerX - startPos.x, centerY - startPos.y);

            if (distToStart > maxDist) {
                maxDist = distToStart;
                furthestRoom = { x: centerX, y: centerY };
            }
        }

        if (furthestRoom) {
            const entityId = this.entityManager.createEntity();
            this.entityManager.addComponent(entityId, new IsoPositionComponent(furthestRoom.x, furthestRoom.y, 0));
            this.entityManager.addComponent(entityId, new FinishTileComponent());
            console.log(`🏁 Finish Tile placed at [${furthestRoom.x}, ${furthestRoom.y}] (Dist: ${maxDist.toFixed(1)})`);
        }
    }

    /**
     * Helper to get random number based on current level configuration
     * Supports negative numbers when level allows
     */
    _getRandomNumber() {
        const min = this.minNumber ?? 0;
        const max = this.maxNumber ?? 9;

        // Check if we should generate negative number
        if (this.allowNegativeTiles && Math.random() < this.negativeRatio) {
            // Generate negative: -(1 to |min|)
            const negMax = Math.abs(min);
            return -(Math.floor(Math.random() * negMax) + 1);
        }

        // Generate positive: 0 to max
        const posMax = Math.max(0, max);
        return Math.floor(Math.random() * (posMax + 1));
    }

    /**
     * Set the level configuration for tile generation
     * @param {number} levelId - Level ID from ArithmeticWorld
     */
    setLevelConfig(levelId) {
        this.levelConfig = getLevelConfig(levelId);
        this.minNumber = this.levelConfig.resultMin ?? 0;
        this.maxNumber = this.levelConfig.resultMax ?? 9;
        this.allowNegativeTiles = this.levelConfig.allowNegativeTiles ?? false;
        this.negativeRatio = this.levelConfig.negativeRatio ?? 0.3;

        console.log(`🎲 DungeonManager level config set: [${this.minNumber}, ${this.maxNumber}], negatives: ${this.allowNegativeTiles}`);
    }

    /**
     * Regenerates numbers on all existing floor tiles
     * @param {number} min - Minimum number (inclusive)
     * @param {number} max - Maximum number (inclusive)
     */
    regenerateTileNumbers(min, max) {
        this.minNumber = min;
        this.maxNumber = max;

        const blocks = this.entityManager.query('NumberBlock');
        for (const blockId of blocks) {
            const numberBlock = this.entityManager.getComponent(blockId, 'NumberBlock');
            if (numberBlock) {
                numberBlock.number = this._getRandomNumber();
            }
        }
        console.log(`🎲 Regenerated tiles with range [${min}, ${max}]`);
    }

    /**
     * Ensures at least one tile near player has each of the target results
     * Used to guarantee solvable equations
     * @param {Object} playerPos - Player IsoPosition component
     * @param {number[]} targetResults - Array of result values needed
     * @param {number} radius - Max distance from player
     */
    ensureValidTilesNearPlayer(playerPos, targetResults, radius = 5) {
        if (!playerPos) return;

        const blocks = this.entityManager.query('NumberBlock', 'IsoPosition');
        const nearbyBlocks = [];

        // Find blocks within radius
        for (const blockId of blocks) {
            const blockPos = this.entityManager.getComponent(blockId, 'IsoPosition');
            const numberBlock = this.entityManager.getComponent(blockId, 'NumberBlock');
            if (!blockPos || !numberBlock) continue;

            const dx = blockPos.gridX - playerPos.gridX;
            const dy = blockPos.gridY - playerPos.gridY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 0 && dist <= radius) {
                nearbyBlocks.push({ blockId, numberBlock, dist });
            }
        }

        // Ensure each target result exists nearby (prioritize closest blocks)
        nearbyBlocks.sort((a, b) => a.dist - b.dist);

        for (let i = 0; i < targetResults.length && i < nearbyBlocks.length; i++) {
            const target = targetResults[i];
            // Check if target already exists nearby
            const exists = nearbyBlocks.some(b => b.numberBlock.number === target);
            if (!exists && nearbyBlocks[i]) {
                nearbyBlocks[i].numberBlock.number = target;
            }
        }
    }

    getDungeonData() {
        return this.dungeonData;
    }

    /**
     * Updates the map type configuration
     * @param {Object} mapTypeConfig 
     */
    setMapType(mapTypeConfig) {
        this.currentMapType = mapTypeConfig;
    }

    /**
     * Finds the closest block with a specific number within range of the player
     */
    findClosestBlockWithNumber(number, playerPos, playerRange) {
        if (!playerPos || !playerRange) return null;

        const blocks = this.entityManager.query('NumberBlock', 'IsoPosition');
        let closest = null;
        let closestDist = Infinity;

        for (const blockId of blocks) {
            const blockPos = this.entityManager.getComponent(blockId, 'IsoPosition');
            const numberBlock = this.entityManager.getComponent(blockId, 'NumberBlock');

            if (!blockPos || !numberBlock) continue;
            if (numberBlock.number !== number) continue;

            if (!playerRange.isInRange(
                playerPos.gridX, playerPos.gridY, playerPos.gridZ,
                blockPos.gridX, blockPos.gridY, blockPos.gridZ
            )) continue;

            const dx = blockPos.gridX - playerPos.gridX;
            const dy = blockPos.gridY - playerPos.gridY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 0 && dist < closestDist) {
                closestDist = dist;
                closest = blockPos;
            }
        }

        return closest;
    }
    /**
     * Get unique numbers from blocks within a specific distance range
     * @param {Object} playerPos - IsoPosition component of player
     * @param {number} minDist - Minimum distance (inclusive)
     * @param {number} maxDist - Maximum distance (inclusive)
     * @returns {number[]} Array of unique numbers found
     */
    getNumbersByDistance(playerPos, minDist, maxDist) {
        if (!playerPos) return [];

        const blocks = this.entityManager.query('NumberBlock', 'IsoPosition');
        const numbers = new Set();

        for (const blockId of blocks) {
            const blockPos = this.entityManager.getComponent(blockId, 'IsoPosition');
            const numberBlock = this.entityManager.getComponent(blockId, 'NumberBlock');

            if (!blockPos || !numberBlock) continue;

            const dx = blockPos.gridX - playerPos.gridX;
            const dy = blockPos.gridY - playerPos.gridY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist >= minDist && dist <= maxDist) {
                numbers.add(numberBlock.number);
            }
        }
        return Array.from(numbers);
    }

    /**
     * Finds ALL blocks with a specific number within range of the player
     * Returns array of objects { blockPos, dist } sorted by distance
     */
    findAllBlocksWithNumber(number, playerPos, playerRange) {
        if (!playerPos || !playerRange) return [];

        const blocks = this.entityManager.query('NumberBlock', 'IsoPosition');
        const candidates = [];

        for (const blockId of blocks) {
            const blockPos = this.entityManager.getComponent(blockId, 'IsoPosition');
            const numberBlock = this.entityManager.getComponent(blockId, 'NumberBlock');

            if (!blockPos || !numberBlock) continue;
            // Loose comparison to handle potential string/number mismatches
            if (numberBlock.number != number) continue;

            if (!playerRange.isInRange(
                playerPos.gridX, playerPos.gridY, playerPos.gridZ,
                blockPos.gridX, blockPos.gridY, blockPos.gridZ
            )) continue;

            const dx = blockPos.gridX - playerPos.gridX;
            const dy = blockPos.gridY - playerPos.gridY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            candidates.push({
                entityId: blockId,
                blockPos: blockPos,
                dist: dist
            });
        }

        // Sort by distance (closest first)
        candidates.sort((a, b) => a.dist - b.dist);

        return candidates;
    }
}
