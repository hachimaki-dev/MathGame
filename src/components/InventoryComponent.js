export default class InventoryComponent {
    constructor(capacity = 20) {
        this.name = 'Inventory';
        this.items = []; // Array of Item Objects
        this.capacity = capacity;
    }

    getType() { return 'Inventory'; }

    addItem(item) {
        if (this.items.length >= this.capacity) {
            console.warn('Inventory Full!');
            return false;
        }
        this.items.push(item);
        return true;
    }

    removeItem(index) {
        if (index >= 0 && index < this.items.length) {
            return this.items.splice(index, 1)[0];
        }
        return null;
    }

    hasItem(itemId) {
        return this.items.some(i => i.id === itemId);
    }
}
