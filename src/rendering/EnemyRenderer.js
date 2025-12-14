/**
 * EnemyRenderer - Sistema de renderizado para enemigos
 * 
 * Renderiza sprites 16x16 con animaciones y efectos visuales.
 * Soporta el nuevo sistema de variantes y estados.
 */

import System from '../ecs/System.js';
import { ISO_CONFIG, toScreen } from '../rendering/IsoRenderer.js';

export default class EnemyRenderer extends System {
    constructor(entityManager, canvasManager, isoRenderSystem) {
        super(entityManager);
        this.requiredComponents = ['EnemyComponent', 'IsoPosition'];
        this.priority = 100;

        this.canvas = canvasManager.canvas;
        this.ctx = canvasManager.ctx;
        this.isoRenderSystem = isoRenderSystem;

        // Configuración visual
        this.pixelSize = 4; // Escala de píxeles (16 * 4 = 64px sprite)
        this.tileSize = ISO_CONFIG.TILE_SIZE || 32;

        // Debug mode
        this.debug = false;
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

            this.drawEnemy(pos, enemy);

            // UI de combate (números sobre la cabeza)
            if (combat && combat.active && combat.headNumbers.length > 0) {
                this.drawCombatUI(pos, combat, enemy.scale);
            }

            // Indicador de estado
            if (enemy.isAwake && !combat?.active) {
                this.drawStateIndicator(pos, enemy);
            }
        });
    }

    drawEnemy(pos, enemy) {
        const coords = this.isoRenderSystem.gridToScreen(pos.gridX, pos.gridY, pos.gridZ || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY;

        const currentSprite = enemy.getCurrentSprite();
        if (!currentSprite || currentSprite.length === 0) return;

        // Dimensiones del sprite
        const spriteWidth = 16 * this.pixelSize;
        const spriteHeight = 16 * this.pixelSize;

        // Aplicar escala de spawn
        const scaledWidth = spriteWidth * enemy.scale;
        const scaledHeight = spriteHeight * enemy.scale;

        // Posición centrada, base fija
        const drawX = screenX - scaledWidth / 2;
        const baseScreenY = screenY + (ISO_CONFIG.TILE_HEIGHT / 2);
        const drawY = baseScreenY - scaledHeight;

        // === SOMBRA ===
        if (enemy.scale > 0.1) {
            this.ctx.fillStyle = `rgba(0,0,0,${0.3 * enemy.scale})`;
            this.ctx.beginPath();
            this.ctx.ellipse(
                screenX,
                baseScreenY,
                scaledWidth / 2.5,
                scaledHeight / 6,
                0, 0, Math.PI * 2
            );
            this.ctx.fill();
        }

        // === SPRITE ===
        for (let r = 0; r < 16; r++) {
            for (let c = 0; c < 16; c++) {
                const pixel = currentSprite[r]?.[c];
                if (pixel) {
                    // Efecto de flash (daño)
                    if (enemy.isFlashing) {
                        this.ctx.fillStyle = '#ffffff';
                    } else {
                        this.ctx.fillStyle = `rgb(${Math.floor(pixel.r)},${Math.floor(pixel.g)},${Math.floor(pixel.b)})`;
                    }

                    this.ctx.fillRect(
                        drawX + c * this.pixelSize * enemy.scale,
                        drawY + r * this.pixelSize * enemy.scale,
                        this.pixelSize * enemy.scale + 0.5,
                        this.pixelSize * enemy.scale + 0.5
                    );
                }
            }
        }

        // === DEBUG ===
        if (this.debug) {
            this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
            this.ctx.strokeRect(drawX, drawY, scaledWidth, scaledHeight);
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '8px monospace';
            this.ctx.fillText(`${enemy.variantId} F:${enemy.frame}`, drawX, drawY - 5);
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

    drawCombatUI(pos, combat, scale = 1) {
        if (scale < 0.8) return;

        const coords = this.isoRenderSystem.gridToScreen(pos.gridX, pos.gridY, pos.gridZ || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY;

        // Posición sobre el enemigo
        const startY = screenY - 70 * scale;
        const spacing = 18;

        // Fondo
        const totalHeight = combat.headNumbers.length * spacing + 12;
        const maxWidth = 36;

        this.ctx.save();

        // Sombra del contenedor
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.beginPath();
        this.ctx.roundRect(
            screenX - maxWidth / 2 + 2,
            startY - totalHeight + 2,
            maxWidth,
            totalHeight,
            6
        );
        this.ctx.fill();

        // Contenedor
        this.ctx.fillStyle = 'rgba(40, 20, 60, 0.9)';
        this.ctx.beginPath();
        this.ctx.roundRect(
            screenX - maxWidth / 2,
            startY - totalHeight,
            maxWidth,
            totalHeight,
            6
        );
        this.ctx.fill();

        // Borde brillante
        this.ctx.strokeStyle = 'rgba(255, 100, 150, 0.6)';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        // Números
        this.ctx.font = 'bold 14px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        combat.headNumbers.forEach((num, index) => {
            const y = startY - 8 - (index * spacing);

            // Glow effect
            this.ctx.shadowColor = num < 0 ? '#ff4444' : '#44ff44';
            this.ctx.shadowBlur = 4;

            // Color basado en valor
            if (num < 0) {
                this.ctx.fillStyle = '#ff8888';
            } else if (num > 10) {
                this.ctx.fillStyle = '#ffdd44';
            } else {
                this.ctx.fillStyle = '#ffffff';
            }

            this.ctx.fillText(num, screenX, y);
        });

        this.ctx.restore();
    }
}
