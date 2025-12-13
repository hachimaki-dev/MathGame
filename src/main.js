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

// Audio
import SoundManager from './audio/SoundManager.js';
import WavExporter from './audio/WavExporter.js';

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

// Timer warning sound state
let lastTimerWarningThreshold = 30;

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
                // Sound: Flash/warp
                SoundManager.play('teleport_flash');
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
// GESTURE INPUT SYSTEM (Radial Dial)
// ============================================

let dialState = {
    active: false,
    originX: 0,
    originY: 0,
    targetIndex: -1,
    selectedNumber: -1,
    closeTimeout: null,
    hideTimeout: null // New tracker for visual close
};

function handleDialStart(e, equationIndex, cardElement) {
    try {
        console.log("🖱️ handleDialStart called for index:", equationIndex);

        if (dialState.active) {
            console.warn("⚠️ Dial already active, ignoring start request.");
            return;
        }

        // LOCK IMMEDIATELY to prevent re-entry during RAF
        dialState.active = true;

        // Clear any pending close timeouts from "wrong answer" delays
        if (dialState.closeTimeout) {
            console.log("🧹 Clearing closeTimeout");
            clearTimeout(dialState.closeTimeout);
            dialState.closeTimeout = null;
        }
        if (dialState.hideTimeout) {
            console.log("🧹 Clearing hideTimeout (Visual Race Condition prevented)");
            clearTimeout(dialState.hideTimeout);
            dialState.hideTimeout = null;
        }

        closeDial();

        // AGREGAR ESTE requestAnimationFrame:
        requestAnimationFrame(() => {
            continueDialStart(e, equationIndex, cardElement);
        });

    } catch (err) {
        console.error("FATAL DIAL START ERROR:", err);
        dialState.active = false;
        closeDial();
    }
}

function continueDialStart(e, equationIndex, cardElement) {
    try {
        console.log("🚀 continueDialStart executing...");
        // Resume audio context safely
        try { SoundManager.resume(); } catch (e) { }

        // Re-enable active state (was reset by closeDial)
        dialState.active = true;

        dialState.targetIndex = equationIndex;
        dialState.selectedNumber = -1;
        dialState.selectedRing = null;
        dialState.lastSelectedRing = null;

        try { SoundManager.play('ui_dial_open'); } catch (e) { }

        // POSITION: Relative to the card + Offset upwards clearly
        let dialX = window.innerWidth / 2;
        let dialY = window.innerHeight - 150;

        if (cardElement) {
            const rect = cardElement.getBoundingClientRect();
            dialX = rect.left + rect.width / 2;
            dialY = rect.top - 120;
        }

        // Store origin for movement calculations
        dialState.originX = dialX;
        dialState.originY = dialY;

        // --- DYNAMIC LAYOUT LOGIC ---
        const layout = getDialLayout(equationIndex);

        dialState.originX += layout.offsetX;
        dialState.originY += layout.offsetY;
        dialState.currentInnerMap = layout.innerMap;
        dialState.currentOuterMap = layout.outerMap;
        // ----------------------------

        // Visuals: Show Dial
        const dial = document.getElementById('radial-dial');
        if (dial) {
            dial.style.left = dialX + 'px';
            dial.style.top = dialY + 'px';

            dial.style.transform = `translate(-50%, -50%) translate(${layout.offsetX}px, ${layout.offsetY}px)`;

            dial.classList.remove('hidden');
            void dial.offsetWidth;
            dial.classList.add('active');

            // Update Numbers Rotation
            document.querySelectorAll('.dial-number').forEach(el => {
                el.classList.remove('active');
                el.classList.remove('wrong'); // Ensure no lingering ERROR state

                let mapItem = layout.outerMap.find(m => m.val == el.dataset.value) ||
                    layout.innerMap.find(m => m.val == el.dataset.value);

                if (mapItem) {
                    el.style.setProperty('--angle', mapItem.ang + 'deg');
                    el.style.opacity = '1'; // AGREGAR ESTA LÍNEA
                    el.style.display = '';  // AGREGAR ESTA LÍNEA
                }
            });
        }

        // Visuals: Select Card
        const math = entityManager.getComponent(mathEntityId, 'Math');
        if (math) math.selectEquation(equationIndex);
        refreshHUD();

        // Attach Global Listeners
        window.addEventListener('pointermove', handleDialMove);
        window.addEventListener('pointerup', handleDialEnd);
        window.addEventListener('pointercancel', handleDialEnd);

    } catch (err) {
        console.error("ERROR CONTINUING DIAL START:", err);
        dialState.active = false;
        closeDial();
    }
}


function handleDialMove(e) {
    if (!dialState.active) return;

    const dx = e.clientX - dialState.originX;
    const dy = e.clientY - dialState.originY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Update connector line
    const connector = document.getElementById('dial-connector');
    if (connector) {
        // Dial Size 250x250, Center is 125,125
        const centerOffset = 125;
        connector.setAttribute('x1', centerOffset);
        connector.setAttribute('y1', centerOffset);
        connector.setAttribute('x2', centerOffset + dx);
        connector.setAttribute('y2', centerOffset + dy);
        connector.style.opacity = Math.min(1, dist / 50);
    }

    // TWO-RING DETECTION SYSTEM - UPWARD ARC
    // Inner Ring (1-4)
    // Outer Ring (5-0)

    // 1. Calculate Angle (0-360) where 0 is Right, 90 Down, 180 Left, 270 Up
    let angle = Math.atan2(dy, dx) * (180 / Math.PI); // -180 to 180
    if (angle < 0) angle += 360; // Normalize 0-360

    // 2. Validate upper arc (180 to 360)
    // Allow a bit of spillover (0 to 45 and 315 to 360 essentially, but we focus on UP)
    // With dynamic rotation, "UP" might shift, but we fundamentally want the interaction to remain 
    // "above the finger". The layouts keep the numbers generally up.

    // NOTE: Since we rotate the numbers, their "angle" position changes. 
    // The hit detection must match the new visual positions.
    // We already generated 'dialState.currentOuterMap' with the CORRECT angles.
    // So we just need to find the closest one.

    let selectedValue = -1;
    let selectedRing = null;

    if (dist > 25) {
        // Check Outer Ring
        if (dist > 85) {
            selectedRing = 'outer';
            let minDiff = Infinity;
            dialState.currentOuterMap.forEach(item => {
                let diff = Math.abs(angle - item.ang);
                // Handle wrap-around for diff (e.g. 350 vs 10)
                if (diff > 180) diff = 360 - diff;

                // Threshold increased to 20 to eliminate gaps (previously 14)
                if (diff < 20 && diff < minDiff) {
                    minDiff = diff;
                    selectedValue = item.val;
                }
            });

        } else if (dist > 25) {
            // Check Inner Ring
            selectedRing = 'inner';
            let minDiff = Infinity;
            dialState.currentInnerMap.forEach(item => {
                let diff = Math.abs(angle - item.ang);
                if (diff > 180) diff = 360 - diff;

                // Threshold increased to 25 to eliminate gaps (previously 15)
                if (diff < 25 && diff < minDiff) {
                    minDiff = diff;
                    selectedValue = item.val;
                }
            });
        }
    }

    // Store the ring info for later use
    dialState.selectedRing = selectedRing;

    if (selectedValue !== dialState.selectedNumber || selectedRing !== dialState.lastSelectedRing) {
        dialState.selectedNumber = selectedValue;
        dialState.lastSelectedRing = selectedRing;

        // Sound: Number hover (only when selecting a new number)
        if (selectedValue >= 0) {
            SoundManager.playWithPitch('ui_dial_hover', selectedValue);
        }

        // Highlight logic
        const numbers = document.querySelectorAll('.dial-number');
        numbers.forEach((el) => {
            const elValue = parseInt(el.dataset.value);
            const elRing = el.dataset.ring;

            if (elValue === selectedValue && elRing === selectedRing) {
                el.classList.add('active');
            } else {
                el.classList.remove('active');
            }
        });
    }
}

function handleDialEnd(e) {
    if (!dialState.active) return;

    try {
        window.removeEventListener('pointermove', handleDialMove);
        window.removeEventListener('pointerup', handleDialEnd);
        window.removeEventListener('pointercancel', handleDialEnd);

        // TRIGGER MATCH
        if (dialState.selectedNumber !== -1) {
            SoundManager.play('ui_dial_confirm');

            const selectedEl = document.querySelector(`.dial-number[data-value="${dialState.selectedNumber}"][data-ring="${dialState.selectedRing}"]`);

            const math = entityManager.getComponent(mathEntityId, 'Math');
            const isCorrect = math && math.checkAnswer(dialState.selectedNumber);

            try {
                // Execute Game Logic & FX checks FIRST (while UI is visible)
                handleResultClick(dialState.selectedNumber, selectedEl || document.body, { fromDial: true });
            } catch (e) {
                console.error("Result click error:", e);
            }

            if (!isCorrect && selectedEl) {
                // WRONG ANSWER - Feedback & FLEE
                selectedEl.classList.add('wrong');

                // ⏱️ Remover clase 'wrong' ANTES de cerrar el dial
                setTimeout(() => {
                    selectedEl.classList.remove('wrong');
                }, 200);

                // ✅ CERRAR EL DIAL INMEDIATAMENTE (después de feedback visual)
                dialState.hideTimeout = setTimeout(() => {
                    closeDial();
                    dialState.hideTimeout = null;
                }, 250);

                // Animate Fleeing (All equations run away)
                const equations = document.querySelectorAll('.equation-card');
                equations.forEach((eq, i) => {
                    eq.style.pointerEvents = 'none';

                    const angle = Math.random() * Math.PI * 2;
                    const distance = 300 + Math.random() * 200;
                    const tx = Math.cos(angle) * distance;
                    const ty = Math.sin(angle) * distance;

                    gsap.to(eq, {
                        x: tx,
                        y: ty,
                        rotation: Math.random() * 90 - 45,
                        opacity: 0,
                        scale: 0.5,
                        duration: 0.6,
                        ease: "power2.in",
                        delay: i * 0.05
                    });
                });

                // Regenerate & Respawn after delay
                setTimeout(() => {
                    if (math) math.regenerateAllEquations();
                    refreshHUD();
                }, 700);
            } else {
                // CORRECT
                // Close dial now that logic/fx is handled
                closeDial();
            }

        } else {
            SoundManager.play('ui_cancel');
            closeDial();
        }
    } catch (err) {
        console.error("Dial Error:", err);
        closeDial();
    } finally {
        dialState.active = false;
    }
}

function closeDial() {
    console.log("🔒 closeDial() called");

    // Clear any pending timeouts to prevent race conditions
    if (dialState.hideTimeout) {
        console.log("🧹 Clearing hideTimeout in closeDial");
        clearTimeout(dialState.hideTimeout);
        dialState.hideTimeout = null;
    }
    if (dialState.closeTimeout) {
        console.log("🧹 Clearing closeTimeout in closeDial");
        clearTimeout(dialState.closeTimeout);
        dialState.closeTimeout = null;
    }

    const dial = document.getElementById('radial-dial');
    if (dial) {
        dial.classList.remove('active');
        dial.classList.add('hidden');
        // Reset transform to avoid sticking state
        dial.style.transform = 'translate(-50%, -50%)';

        // Deep Clean Numbers - RESETEAR ESTADO COMPLETAMENTE
        const numbers = dial.querySelectorAll('.dial-number');
        numbers.forEach(n => {
            n.classList.remove('active', 'wrong');
            // Mantener transform (posición CSS) pero asegurar visibilidad
            n.style.opacity = '1';
            n.style.display = '';
        });

        // Reset connector line
        const connector = document.getElementById('dial-connector');
        if (connector) {
            connector.setAttribute('x2', '125');
            connector.setAttribute('y2', '125');
            connector.style.opacity = '0';
        }
    } else {
        console.warn("⚠️ closeDial: #radial-dial not found!");
    }

    // Reset dial state completely
    dialState.active = false;
    dialState.selectedNumber = -1;
    dialState.selectedRing = null;
    dialState.lastSelectedRing = null;
    dialState.targetIndex = -1;

    // Remove global listeners if still attached (safety cleanup)
    window.removeEventListener('pointermove', handleDialMove);
    window.removeEventListener('pointerup', handleDialEnd);
    window.removeEventListener('pointercancel', handleDialEnd);

    console.log("✅ closeDial complete, state reset");
}


// ============================================
// DIAL LAYOUT HELPER
// ============================================

function getDialLayout(index) {
    // Base configuration (matches original CSS/Logic)
    const baseInner = [
        { val: 1, ang: 225 },
        { val: 2, ang: 255 },
        { val: 3, ang: 285 },
        { val: 4, ang: 315 }
    ];
    const baseOuter = [
        { val: 5, ang: 200 },
        { val: 6, ang: 228 },
        { val: 7, ang: 256 },
        { val: 8, ang: 284 },
        { val: 9, ang: 312 },
        { val: 0, ang: 340 }
    ];

    let offsetX = 0;
    let offsetY = 0;
    let rotationShift = 0;

    // Logic: 
    // Index 0 (Left): Move Right (+X), Rotate CW (+Angle) to avoid left edge
    // Index 1 (Center): Standard
    // Index 2 (Right): Move Left (-X), Rotate CCW (-Angle) to avoid right edge

    // We assume the screen is standard width ~360-400px.
    // If we are at the edge, we want to push the "center" of the dial inwards.
    // And rotate the arc so the numbers aren't cut off by the side.

    if (index === 0) {
        offsetX = 60; // Push right
        rotationShift = 30; // Rotate CW (Angle increases)
    } else if (index === 2) {
        offsetX = -60; // Push left
        rotationShift = -30; // Rotate CCW (Angle decreases)
    }

    // Apply rotation to maps
    const mapInner = baseInner.map(item => ({ val: item.val, ang: (item.ang + rotationShift + 360) % 360 }));
    const mapOuter = baseOuter.map(item => ({ val: item.val, ang: (item.ang + rotationShift + 360) % 360 }));

    return {
        offsetX,
        offsetY,
        innerMap: mapInner,
        outerMap: mapOuter
    };
}

// ============================================
// HUD - Nuevo Sistema de Ecuaciones (Neon Combo Strike)
// ============================================

function createHUD() {
    const container = document.getElementById('game-container');

    const hud = document.createElement('div');
    hud.id = 'math-hud';

    // Estructura Neon Combo
    hud.innerHTML = `
        <!-- Background Effects -->
        <div class="speed-lines"></div>
        <div class="combo-counter-bg" id="combo-bg"></div>

        <!-- Header: Timer & Score -->
        <div class="hud-header">
            <div class="score-container">
                <span class="label">PUNTOS</span>
                <span id="score" class="value">0</span>
            </div>
            <div class="timer-container">
                <div class="timer-bar">
                    <div id="timer-fill"></div>
                </div>
            </div>
        </div>

        <!-- Right Side: Bounty Cards (Equations) -->
        <div class="bounty-track" id="equations-container">
            <!-- Cards will be injected here -->
        </div>
        
        <!-- Combo Display (Central/Dynamic) -->
        <div class="combo-display" id="combo-display">
            <span id="combo-text">COMBO</span>
            <span id="combo-count">0</span>
        </div>
    `;
    container.appendChild(hud);

    // Overlays
    const vignette = document.createElement('div');
    vignette.id = 'vignette-overlay';
    container.appendChild(vignette);

    const flash = document.createElement('div');
    flash.id = 'flash-overlay';
    container.appendChild(flash);

    injectHUDStyles();

    // Generar Radial Dial de DOBLE ANILLO - Despliega desde abajo hacia arriba
    const dialContainer = document.createElement('div');
    dialContainer.id = 'radial-dial';
    dialContainer.className = 'radial-dial hidden';

    // NEW LAYOUT:
    // Inner Ring: 1, 2, 3, 4
    // Outer Ring: 5, 6, 7, 8, 9, 0
    const innerConfig = [
        { n: 1, ang: 225 },
        { n: 2, ang: 255 },
        { n: 3, ang: 285 },
        { n: 4, ang: 315 }
    ];

    const outerConfig = [
        { n: 5, ang: 200 },
        { n: 6, ang: 228 },
        { n: 7, ang: 256 },
        { n: 8, ang: 284 },
        { n: 9, ang: 312 },
        { n: 0, ang: 340 }
    ];

    // Radii for the rings
    const outerRadius = 120;
    const innerRadius = 60;

    const outerHtml = outerConfig.map(item => {
        return `<div class="dial-number dial-outer" style="--angle:${item.ang}deg; --radius:${outerRadius}px" data-value="${item.n}" data-ring="outer">${item.n}</div>`;
    }).join('');

    const innerHtml = innerConfig.map(item => {
        return `<div class="dial-number dial-inner" style="--angle:${item.ang}deg; --radius:${innerRadius}px" data-value="${item.n}" data-ring="inner">${item.n}</div>`;
    }).join('');

    dialContainer.innerHTML = `
        <div class="dial-center"></div>
        <div class="dial-track dial-track-outer"></div>
        <div class="dial-track dial-track-inner"></div>
        <div class="dial-numbers">
            ${outerHtml}
            ${innerHtml}
        </div>
        <svg class="dial-svg-overlay">
             <line id="dial-connector" x1="125" y1="125" x2="125" y2="125" stroke="var(--neon-lime)" stroke-width="2" />
        </svg>
    `;
    hud.appendChild(dialContainer);
}

function handleResultClick(number, btnElement, options = {}) {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    console.log('🎯 Keypad:', number);

    const matchResult = math.tryMatch(number);

    if (matchResult.correct) {
        // Visual: Laser Beam
        // Encontrar la carta que corresponde a la ecuación resuelta (la que estaba seleccionada o la que coincide)
        // Nota: tryMatch ya "gastó" la ecuación y generó una nueva en el mismo slot. 
        // Idealmente deberíamos saber el índice ANTES de tryMatch o math nos debería decir qué index fue.
        // Como tryMatch usa selectedIndex, podemos usar eso.

        // Pero tryMatch resetea selectedIndex a -1.
        // Modificación rápida: Guardar índice antes de tryMatch o asumir que fue selectedIndex.
        // Como tryMatch ya corrió, selectedIndex es -1.
        // Sin embargo, podemos buscar la carta por data-index.
        // PERO la ecuación ya cambió en el componente.
        // Para efectos visuales, asumamos que disparamos a la carta que estaba seleccionada visualmente.
        const selectedCard = document.querySelector('.equation-card.selected');

        if (selectedCard) {
            createLaserEffect(btnElement, selectedCard, () => {
                // Callback post-laser si quisiéramos borrar la carta visualmente
            });
        }

        // Screen Shake + Flash
        document.body.classList.remove('shake-screen');
        void document.body.offsetWidth;
        document.body.classList.add('shake-screen');

        if (matchResult.combo >= 5) {
            const flash = document.getElementById('flash-overlay');
            if (flash) {
                flash.classList.remove('flask');
                void flash.offsetWidth;
                flash.classList.add('flask');
            }
        }

        // Correcto -> Teleport
        const targetPos = findClosestBlockWithNumber(number);
        if (targetPos) {
            teleportTo(targetPos);
        }

        // Emit combo events for sounds
        if (matchResult.combo > 1) {
            EventBus.emit('combo:up');
        }
        if (matchResult.multiplier > 1 && matchResult.combo === 5 || matchResult.combo === 10) {
            EventBus.emit('combo:multiplier');
        }

        refreshHUD();
        EventBus.emit('math:correct');

    } else if (math.selectedIndex < 0) {
        const equations = document.querySelectorAll('.equation-card');
        equations.forEach(eq => {
            gsap.to(eq, { x: "+=10", yoyo: true, repeat: 5, duration: 0.05 });
        });
    } else {
        // Incorrecto

        // GLOBAL FX: Always shake screen on error
        triggerShatterEffect();

        // Keypad/Card specific FX (only if NOT from Dial, to avoid conflicts)
        if (!options.fromDial) {
            btnElement.classList.add('wrong');
            const selectedCard = document.querySelector('.equation-card.selected');
            if (selectedCard) {
                gsap.to(selectedCard, { x: "+=20", backgroundColor: "#ff0055", yoyo: true, repeat: 5, duration: 0.05 });
            }
            setTimeout(() => {
                btnElement.classList.remove('wrong');
            }, 300);
        }

        // Emit combo break if there was a combo
        if (matchResult.combo === 0) {
            EventBus.emit('combo:break');
        }

        EventBus.emit('math:wrong');
    }
}

// ============================================
// FX Implementation
// ============================================

function createLaserEffect(startEl, endEl, onComplete) {
    if (!startEl || !endEl) return;

    const startRect = startEl.getBoundingClientRect();
    const endRect = endEl.getBoundingClientRect();

    const startX = startRect.left + startRect.width / 2;
    const startY = startRect.top + startRect.height / 2;
    const endX = endRect.left + endRect.width / 2;
    const endY = endRect.top + endRect.height / 2;

    // Crear elemento laser
    const laser = document.createElement('div');
    laser.style.position = 'fixed'; // Fixed para salir del flujo relativo
    laser.style.top = '0';
    laser.style.left = '0';
    laser.style.width = '100%';
    laser.style.height = '100%';
    laser.style.pointerEvents = 'none';
    laser.style.zIndex = '999';

    // SVG Line
    laser.innerHTML = `
        <svg width="100%" height="100%">
            <line x1="${startX}" y1="${startY}" x2="${startX}" y2="${startY}" 
                  stroke="#ccff00" stroke-width="10" stroke-linecap="round" 
                  style="filter: drop-shadow(0 0 10px #ccff00);">
                <animate attributeName="x2" from="${startX}" to="${endX}" dur="0.1s" fill="freeze" />
                <animate attributeName="y2" from="${startY}" to="${endY}" dur="0.1s" fill="freeze" />
            </line>
        </svg>
    `;

    document.body.appendChild(laser);

    // Animar desaparición
    gsap.to(laser, {
        opacity: 0, duration: 0.2, delay: 0.1, onComplete: () => {
            laser.remove();
            if (onComplete) onComplete();
        }
    });

    // Impacto en destino
    const impact = document.createElement('div');
    impact.style.position = 'fixed';
    impact.style.left = (endX - 20) + 'px';
    impact.style.top = (endY - 20) + 'px';
    impact.style.width = '40px';
    impact.style.height = '40px';
    impact.style.background = '#fff';
    impact.style.borderRadius = '50%';
    impact.style.zIndex = '1000';
    impact.style.pointerEvents = 'none';

    document.body.appendChild(impact);

    // Sound: Laser hit
    SoundManager.play('laser_hit');

    gsap.to(impact, { scale: 2, opacity: 0, duration: 0.2, delay: 0.1, onComplete: () => impact.remove() });
}

function triggerShatterEffect() {
    // Simular rotura de pantalla con clip-path o CSS changes
    const hud = document.getElementById('math-hud');

    // Sound: Impact shake
    SoundManager.play('impact_shake');

    // Chromatic Aberration violenta
    gsap.to(document.body, {
        filter: "drop-shadow(-5px 0 0 #ff0055) drop-shadow(5px 0 0 #00ffff)",
        duration: 0.05,
        yoyo: true,
        repeat: 3,
        onComplete: () => {
            document.body.style.filter = '';
        }
    });

    // Tilt del HUD
    if (hud) {
        gsap.fromTo(hud,
            { rotate: -2, scale: 1.02 },
            { rotate: 0, scale: 1, duration: 0.5, ease: "elastic.out(1, 0.3)" }
        );
    }
}

function injectHUDStyles() {
    const style = document.createElement('style');
    style.textContent = `
        :root {
            --neon-bg: #111111;
            --neon-pink: #ff0055;
            --neon-lime: #ccff00;
            --neon-white: #ffffff;
            --neon-gray: #333333;
            --font-main: 'Impact', sans-serif;
        }

        #math-hud {
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            pointer-events: none;
            z-index: 100;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            font-family: var(--font-main);
            touch-action: none; /* Prevent scroll interference */
        }

        #math-hud * { pointer-events: auto; }

        /* ---------- ERGONOMIC LAYOUT (LEFT/RIGHT) ---------- */

        /* Default Right Handed */
        #math-hud.hud-right .header-metrics {
            top: 10px; left: 10px; /* Top Left (Reach Zone) */
            align-items: flex-start;
        }
        #math-hud.hud-right .bounty-track {
            right: 0; left: auto; /* Right Side (Thumb Zone) */
            align-items: flex-end;
            padding-right: 10px;
        }
        #math-hud.hud-right .input-dial-container {
            justify-content: flex-end; /* Bottom Right (Thumb Zone) */
            padding-right: 20px;
        }
        #math-hud.hud-right .equation-card {
            transform: skewX(-15deg) translateX(100%);
            border-right: none; /* Connect to screen edge */
            border-radius: 4px 0 0 4px;
        }

        /* Left Handed Mirror */
        #math-hud.hud-left .header-metrics {
            top: 10px; right: 10px; /* Top Right (Reach Zone) */
            align-items: flex-end;
        }
        #math-hud.hud-left .bounty-track {
            left: 0; right: auto; /* Left Side (Thumb Zone) */
            align-items: flex-start;
            padding-left: 10px;
        }
        #math-hud.hud-left .input-dial-container {
            justify-content: flex-start; /* Bottom Left (Thumb Zone) */
            padding-left: 20px;
        }
        #math-hud.hud-left .equation-card {
            transform: skewX(15deg) translateX(-100%);
            border-left: none; /* Connect to screen edge */
            border-radius: 0 4px 4px 0;
            flex-direction: row-reverse; /* Flip text content too? maybe */
        }
        #math-hud.hud-left .input-dial {
             transform: skewX(10deg);
        }
        #math-hud.hud-left .dial-btn .skew-fix {
             transform: skewX(-10deg);
        }

        /* ---------------------------------------------------- */
        
        /* Remove redundant layout for old keypad */
        #math-hud.hud-right .input-dial-container,
        #math-hud.hud-left .input-dial-container {
             display: none;
        }


        /* HEADER */
        .hud-header, .header-metrics {
            position: absolute;
            display: flex;
            flex-direction: column;
            gap: 5px;
        }
        .score-container {
            background: var(--neon-pink);
            color: var(--neon-bg);
            padding: 5px 15px;
            transform: skewX(-15deg);
            font-size: 14px;
            display: inline-block;
            border: 2px solid var(--neon-white);
        }
        .score-container .value { font-size: 18px; font-weight: bold; margin-left: 5px; }
        
        .timer-container {
            width: 200px;
            height: 10px;
            border: 2px solid var(--neon-bg);
            background: var(--neon-gray);
            transform: skewX(-15deg);
            overflow: hidden;
        }
        .timer-bar { width: 100%; height: 100%; }
        #timer-fill {
            height: 100%;
            width: 100%;
            background: var(--neon-lime);
            box-shadow: 0 0 10px var(--neon-lime);
            transition: width 0.1s linear;
        }

        /* MANGA IMPACT EQUATIONS - BOTTOM HORIZONTAL LAYOUT */
        .bounty-track {
            position: absolute;
            bottom: 20px;
            left: 10px;
            right: 10px;
            width: auto;
            display: flex; 
            flex-direction: row;
            align-items: flex-end;
            justify-content: space-between;
            gap: 15px;
            perspective: 1000px;
            pointer-events: none;
        }

        .equation-card {
            /* NO BOXES - Pure Text Impact */
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0;
            
            /* MANGA TYPOGRAPHY */
            font-family: 'Impact', 'Arial Black', sans-serif;
            font-weight: 900;
            font-style: italic;
            color: rgba(255, 255, 255, 0.4);
            text-shadow: 
                2px 2px 0 rgba(0,0,0,0.8),
                -1px -1px 0 rgba(0,0,0,0.5);
            
            /* Small/Inactive State */
            font-size: 22px;
            letter-spacing: -1px;
            white-space: nowrap;
            
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            position: relative;
            pointer-events: auto;
            user-select: none;
            touch-action: none; /* Critical for stable dragging */
            
            /* Dynamic transitions */
            transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
            transform: scale(0.85);
            transform-origin: center bottom;
        }

        /* CENTER/FOCUS Equation - THE BIG ONE */
        .equation-card.eq-focus {
            color: #ffffff;
            font-size: 32px;
            letter-spacing: 2px;
            transform: scale(1);
            text-shadow: 
                3px 3px 0 var(--neon-pink),
                6px 6px 0 rgba(255, 0, 85, 0.5),
                0 0 30px rgba(255, 255, 255, 0.5),
                0 0 60px var(--neon-pink);
            filter: drop-shadow(0 0 10px rgba(255,255,255,0.3));
        }

        /* SELECTED - MAXIMUM IMPACT "DON!!" */
        .equation-card.selected {
            color: var(--neon-lime) !important;
            font-size: 36px !important;
            letter-spacing: 3px;
            transform: scale(1.1) translateY(-10px) !important;
            text-shadow: 
                4px 4px 0 #000,
                8px 8px 0 var(--neon-pink),
                0 0 40px var(--neon-lime),
                0 0 80px var(--neon-lime) !important;
            z-index: 10;
            animation: impactPulseBottom 0.5s ease-out;
        }
        
        /* Impact burst animation for bottom layout */
        @keyframes impactPulseBottom {
            0% { transform: scale(1.3) translateY(-20px); filter: brightness(2); }
            50% { transform: scale(1.05) translateY(-5px); }
            100% { transform: scale(1.1) translateY(-10px); filter: brightness(1); }
        }
        
        /* Speed lines above selected (going upward) */
        .equation-card.selected::before {
            content: '';
            position: absolute;
            bottom: 100%;
            left: 50%;
            width: 4px;
            height: 60px;
            background: linear-gradient(to top, var(--neon-lime), transparent);
            transform: translateX(-50%);
            opacity: 0.7;
            animation: speedLineUp 0.3s ease-out;
        }
        
        .equation-card.selected::after {
            content: '';
            position: absolute;
            bottom: 100%;
            left: 30%;
            width: 2px;
            height: 40px;
            background: linear-gradient(to top, rgba(255,255,255,0.5), transparent);
            animation: speedLineUp 0.4s ease-out 0.05s;
        }
        
        @keyframes speedLineUp {
            0% { height: 0; opacity: 1; }
            100% { height: 60px; opacity: 0; }
        }

        /* Hover gives a hint */
        .equation-card:hover:not(.selected):not(.eq-focus) {
            color: rgba(255, 255, 255, 0.7);
            transform: scale(0.95);
        }

        /* RADIAL DIAL Styles - Pop from Center */
        #radial-dial {
            position: fixed;
            top: 50%; left: 50%;
            width: 300px; /* Made larger */
            height: 300px;
            /* Center anchor */
            transform: translate(-50%, -50%) scale(0);
            transform-origin: center center;
            pointer-events: none;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.15s;
            opacity: 0;
        }
        
        #radial-dial.active {
            transform: translate(-50%, -100%) scale(1);
            opacity: 1;
        }
        
        #radial-dial.hidden {
            display: none;
        }
        
        /* Two-ring track system */
        .dial-track {
            position: absolute;
            border-radius: 50%;
            border: 2px solid rgba(255, 255, 255, 0.05); /* Faint border */
            background: transparent;
            pointer-events: none;
        }
        
        /* OUTER RING - INVISIBLE TRACK (as per request) */
        .dial-track-outer {
            width: 100%; height: 100%;
            /* Removed background and shadow to make it invisible */
            background: transparent; 
            border: none;
        }
        
        .dial-track-inner {
            width: 50%; height: 50%;
            top: 25%; left: 25%;
            border-color: rgba(255, 255, 255, 0.1);
            background: radial-gradient(circle, rgba(0,0,0,0.5) 30%, transparent 100%);
        }
        
        .dial-center {
            position: absolute;
            width: 10px; height: 10px;
            background: var(--neon-lime);
            border-radius: 50%;
            box-shadow: 0 0 10px var(--neon-lime);
            z-index: 2;
        }
        
        .dial-numbers {
            position: absolute;
            width: 100%; height: 100%;
        }
        
        /* NUMBERS ESTHETIC: Like equations (No borders, just text, Impact font) */
        .dial-number {
            position: absolute;
            top: 50%; left: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            
            font-family: 'Impact', sans-serif; /* Match equations */
            font-weight: normal;
            font-style: italic;
            
            text-shadow: 2px 2px 0 #000;
            
            /* Trigonometry for positioning */
            transform: rotate(var(--angle)) translate(var(--radius)) rotate(calc(var(--angle) * -1));
            
            background: transparent; /* No background circle */
            border-radius: 0;
            border: none; /* No border */
            
            transition: all 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            pointer-events: none; /* Events handled by global move */
        }
        
        /* Outer ring numbers */
        .dial-number.dial-outer {
            width: 40px; height: 40px;
            margin-left: -20px; margin-top: -20px;
            font-size: 24px;
            color: rgba(255, 255, 255, 0.6);
        }
        
        /* Inner ring numbers */
        .dial-number.dial-inner {
            width: 30px; height: 30px;
            margin-left: -15px; margin-top: -15px;
            font-size: 20px;
            color: rgba(255, 255, 255, 0.6);
        }
        
        /* ACTIVE STATE - Enlarge significantly */
        .dial-number.active {
            color: var(--neon-lime);
            text-shadow: 
                0 0 10px var(--neon-lime),
                0 0 20px var(--neon-lime),
                2px 2px 0 #000;
                
            /* Scale up without moving position logic too much (radius + shift) */
            transform: rotate(var(--angle)) translate(var(--radius)) rotate(calc(var(--angle) * -1)) scale(1.8);
            z-index: 100;
        }
        
        .dial-number.dial-inner.active {
            color: var(--neon-pink);
            text-shadow: 
                0 0 10px var(--neon-pink),
                0 0 20px var(--neon-pink),
                2px 2px 0 #000;
        }

        .dial-number.wrong {
            background: var(--neon-pink);
            color: #fff;
            transform: rotate(var(--angle)) translate(calc(var(--radius) + 8px)) rotate(calc(var(--angle) * -1)) scale(1.2);
            box-shadow: 0 0 25px var(--neon-pink);
            z-index: 10;
            animation: dialShake 0.4s ease-in-out;
        }

        @keyframes dialShake {
            0%, 100% { margin-left: -19px; }
            25% { margin-left: -24px; }
            75% { margin-left: -14px; }
        }

        .dial-svg-overlay {
            position: absolute;
            top: 0; left: 0;
            width: 100%; height: 100%;
            overflow: visible;
            pointer-events: none;
            z-index: 1;
        }
            font-family: var(--font-main);
            font-size: 20px;
            width: 45px;
            height: 45px;
            cursor: pointer;
            transition: all 0.1s;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .dial-btn .skew-fix { transform: skewX(10deg); display: block; }
        
        .dial-btn:active, .dial-btn.active {
            background: var(--neon-lime);
            color: var(--neon-bg);
            transform: scale(0.95);
        }
        .dial-btn.wrong {
            background: var(--neon-pink) !important;
            border-color: var(--neon-pink);
            animation: shake 0.3s;
        }

        /* COMBO DISPLAY */
        .combo-display {
            position: absolute;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%) skewX(-10deg);
            text-align: center;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s;
            mix-blend-mode: exclusion;
        }
        .combo-display.active { opacity: 1; }
        
        #combo-text {
            display: block;
            font-size: 20px;
            color: var(--neon-lime);
            letter-spacing: 2px;
        }
        #combo-count {
            display: block;
            font-size: 80px;
            line-height: 1;
            color: var(--neon-white);
            text-shadow: 4px 4px 0 var(--neon-pink);
        }

        /* OVERLAYS & ANIMATIONS */
        @keyframes slideInRight {
            from { transform: skewX(-15deg) translateX(200%); }
            to { transform: skewX(-15deg) translateX(0); }
        }
        
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
        }

        .shake-screen {
            animation: screenShake 0.4s cubic-bezier(.36,.07,.19,.97) both;
        }

        @keyframes screenShake {
            10%, 90% { transform: translate3d(-1px, 0, 0); }
            20%, 80% { transform: translate3d(2px, 0, 0); }
            30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
            40%, 60% { transform: translate3d(4px, 0, 0); }
        }
        
        #flash-overlay {
            position: absolute;
            inset: 0;
            background: white;
            opacity: 0;
            pointer-events: none;
            mix-blend-mode: overlay;
        }
        #flash-overlay.flash {
            animation: flashAnim 0.1s ease-out;
        }
        @keyframes flashAnim {
            0% { opacity: 0.5; }
            100% { opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}

function renderEquationsHUD() {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    const container = document.getElementById('equations-container');
    if (!container) return;

    // Detectar handedness actual para la dirección de la animación
    const hud = document.getElementById('math-hud');
    const isLeft = hud && hud.classList.contains('hud-left');

    const currentCards = Array.from(container.children).map(c => c.textContent);
    container.innerHTML = '';

    // Determinar cuál ecuación tiene el "focus" (la grande)
    // Si hay una seleccionada, esa es el focus. Si no, es la del medio.
    const totalEqs = math.equations.length;
    const focusIndex = math.selectedIndex >= 0 ? math.selectedIndex : Math.floor(totalEqs / 2);

    // Render stack - MANGA IMPACT STYLE
    math.equations.forEach((eq, index) => {
        const card = document.createElement('div');
        const isSelected = index === math.selectedIndex;
        const isFocus = index === focusIndex && !isSelected;

        // Build class list
        let classes = 'equation-card';
        if (isSelected) classes += ' selected';
        else if (isFocus) classes += ' eq-focus';

        card.className = classes;
        card.dataset.index = index;

        // MANGA STYLE - Just the equation text, bold and direct
        const textContent = `${eq.operand1} ${eq.operator} ${eq.operand2} = ?`;
        card.textContent = textContent;

        // INPUT LOGIC: Pointer Down starts the specific Dial interaction
        card.addEventListener('pointerdown', (e) => {
            e.preventDefault(); // Prevent scroll/selection
            handleDialStart(e, index, card);
        });

        container.appendChild(card);

        // Animación de entrada tipo IMPACTO si es nueva
        if (!currentCards.includes(textContent)) {
            // Manga impact entrance
            gsap.fromTo(card,
                { x: isLeft ? -100 : 100, opacity: 0, scale: 0.5, rotation: isLeft ? 10 : -10 },
                { x: 0, opacity: 1, scale: 1, rotation: 0, duration: 0.35, ease: "back.out(1.7)", delay: index * 0.08 }
            );
        }
    });
}


function updateHUD() {
    const math = entityManager.getComponent(mathEntityId, 'Math');
    if (!math) return;

    // Timer
    const timerFill = document.getElementById('timer-fill');
    if (timerFill) {
        const percent = (math.timeRemaining / math.timeLimit) * 100;
        timerFill.style.width = percent + '%';
        if (percent < 20) timerFill.style.boxShadow = '0 0 15px var(--neon-pink)';
        else timerFill.style.boxShadow = '0 0 10px var(--neon-lime)';

        timerFill.style.background = percent < 20 ? 'var(--neon-pink)' : 'var(--neon-lime)';

        // Timer warning sounds at thresholds
        const currentTime = Math.ceil(math.timeRemaining);
        if (currentTime <= 10 && currentTime < lastTimerWarningThreshold) {
            if (currentTime <= 5) {
                SoundManager.play('timer_critical');
            } else {
                SoundManager.play('timer_warning');
            }
            lastTimerWarningThreshold = currentTime;
        }
        // Reset threshold when timer resets
        if (math.timeRemaining >= math.timeLimit - 1) {
            lastTimerWarningThreshold = 30;
        }
    }

    // Score
    const scoreEl = document.getElementById('score');
    if (scoreEl) {
        // Simple count-up effect via text replacement (could be fancier)
        scoreEl.textContent = math.score;
    }

    // COMBO
    const comboDisplay = document.getElementById('combo-display');
    const comboCount = document.getElementById('combo-count');
    const comboText = document.getElementById('combo-text');

    if (comboDisplay && math.combo > 0) {
        comboDisplay.classList.add('active');
        const currentVal = parseInt(comboCount.textContent);
        if (currentVal !== math.combo) {
            comboCount.textContent = math.combo;
            // Pulse animation
            gsap.fromTo(comboCount,
                { scale: 1.5, color: '#fff' },
                { scale: 1, color: math.multiplier > 1 ? 'var(--neon-pink)' : 'var(--neon-lime)', duration: 0.3, ease: 'back.out(2)' }
            );

            // Background flash opacity based on multiplier
            const comboBg = document.getElementById('combo-bg');
            if (comboBg) {
                comboBg.style.opacity = Math.min(math.multiplier * 0.2, 0.8);
            }
        }

        comboText.textContent = math.multiplier > 1 ? `COMBO x${math.multiplier}` : "COMBO";

    } else if (comboDisplay) {
        comboDisplay.classList.remove('active');
        comboCount.textContent = 0;
    }

    // Vignette
    const vignette = document.getElementById('vignette-overlay');
    if (vignette) {
        const lowTime = math.timeRemaining <= 10.0;
        vignette.classList.toggle('active', lowTime);
        if (lowTime) vignette.style.background = 'radial-gradient(circle, transparent 40%, rgba(255, 0, 85, 0.5) 100%)';
    }

    // Selection State
    const equationCards = document.querySelectorAll('.equation-card');
    equationCards.forEach((card, index) => {
        if (index === math.selectedIndex) card.classList.add('selected');
        else card.classList.remove('selected');
    });
}

let hudInitialized = false;

function initializeHUD() {
    if (hudInitialized) return;
    hudInitialized = true;

    renderEquationsHUD();
    console.log('🎮 HUD Neon inicializado');
}

function refreshHUD() {
    renderEquationsHUD();
    // Las animaciones en updateHUD se manejan por cambios de estado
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

    // Initialize audio system
    SoundManager.init();

    generateDungeon();
    createPlayer();
    createMathEntity();
    createHUD();

    game.start();

    console.log('✅ Resuelve ecuaciones para explorar el dungeon!');
});

// Export for debugging (SoundManager for testing sounds)
window.DEBUG = { game, canvas, entityManager, testEngine, dungeonData, SoundManager, WavExporter };
