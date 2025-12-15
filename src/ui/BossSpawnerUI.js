/**
 * BossSpawnerUI.js
 * A dedicated UI for the Boss Test Room to spawn bosses interactively.
 */

export default class BossSpawnerUI {
    constructor(gameController) {
        this.gameController = gameController;
        this.container = null;
        this.isVisible = false;
    }

    create() {
        if (this.container) return; // Already created

        this.container = document.createElement('div');
        this.container.id = 'boss-spawner-ui';
        Object.assign(this.container.style, {
            position: 'absolute',
            top: '10px',
            right: '10px',
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: '10px',
            borderRadius: '8px',
            color: 'white',
            display: 'none',
            zIndex: '1000',
            fontFamily: 'monospace'
        });

        const title = document.createElement('h4');
        title.textContent = "⚠️ Boss Control";
        title.style.margin = '0 0 10px 0';
        title.style.color = '#ff4444';
        this.container.appendChild(title);

        // Buttons
        this._addButton("Spawn Slime Box", () => this._spawnBoss("SLIME"));
        this._addButton("Spawn Spark Minions", () => this._spawnBoss("MINION_EXPLOSIVE"));
        this._addButton("Spawn Necromancer", () => this._spawnBoss("BOSS_SUMMONER"));

        const hr = document.createElement('hr');
        hr.style.borderColor = '#444';
        this.container.appendChild(hr);

        this._addButton("Clear Enemies", () => this._clearEnemies(), '#ff4444');

        document.getElementById('game-container').appendChild(this.container);
    }

    _addButton(text, onClick, color = '#ffffff') {
        const btn = document.createElement('button');
        btn.textContent = text;
        Object.assign(btn.style, {
            display: 'block',
            width: '100%',
            marginBottom: '5px',
            padding: '5px',
            backgroundColor: '#333',
            border: '1px solid #555',
            color: color,
            cursor: 'pointer'
        });

        btn.onmouseover = () => btn.style.backgroundColor = '#444';
        btn.onmouseout = () => btn.style.backgroundColor = '#333';

        btn.onclick = () => {
            // Blur to prevent keyboard focus trapping
            btn.blur();
            onClick();
        };

        this.container.appendChild(btn);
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
        // Find center of room approx? 
        // 10,10 is center of 20x20 arena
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
        em.destroyAll('EnemyComponent');
        console.log("Enemies cleared.");
    }
}
