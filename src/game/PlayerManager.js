import IsoPositionComponent from '../components/IsoPositionComponent.js';
import SpriteComponent from '../components/SpriteComponent.js';
import RangeComponent from '../components/RangeComponent.js';
import PlayerHealthComponent from '../components/PlayerHealthComponent.js';
import InventoryComponent from '../components/InventoryComponent.js';
import EventBus from '../core/EventBus.js';

// Player Sprite Definition
const PLAYER_SPRITE = [
    [0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 3, 3, 3, 3, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 4, 3, 3, 4, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 5, 5, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 2, 2, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 5, 5, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 5, 5, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 2, 4, 4, 2, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 2, 4, 4, 2, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 2, 4, 4, 2, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 4, 0, 0, 4, 4, 0, 0, 0, 0, 0]
];

export default class PlayerManager {
    constructor(entityManager, testEngine) {
        this.entityManager = entityManager;
        this.testEngine = testEngine;
        this.playerId = null;

        // === MANA EATER STATE ===
        this.accumulatedCharge = 0;
        this.totalTilesConsumedValue = 0; // For HP growth formula
    }

    createPlayer(startPos) {
        this.playerId = this.entityManager.createEntity();

        this.entityManager.addComponent(this.playerId, new IsoPositionComponent(startPos.x, startPos.y, 0));
        this.entityManager.addComponent(this.playerId, new SpriteComponent(PLAYER_SPRITE, -8, -24));
        this.entityManager.addComponent(this.playerId, new RangeComponent(
            this.testEngine.getConfig('rangeRadius'),
            this.testEngine.getConfig('rangePattern')
        ));

        // Health (Base HP = 5)
        this.entityManager.addComponent(this.playerId, new PlayerHealthComponent(5));

        // Inventory (New)
        this.entityManager.addComponent(this.playerId, new InventoryComponent(20));

        // Reset Charge
        this.accumulatedCharge = 0;

        console.log('🎭 Player created at:', startPos.x, startPos.y);
        return this.playerId;
    }

    // === MANA ACTIONS ===
    addCharge(amount) {
        this.accumulatedCharge += amount;
        this.totalTilesConsumedValue += amount;
        console.log(`⚡ Charge: ${this.accumulatedCharge} | Total Consumed: ${this.totalTilesConsumedValue}`);

        // Check HP growth
        const health = this.entityManager.getComponent(this.playerId, 'PlayerHealth');
        if (health && health.updateMaxHP(this.totalTilesConsumedValue)) {
            EventBus.emit('player:hp_growth', { newMax: health.maxHP });
            console.log(`💚 HP GROWTH! New Max: ${health.maxHP}`);
        }
    }

    /**
     * Consume partial charge (for attacking)
     * @param {number} amount - Amount to consume
     * @returns {number} Actual amount consumed
     */
    consumeCharge(amount) {
        const consumed = Math.min(this.accumulatedCharge, amount);
        this.accumulatedCharge -= consumed;
        console.log(`🔋 Consumed ${consumed} charge. Remaining: ${this.accumulatedCharge}`);
        return consumed;
    }

    resetCharge() {
        const amount = this.accumulatedCharge;
        this.accumulatedCharge = 0;
        return amount;
    }

    takeDamage(amount) {
        const health = this.entityManager.getComponent(this.playerId, 'PlayerHealth');
        if (health) {
            return health.takeDamage(amount);
        }
        return 0;
    }

    isDead() {
        const health = this.entityManager.getComponent(this.playerId, 'PlayerHealth');
        return health && health.isDead();
    }

    resetState(startPos) {
        this.accumulatedCharge = 0;
        this.totalTilesConsumedValue = 0;

        const pos = this.entityManager.getComponent(this.playerId, 'IsoPosition');
        if (pos) {
            pos.setPosition(startPos.x, startPos.y, 0);
        }

        const health = this.entityManager.getComponent(this.playerId, 'PlayerHealth');
        if (health) {
            health.reset();
        }
    }

    getPlayerId() {
        return this.playerId;
    }

    getPosition() {
        return this.entityManager.getComponent(this.playerId, 'IsoPosition');
    }

    getRange() {
        return this.entityManager.getComponent(this.playerId, 'Range');
    }
}
