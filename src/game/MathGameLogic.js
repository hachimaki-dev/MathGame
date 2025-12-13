import MathComponent from '../components/MathComponent.js';

export default class MathGameLogic {
    constructor(entityManager) {
        this.entityManager = entityManager;
        this.mathEntityId = null;
        this.availableNumbersProvider = null;
    }

    /**
     * @param {Function} availableNumbersProvider - Function that returns array of available numbers
     */
    initialize(availableNumbersProvider) {
        this.availableNumbersProvider = availableNumbersProvider;
        this.mathEntityId = this.entityManager.createEntity();

        const mathComp = new MathComponent();
        mathComp.setAvailableNumbersProvider(this.availableNumbersProvider);

        this.entityManager.addComponent(this.mathEntityId, mathComp);
        mathComp.initialize();
    }

    getMathComponent() {
        return this.entityManager.getComponent(this.mathEntityId, 'Math');
    }

    generateNew() {
        const math = this.getMathComponent();
        if (math) math.generateNew();
    }

    /**
     * Logic to find available numbers (moved from main.js)
     */
    static getAvailableNumbersInRange(entityManager, playerId) {
        const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
        const playerRange = entityManager.getComponent(playerId, 'Range');
        if (!playerPos || !playerRange) return [];

        const blocks = entityManager.query('NumberBlock', 'IsoPosition');
        const available = new Set();

        for (const blockId of blocks) {
            const blockPos = entityManager.getComponent(blockId, 'IsoPosition');
            const numberBlock = entityManager.getComponent(blockId, 'NumberBlock');

            if (!blockPos || !numberBlock) continue;

            // If in range
            if (playerRange.isInRange(
                playerPos.gridX, playerPos.gridY, playerPos.gridZ,
                blockPos.gridX, blockPos.gridY, blockPos.gridZ
            )) {
                // And not the block I'm standing on
                const dx = blockPos.gridX - playerPos.gridX;
                const dy = blockPos.gridY - playerPos.gridY;
                if (Math.abs(dx) > 0 || Math.abs(dy) > 0) {
                    available.add(numberBlock.number);
                }
            }
        }
        return Array.from(available);
    }
}
