/**
 * IsoRenderSystem - Sistema de renderizado isométrico con cámara
 * 
 * Renderiza entidades ordenadas por profundidad.
 * Cámara sigue al jugador manteniéndolo centrado.
 */

import System from '../ecs/System.js';
import { getDepth, ISO_CONFIG } from '../rendering/IsoRenderer.js';
import { drawSprite } from '../rendering/PixelRenderer.js';
import { getColor } from '../rendering/Palette.js';

class IsoRenderSystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['IsoPosition'];
        this.priority = 100;

        // Cámara
        this.cameraX = 0;
        this.cameraY = 0;
        this.cameraSmoothing = 0.15; // Un poco más responsiva

        // ID del jugador para seguimiento
        this.followEntityId = null;

        // Centro de pantalla (240x320)
        this.screenCenterX = 120;
        this.screenCenterY = 140;
    }

    setFollowTarget(entityId, snap = true) {
        this.followEntityId = entityId;
        // Inicializar cámara inmediatamente solo si snap es true
        if (snap) {
            const isoPos = this.getComponent(entityId, 'IsoPosition');
            if (isoPos) {
                const pos = this.gridToScreen(isoPos.gridX, isoPos.gridY, isoPos.gridZ);
                this.cameraX = this.screenCenterX - pos.x;
                this.cameraY = this.screenCenterY - pos.y;
            }
        }
    }

    /**
     * Public method to get screen coordinates with camera applied
     */
    isoToScreen(gridX, gridY, gridZ) {
        const screen = this.gridToScreen(gridX, gridY, gridZ);
        return {
            x: screen.x + this.cameraX,
            y: screen.y + this.cameraY
        };
    }

    /**
     * Convierte posición de grid a pantalla (sin offset de cámara)
     */
    gridToScreen(gridX, gridY, gridZ, offsetX = 0, offsetY = 0) {
        const x = (gridX - gridY) * (ISO_CONFIG.TILE_WIDTH / 2) + offsetX;
        const y = (gridX + gridY) * (ISO_CONFIG.TILE_HEIGHT / 2) - gridZ * ISO_CONFIG.TILE_DEPTH + offsetY;
        return { x, y };
    }

    /**
     * Actualiza cámara
     */
    update(dt) {
        if (this.followEntityId === null) return;

        const isoPos = this.getComponent(this.followEntityId, 'IsoPosition');
        const movement = this.getComponent(this.followEntityId, 'Movement');
        if (!isoPos) return;

        // Posición del jugador incluyendo offset de animación
        const playerScreen = this.gridToScreen(
            isoPos.gridX,
            isoPos.gridY,
            isoPos.gridZ,
            isoPos.offsetX,
            isoPos.offsetY
        );

        // Considerar altura visual del salto
        let jumpOffset = 0;
        if (movement && movement.visualHeight > 0) {
            jumpOffset = movement.visualHeight;
        }

        // Target de cámara para centrar al jugador
        const targetCameraX = this.screenCenterX - playerScreen.x;
        const targetCameraY = this.screenCenterY - playerScreen.y + jumpOffset * 0.5;

        // Interpolar suavemente
        this.cameraX += (targetCameraX - this.cameraX) * this.cameraSmoothing;
        this.cameraY += (targetCameraY - this.cameraY) * this.cameraSmoothing;
    }

    /**
     * Renderiza todas las entidades
     */
    render(canvas) {
        const ctx = canvas.ctx;
        const entities = this.getEntities();

        // Recolectar y ordenar por profundidad
        const renderList = [];

        for (const entityId of entities) {
            const isoPos = this.getComponent(entityId, 'IsoPosition');
            const movement = this.getComponent(entityId, 'Movement');

            let jumpOffset = 0;
            if (movement && movement.visualHeight > 0) {
                jumpOffset = movement.visualHeight;
            }

            const depth = getDepth(isoPos.gridX, isoPos.gridY, isoPos.gridZ);

            renderList.push({
                entityId,
                isoPos,
                depth,
                jumpOffset,
                hasMovement: movement !== null
            });
        }

        // Ordenar por profundidad (menor primero)
        renderList.sort((a, b) => a.depth - b.depth);

        // Renderizar
        for (const item of renderList) {
            this.renderEntity(ctx, item.entityId, item.isoPos, item.jumpOffset);
        }
    }

    renderEntity(ctx, entityId, isoPos, jumpOffset = 0) {
        // Posición en pantalla
        const screenPos = this.gridToScreen(
            isoPos.gridX,
            isoPos.gridY,
            isoPos.gridZ,
            isoPos.offsetX,
            isoPos.offsetY
        );

        // Aplicar cámara
        const finalX = screenPos.x + this.cameraX;
        const finalY = screenPos.y + this.cameraY - jumpOffset;

        // Obtener componentes
        const tile = this.getComponent(entityId, 'Tile');
        const sprite = this.getComponent(entityId, 'Sprite');

        // Renderizar tile
        if (tile) {
            this.drawIsoTile3D(ctx, finalX, finalY, isoPos.gridZ, getColor(tile.colorIndex));
            return;
        }

        // Renderizar sprite
        if (sprite && sprite.visible) {
            // Sombra cuando salta
            if (jumpOffset > 3) {
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                ctx.beginPath();
                ctx.ellipse(finalX, finalY + 4, 6, 3, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // Sprite
            const spriteX = finalX + sprite.offsetX;
            const spriteY = finalY + sprite.offsetY;
            drawSprite(ctx, sprite.pixels, spriteX, spriteY);
        }
    }

    drawIsoTile3D(ctx, x, y, z, color) {
        const halfW = ISO_CONFIG.TILE_WIDTH / 2;
        const halfH = ISO_CONFIG.TILE_HEIGHT / 2;

        // Cara superior (rombo)
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, y - halfH);
        ctx.lineTo(x + halfW, y);
        ctx.lineTo(x, y + halfH);
        ctx.lineTo(x - halfW, y);
        ctx.closePath();
        ctx.fill();

        // Lados si tiene altura
        if (z > 0) {
            const sideHeight = 4;

            // Lado derecho
            ctx.fillStyle = this.darken(color, 0.7);
            ctx.beginPath();
            ctx.moveTo(x + halfW, y);
            ctx.lineTo(x, y + halfH);
            ctx.lineTo(x, y + halfH + sideHeight);
            ctx.lineTo(x + halfW, y + sideHeight);
            ctx.closePath();
            ctx.fill();

            // Lado izquierdo
            ctx.fillStyle = this.darken(color, 0.5);
            ctx.beginPath();
            ctx.moveTo(x - halfW, y);
            ctx.lineTo(x, y + halfH);
            ctx.lineTo(x, y + halfH + sideHeight);
            ctx.lineTo(x - halfW, y + sideHeight);
            ctx.closePath();
            ctx.fill();
        }
    }

    darken(color, factor) {
        const hex = color.replace('#', '');
        const r = Math.floor(parseInt(hex.substr(0, 2), 16) * factor);
        const g = Math.floor(parseInt(hex.substr(2, 2), 16) * factor);
        const b = Math.floor(parseInt(hex.substr(4, 2), 16) * factor);
        return `rgb(${r},${g},${b})`;
    }
}

export default IsoRenderSystem;
