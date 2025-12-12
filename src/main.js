/**
 * Main - Math RPG Dungeon
 * 
 * Dungeon procedural + movimiento por ecuaciones
 */

import EventBus from './core/EventBus.js';
import CanvasManager from './core/Canvas.js';
import Game from './core/Game.js';

// ECS
import EntityManager from './ecs/EntityManager.js';

// Components
import IsoPositionComponent from './components/IsoPositionComponent.js';
import SpriteComponent from './components/SpriteComponent.js';
import NumberBlockComponent from './components/NumberBlockComponent.js';
import MathComponent from './components/MathComponent.js';
import RangeComponent, { RANGE_PATTERNS } from './components/RangeComponent.js';

// Systems
import IsoRenderSystem from './systems/IsoRenderSystem.js';
import MathSystem from './systems/MathSystem.js';
import DungeonGenerator from './systems/DungeonGenerator.js';

// Testing
import TestEngine from './testing/TestEngine.js';

// Rendering
import { getColor } from './rendering/Palette.js';

// ============================================
// Sprite del jugador
// ============================================

const PLAYER_SPRITE = [
    [0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 3, 3, 3, 3, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 4, 3, 3, 4, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 3, 3, 3, 3, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 3, 3, 3, 3, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 4, 3, 3, 4, 4, 4, 4, 3, 3, 4, 0, 0, 0],
    [0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 0, 0, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 0, 0, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 2, 2, 0, 0, 2, 2, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 4, 0, 0, 4, 4, 0, 0, 0, 0, 0],
];

// ============================================
// Estado del juego
// ============================================

const canvas = new CanvasManager('game-canvas', 240, 320);
const game = new Game(canvas);
const entityManager = new EntityManager();

let playerId;
let mathEntityId;
let dungeonData;

// ============================================
// Sistemas
// ============================================

const isoRenderSystem = new IsoRenderSystem(entityManager);
const mathSystem = new MathSystem(entityManager);
const dungeonGenerator = new DungeonGenerator(25, 25);

game.addSystem(mathSystem);
game.addSystem(isoRenderSystem);

const testEngine = new TestEngine();

// ============================================
// Generar dungeon
// ============================================

function generateDungeon() {
    dungeonData = dungeonGenerator.generate();

    // Crear entidades para cada tile del piso
    for (let y = 0; y < dungeonData.height; y++) {
        for (let x = 0; x < dungeonData.width; x++) {
            if (dungeonData.map[y][x] === 1) { // Piso
                // Asignar número aleatorio
                const number = Math.floor(Math.random() * 10);
                const blockId = entityManager.createEntity();
                entityManager.addComponent(blockId, new IsoPositionComponent(x, y, 0));
                entityManager.addComponent(blockId, new NumberBlockComponent(number));
            }
        }
    }

    console.log('🏰 Dungeon generado:', dungeonData.rooms.length, 'habitaciones');
}

// ============================================
// Crear jugador
// ============================================

function createPlayer() {
    playerId = entityManager.createEntity();

    const startPos = dungeonData.playerStart;
    entityManager.addComponent(playerId, new IsoPositionComponent(startPos.x, startPos.y, 0));
    entityManager.addComponent(playerId, new SpriteComponent(PLAYER_SPRITE, -8, -24));
    entityManager.addComponent(playerId, new RangeComponent(testEngine.getConfig('rangeRadius'), testEngine.getConfig('rangePattern')));

    isoRenderSystem.setFollowTarget(playerId);
    console.log('🎭 Jugador en:', startPos.x, startPos.y);
}

// ============================================
// Crear sistema de matemáticas
// ============================================

function createMathEntity() {
    mathEntityId = entityManager.createEntity();
    const math = new MathComponent();
    math.initialize();
    entityManager.addComponent(mathEntityId, math);
}

// ============================================
// Encontrar bloque más cercano
// ============================================

function findClosestBlockWithNumber(number) {
    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
    const playerRange = entityManager.getComponent(playerId, 'Range');
    if (!playerPos || !playerRange) return null;

    const blocks = entityManager.query('NumberBlock', 'IsoPosition');
    let closest = null;
    let closestDist = Infinity;

    for (const blockId of blocks) {
        const blockPos = entityManager.getComponent(blockId, 'IsoPosition');
        const numberBlock = entityManager.getComponent(blockId, 'NumberBlock');

        if (!blockPos || !numberBlock) continue;
        if (numberBlock.number !== number) continue;

        if (!playerRange.isInRange(
            playerPos.gridX, playerPos.gridY, playerPos.gridZ,
            blockPos.gridX, blockPos.gridY, blockPos.gridZ
        )) continue;

        const dx = blockPos.gridX - playerPos.gridX;
        const dy = blockPos.gridY - playerPos.gridY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0 && dist < closestDist) {
            closestDist = dist;
            closest = blockPos;
        }
    }

    return closest;
}

// ============================================
// Seleccionar respuesta
// ============================================

function selectAnswer(number) {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    if (number === math.result) {
        const targetPos = findClosestBlockWithNumber(number);
        if (targetPos) {
            teleportTo(targetPos);
            math.correctCount++;
            math.score += Math.ceil(math.timeRemaining * 10);
        }
        math.generateNew();
        EventBus.emit('math:correct');
    } else {
        math.wrongCount++;
        math.score = Math.max(0, math.score - 50);
        EventBus.emit('math:wrong');
    }
}

// ============================================
// Sistema de Teletransporte con Animación
// ============================================

const teleportState = {
    isAnimating: false,
    phase: 'idle', // 'charging', 'flash', 'arriving'
    timer: 0,
    startPos: null,
    targetPos: null,
    particles: []
};

function teleportTo(targetPos) {
    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
    if (!playerPos || teleportState.isAnimating) return;

    // Iniciar animación
    teleportState.isAnimating = true;
    teleportState.phase = 'charging';
    teleportState.timer = 0;
    teleportState.startPos = { x: playerPos.gridX, y: playerPos.gridY };
    teleportState.targetPos = { x: targetPos.gridX, y: targetPos.gridY };

    // Generar partículas de carga
    teleportState.particles = [];
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        teleportState.particles.push({
            angle: angle,
            dist: 30,
            size: 3 + Math.random() * 2,
            speed: 2 + Math.random()
        });
    }

    EventBus.emit('player:teleport:start');
}

function updateTeleportAnimation(dt) {
    if (!teleportState.isAnimating) return;

    teleportState.timer += dt;
    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');

    switch (teleportState.phase) {
        case 'charging':
            // Partículas convergen (0-0.25s)
            teleportState.particles.forEach(p => {
                p.dist = Math.max(0, p.dist - p.speed * dt * 200);
            });

            if (teleportState.timer >= 0.25) {
                teleportState.phase = 'flash';
                teleportState.timer = 0;
            }
            break;

        case 'flash':
            // Flash y mover al destino (0-0.1s)
            if (teleportState.timer >= 0.05 && playerPos) {
                playerPos.gridX = teleportState.targetPos.x;
                playerPos.gridY = teleportState.targetPos.y;
            }

            if (teleportState.timer >= 0.1) {
                teleportState.phase = 'arriving';
                teleportState.timer = 0;
                // Partículas explotan hacia afuera
                teleportState.particles.forEach(p => {
                    p.dist = 0;
                });
            }
            break;

        case 'arriving':
            // Partículas se expanden (0-0.15s)
            teleportState.particles.forEach(p => {
                p.dist += p.speed * dt * 150;
            });

            if (teleportState.timer >= 0.15) {
                teleportState.isAnimating = false;
                teleportState.phase = 'idle';
                EventBus.emit('player:teleport:end');
            }
            break;
    }
}

function renderTeleportEffect(ctx) {
    if (!teleportState.isAnimating) return;

    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
    if (!playerPos) return;

    // Posición en pantalla
    let screenPos;
    if (teleportState.phase === 'charging') {
        screenPos = isoRenderSystem.gridToScreen(
            teleportState.startPos.x, teleportState.startPos.y, 0
        );
    } else {
        screenPos = isoRenderSystem.gridToScreen(
            teleportState.targetPos.x, teleportState.targetPos.y, 0
        );
    }

    const finalX = screenPos.x + isoRenderSystem.cameraX;
    const finalY = screenPos.y + isoRenderSystem.cameraY;

    // Flash blanco durante fase flash
    if (teleportState.phase === 'flash') {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.8 - teleportState.timer * 8})`;
        ctx.beginPath();
        ctx.arc(finalX, finalY - 10, 30, 0, Math.PI * 2);
        ctx.fill();
    }

    // Partículas
    teleportState.particles.forEach(p => {
        const px = finalX + Math.cos(p.angle) * p.dist;
        const py = finalY - 10 + Math.sin(p.angle) * p.dist * 0.5;

        // Color según fase
        let color;
        if (teleportState.phase === 'charging') {
            color = `rgba(155, 77, 202, ${1 - p.dist / 30})`;
        } else {
            color = `rgba(200, 150, 255, ${1 - p.dist / 50})`;
        }

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
    });

    // Anillo de energía
    if (teleportState.phase === 'charging') {
        const ringRadius = 25 * (1 - teleportState.timer * 4);
        ctx.strokeStyle = `rgba(155, 77, 202, ${teleportState.timer * 4})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(finalX, finalY - 5, ringRadius, ringRadius * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
    }

    if (teleportState.phase === 'arriving') {
        const ringRadius = 5 + teleportState.timer * 200;
        ctx.strokeStyle = `rgba(200, 150, 255, ${0.8 - teleportState.timer * 5})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(finalX, finalY - 5, ringRadius, ringRadius * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
}

// ============================================
// HUD
// ============================================

function createHUD() {
    const container = document.getElementById('game-container');

    const topPanel = document.createElement('div');
    topPanel.id = 'math-hud';
    topPanel.innerHTML = `
        <div class="equation-display">
            <span id="equation">? + ? = ?</span>
        </div>
        <div class="timer-bar">
            <div id="timer-fill"></div>
            <span id="timer-text">30s</span>
        </div>
        <div class="options-row">
            <button class="answer-btn" data-num="0">0</button>
            <button class="answer-btn" data-num="1">1</button>
            <button class="answer-btn" data-num="2">2</button>
            <button class="answer-btn" data-num="3">3</button>
        </div>
        <div class="stats-row">
            <span id="score">🏆 0</span>
            <span id="stats">✓0 ✗0</span>
        </div>
    `;
    container.appendChild(topPanel);

    topPanel.querySelectorAll('.answer-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            selectAnswer(parseInt(btn.dataset.num));
        });
    });

    injectHUDStyles();
}

function injectHUDStyles() {
    const style = document.createElement('style');
    style.textContent = `
        #math-hud {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            background: linear-gradient(180deg, rgba(20,8,35,0.98) 0%, rgba(20,8,35,0.85) 100%);
            padding: 10px;
            z-index: 100;
            border-bottom: 3px solid #9b4dca;
        }
        .equation-display {
            text-align: center;
            margin-bottom: 8px;
        }
        #equation {
            font-family: 'Courier New', monospace;
            font-size: 28px;
            font-weight: bold;
            color: #fff;
            text-shadow: 0 0 15px #9b4dca, 0 0 30px #6b2d8a;
        }
        .timer-bar {
            position: relative;
            width: 100%;
            height: 8px;
            background: #1a0a2e;
            border-radius: 4px;
            margin-bottom: 10px;
            overflow: hidden;
        }
        #timer-fill {
            height: 100%;
            width: 100%;
            background: linear-gradient(90deg, #00ff88, #00cc6a);
            transition: width 0.1s linear;
            border-radius: 4px;
        }
        #timer-fill.warning { background: linear-gradient(90deg, #ffcc00, #ff9900); }
        #timer-fill.danger { background: linear-gradient(90deg, #ff4444, #cc0000); }
        #timer-text {
            position: absolute;
            right: 5px;
            top: -2px;
            font-size: 10px;
            color: #fff;
            font-family: monospace;
        }
        .options-row {
            display: flex;
            justify-content: center;
            gap: 12px;
            margin-bottom: 8px;
        }
        .answer-btn {
            width: 50px;
            height: 50px;
            border-radius: 12px;
            border: 3px solid #6b2d8a;
            background: linear-gradient(180deg, #3d1a5c 0%, #2a1040 100%);
            color: #fff;
            font-size: 24px;
            font-weight: bold;
            cursor: pointer;
            transition: all 0.1s;
            font-family: 'Courier New', monospace;
            box-shadow: 0 4px 0 #1a0a2e;
        }
        .answer-btn:hover {
            transform: translateY(-2px);
            background: linear-gradient(180deg, #6b2d8a 0%, #4a2070 100%);
            box-shadow: 0 6px 0 #1a0a2e, 0 0 20px rgba(155, 77, 202, 0.5);
        }
        .answer-btn:active {
            transform: translateY(2px);
            box-shadow: 0 2px 0 #1a0a2e;
        }
        .stats-row {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: #9b4dca;
            font-family: monospace;
        }
    `;
    document.head.appendChild(style);
}

function updateHUD() {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    document.getElementById('equation').textContent = math.getCurrentString();

    const timerFill = document.getElementById('timer-fill');
    const timerText = document.getElementById('timer-text');
    const percent = (math.timeRemaining / math.timeLimit) * 100;
    timerFill.style.width = percent + '%';
    timerText.textContent = Math.ceil(math.timeRemaining) + 's';

    timerFill.classList.remove('warning', 'danger');
    if (percent < 20) timerFill.classList.add('danger');
    else if (percent < 50) timerFill.classList.add('warning');

    const buttons = document.querySelectorAll('.answer-btn');
    math.options.forEach((num, i) => {
        if (buttons[i]) {
            buttons[i].textContent = num;
            buttons[i].dataset.num = num;
        }
    });

    document.getElementById('score').textContent = `🏆 ${math.score}`;
    document.getElementById('stats').textContent = `✓${math.correctCount} ✗${math.wrongCount}`;
}

// ============================================
// Renderizado
// ============================================

EventBus.on('game:render', (canvasManager) => {
    const ctx = canvasManager.ctx;

    renderDungeon(ctx);
    renderRange(ctx);
    renderTeleportEffect(ctx);  // Efecto de teletransporte
    updateHUD();
});

function renderDungeon(ctx) {
    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
    const playerRange = entityManager.getComponent(playerId, 'Range');
    if (!playerPos || !playerRange) return;

    // Renderizar paredes (oscuras)
    for (let y = 0; y < dungeonData.height; y++) {
        for (let x = 0; x < dungeonData.width; x++) {
            if (dungeonData.map[y][x] === 0) { // Pared
                const screenPos = isoRenderSystem.gridToScreen(x, y, 0);
                const finalX = screenPos.x + isoRenderSystem.cameraX;
                const finalY = screenPos.y + isoRenderSystem.cameraY;

                drawIsoTile(ctx, finalX, finalY, '#1a0a2e', false);
            }
        }
    }

    // Renderizar bloques numerados
    const blocks = entityManager.query('NumberBlock', 'IsoPosition');

    for (const blockId of blocks) {
        const blockPos = entityManager.getComponent(blockId, 'IsoPosition');
        const numberBlock = entityManager.getComponent(blockId, 'NumberBlock');

        if (!blockPos || !numberBlock) continue;

        const screenPos = isoRenderSystem.gridToScreen(blockPos.gridX, blockPos.gridY, 0);
        const finalX = screenPos.x + isoRenderSystem.cameraX;
        const finalY = screenPos.y + isoRenderSystem.cameraY;

        const inRange = playerRange.isInRange(
            playerPos.gridX, playerPos.gridY, 0,
            blockPos.gridX, blockPos.gridY, 0
        );

        const color = inRange ? '#6b2d8a' : '#3d1a5c';
        drawIsoTile(ctx, finalX, finalY, color, true);

        // Número (más pequeño)
        ctx.fillStyle = inRange ? '#fff' : '#888';
        ctx.font = inRange ? 'bold 7px monospace' : '6px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(numberBlock.number.toString(), finalX, finalY + 2);
    }
}

function drawIsoTile(ctx, x, y, color, hasNumber) {
    // Gap configurable desde testEngine
    const gap = testEngine.getConfig('tileGap') || 2;
    const halfW = 12 - gap;  // Con separación
    const halfH = 6 - (gap / 2);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - halfH);
    ctx.lineTo(x + halfW, y);
    ctx.lineTo(x, y + halfH);
    ctx.lineTo(x - halfW, y);
    ctx.closePath();
    ctx.fill();

    if (hasNumber) {
        ctx.strokeStyle = 'rgba(155,77,202,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

function renderRange(ctx) {
    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
    const playerRange = entityManager.getComponent(playerId, 'Range');
    if (!playerPos || !playerRange) return;

    const screenPos = isoRenderSystem.gridToScreen(playerPos.gridX, playerPos.gridY, 0);
    const finalX = screenPos.x + isoRenderSystem.cameraX;
    const finalY = screenPos.y + isoRenderSystem.cameraY;

    ctx.strokeStyle = 'rgba(155, 77, 202, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(finalX, finalY, playerRange.radius * 20, playerRange.radius * 10, 0, 0, Math.PI * 2);
    ctx.stroke();
}

// ============================================
// Eventos
// ============================================

EventBus.on('math:timeout', () => {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (math) {
        math.skippedCount++;
        math.generateNew();
    }
});

EventBus.on('game:update', (dt) => {
    testEngine.update(dt);
    updateTeleportAnimation(dt);  // Actualizar animación de teleport
});

// Listener de cambios de configuración
EventBus.on('config:changed', ({ key, value }) => {
    const playerRange = entityManager.getComponent(playerId, 'Range');
    const math = entityManager.getComponent(mathEntityId, 'Math');

    switch (key) {
        case 'rangeRadius':
            if (playerRange) playerRange.setRadius(value);
            break;
        case 'rangePattern':
            if (playerRange) playerRange.setPattern(value);
            break;
        case 'timeLimit':
            if (math) math.timeLimit = value;
            break;
    }
    console.log('⚙️ Config:', key, '=', value);
});

// ============================================
// Arrancar
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('🏰 MATH DUNGEON');

    generateDungeon();
    createPlayer();
    createMathEntity();
    createHUD();

    game.start();

    console.log('✅ Resuelve ecuaciones para explorar el dungeon!');
});

window.DEBUG = { game, canvas, entityManager, testEngine, dungeonData };
