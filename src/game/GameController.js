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
import BlockSelectSystem from '../systems/BlockSelectSystem.js';
import HUDManager from '../ui/HUDManager.js';
import RadialDialController from '../ui/RadialDialController.js';
import VisualEffects from '../ui/VisualEffects.js';
import MissionManager from './MissionManager.js';

// Rendering
import DungeonRenderer from '../rendering/DungeonRenderer.js';
import PlayerRenderer from '../rendering/PlayerRenderer.js';

import RangeRenderer from '../rendering/RangeRenderer.js';
import EnemyRenderer from '../rendering/EnemyRenderer.js';



import EnemySystem from '../systems/EnemySystem.js';
import EnemyFactory from '../game/EnemyFactory.js';
import IsoPositionComponent from '../components/IsoPositionComponent.js';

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

        this.game.addSystem(this.mathSystem);
        this.game.addSystem(this.enemySystem);
        this.game.addSystem(this.isoRenderSystem);

        // Subsystems
        this.dungeonManager = new DungeonManager(this.entityManager);
        this.playerManager = new PlayerManager(this.entityManager, this.testEngine);
        this.mathGameLogic = new MathGameLogic(this.entityManager);
        this.teleportSystem = new TeleportSystem(this.entityManager);
        this.difficultyManager = new DifficultyManager();
        this.missionManager = new MissionManager(this.entityManager);

        this.blockSelectSystem = new BlockSelectSystem(this.entityManager, this.canvas.canvas, this.isoRenderSystem);

        this.enemyFactory = new EnemyFactory(this.entityManager);

        // UI
        this.dialController = new RadialDialController(this.mathGameLogic);
        this.hudManager = new HUDManager(this.entityManager, this.mathGameLogic, this.dialController);

        // Renderers
        this.dungeonRenderer = new DungeonRenderer(this.entityManager, this.dungeonManager, this.isoRenderSystem, this.testEngine);
        this.playerRenderer = new PlayerRenderer(this.isoRenderSystem, this.testEngine);

        this.rangeRenderer = new RangeRenderer(this.isoRenderSystem);
        this.enemyRenderer = new EnemyRenderer(this.entityManager, this.canvas, this.isoRenderSystem);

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
            // Also enable negative results if operators implies complexity? 
            // Actually DifficultyManager.getCurrentConfig() merges operators into the tier config.
            // But 'allowNegativeResults' is tier based. 
            // If user selects 'sub' at level 1, they might want negatives?
            // For now, respect tier's allowNegativeResults, but use custom operators.
        }



        // Map Generation
        const mapType = Object.values(MAP_TYPES).find(t => t.id === config.mapType) || MAP_TYPES.BASIC_CAVE;

        // Init Game World
        this.dungeonManager.generate(
            mapType,
            config.mapSize ? { width: config.mapSize, height: config.mapSize } : null
        );

        const startPos = this.dungeonManager.getDungeonData().playerStart;
        const playerId = this.playerManager.createPlayer(startPos);
        this.blockSelectSystem.setPlayer(playerId, this.mathGameLogic.mathEntityId);

        this.isoRenderSystem.setFollowTarget(playerId);
        this.enemySystem.setPlayer(playerId);

        // Init Math
        this.mathGameLogic.initialize((strategy) => {
            return MathGameLogic.getAvailableNumbersByStrategy(this.entityManager, this.playerManager.getPlayerId(), strategy);
        });

        // Push initial difficulty to MathComponent (MUST be after initialize)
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

        // Start Cinematic Spawn Sequence instead of immediate play
        this.startEnemySpawnSequence();

        this._exposeDebug();
        console.log('✅ Ready!');
    }

    async startEnemySpawnSequence() {
        console.log("🎬 Starting Enemy Spawn Sequence...");

        // 1. Identify Spawn Candidates
        const dData = this.dungeonManager.getDungeonData();
        const startPos = dData.playerStart;
        const walkable = [];

        // Find adjacent tiles for TEST ENEMY
        const neighbors = [
            { x: startPos.x + 1, y: startPos.y },
            { x: startPos.x - 1, y: startPos.y },
            { x: startPos.x, y: startPos.y + 1 },
            { x: startPos.x, y: startPos.y - 1 }
        ];

        let testSpawnPos = null;
        for (const n of neighbors) {
            if (n.x >= 0 && n.x < dData.width && n.y >= 0 && n.y < dData.height) {
                if (dData.map[n.y][n.x] === 1) { // Walkable
                    // Use first valid neighbor
                    testSpawnPos = n;
                    break;
                }
            }
        }

        // Identify other spawn locations
        for (let y = 0; y < dData.height; y++) {
            for (let x = 0; x < dData.width; x++) {
                if (dData.map[y][x] === 1) {
                    if (x !== startPos.x || y !== startPos.y) {
                        // Don't use test spawn pos for randoms
                        if (!testSpawnPos || (x !== testSpawnPos.x || y !== testSpawnPos.y)) {
                            walkable.push({ x, y });
                        }
                    }
                }
            }
        }

        const enemiesToSpawn = [];

        // FORCING TEST ENEMY
        if (testSpawnPos) {
            console.log("📍 FOUND TEST SPAWN POS:", testSpawnPos);
            enemiesToSpawn.push(testSpawnPos);
        } else {
            console.warn("⚠️ COULD NOT FIND ADJACENT TILE FOR TEST ENEMY!");
        }

        // Add 1 random enemy too
        if (walkable.length > 0) {
            const idx = Math.floor(Math.random() * walkable.length);
            enemiesToSpawn.push(walkable[idx]);
        }

        const playerId = this.playerManager.getPlayerId();

        // Wait a bit before starting
        await this._wait(500);

        for (const pos of enemiesToSpawn) {
            // Create a target for camera
            const camTargetId = this._createCameraTarget(pos.x, pos.y);
            this.isoRenderSystem.setFollowTarget(camTargetId, false); // Smooth pan

            // Wait for camera to pan (approx 800ms)
            await this._wait(800);

            // Spawn Enemy
            const id = this.enemyFactory.createEnemy(pos.x, pos.y, 1);
            console.log(`✨ Spawned Enemy at (${pos.x}, ${pos.y}) -> ID: ${id}`);

            // Wait for spawn animation
            await this._wait(600);

            // Cleanup Target
            this.entityManager.destroyEntity(camTargetId);
        }

        // 4. Return Camera to Player
        this.isoRenderSystem.setFollowTarget(playerId, false); // Smooth pan back to player
        await this._wait(500);

        console.log("🎬 Spawn Sequence Complete");
    }

    _createCameraTarget(x, y) {
        const id = this.entityManager.createEntity();
        // Add IsoPosition so RenderSystem can follow it
        // We do NOT add a Sprite, so it's invisible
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

            // Initialize HUD if not (handled in create already)

            // Render World
            this.dungeonRenderer.render(ctx, this.playerManager);
            this.playerRenderer.renderCursor(ctx, this.playerManager);
            this.rangeRenderer.render(ctx, this.playerManager);
            this.enemyRenderer.render(canvasManager); // Render enemies on top of map

            // Render FX
            this.teleportSystem.render(ctx, this.isoRenderSystem, this.playerManager.getPlayerId());

            // Update UI overlay
            this.hudManager.update();
        });

        // Update Loop
        EventBus.on('game:update', (dt) => {
            this.testEngine.update(dt);
            this.teleportSystem.update(dt, this.playerManager.getPlayerId());
            this.enemyRenderer.update(dt); // Update enemy animations
        });

        // Config Changes
        EventBus.on('config:changed', ({ key, value }) => {
            const playerRange = this.playerManager.getRange();
            const mathComp = this.mathGameLogic.getMathComponent();

            switch (key) {
                case 'rangeRadius':
                    if (playerRange) playerRange.setRadius(value);
                    break;
                case 'rangePattern':
                    if (playerRange) playerRange.setPattern(value);
                    break;
                case 'timeLimit':
                    if (mathComp) mathComp.timeLimit = value;
                    break;
            }
            console.log('⚙️ Config:', key, '=', value);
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
            // GUI removed in favor of gestures
            // this.toggleConfirmButton(true);
            // this.toggleNavButtons(true);
        });

        EventBus.on('selection:changed', ({ entityId }) => {
            this.dungeonRenderer.setActiveCandidate(entityId);
        });

        EventBus.on('selection:ended', () => {
            this.dungeonRenderer.clearSelectionCandidates();
            // this.toggleConfirmButton(false);
            // this.toggleNavButtons(false);
        });
    }

    // Bridge Logic (Input -> Game Action)
    handleInput(number, element, options = {}) {
        // 1. Check Combat Interaction first
        const combatEnemyId = this.enemySystem.getCombatTarget();
        if (combatEnemyId) {
            this._handleCombatInput(number, element, combatEnemyId);
            return;
        }

        const math = this.mathGameLogic.getMathComponent();
        if (!math) return;

        const result = math.tryMatch(number);

        if (result.correct) {
            this._handleCorrectAnswer(number, element, result);
        } else if (math.selectedIndex < 0) {
            // No selection
            const equations = document.querySelectorAll('.equation-card');
            equations.forEach(eq => {
                gsap.to(eq, { x: "+=10", yoyo: true, repeat: 5, duration: 0.05 });
            });
        } else {
            this._handleWrongAnswer(element, result, options);
        }
    }

    _handleCorrectAnswer(number, element, result) {
        const selectedCard = document.querySelector('.equation-card.selected');
        if (selectedCard) {
            VisualEffects.createLaserEffect(element, selectedCard);
        }

        // Screen FX
        document.body.classList.remove('shake-screen');
        void document.body.offsetWidth;
        document.body.classList.add('shake-screen');

        if (result.combo >= 5) {
            const flash = document.getElementById('flash-overlay');
            if (flash) {
                flash.classList.remove('flask');
                void flash.offsetWidth;
                flash.classList.add('flash');
            }
        }

        // Find Target and Distance
        const playerPos = this.playerManager.getPosition();
        const range = this.playerManager.getRange();

        // New logic: Find ALL valid candidates
        const candidates = this.dungeonManager.findAllBlocksWithNumber(number, playerPos, range);

        if (candidates.length === 0) {
            // Should not happen if generation is correct, but safe fallback
            console.warn("No valid targets found for answer", number);
        } else if (candidates.length === 1) {
            // Single target - Auto Teleport
            this._performMovement(candidates[0].blockPos, candidates[0].dist);
        } else {
            // Multiple targets - CHOICE MODE
            VisualEffects.showToast("CHOOSE DESTINATION!", "warning");



            // Enable selection
            this.blockSelectSystem.enableSelectionMode(candidates, (selectedBlock) => {
                this.dungeonRenderer.clearSelectionCandidates();

                // Determine distance for selected block
                const cand = candidates.find(c => c.entityId === selectedBlock.entityId);
                const dist = cand ? cand.dist : 0;
                this._performMovement(selectedBlock.blockPos, dist);
            });
        }
    }

    _performMovement(targetPos, dist) {
        console.log(`🚶 Move Dist: ${dist.toFixed(2)}`);

        // HYBRID MOVEMENT LOGIC
        // 1. ADJACENT (Dist < 2.5): Walk/Hop - Free
        if (dist < 2.5) {
            // TODO: Use a walk animation if available, or fast teleport
            this.teleportSystem.teleportTo(this.playerManager.getPlayerId(), targetPos);
        }
        // 2. NEAR (Dist 2.5 - 5.5): Teleport - Standard
        else if (dist <= 5.5) {
            this.teleportSystem.teleportTo(this.playerManager.getPlayerId(), targetPos);
        }
        // 3. FAR (Dist > 5.5): Long Teleport - Cost
        else {
            this.teleportSystem.teleportTo(this.playerManager.getPlayerId(), targetPos);
            // Penalty cost logic
            const math = this.mathGameLogic.getMathComponent();
            if (math) {
                math.combo = Math.max(0, math.combo - 2); // Cost 2 combo
                EventBus.emit('fx:cost', { amount: 2, label: '-2 COMBO' });
            }
        }

        // Sound Events
        if (result.combo > 1) EventBus.emit('combo:up');
        if (result.multiplier > 1 && (result.combo === 5 || result.combo === 10)) EventBus.emit('combo:multiplier');

        // Check for difficulty increase every 5 combos
        if (this.difficultyManager.checkAndUpdateDifficulty(result.combo)) {
            const newConfig = this.difficultyManager.getCurrentConfig();
            const math = this.mathGameLogic.getMathComponent();
            if (math) {
                math.setDifficultyConfig(newConfig);
            }
            // Regenerate tile numbers if negative results now allowed
            if (newConfig.allowNegativeResults) {
                this.dungeonManager.regenerateTileNumbers(
                    newConfig.resultMin,
                    newConfig.resultMax
                );
            }
        }

        this.hudManager.refresh();
        EventBus.emit('math:correct');

        // Regenerate equations based on new position
        this.regenerateEquations();
    }

    _handleWrongAnswer(element, result, options) {
        // Global FX
        VisualEffects.triggerShatterEffect();

        if (!options.fromDial) {
            element.classList.add('wrong');
            const selectedCard = document.querySelector('.equation-card.selected');
            if (selectedCard) {
                gsap.to(selectedCard, { x: "+=20", backgroundColor: "#ff0055", yoyo: true, repeat: 5, duration: 0.05 });
            }
            setTimeout(() => element.classList.remove('wrong'), 300);
        }

        if (result.combo === 0) EventBus.emit('combo:break');
        EventBus.emit('math:wrong');
    }

    regenerateEquations() {
        const math = this.mathGameLogic.getMathComponent();
        if (math) math.regenerateAllEquations();
        this.hudManager.refresh();
    }

    _handleCombatInput(number, element, enemyId) {
        const combat = this.entityManager.getComponent(enemyId, 'CombatComponent');
        if (!combat || !combat.active) return;

        // Buscar si el número propuesto mata a alguno de la cabeza
        // Check if equation result matches any head number
        const math = this.mathGameLogic.getMathComponent();
        const result = math.tryMatch(number); // Validate equation logic first

        if (result.correct) {
            // Check if result matches any of the enemy's numbers
            const idx = combat.headNumbers.indexOf(result.result); // Using result value

            if (idx !== -1) {
                // HIT!
                combat.headNumbers.splice(idx, 1);

                // FX
                VisualEffects.createLaserEffect(element, { x: window.innerWidth / 2, y: window.innerHeight / 2 }); // Generic center for now
                EventBus.emit('math:correct'); // Play sound
                this.hudManager.refresh(); // Clear input
                this.regenerateEquations();

                // Check Death
                if (combat.headNumbers.length === 0) {
                    // Enemy Defeated
                    console.log("ENEMY DEFEATED!");
                    EventBus.emit('enemy:death', { enemyId });
                    this.entityManager.removeEntity(enemyId);
                    VisualEffects.triggerShatterEffect(); // Good shatter
                    // Bonus?
                }
            } else {
                // Correct Math, but Wrong Target (Enemy doesn't have that number)
                // Penalty? Or just ignore? 
                // For now: Treat as wrong to encourage precision
                this._handleWrongAnswer(element, result, { isCombat: true });
            }
        } else {
            // Wrong Math
            this._handleWrongAnswer(element, result, { isCombat: true });
        }
    }

    _exposeDebug() { // Keeping existing exposeDebug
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
}
