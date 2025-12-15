/**
 * EnemyRenderer - Sistema de renderizado para enemigos
 * 
 * Renderiza sprites 16x16 con animaciones y efectos visuales.
 * Soporta el nuevo sistema de variantes y estados.
 */

import System from '../ecs/System.js';
import { ISO_CONFIG, toScreen } from '../rendering/IsoRenderer.js';
import EventBus from '../core/EventBus.js';
import VisualEffects from '../ui/VisualEffects.js';

export default class EnemyRenderer extends System {
    constructor(entityManager, canvasManager, isoRenderSystem) {
        super(entityManager);
        this.requiredComponents = ['EnemyComponent', 'IsoPosition'];
        this.priority = 100;

        this.canvas = canvasManager.canvas;
        this.ctx = canvasManager.ctx;
        this.isoRenderSystem = isoRenderSystem;

        // Configuración visual
        // IMPORTANTE: pixelSize * 16 debe ser proporcional a TILE_WIDTH (32px)
        // pixelSize=2 → sprite 32px = 1 tile de ancho (proporcional)
        this.pixelSize = 2; // Escala de píxeles (16 * 2 = 32px sprite)
        this.tileSize = ISO_CONFIG.TILE_SIZE || 32;

        // Debug mode
        this.debug = false;

        // Listen for Hits
        EventBus.on('combat:hit_visuals', this._handleHitVisuals.bind(this));
        // Listen for Dice
        EventBus.on('enemy:dice_roll', this._handleDiceRoll.bind(this));
    }

    _handleHitVisuals({ entityId, damage, isCritical }) {
        const pos = this.entityManager.getComponent(entityId, 'IsoPosition');
        if (!pos) return;

        // Calculate Screen Coords
        const coords = this.isoRenderSystem.gridToScreen(pos.gridX, pos.gridY, pos.gridZ || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY - 40; // Above head

        // Floating Text
        VisualEffects.createDamageFloatingText(screenX, screenY, damage, isCritical);

        // Particles
        VisualEffects.createHitParticles(screenX, screenY + 20); // Center of body
    }

    _handleDiceRoll({ entityId, number }) {
        const pos = this.entityManager.getComponent(entityId, 'IsoPosition');
        if (!pos) return;

        const coords = this.isoRenderSystem.gridToScreen(pos.gridX, pos.gridY, pos.gridZ || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY - 80; // High above

        // === PERSONA Q STYLE DICE ===
        // 1. Create Element
        const die = document.createElement('div');
        die.textContent = number;
        Object.assign(die.style, {
            position: 'absolute',
            left: `${screenX}px`,
            top: `${screenY}px`,
            fontSize: '40px',
            fontFamily: 'Impact, sans-serif', // Bold Pop Art
            fontWeight: '900',
            color: '#00ffff', // Cyan
            textShadow: '3px 3px 0px #ff0055, -2px -2px 0 #000', // Pink shadow + outline
            zIndex: '5000',
            pointerEvents: 'none',
            transform: 'translate(-50%, -50%) scale(0)'
        });
        document.body.appendChild(die);

        // 2. Animation Sequence (GSAP)
        const tl = gsap.timeline({ onComplete: () => die.remove() });

        // Phase 1: Spin & Scale Up (Appear)
        tl.to(die, {
            scale: 1.5,
            rotation: 720,
            duration: 0.6,
            ease: "back.out(1.7)"
        });

        // Phase 2: "CUT IN" Impact (Scale Pulse)
        tl.to(die, {
            scale: 2.0,
            duration: 0.1,
            color: '#fff',
            ease: "power1.in"
        });
        tl.to(die, {
            scale: 1.2,
            duration: 0.2,
            color: '#00ffff',
            ease: "elastic.out(1, 0.3)"
        });

        // Phase 3: Hold & Fade Up
        tl.to(die, {
            y: screenY - 50,
            opacity: 0,
            duration: 0.5,
            delay: 0.5
        });
    }

    update(dt) {
        const enemies = this.entityManager.query(...this.requiredComponents);

        enemies.forEach(id => {
            const enemy = this.entityManager.getComponent(id, 'EnemyComponent');

            // === SPAWN ANIMATION ===
            if (enemy.scale < 1) {
                enemy.spawnTimer += dt;
                const progress = Math.min(enemy.spawnTimer / enemy.spawnDuration, 1);
                // Elastic ease out for bouncy effect
                enemy.scale = 1 - Math.pow(1 - progress, 3);
            } else {
                enemy.scale = 1;
            }

            // === FLASH EFFECT (DAMAGE) ===
            if (enemy.isFlashing) {
                enemy.flashTimer -= dt;
                if (enemy.flashTimer <= 0) {
                    enemy.isFlashing = false;
                }
            }

            // === FRAME ANIMATION ===
            enemy.updateAnimation(dt);
        });
    }

    render(canvas) {
        const enemies = this.entityManager.query(...this.requiredComponents);

        // Z-Sorting por profundidad isométrica
        enemies.sort((a, b) => {
            const posA = this.entityManager.getComponent(a, 'IsoPosition');
            const posB = this.entityManager.getComponent(b, 'IsoPosition');
            return (posA.gridX + posA.gridY) - (posB.gridX + posB.gridY);
        });

        enemies.forEach(id => {
            const pos = this.entityManager.getComponent(id, 'IsoPosition');
            const enemy = this.entityManager.getComponent(id, 'EnemyComponent');
            const combat = this.entityManager.getComponent(id, 'CombatComponent');

            this.drawEnemy(pos, enemy, combat);

            // UI de combate (HP Bar)
            // Mostrar siempre si tiene combate (ahora que no hay "modo combate", mostramos siempre si está vivo/despierto)
            if (combat && (enemy.isAwake || combat.active || true)) { // Force true mostly
                this.drawHPBar(pos, combat, enemy.scale);
            }

            // Indicador de estado (alerta o movimientos restantes)
            if (enemy.isAwake && !combat?.active) {
                this.drawStateIndicator(pos, enemy);
            }
        });
    }

    drawEnemy(pos, enemy, combat = null) {
        const coords = this.isoRenderSystem.gridToScreen(pos.gridX, pos.gridY, pos.gridZ || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY;

        const currentSprite = enemy.getCurrentSprite();
        if (!currentSprite || currentSprite.length === 0) return;

        // Flash de ataque (cuando el enemigo acaba de atacar) Or Damage Taken
        // In CombatComponent we have 'flashTimer' for hit feedback
        const isHitFlashing = combat && combat.flashTimer > 0;
        const isAttackFlashing = combat && combat.attackTimer > (combat.attackDelay - 0.2); // Just before attack

        // Dimensiones del sprite (16px * pixelSize)
        const spriteWidth = 16 * this.pixelSize;
        const spriteHeight = 16 * this.pixelSize;

        // Aplicar escala de spawn animation y visualSquash
        const squash = enemy.visualSquash || 1.0;
        // Squash afecta altura inversamente proporcional al ancho (conserva "masa")
        const squashedWidth = spriteWidth * enemy.scale * (2 - squash);
        const squashedHeight = spriteHeight * enemy.scale * squash;

        // === FEET-GROUNDED ANCHORING ===
        // El sprite se centra horizontalmente en el tile
        // y se ancla verticalmente desde la BASE del tile isométrico
        // Incluir offsets de animación de movimiento + KNOCKBACK
        const offsetX = (pos.offsetX || 0) + (combat ? combat.knockbackX : 0);
        const offsetY = (pos.offsetY || 0) + (combat ? combat.knockbackY : 0);

        const drawX = screenX - (squashedWidth / 2) + offsetX;

        // screenY es el CENTRO del rombo isométrico
        // La BASE del rombo está en screenY + TILE_HEIGHT/2
        // El sprite debe "pararse" ahí, así que restamos la altura del sprite
        const tileBaseY = screenY + (ISO_CONFIG.TILE_HEIGHT / 2) + offsetY;
        const drawY = tileBaseY - squashedHeight;

        // === SOMBRA (proporcional al tile) ===
        if (enemy.scale > 0.1) {
            this.ctx.fillStyle = `rgba(0,0,0,${0.25 * enemy.scale})`;
            this.ctx.beginPath();
            this.ctx.ellipse(
                screenX + offsetX,                   // Centro X del tile + offset
                tileBaseY - 2,                       // Ligeramente sobre la base
                squashedWidth / 3,                   // Radio X proporcional
                ISO_CONFIG.TILE_HEIGHT / 2.5,        // Radio Y proporcional al tile
                0, 0, Math.PI * 2
            );
            this.ctx.fill();
        }

        // === SPRITE ===
        // Calcular tamaño de pixel considerando squash
        const pixelW = (squashedWidth / 16);
        const pixelH = (squashedHeight / 16);

        // Shake logic derived from CombatComponent hitShake
        const shakeX = combat && combat.hitShake > 0 ? (Math.random() - 0.5) * 4 : 0;
        const shakeY = combat && combat.hitShake > 0 ? (Math.random() - 0.5) * 4 : 0;

        for (let r = 0; r < 16; r++) {
            for (let c = 0; c < 16; c++) {
                const pixel = currentSprite[r]?.[c];
                if (pixel) {
                    // Efecto de flash
                    if (enemy.isFlashing || isHitFlashing) {
                        // Flash blanco (recibiendo daño)
                        this.ctx.fillStyle = '#ffffff';
                    } else if (isAttackFlashing) {
                        // Flash rojo (atacando)
                        this.ctx.fillStyle = '#ff4444';
                    } else {
                        this.ctx.fillStyle = `rgb(${Math.floor(pixel.r)},${Math.floor(pixel.g)},${Math.floor(pixel.b)})`;
                    }

                    this.ctx.fillRect(
                        drawX + c * pixelW + shakeX,
                        drawY + r * pixelH + shakeY,
                        pixelW + 0.5,
                        pixelH + 0.5
                    );
                }
            }
        }
    }

    drawStateIndicator(pos, enemy) {
        const coords = this.isoRenderSystem.gridToScreen(pos.gridX, pos.gridY, pos.gridZ || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY;

        // Indicador de alerta (!) cuando está persiguiendo
        if (enemy.state === 'CHASING') {
            this.ctx.save();
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillStyle = '#ff4444';
            this.ctx.fillText('!', screenX, screenY - 60);
            this.ctx.restore();
        }
    }

    drawHPBar(pos, combat, scale = 1) {
        if (scale < 0.8) return;

        const coords = this.isoRenderSystem.gridToScreen(pos.gridX, pos.gridY, pos.gridZ || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY;

        // Posición sobre el enemigo, similar al Equation Card
        const startY = screenY - 65 * scale;

        this.ctx.save();

        // === HP BAR CONFIG ===
        const width = 40;
        const height = 6;
        const progress = Math.max(0, combat.hp / combat.maxHp);

        this.ctx.translate(screenX, startY);

        // Background (Black)
        this.ctx.fillStyle = '#111';
        this.ctx.fillRect(-width / 2, -height / 2, width, height);

        // Fill Damage color
        this.ctx.fillStyle = '#ff2255';
        this.ctx.fillRect(-width / 2, -height / 2, width * progress, height);

        // Border
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(-width / 2, -height / 2, width, height);

        // Text Value (e.g., "15/20")
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 10px monospace';
        this.ctx.textAlign = 'center';
        // Stroke for visibility
        this.ctx.strokeText(`${combat.hp}`, 0, -8);
        this.ctx.fillText(`${combat.hp}`, 0, -8);

        this.ctx.restore();
    }
}
