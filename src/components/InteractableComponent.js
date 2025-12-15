export default class InteractableComponent {
    constructor(type = 'GENERIC', data = {}) {
        this.name = 'Interactable';
        this.type = type; // CHEST, NPC, LEVER
        this.data = data; // { loot: Item }
        this.isInteractable = true;
    }

    getType() { return 'InteractableComponent'; }

    interact(instigator) {
        if (!this.isInteractable) return false;
        // Logic handled by systems, this just holds state
        return true;
    }
}
