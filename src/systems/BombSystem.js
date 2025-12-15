import EventBus from '../core/EventBus.js';
import BombComponent from '../components/BombComponent.js';

export default class BombSystem {
    constructor(entityManager) {
        this.entityManager = entityManager;
        this.playerEntity = null;
        this.isoRenderSystem = null; // For visual effects
    }

    setPlayer(id) {
        this.playerEntity = id;
    }

    setIsoRenderSystem(system) {
        this.isoRenderSystem = system;
    }

    // Called after Enemy Turn? Or at Start/End of Turn?
    // Bombs usually tick at END of full round (after enemies move).
    doTurn() {
        const bombs = this.entityManager.query('BombComponent', 'IsoPosition');

        bombs.forEach(entityId => {
            const bomb = this.entityManager.getComponent(entityId, 'BombComponent');
            const pos = this.entityManager.getComponent(entityId, 'IsoPosition');

            // Tick
            const exploded = bomb.tick();

            // Visual Tick feedback
            // EventBus.emit('bomb:tick', { entityId, timer: bomb.timer });

            if (exploded) {
                this._explode(entityId, pos, bomb);
            }
        });
    }

    checkPlayerStep(playerPos) {
        // Called when player moves
        const bombs = this.entityManager.query('BombComponent', 'IsoPosition');
        bombs.forEach(entityId => {
            const pos = this.entityManager.getComponent(entityId, 'IsoPosition');
            if (pos.gridX === playerPos.gridX && pos.gridY === playerPos.gridY) {
                const bomb = this.entityManager.getComponent(entityId, 'BombComponent');
                // Instant explosion if stepped on?
                this._explode(entityId, pos, bomb);
            }
        });
    }

    _explode(entityId, pos, bomb) {
        console.log(`💥 BOMB EXPLODE at ${pos.gridX},${pos.gridY}`);

        // Damage Player if in range
        if (this.playerEntity) {
            const pPos = this.entityManager.getComponent(this.playerEntity, 'IsoPosition');
            if (pPos) {
                const dist = Math.abs(pPos.gridX - pos.gridX) + Math.abs(pPos.gridY - pos.gridY);
                if (dist <= bomb.range) {
                    EventBus.emit('player:damage', { amount: bomb.damage, source: entityId, type: 'bomb_explosion' });
                }
            }
        }

        // Damage Enemies? (Friendly fire?)
        // Optional.

        // Visuals
        EventBus.emit('effect:explosion', { x: pos.gridX, y: pos.gridY }); // GameController/Renderer should handle

        // Remove Entity
        this.entityManager.removeEntity(entityId);
    }
}
