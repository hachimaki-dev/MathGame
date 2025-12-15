import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';
import IsoPositionComponent from '../components/IsoPositionComponent.js';
import InteractableComponent from '../components/InteractableComponent.js';
import { ITEMS, getRandomLoot } from '../data/Items.js';
import VisualEffects from '../ui/VisualEffects.js';

export default class LootSystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['InteractableComponent', 'IsoPosition'];

        // Listeners
        EventBus.on('enemy:death', this.handleEnemyDeath.bind(this));
        EventBus.on('player:interact', this.handlePlayerInteract.bind(this));
    }

    handleEnemyDeath({ entityId, x, y }) {
        // 50% chance to drop chest? Request implies "Cuando mato... deberia dar un cofre", so 100%?
        // Let's go with 100% for now as requested, or maybe high chance.
        this.spawnChest(x, y);
    }

    spawnChest(x, y) {
        const chestId = this.entityManager.createEntity();

        // Position
        this.entityManager.addComponent(chestId, new IsoPositionComponent(x, y, 0));

        // Interactable (Holds Loot)
        const lootItem = getRandomLoot();
        this.entityManager.addComponent(chestId, new InteractableComponent('CHEST', { loot: lootItem }));

        // Visuals attached to Entity? 
        // We need a way to RENDER the chest. 
        // DungeonRenderer usually renders tiles. 
        // EnemyRenderer renders enemies.
        // We need a "ObjectRenderer" or add it to DungeonRenderer.
        // For MVP: Let's assume we can add a simple "SpriteComponent" if we had one,
        // or emit an event for DungeonRenderer to track "Objects".

        // TEMP: Add 'SpriteComponent' if system exists, or handled via 'Interactable' in Renderer
        console.log(`🎁 Chest spawned at ${x}, ${y} with ${lootItem.name}`);

        // Emit event so Renderer knows (if not using Component queries directly in Renderer)
        EventBus.emit('chest:spawned', { id: chestId, x, y });
    }

    handlePlayerInteract({ playerId, x, y }) {
        // Check if there is a chest at x,y
        const interactables = this.entityManager.query('InteractableComponent', 'IsoPosition');

        for (const id of interactables) {
            const pos = this.entityManager.getComponent(id, 'IsoPosition');
            const interactable = this.entityManager.getComponent(id, 'InteractableComponent');

            if (pos.gridX === x && pos.gridY === y && interactable.isInteractable) {
                if (interactable.type === 'CHEST') {
                    this.openChest(playerId, id, interactable.data.loot);
                    return; // Handled
                }
            }
        }
    }

    openChest(playerId, chestId, item) {
        const inventory = this.entityManager.getComponent(playerId, 'Inventory');
        if (inventory) {
            if (inventory.addItem(item)) {
                VisualEffects.showToast(`¡Obtuviste ${item.name}!`, 'success');
                // Play Sound
                // SoundManager.play('chest_open');

                // Remove Chest
                this.entityManager.removeEntity(chestId);
                EventBus.emit('chest:opened', { id: chestId });
            } else {
                VisualEffects.showToast("¡Inventario lleno!", "error");
            }
        }
    }

    update(dt) {
        // Nothing to update per frame for static chests
    }
}
