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
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 4, 3, 3, 3, 3, 3, 3, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 5, 5, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 2, 2, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 5, 5, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 5, 5, 5, 5, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 2, 4, 4, 2, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 2, 4, 4, 2, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 2, 4, 4, 2, 4, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 4, 4, 0, 0, 4, 4, 0, 0, 0, 0, 0]
];

// Paleta Retro 4 Colores
const PALETTE = {
    DARK: '#2d1b2e',       // Violeta Oscuro (Fondos, Sombras)
    MID: '#574b67',        // Gris Violáceo (Bases UI)
    LIGHT: '#d9a066',      // Dorado/Crema (Texto, Bordes)
    HIGHLIGHT: '#9bc675',  // Verde GameBoy (Aciertos)
    ERROR: '#b45252'       // Rojo Ladrillo (Errores)
};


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

function createMathEntity() { // Math System
    mathEntityId = entityManager.createEntity();
    const mathComp = new MathComponent();
    // Conectar sistema de números inteligentes
    mathComp.setAvailableNumbersProvider(getAvailableNumbersInRange);
    entityManager.addComponent(mathEntityId, mathComp);
    mathComp.initialize();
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



/**
 * Obtiene todos los números únicos disponibles dentro del rango de salto
 */
function getAvailableNumbersInRange() {
    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
    const playerRange = entityManager.getComponent(playerId, 'Range');
    if (!playerPos || !playerRange) return [];

    const blocks = entityManager.query('NumberBlock', 'IsoPosition');
    const available = new Set();

    for (const blockId of blocks) {
        const blockPos = entityManager.getComponent(blockId, 'IsoPosition');
        const numberBlock = entityManager.getComponent(blockId, 'NumberBlock');

        if (!blockPos || !numberBlock) continue;

        // Si está en rango
        if (playerRange.isInRange(
            playerPos.gridX, playerPos.gridY, playerPos.gridZ,
            blockPos.gridX, blockPos.gridY, blockPos.gridZ
        )) {
            // Y no es el bloque donde ya estoy parado (distancia > 0)
            const dx = blockPos.gridX - playerPos.gridX;
            const dy = blockPos.gridY - playerPos.gridY;
            if (Math.abs(dx) > 0 || Math.abs(dy) > 0) {
                available.add(numberBlock.number);
            }
        }
    }
    return Array.from(available);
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
// HUD - Nuevo Sistema de Ecuaciones
// ============================================

function createHUD() {
    const container = document.getElementById('game-container');

    const hud = document.createElement('div');
    hud.id = 'math-hud';

    // Configuración inicial de mano
    const handedness = testEngine.getConfig('handedness') || 'right';
    if (handedness === 'left') hud.classList.add('hud-left');
    else hud.classList.add('hud-right');

    hud.innerHTML = `
        <div class="hud-side-panel">
            <!-- Stats Minimizados -->
            <div class="hud-stats-mini">
                <span id="score">SCORE:0</span>
                <span id="stats">✓0 ✗0</span>
            </div>
            
            <!-- Timer Bar Vertical -->
            <div class="timer-pixel-bar vertical">
                <div id="timer-fill"></div>
            </div>

            <!-- Stack de Ecuaciones -->
            <div class="equations-stack" id="equations-container"></div>
            
            <!-- Separador Pixel -->
            <div class="hud-separator"></div>

            <!-- Keypad Numérico -->
            <div class="results-keypad" id="results-container"></div>
        </div>
    `;
    container.appendChild(hud);

    injectHUDStyles();

    // Listener para cambiar de mano dinámicamente
    EventBus.on('config:changed', ({ key, value }) => {
        if (key === 'handedness') {
            const el = document.getElementById('math-hud');
            if (el) {
                el.classList.remove('hud-left', 'hud-right');
                el.classList.add(value === 'left' ? 'hud-left' : 'hud-right');
            }
        }
    });

    // Generar Keypad Estático (1-9, 0)
    const keypadContainer = hud.querySelector('#results-container');
    if (keypadContainer) {
        const numbers = [7, 8, 9, 4, 5, 6, 1, 2, 3, 0];
        numbers.forEach(num => {
            const btn = document.createElement('button');
            btn.className = 'result-btn';
            btn.textContent = num;
            btn.dataset.value = num;
            btn.addEventListener('click', (e) => handleResultClick(num, btn));
            keypadContainer.appendChild(btn);
        });
    }
}

function handleResultClick(number, btnElement) {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    // Feedback inmediato
    console.log('🎯 Keypad:', number);

    const matchResult = math.tryMatch(number);

    if (matchResult.correct) {
        // Correcto -> Teleport
        const targetPos = findClosestBlockWithNumber(number);
        if (targetPos) {
            teleportTo(targetPos);
        }
        // Refrescar HUD (solo ecuaciones)
        refreshHUD();
        EventBus.emit('math:correct');
    } else if (math.selectedIndex < 0) {
        // No hay ecuación seleccionada
        const equations = document.querySelectorAll('.equation-card');
        equations.forEach(eq => {
            eq.classList.add('shake');
            setTimeout(() => eq.classList.remove('shake'), 400);
        });
    } else {
        // Incorrecto
        btnElement.classList.add('wrong');
        const selectedCard = document.querySelector('.equation-card.selected');
        if (selectedCard) selectedCard.classList.add('shake');

        setTimeout(() => {
            btnElement.classList.remove('wrong');
            if (selectedCard) selectedCard.classList.remove('shake');
        }, 300);
        EventBus.emit('math:wrong');
    }
}

function injectHUDStyles() {
    const style = document.createElement('style');
    style.textContent = `
        #math-hud {
            position: absolute;
            top: 0; bottom: 0;
            width: 140px;
            pointer-events: none;
            z-index: 100;
            display: flex;
            flex-direction: column;
            justify-content: flex-end; /* Alinear abajo para pulgar */
            padding: 10px;
        }
        
        /* Posicionamiento Lateral */
        #math-hud.hud-right { right: 0; left: auto; align-items: flex-end; }
        #math-hud.hud-left { left: 0; right: auto; align-items: flex-start; }
        
        #math-hud * { pointer-events: auto; }
        
        .hud-side-panel {
            background: rgba(45, 27, 46, 0.95);
            border: 2px solid ${PALETTE.MID};
            border-radius: 12px;
            padding: 8px;
            width: 100%;
            box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            display: flex;
            flex-direction: column;
            gap: 8px;
            pointer-events: auto;
        }

        /* STATS */
        .hud-stats-mini {
            display: flex;
            justify-content: space-between;
            color: ${PALETTE.LIGHT};
            font-family: monospace;
            font-size: 9px;
            font-weight: bold;
        }

        /* TIMER VERTICAL (Opcional, pero mejor horizontal fino arriba del panel) */
        .timer-pixel-bar {
            width: 100%;
            height: 4px;
            background: ${PALETTE.MID};
            border: 1px solid ${PALETTE.DARK};
            margin-bottom: 4px;
        }
        #timer-fill {
            height: 100%;
            background: ${PALETTE.HIGHLIGHT};
            width: 100%;
            transition: width 0.1s linear;
        }
        #timer-fill.danger { background: ${PALETTE.ERROR}; }

        /* EQUATIONS STACK */
        .equations-stack {
            display: flex;
            flex-direction: column; /* Apiladas verticalmente */
            gap: 6px;
        }
        .equation-card {
            background: ${PALETTE.MID};
            border: 2px solid ${PALETTE.MID};
            padding: 10px 4px;
            text-align: center;
            color: ${PALETTE.LIGHT};
            font-family: monospace;
            font-size: 16px; /* Más grande para legibilidad */
            font-weight: bold;
            cursor: pointer;
            box-shadow: 0 4px 0 ${PALETTE.DARK};
            border-radius: 4px;
            transition: transform 0.1s;
        }
        .equation-card:active {
            transform: translateY(4px);
            box-shadow: 0 0 0 ${PALETTE.DARK};
        }
        .equation-card.selected {
            background: ${PALETTE.LIGHT};
            color: ${PALETTE.DARK};
            border-color: ${PALETTE.LIGHT};
            transform: scale(1.05);
        }
        .equation-card.shake {
            animation: pixelShake 0.3s steps(3);
            background: ${PALETTE.ERROR};
        }

        .hud-separator {
            height: 2px;
            background: ${PALETTE.MID};
            margin: 4px 0;
            border-bottom: 1px solid ${PALETTE.DARK};
        }

        /* KEYPAD GRID 3x3 + 1 */
        .results-keypad {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 6px;
        }
        .result-btn {
            width: 100%;
            aspect-ratio: 1; /* Cuadrados */
            background: ${PALETTE.MID};
            border: none;
            box-shadow: 0 4px 0 ${PALETTE.DARK};
            color: ${PALETTE.LIGHT};
            font-family: monospace;
            font-size: 18px;
            font-weight: bold;
            border-radius: 4px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .result-btn:active {
            transform: translateY(4px);
            box-shadow: 0 0 0;
        }
        .result-btn.wrong {
            background: ${PALETTE.ERROR};
            color: #fff;
        }
        /* El botón 0 (décimo hijo) centrado o ocupando más espacio */
        .result-btn:last-child {
            grid-column: 2; /* Centrar en columna del medio */
        }
        
        @keyframes pixelShake {
            0% { transform: translateX(0); }
            25% { transform: translateX(-4px); }
            50% { transform: translateX(4px); }
            75% { transform: translateX(-2px); }
            100% { transform: translateX(0); }
        }
    `;
    document.head.appendChild(style);
}

function renderEquationsHUD() {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    const container = document.getElementById('equations-container');
    if (!container) return;

    container.innerHTML = '';

    math.equations.forEach((eq, index) => {
        const card = document.createElement('div');
        const isSelected = index === math.selectedIndex;
        card.className = `equation-card${isSelected ? ' selected' : ''}`;
        card.dataset.index = index;

        const text = document.createElement('span');
        text.className = 'equation-text';
        text.textContent = `${eq.operand1} ${eq.operator} ${eq.operand2} = ?`;
        card.appendChild(text);

        card.addEventListener('click', (e) => {
            e.stopPropagation();
            math.selectEquation(index);
            console.log('📝 Ecuación seleccionada:', index, 'selectedIndex:', math.selectedIndex);
        });
        container.appendChild(card);
    });
}

// renderResultsHUD eliminado (Keypad es estático)

function updateHUD() {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    // Actualizar timer
    const timerFill = document.getElementById('timer-fill');
    const percent = (math.timeRemaining / math.timeLimit) * 100;
    if (timerFill) {
        timerFill.style.width = percent + '%';
        timerFill.classList.remove('warning', 'danger');
        if (percent < 20) timerFill.classList.add('danger');
        else if (percent < 50) timerFill.classList.add('warning');
    }

    // Actualizar stats
    const scoreEl = document.getElementById('score');
    const statsEl = document.getElementById('stats');
    if (scoreEl) scoreEl.textContent = `SCORE:${math.score}`;
    if (statsEl) statsEl.textContent = `✓${math.correctCount} ✗${math.wrongCount}`;

    // Actualizar clases de ecuaciones
    const equationCards = document.querySelectorAll('.equation-card');
    equationCards.forEach((card, index) => {
        if (index === math.selectedIndex) card.classList.add('selected');
        else card.classList.remove('selected');
    });

    // Actualizar Keypad (opcional, por si quieres deshabilitar botones)
    // No hace nada por ahora porque es estático
}

// Bandera para saber si el HUD ya fue inicializado
let hudInitialized = false;

function initializeHUD() {
    if (hudInitialized) return;
    hudInitialized = true;

    renderEquationsHUD();
    renderResultsHUD();
    console.log('🎮 HUD inicializado');
}

function refreshHUD() {
    // Recrear elementos del HUD (cuando hay cambios en ecuaciones/resultados)
    renderEquationsHUD();
    renderResultsHUD();
    console.log('🔄 HUD refrescado');
}

// ============================================
// Renderizado
// ============================================

EventBus.on('game:render', (canvasManager) => {
    const ctx = canvasManager.ctx;

    // Inicializar HUD una sola vez
    initializeHUD();

    renderDungeon(ctx);
    renderPlayerCursor(ctx); // Cursor del jugador
    renderRange(ctx);
    renderTeleportEffect(ctx);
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

        // Feedback Visual Mejorado
        let tileY = finalY;
        let color = '#3d1a5c';
        let numColor = '#888';

        if (inRange) {
            color = '#6b2d8a';
            numColor = '#fff';

            // Animación "Alive": Flotar suavemente
            const floatOffset = Math.sin((Date.now() / 300) + blockPos.gridX * 0.5 + blockPos.gridY * 0.5) * 3;
            tileY += floatOffset;
        }



        drawIsoTile(ctx, finalX, tileY, color, true);

        // Número
        ctx.fillStyle = numColor;
        ctx.font = inRange ? 'bold 8px monospace' : '6px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(numberBlock.number.toString(), finalX, tileY + 2);
    }
}

function renderPlayerCursor(ctx) {
    const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
    if (!playerPos) return;

    const screenPos = isoRenderSystem.gridToScreen(playerPos.gridX, playerPos.gridY, 0);
    const finalX = screenPos.x + isoRenderSystem.cameraX;
    const finalY = screenPos.y + isoRenderSystem.cameraY;

    // Dibujar cursor pulsante
    const pulse = (Math.sin(Date.now() / 150) + 1) * 0.5; // 0 a 1 rápido
    const alpha = 0.3 + pulse * 0.4;

    // Rombo debajo del jugador
    const gap = testEngine.getConfig('tileGap') || 2;
    const halfW = 12 - gap + 2;
    const halfH = 6 - (gap / 2) + 1;

    ctx.strokeStyle = `rgba(0, 255, 136, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(finalX, finalY - halfH);
    ctx.lineTo(finalX + halfW, finalY);
    ctx.lineTo(finalX, finalY + halfH);
    ctx.lineTo(finalX - halfW, finalY);
    ctx.closePath();
    ctx.stroke();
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
