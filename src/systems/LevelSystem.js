/**
 * LevelSystem.js
 * 
 * Handles level loading and progression for the Arithmetic World.
 * Connects GameController, DungeonManager, and MathComponent.
 */

import { getLevelConfig, ARITHMETIC_WORLD } from '../data/ArithmeticWorld.js';
import EventBus from '../core/EventBus.js';

export default class LevelSystem {
    constructor(gameController) {
        this.gc = gameController;
        this.currentLevel = 1;
        this.maxUnlockedLevel = 1;

        this._setupEvents();
    }

    _setupEvents() {
        // Listen for level complete
        EventBus.on('level:complete', () => {
            this.unlockNextLevel();
        });
    }

    /**
     * Load and start a specific level
     * @param {number} levelId - Level ID from ArithmeticWorld (1-18)
     */
    loadLevel(levelId) {
        console.log(`🎓 LevelSystem: Loading Level ${levelId}`);
        this.currentLevel = levelId;

        const levelConfig = getLevelConfig(levelId);

        // 1. Configure DungeonManager
        this.gc.dungeonManager.setLevelConfig(levelId);

        // 2. Clear existing game entities
        this.gc.entityManager.destroyAll('NumberBlock');
        this.gc.entityManager.destroyAll('EnemyComponent');

        // 3. Regenerate dungeon
        const roomSize = levelConfig.roomSize === 'large' ? 30 :
            levelConfig.roomSize === 'medium' ? 25 : 20;
        this.gc.dungeonManager.generate(
            null,
            { width: roomSize, height: roomSize },
            null
        );

        // 4. Reset or create player
        const startPos = this.gc.dungeonManager.getDungeonData().playerStart;
        const playerId = this.gc.playerManager.getPlayerId();
        if (!playerId) {
            this.gc.playerManager.createPlayer(startPos);
        } else {
            this.gc.playerManager.resetState(startPos);
        }

        // 5. Configure MathComponent
        const mathComp = this.gc.mathGameLogic.getMathComponent();
        if (mathComp) {
            mathComp.setLevel(levelId);
            mathComp.regenerateAllEquations(5);
        }

        // 6. Spawn enemies
        this._spawnEnemies(levelConfig);

        // 7. Update UI
        this.gc.hudManager.refresh();

        // 8. Start timer
        this.gc.levelTimerSystem.reset();
        this.gc.levelTimerSystem.start();

        console.log(`📊 Level ${levelId}: ${levelConfig.name}`);
        console.log(`   Operators: ${levelConfig.operators.join(', ')}`);
        console.log(`   Enemies: ${levelConfig.enemyCount}`);
    }

    /**
     * Spawn enemies for current level
     */
    _spawnEnemies(levelConfig) {
        const dData = this.gc.dungeonManager.getDungeonData();
        const startPos = dData.playerStart;
        const walkable = [];

        // Collect walkable positions away from player
        for (let y = 0; y < dData.height; y++) {
            for (let x = 0; x < dData.width; x++) {
                if (dData.map[y][x] === 1) {
                    const dist = Math.hypot(x - startPos.x, y - startPos.y);
                    if (dist > 5) {
                        walkable.push({ x, y });
                    }
                }
            }
        }

        // Shuffle
        walkable.sort(() => Math.random() - 0.5);

        // Pick enemy variants based on level difficulty
        const variants = this._getEnemyVariantsForLevel(this.currentLevel);
        const count = levelConfig.enemyCount || 3;

        for (let i = 0; i < count && i < walkable.length; i++) {
            const pos = walkable[i];
            const variant = variants[i % variants.length];
            this.gc.enemyFactory.createEnemy(pos.x, pos.y, 1, variant);
        }
    }

    /**
     * Get appropriate enemy variants for level
     */
    _getEnemyVariantsForLevel(levelId) {
        if (levelId <= 3) {
            return ['SLIME']; // Easy enemies for intro
        } else if (levelId <= 9) {
            return ['SLIME', 'MINION_EXPLOSIVE'];
        } else if (levelId <= 15) {
            return ['SLIME', 'MINION_EXPLOSIVE', 'CAPTAIN_RANGED'];
        } else {
            return ['MINION_EXPLOSIVE', 'CAPTAIN_RANGED', 'BOSS_SUMMONER'];
        }
    }

    /**
     * Unlock next level
     */
    unlockNextLevel() {
        if (this.currentLevel >= this.maxUnlockedLevel) {
            this.maxUnlockedLevel = Math.min(18, this.currentLevel + 1);
            console.log(`🔓 Unlocked Level ${this.maxUnlockedLevel}!`);
        }
    }

    /**
     * Go to next level
     */
    nextLevel() {
        if (this.currentLevel < 18) {
            this.loadLevel(this.currentLevel + 1);
        } else {
            console.log('🎉 All levels completed!');
        }
    }

    /**
     * Restart current level
     */
    restartLevel() {
        this.loadLevel(this.currentLevel);
    }

    /**
     * Get current level config
     */
    getCurrentConfig() {
        return getLevelConfig(this.currentLevel);
    }

    /**
     * Get world metadata
     */
    getWorldInfo() {
        return {
            id: ARITHMETIC_WORLD.id,
            name: ARITHMETIC_WORLD.name,
            totalLevels: 18,
            currentLevel: this.currentLevel,
            maxUnlocked: this.maxUnlockedLevel
        };
    }
}
