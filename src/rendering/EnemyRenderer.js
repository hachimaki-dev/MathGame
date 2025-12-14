
import System from '../ecs/System.js';
import { ISO_CONFIG, toScreen } from '../rendering/IsoRenderer.js';

export default class EnemyRenderer extends System {
    constructor(entityManager, canvasManager, isoRenderSystem) {
        super(entityManager);
        this.requiredComponents = ['EnemyComponent', 'IsoPositionComponent'];
        this.priority = 100; // Render should be last

        this.canvas = canvasManager.canvas;
        this.ctx = canvasManager.ctx;
        this.isoRenderSystem = isoRenderSystem; // Store reference

        // Configuración visual
        this.pixelSize = 4; // Escala de píxeles para el sprite 16x16 (Giant size!)
        this.tileSize = ISO_CONFIG.TILE_SIZE || 32; // Fallback or strict checking
    }

    update(dt) {
        const enemies = this.entityManager.query(...this.requiredComponents);

        enemies.forEach(id => {
            const enemy = this.entityManager.getComponent(id, 'EnemyComponent');

            // Update Spawn Animation
            if (enemy.scale < 1) {
                enemy.spawnTimer += dt;
                const progress = Math.min(enemy.spawnTimer / enemy.spawnDuration, 1);
                // Elastic ease out
                // const t = progress - 1;
                // enemy.scale = Math.sin(t * Math.PI * 4.5) * t + 1;
                // Simple ease out cubic
                enemy.scale = 1 - Math.pow(1 - progress, 3);
            } else {
                enemy.scale = 1;
            }

            // Update Idle Animation
            enemy.animationTimer += dt;
            if (enemy.animationTimer >= enemy.animationSpeed) {
                enemy.animationTimer = 0;
                enemy.frame = (enemy.frame + 1) % enemy.totalFrames;
            }
        });
    }

    render(canvas) {
        // Z-Sorting logic (simplified, ideally should be global)
        const enemies = this.entityManager.query(...this.requiredComponents);
        enemies.sort((a, b) => {
            const posA = this.entityManager.getComponent(a, 'IsoPositionComponent');
            const posB = this.entityManager.getComponent(b, 'IsoPositionComponent');
            return (posA.x + posA.y) - (posB.x + posB.y);
        });

        if (enemies.length === 0) {
            // console.log("No enemies to render"); // Demasiado ruido si es cada frame, mejor solo una vez o controlado
        }

        enemies.forEach(id => {
            const pos = this.entityManager.getComponent(id, 'IsoPositionComponent');
            const enemy = this.entityManager.getComponent(id, 'EnemyComponent');
            const combat = this.entityManager.getComponent(id, 'CombatComponent');

            // console.log(`Rendering Enemy ${id} at Grid(${pos.x}, ${pos.y})`);
            this.drawEnemy(pos, enemy);

            if (combat && combat.active && combat.headNumbers.length > 0) {
                this.drawCombatUI(pos, combat, enemy.scale);
            }
        });
    }

    drawEnemy(pos, enemy) {
        // Use shared projection to align with map
        // Fix: Use isoRenderSystem.gridToScreen to match map coordinates exactly (avoiding double Origin offset)
        const coords = this.isoRenderSystem.gridToScreen(pos.x, pos.y, pos.z || 0);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY;

        // Debug removed - Position should match now

        const currentSprite = enemy.sprites[enemy.frame];

        // Dibujar Matriz 16x16
        // Centrar sprite: 16 * pixelSize / 2
        const spriteWidth = 16 * this.pixelSize;
        const spriteHeight = 16 * this.pixelSize;

        // Aplicar escala de Spawn
        const scaledWidth = spriteWidth * enemy.scale;
        const scaledHeight = spriteHeight * enemy.scale;

        const drawX = screenX - scaledWidth / 2;
        // La base debe mantenerse fija, así que crecemos hacia arriba
        // Base original Y = screenY + ISO_CONFIG.TILE_HEIGHT / 2
        // Restamos la altura escalada para encontrar el top-left
        const baseScreenY = screenY + (ISO_CONFIG.TILE_HEIGHT / 2);
        const drawY = baseScreenY - scaledHeight;

        // DEBUG: Draw background box to verify position
        console.log(`[DEBUG] Enemy Draw @ Screen(${Math.floor(drawX)}, ${Math.floor(drawY)}) Size(${scaledWidth}x${scaledHeight}) Scale:${enemy.scale.toFixed(2)})`);

        this.ctx.fillStyle = "rgba(255, 0, 0, 0.5)";
        this.ctx.fillRect(drawX, drawY, scaledWidth, scaledHeight);

        // Sombra simple (escala con el enemigo)
        if (enemy.scale > 0.1) {
            this.ctx.fillStyle = `rgba(0,0,0,${0.3 * enemy.scale})`;
            this.ctx.beginPath();
            this.ctx.ellipse(screenX, baseScreenY - scaledHeight * 0.1, scaledWidth / 2, scaledHeight / 4, 0, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // Sprite
        // Nota: Dibujar pixel a pixel escalado puede ser costoso o verse raro con scaling decimal.
        // Mejor dibujamos offscreen o usamos transformaciones del contexto.

        this.ctx.save();
        this.ctx.translate(drawX + scaledWidth / 2, drawY + scaledHeight / 2);
        this.ctx.scale(enemy.scale, enemy.scale);
        this.ctx.translate(-(drawX + scaledWidth / 2), -(drawY + scaledHeight / 2));

        // Dibujamos usando coordenadas originales de tamaño (scale=1 targets)
        // porque ya aplicamos scale al context.
        // Espera, el translate debe ser al pivot.

        // Simplificación: Iterar pixeles y dibujar rects escalados manualmente puede romper la grilla.
        // Mejor usar ctx.scale.

        this.ctx.restore();

        // Fallback simple: Redibujar rects con tamaño ajustado
        // (Pixel art con scaling arbitrario puede verse mal, pero para spawn effect está bien)

        for (let r = 0; r < 16; r++) {
            for (let c = 0; c < 16; c++) {
                const pixel = currentSprite[r][c];
                if (pixel) {
                    this.ctx.fillStyle = `rgb(${pixel.r},${pixel.g},${pixel.b})`;
                    this.ctx.fillRect(
                        drawX + c * this.pixelSize * enemy.scale,
                        drawY + r * this.pixelSize * enemy.scale,
                        this.pixelSize * enemy.scale + 0.5, // +0.5 to prevent gap lines
                        this.pixelSize * enemy.scale + 0.5
                    );
                }
            }
        }
    }

    drawCombatUI(pos, combat, scale = 1) {
        if (scale < 0.8) return; // Hide UI during spawn

        const coords = toScreen(pos.x, pos.y);
        const screenX = coords.x + this.isoRenderSystem.cameraX;
        const screenY = coords.y + this.isoRenderSystem.cameraY;

        // Dibujar columna de números subiendo desde la cabeza
        const startY = screenY - 50 * scale;
        const spacing = 15;

        // Fondo semi-transparente para legibilidad
        const totalHeight = combat.headNumbers.length * spacing + 10;
        const maxWidth = 30; // Aprox

        this.ctx.save();
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.roundRect(screenX - maxWidth / 2, startY - totalHeight, maxWidth, totalHeight, 5);
        this.ctx.fill();

        this.ctx.font = 'bold 12px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        combat.headNumbers.forEach((num, index) => {
            // Dibujar de abajo hacia arriba o arriba hacia abajo?
            // "Columna sobre la cabeza" -> El primero (índice 0) debería estar más cerca de la cabeza?
            // O como una pila? Stack (LIFO) visual.
            // Dibujaremos index 0 abajo (más cerca del enemigo)
            const y = startY - 10 - (index * spacing);

            this.ctx.fillStyle = '#ffffff';
            if (num < 0) this.ctx.fillStyle = '#ff8888'; // Negativos en rojo claro

            this.ctx.fillText(num, screenX, y);
        });

        this.ctx.restore();
    }
}
