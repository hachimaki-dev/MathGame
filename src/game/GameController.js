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
import TeleportSystem from '../animation/TeleportSystem.js';
import HUDManager from '../ui/HUDManager.js';
import RadialDialController from '../ui/RadialDialController.js';
import VisualEffects from '../ui/VisualEffects.js';

// Rendering
import DungeonRenderer from '../rendering/DungeonRenderer.js';
import PlayerRenderer from '../rendering/PlayerRenderer.js';
import RangeRenderer from '../rendering/RangeRenderer.js';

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

        this.game.addSystem(this.mathSystem);
        this.game.addSystem(this.isoRenderSystem);

        // Subsystems
        this.dungeonManager = new DungeonManager(this.entityManager);
        this.playerManager = new PlayerManager(this.entityManager, this.testEngine);
        this.mathGameLogic = new MathGameLogic(this.entityManager);
        this.teleportSystem = new TeleportSystem(this.entityManager);

        // UI
        this.dialController = new RadialDialController(this.mathGameLogic);
        this.hudManager = new HUDManager(this.entityManager, this.mathGameLogic, this.dialController);

        // Renderers
        this.dungeonRenderer = new DungeonRenderer(this.entityManager, this.dungeonManager, this.isoRenderSystem, this.testEngine);
        this.playerRenderer = new PlayerRenderer(this.isoRenderSystem, this.testEngine);
        this.rangeRenderer = new RangeRenderer(this.isoRenderSystem);

        // Bindings
        this.handleInput = this.handleInput.bind(this);

        // Expose global hook for Dial callback
        window.gameController = this;

        this.setupEvents();
    }

    start() {
        console.log('🏰 MATH DUNGEON STARTED');

        // Init Game World
        this.dungeonManager.generate();

        const startPos = this.dungeonManager.getDungeonData().playerStart;
        const playerId = this.playerManager.createPlayer(startPos);

        this.isoRenderSystem.setFollowTarget(playerId);

        // Init Math
        this.mathGameLogic.initialize((playerIdArg) => {
            // Wrapper to provide correct args to static helper if needed
            // Actually, the main.js passed `getAvailableNumbersInRange`.
            // We can use the static method from MathGameLogic
            return MathGameLogic.getAvailableNumbersInRange(this.entityManager, this.playerManager.getPlayerId());
        });

        this.hudManager.create();

        this.game.start();

        this._exposeDebug();
        console.log('✅ Ready!');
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

            // Render FX
            this.teleportSystem.render(ctx, this.isoRenderSystem, this.playerManager.getPlayerId());

            // Update UI overlay
            this.hudManager.update();
        });

        // Update Loop
        EventBus.on('game:update', (dt) => {
            this.testEngine.update(dt);
            this.teleportSystem.update(dt, this.playerManager.getPlayerId());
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
    }

    // Bridge Logic (Input -> Game Action)
    handleInput(number, element, options = {}) {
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
                flash.classList.add('flash'); // Typo fix: was 'flask' in main.js check? No, classList.add('flask') - wait main.js said remove 'flask' add 'flask'?
                // main.js line 957: flash.classList.remove('flask'); ... add('flask');  <- Typo in original code likely intended 'flash'.
                // I will use 'flash'.
            }
        }

        // Teleport
        const targetPos = this.dungeonManager.findClosestBlockWithNumber(
            number,
            this.playerManager.getPosition(),
            this.playerManager.getRange()
        );

        if (targetPos) {
            this.teleportSystem.teleportTo(this.playerManager.getPlayerId(), targetPos);
        }

        // Sound Events
        if (result.combo > 1) EventBus.emit('combo:up');
        if (result.multiplier > 1 && (result.combo === 5 || result.combo === 10)) EventBus.emit('combo:multiplier');

        this.hudManager.refresh();
        EventBus.emit('math:correct');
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
}
