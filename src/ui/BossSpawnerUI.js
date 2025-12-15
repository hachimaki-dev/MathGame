/**
 * BossSpawnerUI.js
 * A dedicated UI for the Boss Test Room to spawn bosses interactively.
 */

import { ENEMY_TYPES } from '../data/EnemyVariants.js';

export default class BossSpawnerUI {
    constructor(gameController) {
        this.gameController = gameController;
        this.container = null;
        this.listContainer = null; // New container for collapsible content
        this.toggleBtn = null;
        this.isVisible = false;
        this.isCollapsed = false;
    }

    create() {
        if (this.container) return; // Already created

        this.container = document.createElement('div');
        this.container.id = 'boss-spawner-ui';
        Object.assign(this.container.style, {
            position: 'absolute',
            top: '10px',
            right: '10px',
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            padding: '10px',
            borderRadius: '8px',
            color: 'white',
            display: 'none',
            zIndex: '1000',
            fontFamily: 'monospace',
            minWidth: '220px',
            border: '1px solid #444',
            boxShadow: '0 0 10px rgba(0,0,0,0.5)'
        });

        // === HEADER ===
        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '10px',
            cursor: 'pointer',
            userSelect: 'none'
        });
        header.onclick = () => this._toggleCollapse();

        const title = document.createElement('h4');
        title.textContent = "⚠️ Entity Spawner";
        title.style.margin = '0';
        title.style.color = '#ff4444';

        this.toggleBtn = document.createElement('span');
        this.toggleBtn.textContent = '▼';
        this.toggleBtn.style.color = '#888';

        header.appendChild(title);
        header.appendChild(this.toggleBtn);
        this.container.appendChild(header);

        // === CONTENT LIST ===
        this.listContainer = document.createElement('div');
        Object.assign(this.listContainer.style, {
            maxHeight: '80vh',
            overflowY: 'auto',
            transition: 'max-height 0.3s ease-out'
        });

        const hr = document.createElement('hr');
        hr.style.borderColor = '#444';
        this.listContainer.appendChild(hr);

        // Dynamically create buttons for all types
        Object.values(ENEMY_TYPES).forEach(type => {
            const isBoss = type.isBoss || type.size > 16;
            const color = type.palette ? `rgb(${type.palette.primary.r}, ${type.palette.primary.g}, ${type.palette.primary.b})` : '#fff';

            // Add prefix icon based on type
            let prefix = "👾";
            if (isBoss) prefix = "💀";
            if (type.id.includes("BOX")) prefix = "📦";

            this._addButton(`${prefix} ${type.name}`, () => this._spawnBoss(type.id), color);
        });

        const hr2 = document.createElement('hr');
        hr2.style.borderColor = '#444';
        this.listContainer.appendChild(hr2);

        this._addButton("🗑️ Clear All", () => this._clearEnemies(), '#ff4444');

        this.container.appendChild(this.listContainer);
        document.getElementById('game-container').appendChild(this.container);
    }

    _toggleCollapse() {
        this.isCollapsed = !this.isCollapsed;
        if (this.isCollapsed) {
            this.listContainer.style.display = 'none';
            this.toggleBtn.textContent = '◀';
        } else {
            this.listContainer.style.display = 'block';
            this.toggleBtn.textContent = '▼';
        }
    }

    _addButton(text, onClick, color = '#ffffff') {
        const btn = document.createElement('button');
        btn.textContent = text;
        Object.assign(btn.style, {
            display: 'block',
            width: '100%',
            marginBottom: '5px',
            padding: '8px',
            backgroundColor: '#333',
            border: '1px solid #555',
            color: color,
            cursor: 'pointer',
            textAlign: 'left',
            fontSize: '14px'
        });

        btn.onmouseover = () => btn.style.backgroundColor = '#444';
        btn.onmouseout = () => btn.style.backgroundColor = '#333';

        btn.onclick = (e) => {
            e.stopPropagation(); // Prevent collapse
            btn.blur();
            onClick();
        };

        this.listContainer.appendChild(btn);
    }

    show() {
        if (!this.container) this.create();
        this.container.style.display = 'block';
        this.isVisible = true;
    }

    hide() {
        if (this.container) {
            this.container.style.display = 'none';
        }
        this.isVisible = false;
    }

    _spawnBoss(variant) {
        // Find center of room approx
        const cx = 10;
        const cy = 10;

        // Use GameController to spawn
        const ef = this.gameController.enemyFactory;
        if (ef) {
            ef.createEnemy(cx, cy, 1, variant);
            console.log(`Spawned ${variant} at ${cx},${cy}`);
        }
    }

    _clearEnemies() {
        const em = this.gameController.entityManager;

        // Correct way to destroy all entities of a type in this ECS
        const enemies = em.query('EnemyComponent');
        enemies.forEach(id => {
            em.destroyEntity(id);
        });

        console.log("Enemies cleared:", enemies.length);
    }
}
