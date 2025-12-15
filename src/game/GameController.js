import EventBus from '../core/EventBus.js';
import CanvasManager from '../core/Canvas.js';
import Game from '../core/Game.js';
import EntityManager from '../ecs/EntityManager.js';

// Systems
import IsoRenderSystem from '../systems/IsoRenderSystem.js';
import MathSystem from '../systems/MathSystem.js';

// Managers
import DungeonManager from './DungeonManager.js';
import PlayerManager from './PlayerManager.js';
import MathGameLogic from './MathGameLogic.js';
import DifficultyManager from './DifficultyManager.js';
import { MAP_TYPES } from './MapTypeConfig.js';
import TeleportSystem from '../animation/TeleportSystem.js';
import StompAttackSystem from '../animation/StompAttackSystem.js';
import DungeonGenerator from '../systems/DungeonGenerator.js';
import LevelTimerSystem from '../systems/LevelTimerSystem.js';
import LootSystem from '../systems/LootSystem.js';
import BombSystem from '../systems/BombSystem.js';
import BlockSelectSystem from '../systems/BlockSelectSystem.js';
import HUDManager from '../ui/HUDManager.js';
import RadialDialController from '../ui/RadialDialController.js';
import VisualEffects from '../ui/VisualEffects.js';
import InventoryComponent from '../components/InventoryComponent.js';
import InventoryUI from '../ui/InventoryUI.js';
import MissionManager from './MissionManager.js';

// Rendering
import DungeonRenderer from '../rendering/DungeonRenderer.js';
import PlayerRenderer from '../rendering/PlayerRenderer.js';

import RangeRenderer from '../rendering/RangeRenderer.js';
import EnemyRenderer from '../rendering/EnemyRenderer.js';
import FinishTileRenderer from '../rendering/FinishTileRenderer.js';
import LevelCompleteModal from '../ui/LevelCompleteModal.js';
import BossSpawnerUI from '../ui/BossSpawnerUI.js';
import LevelSelectorUI from '../ui/LevelSelectorUI.js';
import { getLevelConfig } from '../data/ArithmeticWorld.js';



import EnemySystem from '../systems/EnemySystem.js';
import EnemyFactory from '../game/EnemyFactory.js';
import IsoPositionComponent from '../components/IsoPositionComponent.js';
import BombComponent from '../components/BombComponent.js';

// Utils / Audio
import TestEngine from '../testing/TestEngine.js';
import SoundManager from '../audio/SoundManager.js';
import WavExporter from '../audio/WavExporter.js';

/* global gsap */

export default class GameController {
    constructor() {
        this.canvas = new CanvasManager('game-canvas', 240, 320);
        this.game = new Game(this.canvas);
        this.entityManager = new EntityManager();
        this.testEngine = new TestEngine();

        // Audio
        SoundManager.init();

        // Core Systems
        this.isoRenderSystem = new IsoRenderSystem(this.entityManager);
        this.mathSystem = new MathSystem(this.entityManager);
        this.enemySystem = new EnemySystem(this.entityManager);
        this.enemySystem.setIsoRenderSystem(this.isoRenderSystem);

        this.game.addSystem(this.mathSystem);
        this.game.addSystem(this.enemySystem);
        this.game.addSystem(this.isoRenderSystem);

        // Loot System
        this.lootSystem = new LootSystem(this.entityManager);

        // Subsystems
        this.dungeonGenerator = new DungeonGenerator(this.entityManager);
        this.dungeonManager = new DungeonManager(this.entityManager, this.dungeonGenerator);
        this.playerManager = new PlayerManager(this.entityManager, this.testEngine);
        this.mathGameLogic = new MathGameLogic(this.entityManager);
        this.teleportSystem = new TeleportSystem(this.entityManager);
        this.stompAttackSystem = new StompAttackSystem(this.entityManager);
        this.levelTimerSystem = new LevelTimerSystem(this.entityManager);
        this.difficultyManager = new DifficultyManager();
        this.missionManager = new MissionManager(this.entityManager);

        this.blockSelectSystem = new BlockSelectSystem(this.entityManager, this.canvas.canvas, this.isoRenderSystem);

        this.enemyFactory = new EnemyFactory(this.entityManager);

        // UI
        this.dialController = new RadialDialController(this.mathGameLogic);
        this.hudManager = new HUDManager(this.entityManager, this.mathGameLogic, this.dialController, this.playerManager, this.levelTimerSystem);

        // Renderers
        this.dungeonRenderer = new DungeonRenderer(this.entityManager, this.dungeonManager, this.isoRenderSystem, this.testEngine);
        this.playerRenderer = new PlayerRenderer(this.isoRenderSystem, this.testEngine);

        this.rangeRenderer = new RangeRenderer(this.isoRenderSystem);
        this.enemyRenderer = new EnemyRenderer(this.entityManager, this.canvas, this.isoRenderSystem);
        this.finishTileRenderer = new FinishTileRenderer(this.entityManager, this.isoRenderSystem);

        // UI Modals
        this.levelCompleteModal = new LevelCompleteModal(
            () => this.nextLevel(),
            () => this.restartLevel()
        );
        // Initialize UI
        this.bossSpawnerUI = new BossSpawnerUI(this);
        this.inventoryUI = new InventoryUI(this);

        // Level Selector (Arithmetic World)
        this.levelSelectorUI = new LevelSelectorUI();
        this.levelSelectorUI.setOnLevelSelect((levelId) => this.startLevel(levelId));
        this.currentArithmeticLevel = 1;
        this.maxUnlockedLevel = 1;

        // Bomb System
        this.bombSystem = new BombSystem(this.entityManager);
        this.bombSystem.setPlayer(this.playerManager.getPlayerId()); // Will set later in start() too
        this.bombSystem.setIsoRenderSystem(this.isoRenderSystem);

        // Bindings
        this.handleInput = this.handleInput.bind(this);

        // Expose global hook for Dial callback
        window.gameController = this;

        this.setupEvents();
    }

    start() {
        console.log('🏰 MATH DUNGEON STARTED');

        // Apply Custom Settings from TestEngine
        const config = this.testEngine.config;

        // Difficulty & Operators
        if (config.difficulty) {
            this.difficultyManager.setLevel(config.difficulty);
        }
        if (config.operators) {
            this.difficultyManager.setCustomOperators(config.operators);
        }

        // Map Generation
        const mapType = Object.values(MAP_TYPES).find(t => t.id === config.mapType) || MAP_TYPES.BASIC_CAVE;

        // Init Game World
        this.dungeonManager.generate(
            mapType,
            config.mapSize ? { width: config.mapSize, height: config.mapSize } : null,
            config.staticRoomId // New parameter from test config
        );

        const startPos = this.dungeonManager.getDungeonData().playerStart;
        const playerId = this.playerManager.createPlayer(startPos);
        this.blockSelectSystem.setPlayer(playerId, this.mathGameLogic.mathEntityId);

        this.isoRenderSystem.setFollowTarget(playerId);
        this.enemySystem.setPlayer(playerId);
        this.stompAttackSystem.setPlayer(playerId);

        // Init Math
        this.mathGameLogic.initialize((strategy) => {
            return MathGameLogic.getAvailableNumbersByStrategy(this.entityManager, this.playerManager.getPlayerId(), strategy);
        });

        // Push initial difficulty to MathComponent
        const diffConfig = this.difficultyManager.getCurrentConfig();
        const mathComp = this.mathGameLogic.getMathComponent();
        if (mathComp) {
            mathComp.setDifficultyConfig(diffConfig);
        } else {
            console.error("FATAL: MathComponent not found after initialization");
        }

        this.hudManager.create();
        this.missionManager.generateMissions(3);

        this.game.start();

        this.startEnemySpawnSequence();

        this._exposeDebug();

        // Check for UI Overlays in Static Room Config
        if (config.staticRoomId) {
            // We need to fetch the config again or access it from dungeonData?
            // Accessing from STATIC_ROOMS directly is cleanest if we import it, 
            // but easier to check dungeonData which we just populated?
            // Actually currently dungeonData doesn't store the full config object, just what Generator returned.
            // But generator passes through 'staticEntities'. 
            // Let's import STATIC_ROOMS here or Pass 'config' prop through DungeonManager.
            // Simplest: Check config.staticRoomId string.
            if (config.staticRoomId === 'boss_test_arena') {
                this.bossSpawnerUI.show();
            }
        }

        console.log('✅ Ready!');
    }

    async startEnemySpawnSequence() {
        console.log("🎬 Starting Enemy Spawn Sequence...");
        const dData = this.dungeonManager.getDungeonData();

        // === STATIC ENTITY HANDLING ===
        if (dData.staticEntities) {
            console.log("Creating Static Entities...", dData.staticEntities);
            for (const ent of dData.staticEntities) {
                if (ent.type === 'enemy') {
                    // Spawn Enemy
                    // await this._wait(200); // Small delay for effect?
                    this.enemyFactory.createEnemy(ent.x, ent.y, 1, ent.variant);
                }
                else if (ent.type === 'interactive' && ent.variant === 'finish_tile') {
                    // Manually create finish tile if not handled by manager (Manager usually does procedural placement)
                    const entityId = this.entityManager.createEntity();
                    this.entityManager.addComponent(entityId, new IsoPositionComponent(ent.x, ent.y, 0));
                    this.entityManager.addComponent(entityId, new FinishTileComponent());
                }
            }

            // Should we skip procedural spawn?
            // If static entities existed, assume we don't want random spawns unless specified?
            // For now, if we have static enemies, we SKIP the random spawn sequence below.
            const hasStaticEnemies = dData.staticEntities.some(e => e.type === 'enemy');

            // Always start timer
            this.levelTimerSystem.start();

            if (hasStaticEnemies) return;
        }

        const startPos = dData.playerStart;
        const walkable = [];

        // Collect all valid walkable positions
        for (let y = 0; y < dData.height; y++) {
            for (let x = 0; x < dData.width; x++) {
                if (dData.map[y][x] === 1) {
                    // Exclude player start position
                    if (x !== startPos.x || y !== startPos.y) {
                        walkable.push({ x, y });
                    }
                }
            }
        }

        const enemiesToSpawn = [];
        const spawnCount = 3; // Desired number of enemies

        // Filter out positions too close to player (optional, but good for gameplay)
        // Let's just pick random ones for now, maybe ensure they aren't unique.
        for (let i = 0; i < spawnCount && walkable.length > 0; i++) {
            const idx = Math.floor(Math.random() * walkable.length);
            enemiesToSpawn.push(walkable[idx]);
            // Remove to avoid duplicates
            walkable.splice(idx, 1);
        }

        const playerId = this.playerManager.getPlayerId();
        await this._wait(500);
        for (const [i, pos] of enemiesToSpawn.entries()) {
            const camTargetId = this._createCameraTarget(pos.x, pos.y);
            this.isoRenderSystem.setFollowTarget(camTargetId, false);
            await this._wait(800);
            await this._wait(800);

            // TEST NEW ENEMIES
            let type = 'SLIME';
            if (i === 0) type = 'MINION_EXPLOSIVE';
            if (i === 1) type = 'CAPTAIN_RANGED';
            if (i === 2) type = 'BOSS_SUMMONER';

            this.enemyFactory.createEnemy(pos.x, pos.y, 1, type);
            await this._wait(600);
            this.entityManager.destroyEntity(camTargetId);
        }
        this.isoRenderSystem.setFollowTarget(playerId, false);

        // START TIMER HERE
        this.levelTimerSystem.start();

        await this._wait(500);
    }

    _createCameraTarget(x, y) {
        const id = this.entityManager.createEntity();
        const isoPos = new IsoPositionComponent(x, y);
        this.entityManager.addComponent(id, isoPos);
        return id;
    }

    _wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    setupEvents() {
        // Render Loop
        EventBus.on('game:render', (canvasManager) => {
            const ctx = canvasManager.ctx;
            this.dungeonRenderer.render(ctx, this.playerManager, this.mathGameLogic);
            this.playerRenderer.renderCursor(ctx, this.playerManager);
            this.rangeRenderer.render(ctx, this.playerManager);
            this.finishTileRenderer.render(ctx); // Render finish tile
            this.enemyRenderer.render(canvasManager);
            this.teleportSystem.render(ctx, this.isoRenderSystem, this.playerManager.getPlayerId());
            this.stompAttackSystem.render(ctx, this.isoRenderSystem);
            this.hudManager.update();
        });

        // Update Loop
        EventBus.on('game:update', (dt) => {
            this.testEngine.update(dt);
            this.teleportSystem.update(dt, this.playerManager.getPlayerId());
            this.stompAttackSystem.update(dt);
            this.levelTimerSystem.update(dt);
            this.enemyRenderer.update(dt);
            this.finishTileRenderer.update(dt);
        });

        // Config Changes
        EventBus.on('config:changed', ({ key, value }) => {
            const playerRange = this.playerManager.getRange();
            const mathComp = this.mathGameLogic.getMathComponent();
            switch (key) {
                case 'rangeRadius': if (playerRange) playerRange.setRadius(value); break;
                case 'rangePattern': if (playerRange) playerRange.setPattern(value); break;
                case 'timeLimit': if (mathComp) mathComp.timeLimit = value; break;
            }
        });

        // Math Events
        EventBus.on('math:timeout', () => {
            const math = this.mathGameLogic.getMathComponent();
            if (math) {
                math.skippedCount++;
                math.generateNew();
            }
        });

        // Selection Events
        EventBus.on('selection:started', ({ candidates, initialSelection }) => {
            this.dungeonRenderer.setSelectionCandidates(candidates);
            if (initialSelection) {
                this.dungeonRenderer.setActiveCandidate(initialSelection);
            }
            this.dialController.closeDial();
        });

        EventBus.on('selection:changed', ({ entityId }) => {
            this.dungeonRenderer.setActiveCandidate(entityId);
        });

        EventBus.on('selection:ended', () => {
            this.dungeonRenderer.clearSelectionCandidates();
        });

        // === COMBAT ===
        EventBus.on('player:damage', ({ amount, source, type }) => {
            console.log(`💔 Player takes ${amount} damage from ${type}!`);

            // Apply Damage to Health Component (use actual amount from enemy)
            const damageTaken = this.playerManager.takeDamage(amount);

            document.body.classList.remove('shake-screen');
            void document.body.offsetWidth;
            document.body.classList.add('shake-screen');

            const flash = document.getElementById('flash-overlay');
            if (flash) {
                flash.style.backgroundColor = 'rgba(255, 0, 0, 0.4)';
                flash.classList.remove('flash');
                void flash.offsetWidth;
                flash.classList.add('flash');
                setTimeout(() => { flash.style.backgroundColor = ''; }, 300);
            }
            VisualEffects.showToast(`-${damageTaken} HP`, 'error');
            this.hudManager.refresh();

            // Check Death
            if (this.playerManager.isDead()) {
                this._handleGameOver();
            }
        });

        // === HP GROWTH EVENT ===
        EventBus.on('player:hp_growth', ({ newMax }) => {
            console.log(`💚 HP GROWTH EVENT! New Max: ${newMax}`);

            // Trigger HP container animation
            const hpContainer = document.getElementById('player-health');
            if (hpContainer) {
                hpContainer.classList.remove('growing');
                void hpContainer.offsetWidth;
                hpContainer.classList.add('growing');
                setTimeout(() => hpContainer.classList.remove('growing'), 500);
            }

            // Flash green
            const flash = document.getElementById('flash-overlay');
            if (flash) {
                flash.style.backgroundColor = 'rgba(0, 255, 136, 0.3)';
                flash.classList.remove('flash');
                void flash.offsetWidth;
                flash.classList.add('flash');
                setTimeout(() => { flash.style.backgroundColor = ''; }, 300);
            }

            VisualEffects.showToast(`💚 +HP MAX! ${newMax}`, 'success');
            this.hudManager.refresh();
        });

        EventBus.on('combat:enemy_attack', ({ enemyId, damage }) => {
            console.log(`⚔️ Enemy ${enemyId} attack animation triggered`);
        });

        EventBus.on('enemy:wake', ({ enemyId }) => {
            console.log(`👁️ Enemy ${enemyId} detected player!`);
        });

        // === NEW ENEMY MECHANICS ===
        EventBus.on('boss:action', ({ type, bossId, x, y }) => {
            if (type === 'summon') {
                this._bossSummonMinion(bossId);
            }
            if (type === 'void_trail') {
                this._createVoidTrail(x, y);
            }
        });

        EventBus.on('enemy:action', ({ type, x, y, ownerId }) => {
            if (type === 'plant_bomb') {
                this._createBomb(x, y);
            }
        });

        EventBus.on('enemy:attempt_move', ({ entityId, x, y, canBreakWalls }) => {
            if (canBreakWalls) {
                this._handleWallBreak(entityId, x, y);
            }
        });

        EventBus.on('enemy:web_trap', ({ number }) => {
            console.log(`🕸️ Caterpillar Web Tramp on ${number}`);
            this.mathGameLogic.disableNumber(number);
            // Verify: Clear disabled at start of turn? 
            // We should ensure it clears eventually, but for now this sets it.
            // Force Render update to show webs
            this.dungeonRenderer.render(this.game.canvas.ctx, this.playerManager);
        });
    }

    _createVoidTrail(x, y) {
        // Spawn a static hazard (using a stationary slime for now)
        // Ideally we'd have a 'Hazard' entity type
        console.log(`🌌 Void Trail left at ${x},${y}`);
        // Chance to spawn a mine
        if (Math.random() < 0.5) {
            this.enemyFactory.createEnemy(x, y, 1, 'MINION_EXPLOSIVE');
        }
    }

    _createBomb(x, y) {
        console.log(`💣 Bomb planted at ${x},${y}`);
        // Create Bomb Entity
        // We need a visual representation. Maybe reuse a sprite or create a new one?
        // Using 'MINION_EXPLOSIVE' sprite as placeholder but static? Or a new 'BOMB' variant?
        // Let's assume EnemyFactory can create a 'PROP_BOMB' or we manually create it here.

        const bombId = this.entityManager.createEntity();
        this.entityManager.addComponent(bombId, new IsoPositionComponent(x, y, 0));
        // Add minimal sprite (maybe reuse something or a simple colored block)
        // Using 'SLIME' but Red and Small as placeholder for Bomb
        // Or wait, we should have a prop system.
        // For MVP, using a visual marker.

        VisualEffects.createFloatingText({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) }, "💣", {
            // Hacky way to show text on grid? No, FloatingText needs element.
            // Better: Dispatch event for Renderer to draw logic?
            // Or add a temporary "Enemy" that looks like a bomb.
        });

        // Let's actually spawn a "Static Enemy" that acts as a bomb using existing system?
        // But Bomb needs to TICK.
        // We need a BombSystem or handle in GameController update.
        // Let's add BombComponent and handle it.
    }

    _handleWallBreak(entityId, x, y) {
        const dData = this.dungeonManager.getDungeonData();
        if (x >= 0 && x < dData.width && y >= 0 && y < dData.height) {
            if (dData.map[y][x] === 0) { // If Wall
                console.log(`🔨 Juggernaut breaks wall at ${x},${y}`);
                dData.map[y][x] = 1; // Turn to floor
                VisualEffects.showToast("CRASH!", "error");
                this.dungeonRenderer.render(this.game.canvas.ctx, this.playerManager); // Force re-render

                // Allow enemy to move into it immediately?
                // EnemySystem has likely already passed the opportunity for this frame, 
                // but next frame it will see a floor and move.
            }
        }
    }

    _bossSummonMinion(bossId) {
        // Find empty adjacent tile
        const bossPos = this.entityManager.getComponent(bossId, 'IsoPosition');
        if (!bossPos) return;

        const adjacent = [
            { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }
        ];

        // Shuffle to be random
        adjacent.sort(() => Math.random() - 0.5);

        for (const offset of adjacent) {
            const tx = bossPos.gridX + offset.x;
            const ty = bossPos.gridY + offset.y;

            // Allow if walkable (simple 1 check, assuming floor is 1)
            const mapData = this.dungeonManager.getDungeonData();
            if (tx >= 0 && tx < mapData.width && ty >= 0 && ty < mapData.height) {
                if (mapData.map[ty][tx] === 1) {
                    // Check if occupied by another enemy
                    // (Skipping strict check for fun loop, but ideally check)

                    console.log(`😈 Boss monitors summoning at ${tx},${ty}`);
                    // Trigger visual effect?
                    this.enemyFactory.createEnemy(tx, ty, 1, 'MINION_EXPLOSIVE'); // Summon CHISPA
                    VisualEffects.showToast("¡ESBIRROS!", "warning");
                    break; // Summon only 1
                }
            }
        }
    }

    async handleInput(number, element, options = {}) {
        // 1. Detectar si el click fue en un enemigo (Attack)
        if (element && element.classList && element.classList.contains('enemy-sprite')) { // Handle raw elements check if legacy
            const enemyId = parseInt(element.dataset.enemyId);
            this._handleEnemyInteraction(enemyId);
            return;
        }

        // 2. Click en Tile (Move + Eat)
        if (options.isEnemy) {
            this._handleEnemyInteraction(options.enemyId);
            return;
        }

        const hasCoords = element && element.dataset && element.dataset.x !== undefined;
        let tx = hasCoords ? parseInt(element.dataset.x) : NaN;
        let ty = hasCoords ? parseInt(element.dataset.y) : NaN;

        // Abstract Input Handling
        if ((isNaN(tx) || isNaN(ty)) && typeof number === 'number') {

            // === CHECK DISABLED (WEB DICE) ===
            if (this.mathGameLogic.isNumberDisabled(number)) {
                VisualEffects.showToast("¡Atrapado en seda!", "error");
                SoundManager.play('blocked'); // Assuming sound exists or ignores
                return;
            }

            // === VALIDATE EQUATION ANSWER FIRST ===
            const math = this.mathGameLogic.getMathComponent();

            if (!math || math.selectedIndex === -1) {
                VisualEffects.showToast("Selecciona una ecuación primero", "warning");
                return;
            }

            const selectedEq = math.equations[math.selectedIndex];
            if (!selectedEq || selectedEq.result !== number) {
                // WRONG ANSWER - PENALTY TURN
                VisualEffects.showToast("¡Turno Perdido!", "error");
                math.wrongCount++;
                math.combo = 0;
                math.multiplier = 1;
                math.regenerateEquation(math.selectedIndex);
                this.hudManager.refresh();

                // Trigger Cinematic Enemy Turn
                await this.enemySystem.doTurn(true);
                this.bombSystem.doTurn();
                return;
            }

            // CORRECT ANSWER - proceed with tile selection
            const rangeComp = this.playerManager.getRange();
            const playerPos = this.playerManager.getPosition();
            const candidates = this.dungeonManager.findAllBlocksWithNumber(number, playerPos, rangeComp);

            if (candidates.length > 0) {
                this.blockSelectSystem.enableSelectionMode(candidates, (selectedBlock) => {
                    this._performManaMovement({ x: selectedBlock.blockPos.gridX, y: selectedBlock.blockPos.gridY }, number, null);
                });
            } else if (options.fromDial) {
                VisualEffects.showToast(`No ${number}s in range!`, "warning");
                console.warn(`Search for ${number} failed. Range:`, rangeComp ? rangeComp.radius : 'N/A', "Pos:", playerPos);
            }
            return;
        }

        if (isNaN(tx) || isNaN(ty)) return;

        // Verify Range using RangeComponent
        const rangeComp = this.playerManager.getRange();
        const playerPos = this.playerManager.getPosition();

        let inRange = false;

        if (rangeComp && playerPos) {
            inRange = rangeComp.isInRange(playerPos.gridX, playerPos.gridY, playerPos.gridZ || 0, tx, ty, 0);
        } else {
            // Fallback if no range component
            const dist = Math.sqrt(Math.pow(tx - playerPos.gridX, 2) + Math.pow(ty - playerPos.gridY, 2));
            inRange = dist <= 1.5;
        }

        if (inRange) {
            // Pass numberVal correctly
            this._performManaMovement({ x: tx, y: ty }, number, element);
        } else {
            VisualEffects.showToast("Too Far!", "warning");
        }
    }

    // === LEVEL COMPLETION ===
    nextLevel() {
        // Increase difficulty properly or map size
        console.log("➡️ Loading Next Level...");
        this.dungeonManager.generate(null, null); // Regenerate same map type/size for now
        this._respawnPlayer();
    }

    restartLevel() {
        console.log("↺ Restarting Level...");
        // Keep current map/dungeon but reset player? Or regenerate? 
        // Usually restart means try again same seed? For now simple regen
        this.dungeonManager.generate(null, null);
        this._respawnPlayer();
    }

    _respawnPlayer() {
        const startPos = this.dungeonManager.getDungeonData().playerStart;

        // Reset Player
        this.playerManager.resetState(startPos); // Assume this exists or we need to impl

        // If resetState doesn't exist, we might need to recreate player:
        // But playerManager keeps persistent stats? 
        // Let's just teleport and reset charge for now if resetState is missing
        if (this.playerManager.resetState) {
            this.playerManager.resetState(startPos);
        } else {
            this.teleportSystem.teleportTo(this.playerManager.getPlayerId(), startPos);
            // Reset charge? Maybe keeps charge between levels? 
            // Let's keep it for fun.
        }

        // Reset Systems
        this.entityManager.destroyAll('EnemyComponent'); // Clear enemies
        this.startEnemySpawnSequence();
        this.mathGameLogic.getMathComponent().generateNew(); // New equations
        this.hudManager.refresh();
    }

    async _performManaMovement(targetPos, numberVal, element) {
        // Ensure selection mode is closed if we move
        this.blockSelectSystem.disableSelectionMode();

        // 1. Mover Jugador
        this.teleportSystem.teleportTo(this.playerManager.getPlayerId(), targetPos);

        // === CHECK LEVEL COMPLETE ===
        if (this._checkLevelComplete(targetPos)) {
            return;
        }

        // 2. Consumir Numero (EAT)
        this.playerManager.addCharge(numberVal);

        // === STOMP ATTACK CHECK ===
        const stompResult = this._checkStompTarget(targetPos);
        if (stompResult) {
            // Damage = tile value (numberVal) * multiplier (2x for critical stomp)
            const baseDamage = numberVal;
            const damage = baseDamage * stompResult.multiplier;

            this.stompAttackSystem.triggerStomp(
                stompResult.enemyId,
                damage,
                stompResult.isCritical,
                targetPos
            );

            // Consume the tile value from charge (attack uses what you collected)
            this.playerManager.consumeCharge(baseDamage);
            console.log(`⚔️ Stomp attack! Damage: ${damage} (${baseDamage} x ${stompResult.multiplier})`);
        }

        // Track bonus status (declared outside try for scope visibility)
        let isBonus = false;

        // === MATH BONUS CHECK ===
        try {
            const math = this.mathGameLogic.getMathComponent();

            if (math && math.selectedIndex !== -1) {
                // Ensure equations array exists and index is valid
                if (math.equations && math.equations[math.selectedIndex]) {
                    const eq = math.equations[math.selectedIndex];

                    // Check answer (using loose equality for safety)
                    if (eq && eq.result == numberVal) {
                        // BONUS!
                        isBonus = true;
                        VisualEffects.showToast("⚡ BONUS CHARGE!", "success");

                        // Add extra charge
                        const bonus = 5;
                        this.playerManager.addCharge(bonus);

                        // Resolve Equation
                        // Ensure tryMatch exists before calling
                        if (typeof math.tryMatch === 'function') {
                            math.tryMatch(numberVal);
                        } else {
                            console.warn("MathComponent.tryMatch is missing!");
                            // Fallback manual cleanup if method missing
                            math.equations[math.selectedIndex] = math.generateEquation();
                            math.selectedIndex = -1;
                        }

                        EventBus.emit('math:correct');
                    }
                }
            }
        } catch (err) {
            console.error("Error in Math Bonus Check:", err);
            // Non-fatal, continue gameplay
        }

        // 3. Visual Feedback
        if (element) {
            const label = isBonus ? `+${numberVal} (+5)` : `+${numberVal}`;
            const color = isBonus ? '#ffff00' : '#00ffcc';
            // If element is a pure object mock from BlockSelectSystem, it might not have visual methods?
            // Assuming element is a DOM node OR BlockSelectSystem needs to handle visuals?
            // BlockSelectSystem handles creating visuals? No, it calls this.
            // If 'element' is valid DOM node:
            if (element.textContent !== undefined) {
                VisualEffects.createFloatingText(element, label, { color: color, fontSize: '20px' });
                element.textContent = '';
                element.classList.add('consumed');
            }
        }

        this.hudManager.refresh();

        // 4. Enemy Turn
        await this.enemySystem.doTurn(false);
        this.bombSystem.doTurn();
    }

    _handleEnemyInteraction(enemyId) {
        const combat = this.entityManager.getComponent(enemyId, 'CombatComponent');
        if (!combat) return;

        // ATTACK LOGIC
        const charge = this.playerManager.accumulatedCharge;

        if (charge > 0) {
            // === RO STYLE GAME FEEL ===

            // 1. Hit Freeze (Both entities pause)
            // Player pause handle via some global or just simple time delay in updates? 
            // For now, let's just pause Enemy logic via Component.
            combat.freezeTimer = 0.08; // 80ms Freeze

            // 2. Knockback Calculation (Visual Only)
            // Calculate direction from player to enemy
            const pPos = this.playerManager.getPosition();
            const ePos = this.entityManager.getComponent(enemyId, 'IsoPosition');
            if (pPos && ePos) {
                const dy = ePos.gridY - pPos.gridY;
                const dx = ePos.gridX - pPos.gridX;
                // Simple nudge in direction
                combat.knockbackX = dx * 10;
                combat.knockbackY = dy * 10;
                combat.knockbackTimer = 0.2; // Return in 200ms
            }

            // Deal Damage
            const dead = combat.takeDamage(charge);

            // 3. Particles & Shake
            // VisualEffects.triggerShatterEffect(); // Maybe too strong for every hit?
            VisualEffects.createHitParticles(
                // Need screen coords... rough approx or get from renderer?
                // Hack: We don't have screen coords here easily without querying renderer.
                // Let's dispatch event or use simple center screen if focused?
                // Actually VisualEffects.createHitParticles needs screen X/Y. 
                // We'll skip precise particles here or use a helper that projects.
                // Let's emit an event that Renderer listens to if we want precision, 
                // OR just assume camera is centered on player roughly?
                // Let's use Floating Text logic which finds element? No element passed here.
                // We'll emit event.
            );

            // Emit precise event for particles
            EventBus.emit('combat:hit_visuals', { entityId, damage: charge, isCritical: charge > 5 });

            // Stats Update
            EventBus.emit('combat:damage_dealt', { damage: charge, target: enemyId });

            // Consume Charge
            const usedCharge = this.playerManager.resetCharge();
            this.hudManager.refresh();

            if (dead) {
                console.log("ENEMY DEFEATED!");
                EventBus.emit('enemy:death', { enemyId });

                // CHECK DEATH RATTLES (Explosion)
                const enemyComp = this.entityManager.getComponent(enemyId, 'EnemyComponent');
                if (enemyComp && enemyComp.variant && enemyComp.variant.special === 'explode_on_death') {
                    this._triggerEnemyExplosion(enemyId);
                }

                this.entityManager.removeEntity(enemyId);
            } else {
                // VisualEffects.showToast(`Hit: ${charge}`, 'success'); // Replaced by Floating Text
            }

            this.enemySystem.doTurn();

        } else {
            VisualEffects.showToast("No Charge!", "error");
        }
    }

    regenerateEquations() {
        const math = this.mathGameLogic.getMathComponent();
        if (math) math.generateNew();
    }

    /**
     * Verifica si hay enemigos en la posición de destino o adyacentes
     * @param {Object} targetPos - Posición {x, y} donde aterriza el jugador
     * @returns {Object|null} - { enemyId, multiplier, isCritical } o null
     */
    _checkStompTarget(targetPos) {
        const enemies = this.entityManager.query('EnemyComponent', 'IsoPosition');

        const tx = targetPos.x ?? targetPos.gridX;
        const ty = targetPos.y ?? targetPos.gridY;

        // Primero verificar si caímos directamente sobre un enemigo (CRITICAL)
        for (const enemyId of enemies) {
            const pos = this.entityManager.getComponent(enemyId, 'IsoPosition');
            if (pos && pos.gridX === tx && pos.gridY === ty) {
                return {
                    enemyId,
                    multiplier: 2.0,
                    isCritical: true
                };
            }
        }

        // Luego verificar casillas adyacentes (8 direcciones)
        const adjacentOffsets = [
            { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
            { x: -1, y: 0 }, { x: 1, y: 0 },
            { x: -1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 1 }
        ];

        for (const enemyId of enemies) {
            const pos = this.entityManager.getComponent(enemyId, 'IsoPosition');
            if (!pos) continue;

            for (const offset of adjacentOffsets) {
                if (pos.gridX === tx + offset.x && pos.gridY === ty + offset.y) {
                    return {
                        enemyId,
                        multiplier: 1.0,
                        isCritical: false
                    };
                }
            }
        }

        return null;
    }

    _checkLevelComplete(pos) {
        const finishTiles = this.entityManager.query('FinishTile', 'IsoPosition');
        for (const entityId of finishTiles) {
            const fPos = this.entityManager.getComponent(entityId, 'IsoPosition');
            if (fPos.gridX === pos.x && fPos.gridY === pos.y) {

                // STOP TIMER
                const stats = this.levelTimerSystem.stop();
                console.log("🏆 LEVEL COMPLETE!", stats);

                // Add bonus score etc
                stats.score = this.playerManager.accumulatedCharge * 100; // Example

                this.levelCompleteModal.show(stats);
                VisualEffects.triggerConfetti(); // Assuming we have this or similar
                return true;
            }
        }
        return false;
    }

    _exposeDebug() {
        window.DEBUG = {
            gameController: this,
            game: this.game,
            canvas: this.canvas,
            entityManager: this.entityManager,
            testEngine: this.testEngine,
            dungeonData: this.dungeonManager.getDungeonData(),
            SoundManager,
            WavExporter
        };
    }

    _triggerEnemyExplosion(enemyId) {
        const pos = this.entityManager.getComponent(enemyId, 'IsoPosition');
        if (!pos) return;

        console.log("💥 CHISPA EXPLOSION!");
        VisualEffects.showToast("¡EXPLOSIÓN!", "error");

        // Visual effect at pos
        // TODO: Add proper particle effect

        // Damage Player if close
        const playerPos = this.playerManager.getPosition();
        const dist = Math.abs(pos.gridX - playerPos.gridX) + Math.abs(pos.gridY - playerPos.gridY);

        if (dist <= 1.5) {
            const dmg = 20; // Big damage
            EventBus.emit('player:damage', { amount: dmg, source: enemyId, type: 'explosion' });
            this.playerManager.removeCharge(dmg); // Lose charge too?
        }
    }

    _handleGameOver() {
        console.log("☠ GAME OVER");
        VisualEffects.showToast("💀 GAME OVER", "error");
        setTimeout(() => {
            alert("Game Over! Try Again.");
            window.location.reload();
        }, 1000);
    }
}
