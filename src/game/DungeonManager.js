import IsoPositionComponent from '../components/IsoPositionComponent.js';
import NumberBlockComponent from '../components/NumberBlockComponent.js';
import DungeonGenerator from '../systems/DungeonGenerator.js';

export default class DungeonManager {
    constructor(entityManager) {
        this.entityManager = entityManager;
        this.dungeonGenerator = new DungeonGenerator(25, 25);
        this.dungeonData = null;
    }

    generate() {
        this.dungeonData = this.dungeonGenerator.generate();

        // Create entities for each floor tile
        for (let y = 0; y < this.dungeonData.height; y++) {
            for (let x = 0; x < this.dungeonData.width; x++) {
                if (this.dungeonData.map[y][x] === 1) { // Floor
                    // Assign random number
                    const number = Math.floor(Math.random() * 10);
                    const blockId = this.entityManager.createEntity();
                    this.entityManager.addComponent(blockId, new IsoPositionComponent(x, y, 0));
                    this.entityManager.addComponent(blockId, new NumberBlockComponent(number));
                }
            }
        }

        console.log('🏰 Dungeon generated:', this.dungeonData.rooms.length, 'rooms');
        return this.dungeonData;
    }

    getDungeonData() {
        return this.dungeonData;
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
}
