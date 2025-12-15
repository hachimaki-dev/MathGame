export default class InventoryUI {
    constructor(gameController) {
        this.gameController = gameController;
        this.entityManager = gameController.entityManager;
        this.isVisible = false;

        this._createDOM();
    }

    _createDOM() {
        // Main Container
        this.container = document.createElement('div');
        Object.assign(this.container.style, {
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '80%',
            maxWidth: '400px',
            height: '60%',
            background: 'rgba(20, 10, 30, 0.95)',
            border: '4px solid #00ffff',
            borderRadius: '15px',
            boxShadow: '0 0 20px #ff0055',
            display: 'none',
            flexDirection: 'column',
            padding: '20px',
            color: '#fff',
            fontFamily: 'monospace',
            zIndex: '2000'
        });

        // Title
        const title = document.createElement('h2');
        title.textContent = '🎒 INVENTORY';
        Object.assign(title.style, {
            textAlign: 'center',
            color: '#ff0055',
            textShadow: '2px 2px #00ffff',
            marginTop: '0'
        });
        this.container.appendChild(title);

        // Grid
        this.grid = document.createElement('div');
        Object.assign(this.grid.style, {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(50px, 1fr))',
            gap: '10px',
            overflowY: 'auto',
            flex: '1',
            padding: '10px',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '10px'
        });
        this.container.appendChild(this.grid);

        // Close Button
        const closeBtn = document.createElement('button');
        closeBtn.textContent = 'CLOSE';
        Object.assign(closeBtn.style, {
            marginTop: '15px',
            padding: '10px',
            background: '#ff0055',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });
        closeBtn.onclick = () => this.toggle();
        this.container.appendChild(closeBtn);

        document.body.appendChild(this.container);

        // Toggle Button (Bag Icon on HUD)
        this.toggleBtn = document.createElement('button');
        this.toggleBtn.textContent = '🎒';
        Object.assign(this.toggleBtn.style, {
            position: 'absolute',
            bottom: '20px',
            right: '20px', // Right corner
            fontSize: '24px',
            background: 'rgba(0,0,0,0.5)',
            border: '2px solid #fff',
            borderRadius: '50%',
            width: '50px',
            height: '50px',
            cursor: 'pointer',
            zIndex: '1500',
            color: '#fff'
        });
        this.toggleBtn.onclick = () => this.toggle();
        document.body.appendChild(this.toggleBtn);
    }

    toggle() {
        this.isVisible = !this.isVisible;
        this.container.style.display = this.isVisible ? 'flex' : 'none';
        if (this.isVisible) {
            this.update();
        }
    }

    update() {
        this.grid.innerHTML = '';
        const playerId = this.gameController.playerManager.getPlayerId();
        const inventory = this.entityManager.getComponent(playerId, 'Inventory');

        if (!inventory || inventory.items.length === 0) {
            this.grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; opacity: 0.5;">Empty</div>';
            return;
        }

        inventory.items.forEach(item => {
            const slot = document.createElement('div');
            Object.assign(slot.style, {
                width: '100%',
                aspectRatio: '1',
                background: 'rgba(255,255,255,0.1)',
                border: `1px solid ${item.color || '#fff'}`,
                borderRadius: '5px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                cursor: 'pointer',
                position: 'relative' // For tooltip
            });
            slot.textContent = item.icon || '?';
            slot.title = `${item.name}\n${item.description}`; // Native tooltip for MVP

            this.grid.appendChild(slot);
        });
    }
}
